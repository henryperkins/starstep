import { join } from "node:path";
import assert from "node:assert/strict";
import { mountInlay } from "../inlay.mjs";
import { signed, checkProgress } from "../checks.mjs";
import { installBrass } from "./brass.mjs";
import { measure, pose, arrange, validate } from "./layout.mjs";
import { guard, origin, pip, launch, save, newDir, here, first } from "./common.mjs";

guard();
const out = newDir(process.argv[2]);
const browser = await launch();
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1,
});
const result = {
  signed,
  version: browser.version(),
  cases: {},
  journals: {},
  taps: [],
  errors: [],
};
page.setDefaultTimeout(35000);
page.on("pageerror", (e) => result.errors.push(e.message));
const update = () => save(join(out, "hud.json"), result);
const controls = () => page.evaluate(() => window.__controlsTest.snapshot());
const settle = () =>
  page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  });
const tap = async (name) => {
  await page.getByRole("button", { name, exact: true }).tap();
  result.taps.push(name);
  await settle();
};
const shot = (name) => page.screenshot({ path: join(out, name + ".png"), animations: "disabled" });
const play = async () => {
  await page.waitForFunction(
    () =>
      window.__controlsTest?.snapshot().mode === "play" &&
      window.__controlsTest.snapshot().grounded,
  );
  await settle();
};
const loadCss = async () => {
  await page.addStyleTag({ path: join(here, "portrait.css") });
};
async function record(key, label = key, safeTop = 0) {
  await play();
  if (label === key) {
    const t = (await controls()).tick;
    await page.waitForFunction((t) => window.__controlsTest.snapshot().tick > t + 0.8, t);
  }
  const view = await page.evaluate(pose);
  checkProgress(key === "reload" ? "saved" : key, view);
  if (label === key)
    assert.deepEqual(
      view.projection.seals.map((s) => s.state),
      first.profiles.portrait.worlds[key === "reload" ? "saved" : key].seals.map((s) => s.state),
    );
  const pair = { view };
  for (const [tag, apply] of [
    ["baseline", false],
    ["proposal", true],
  ]) {
    const layout = await page.evaluate(arrange, { apply, safeTop });
    const metrics = measure(layout, view.boxes);
    pair[tag] = { layout, metrics };
    await shot(label + "-" + tag);
  }
  console.log(label, pair.baseline.metrics.centers.length, "to", pair.proposal.metrics);
  result.cases[label] = pair;
  update();
  validate(pair);
  if (label === key) {
    if (!(await page.evaluate(() => !!window.brassFrame))) {
      await page.evaluate(mountInlay, pip.toString("base64"));
      await page.evaluate(installBrass);
    }
    pair.applied = await page.evaluate((projection) => {
      const v = window.brassFrame(
        { seals: projection.seals, beacon: { expected: projection.beacon } },
        true,
      );
      return { ids: v.replaced, sole: v.sole };
    }, view.projection);
    assert.deepEqual(pair.applied.ids, view.durable);
    await shot(label + "-combined");
    await page.evaluate(() => window.__camQa.world.render(window.__camQa.sim));
  }
  await page.evaluate(() => window.__controlsTest.holdFrame(false));
  update();
}
async function journal(key) {
  await tap("Pause");
  await tap("Course Journal");
  await page.locator("[data-crest-id]").first().waitFor();
  const rows = await page
    .locator("[data-crest-id]")
    .evaluateAll((els) => els.map((el) => ({ id: el.dataset.crestId, text: el.innerText })));
  assert.equal(rows.length, 11);
  assert.deepEqual(rows, first.profiles.portrait.ui.outcomes[key].journal);
  result.journals[key] = rows;
  if (["denied", "reload"].includes(key)) await shot(key + "-journal");
  await tap("Back");
  await tap("Resume");
  await play();
}
async function deniedReturn(label, setup, title) {
  await page.evaluate(arrange, { apply: false });
  await page.evaluate((o) => {
    window.block = true;
    window.__controlsTest.pose({ course: "keep", ...o });
  }, setup);
  await page.getByRole("dialog", { name: title }).waitFor();
  await tap("Return to Skykeep");
  await page.getByRole("dialog", { name: "Progress not saved" }).waitFor();
  await tap("Retry save");
  assert.equal((await controls()).pendingConfirm?.kind, "save-warning-return");
  await shot(label + "-failed");
  await tap("Return with warning");
  await record(label);
}
try {
  await page.addInitScript(() => {
    const put = Storage.prototype.setItem;
    window.attempts = [];
    Storage.prototype.setItem = function (k, v) {
      if (this === localStorage && k === "starstep-save-v1") {
        window.attempts.push({ ids: JSON.parse(v).stars, denied: !!window.block });
        if (window.block) throw new DOMException("HUD study", "QuotaExceededError");
      }
      return put.call(this, k, v);
    };
  });
  await page.goto(origin + "/?diag=1", { waitUntil: "domcontentloaded" });
  await loadCss();
  await tap("Start");
  await record("empty");
  await journal("empty");
  await deniedReturn(
    "pending",
    { pos: { x: -9.5, y: 0.58, z: 14.5 }, support: 0 },
    "The Courtyard Trail",
  );
  await journal("pending");
  await page.evaluate(() => {
    window.block = false;
  });
  await page.evaluate(arrange, { apply: true });
  await tap("Retry save");
  assert.equal((await controls()).saveWarning, null);
  await record("saved");
  await journal("saved");
  await deniedReturn("denied", { pos: { x: 14, y: 2.83, z: 10.6 }, support: 10 }, "Lookout Lesson");
  await tap("Retry save");
  assert.ok((await controls()).saveWarning);
  assert.deepEqual((await controls()).durableFound, ["keep-courtyard"]);
  await journal("denied");
  for (const [width, height, top] of [
    [320, 568, 0],
    [360, 800, 0],
    [375, 667, 0],
    [393, 852, 47],
    [430, 932, 59],
    [844, 390, 0],
    [390, 844, 0],
  ]) {
    await page.setViewportSize({ width, height });
    await settle();
    await record("denied", width + "x" + height, top);
  }
  result.writes = await page.evaluate(() => window.attempts);
  assert.deepEqual(
    result.writes.map((w) => w.denied),
    [true, true, false, true, true, true],
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await loadCss();
  await tap("Continue");
  await record("reload");
  await journal("reload");
  await tap("Jump");
  await page.waitForFunction(() => !window.__controlsTest.snapshot().grounded);
  result.jump = true;
  await play();
  assert.deepEqual(result.errors, []);
  update();
  guard();
} finally {
  await browser.close();
}
