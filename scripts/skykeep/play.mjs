// Walk the exported game with real key events. Only read the production
// controls probe, preserving normal input, camera, rewards and gate checks.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const dir = resolve(import.meta.dirname, "../../artifacts/game-qa/skykeep");
mkdirSync(join(dir, "screenshots"), { recursive: true });
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (m) => {
  if (m.type() === "error" || m.text().includes("fallback courtyard"))
    errors.push(m.text().slice(0, 200));
});
const shot = (name) =>
  page.screenshot({ path: join(dir, "screenshots", "journey-" + name + ".png") });
const pos = () => page.evaluate(() => window.__controlsTest.getPos());
try {
  await page.goto(pathToFileURL(join(dir, "STARSTEP-Skykeep.html")).href, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector("canvas[data-skykeep=illustrated][data-pip-model=craft]");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForFunction(
    () => window.__controlsTest.snapshot().mode === "play" && window.__controlsTest.getPos().g,
  );
  await page.waitForSelector("canvas[data-skykeep=illustrated]");
  await shot("arrival");
  await page.keyboard.down("a");
  await page.keyboard.down("w");
  await page.waitForFunction(() => window.__controlsTest.getPos().x < -7.25);
  await page.keyboard.up("a");
  console.log("West turn", await pos());
  await page.waitForFunction(() => window.__controlsTest.getPos().z < -7.67);
  await page.keyboard.up("w");
  await page.waitForFunction(() => window.__controlsTest.getSpeed() < 0.01);
  const gate = await pos();
  console.log("Meadow gate", gate);
  await shot("gate");
  assert(Math.hypot(gate.x + 8, gate.z + 9.2) < 1.85);
  await page.keyboard.down("g");
  await page.waitForFunction(() => window.__controlsTest.snapshot().course === "meadow");
  await page.keyboard.up("g");
  await page.waitForFunction(() => window.__controlsTest.getPos().g);
  await shot("meadow");
  assert.equal(await page.locator("canvas[data-skykeep]").count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS. Meadow entered from portable Skykeep.");
} catch (error) {
  console.error(errors, await pos().catch(() => null));
  await shot("failure");
  throw error;
} finally {
  await browser.close();
}
