// Exercise the proposed HUD with simultaneous touch inputs and both gate outcomes.
// The signed QA pose advances to each gate. This is an interface test, not traversal.
import assert from "node:assert/strict";
import { join } from "node:path";
import { guard, origin, here, launch, newDir, save } from "./common.mjs";
import { arrange, measure } from "./layout.mjs";
guard();
const out = newDir(process.argv[2]);
const browser = await launch(),
  report = {};
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
    });
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const button = (name) => page.getByRole("button", { name, exact: true });
    const snapshot = () => page.evaluate(() => window.__controlsTest.snapshot());
    const image = (name) => page.screenshot({ path: join(out, width + "-" + name + ".png") });
    const row = {};
    report[width] = row;
    await page.goto(origin + "/?diag=1", { waitUntil: "domcontentloaded" });
    await page.addStyleTag({ path: join(here, "portrait.css") });
    await button("Start").tap();
    await page.waitForFunction(() => window.__controlsTest.snapshot().grounded);
    await page.evaluate(arrange, { apply: true });
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const stick = await page.getByRole("group", { name: "Move joystick" }).boundingBox();
    const jump = await button("Jump").boundingBox();
    const p = { x: stick.x + 56, y: stick.y + 31, id: 1 },
      q = { x: jump.x + 40, y: jump.y + 20, id: 2 };
    const start = await snapshot();
    try {
      await touch("touchStart", [p]);
      await page.waitForFunction((z) => window.__controlsTest.snapshot().z < z - 0.25, start.z);
      await touch("touchStart", [p, q]);
      await page.waitForFunction(() => !window.__controlsTest.snapshot().grounded);
      row.airborne = await page.evaluate(() => {
        window.__controlsTest.holdFrame(true);
        return window.__controlsTest.snapshot();
      });
      assert.equal(row.airborne.grounded, false);
      assert.ok(row.airborne.z < start.z);
      await image("jump");
    } finally {
      await touch("touchEnd", []);
      await cdp.detach();
      await page.evaluate(() => window.__controlsTest.holdFrame(false));
    }
    await page.waitForFunction(() => window.__controlsTest.snapshot().grounded);
    for (const [id, x, word] of [
      ["locked", 0, "Need 1 crest"],
      ["meadow", -8, "Enter Meadow Rise"],
    ]) {
      await page.evaluate(
        (x) =>
          window.__controlsTest.pose({ course: "keep", pos: { x, y: 0.58, z: -7.8 }, support: 0 }),
        x,
      );
      await page.locator(".cue-lane").getByText(word, { exact: false }).waitFor();
      await page.evaluate(() => window.__controlsTest.holdFrame(true));
      const layout = await page.evaluate(arrange, { apply: true });
      layout.feet = await page.evaluate((x) => window.__controlsTest.project([x, 0, -7.8]), x);
      const { overFeet, overlap, controlOverlap, clipped, undersized } = measure(layout, []);
      row[id] = { layout, overFeet, overlap, controlOverlap, clipped, undersized };
      console.log(width, id, { overFeet, overlap, controlOverlap, clipped, undersized });
      await image(id);
      await page.evaluate(() => window.__controlsTest.holdFrame(false));
      await button("Enter").tap();
      if (x === 0)
        await page
          .locator("[data-game-announcement]")
          .getByText("Ring Isles needs 1 crest", { exact: true })
          .waitFor({ state: "attached" });
      else await page.waitForFunction(() => window.__controlsTest.snapshot().course === "meadow");
      row[id].course = (await snapshot()).course;
      assert.equal(row[id].course, x === 0 ? "keep" : "meadow");
    }
    assert.deepEqual(errors, []);
    await page.close();
    save(join(out, "touch.json"), report);
  }
  guard();
} finally {
  await browser.close();
}
