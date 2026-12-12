import assert from "node:assert/strict";
import { join } from "node:path";

// Separate interaction run. Only the pickup approach is shortened by the built-in
// QA probe. The game owns the collection, save, warning, return and journal.
export async function captureUi(page, origin, dir) {
  page.setDefaultTimeout(45000);
  const files = {},
    outcomes = {},
    events = [];
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = async (name) => {
    await button(name).click();
    events.push(name);
    await settle();
  };
  const settle = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  const snapshot = () => page.evaluate(() => window.__controlsTest.snapshot());
  const stored = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("starstep-save-v1") ?? "null"));
  const shot = async (name) => {
    await settle();
    const file = "ART-SK-V05-" + name + ".png";
    await page.screenshot({ path: join(dir, file), animations: "disabled" });
    files[name] = file;
  };
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    window.studyWrites = [];
    window.denyStudy = false;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && key === "starstep-save-v1") {
        window.studyWrites.push({ stars: JSON.parse(value).stars, denied: window.denyStudy });
        if (window.denyStudy) throw new DOMException("Study write denial", "QuotaExceededError");
      }
      return setItem.call(this, key, value);
    };
  });
  async function play() {
    await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "play");
    const t = (await snapshot()).tick;
    await page.waitForFunction((start) => {
      const s = window.__controlsTest.snapshot();
      return s.grounded && s.tick > start + 0.75;
    }, t);
  }
  async function measure(key) {
    await play();
    const s = await page.evaluate(() => {
      const p = window.__controlsTest;
      p.holdFrame(true);
      return p.pose({
        course: "keep",
        pos: { x: 0, y: 0.58, z: 16 },
        support: 0,
        camYaw: 0,
        camPitch: 0.32,
      });
    });
    await shot(key + "-hud");
    const details = await page.evaluate(() => {
      const surfaces = Array.from(document.querySelectorAll("[data-hud-surface]")).filter(
        (el) => el.getClientRects().length,
      );
      const p = window.__controlsTest;
      return {
        surfaces: surfaces.map((el) => ({
          text: el.getAttribute("aria-label") || el.innerText,
          rect: el.getBoundingClientRect().toJSON(),
        })),
        touch: !!document.querySelector(".touch-controls")?.getClientRects().length,
        points: [
          [0, 6.3, -11.88],
          [-1.725, 5, -11.88],
          [-0.575, 5, -11.88],
          [0, 0, 16],
        ].map((pt) => p.project(pt)),
        fonts: [
          ...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family)),
        ].sort(),
      };
    });
    const hud = details.surfaces.map((x) => x.text).join("\n");
    assert.ok(hud.includes(s.found.length + "/11"), hud);
    assert.equal(hud.includes("Not saved yet"), !!s.saveWarning);
    assert.equal(hud.includes("Retry save"), !!s.saveWarning);
    if (s.saveWarning) assert.ok(hud.includes(s.saveWarning));
    const disk = await stored();
    assert.deepEqual([...(disk?.stars ?? [])].sort(), s.durableFound);
    await page.evaluate(() => window.__controlsTest.holdFrame(false));
    await click("Pause");
    await click("Course Journal");
    await page.locator("[data-crest-id]").first().waitFor();
    await shot(key + "-journal");
    const rows = await page
      .locator("[data-crest-id]")
      .evaluateAll((els) => els.map((el) => ({ id: el.dataset.crestId, text: el.innerText })));
    assert.equal(rows.length, 11);
    await click("Back");
    await click("Resume");
    outcomes[key] = {
      ...details,
      journal: rows,
      stored: disk,
      found: s.found,
      durable: s.durableFound,
      warning: s.saveWarning,
      time: s.tick,
      position: [s.x, s.y, s.z],
    };
    console.log("HUD + journal", key, s.found, s.durableFound);
  }
  async function deny(key, setup, title) {
    await page.evaluate((value) => {
      window.denyStudy = true;
      window.__controlsTest.pose({ course: "keep", ...value });
    }, setup);
    await page.getByRole("dialog", { name: title }).waitFor();
    await shot(key + "-crest");
    assert.match(await page.getByRole("dialog").innerText(), /Not saved yet/);
    const before = await stored();
    await click("Return to Skykeep");
    await page.getByRole("dialog", { name: "Progress not saved" }).waitFor();
    await click("Retry save");
    assert.deepEqual(await stored(), before);
    assert.equal((await snapshot()).pendingConfirm?.kind, "save-warning-return");
    await button("Stay").waitFor();
    await shot(key + "-warning");
    await click("Return with warning");
    await measure(key);
  }
  await page.goto(origin + "/?diag=1", { waitUntil: "domcontentloaded" });
  await button("Start").waitFor();
  await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "title");
  await click("Start");
  await measure("empty");
  await deny("pending", { pos: { x: -9.5, y: 0.58, z: 14.5 }, support: 0 }, "The Courtyard Trail");
  await page.evaluate(() => {
    window.denyStudy = false;
  });
  await click("Retry save");
  assert.equal((await snapshot()).saveWarning, null);
  assert.deepEqual((await stored()).stars, ["keep-courtyard"]);
  await measure("saved");
  await deny("denied", { pos: { x: 14, y: 2.83, z: 10.6 }, support: 10 }, "Lookout Lesson");
  const writes = await page.evaluate(() => window.studyWrites);
  assert.deepEqual(
    writes.map((w) => w.denied),
    [true, true, false, true, true],
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await button("Continue").waitFor();
  await click("Continue");
  await measure("reload");
  assert.deepEqual(outcomes.reload.found, ["keep-courtyard"]);
  assert.deepEqual(outcomes.reload.durable, ["keep-courtyard"]);
  assert.equal(outcomes.reload.warning, null);
  return { outcomes, writes, events, files };
}
