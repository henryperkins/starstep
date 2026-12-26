// Walk the verified preview with real key events. Only read the production
// controls probe, preserving normal input, camera, rewards and gate checks.
import { chromium, webkit } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { assertLoaded, verifyPreview } from "../build-proof.mjs";
import { isolated, serve } from "../integrated-build.mjs";
import assert from "node:assert/strict";
import { browserOptions, walkToMeadowGate } from "./review.mjs";
const candidate = isolated(".");
const proof = verifyPreview(candidate.checkout);
const dir = resolve(candidate.checkout, "screenshots", "skykeep-" + Date.now());
mkdirSync(join(dir, "screenshots"), { recursive: true });
const browser = process.argv.includes("--webkit")
  ? await webkit.launch()
  : await chromium.launch(browserOptions);
const errors = [];
const server = await serve(candidate, "integrated", dir);
const file = server.origin + "/";
const art = "canvas[data-skykeep=illustrated][data-pip-model=production]";
async function open(options) {
  const page = await browser.newPage(options);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("fallback courtyard"))
      errors.push(m.text().slice(0, 200));
  });
  await page.goto(file, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(art);
  assertLoaded(await page.locator(art).evaluate(node => ({ ...node.dataset })), proof);
  assert.equal(await page.evaluate(() => typeof window.__controlsTest.pose), "undefined");
  return page;
}
const shot = (page, name) =>
  page.screenshot({ path: join(dir, "screenshots", "journey-" + name + ".png") });
async function checkTouchView(page, name) {
  const { pad, actions } = await page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return {
      pad: document.querySelector(".touch-stick").getBoundingClientRect().toJSON(),
      actions: document.querySelector(".touch-actions").getBoundingClientRect().toJSON(),
    };
  });
  assert(pad.width >= 158 && pad.height >= 158, "Small directional pad in " + name);
  assert(pad.x >= 0 && pad.right < actions.left, "Crowded controls in " + name);
  assert(actions.right <= page.viewportSize().width, "Clipped controls in " + name);

  // A stalled WebKit layer can still have a live drawing buffer and working HUD.
  // Sample the composited scene between the controls, away from the HUD.
  const png = await shot(page, name);
  const colors = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = "data:image/png;base64," + base64;
    await image.decode();
    const sample = document.createElement("canvas");
    sample.width = sample.height = 32;
    const ctx = sample.getContext("2d");
    const { naturalWidth: w, naturalHeight: h } = image;
    ctx.drawImage(image, w * 0.33, h * 0.26, w * 0.34, h * 0.42, 0, 0, 32, 32);
    const pixels = ctx.getImageData(0, 0, 32, 32).data;
    const palette = new Set();
    for (let i = 0; i < pixels.length; i += 4) {
      palette.add((pixels[i] >> 4) * 256 + (pixels[i + 1] >> 4) * 16 + (pixels[i + 2] >> 4));
    }
    return palette.size;
  }, png.toString("base64"));
  assert(colors > 25, "Missing playfield in " + name);
}
async function grounded(page) {
  await page.waitForFunction(
    () => window.__controlsTest.snapshot().mode === "play" && window.__controlsTest.getPos().g,
  );
  await page.waitForSelector(art);
}
const button = (page, name) => page.getByRole("button", { name, exact: true });
let page;
try {
  page = await open({ viewport: { width: 1280, height: 800 } });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await grounded(page);
  await shot(page, "arrival");
  const { turn, gate } = await walkToMeadowGate(page);
  console.log("West turn", turn);
  console.log("Meadow gate", gate);
  await shot(page, "gate");
  await page.keyboard.down("g");
  await page.waitForFunction(() => window.__controlsTest.snapshot().course === "meadow");
  await page.keyboard.up("g");
  await page.waitForFunction(() => window.__controlsTest.getPos().g);
  await shot(page, "meadow");
  assert.equal(await page.locator("canvas[data-skykeep]").count(), 0);
  await page.keyboard.press("Escape");
  await button(page, "Return to Skykeep").click();
  await page.waitForFunction(
    () =>
      window.__controlsTest.snapshot().course === "keep" ||
      Array.from(document.querySelectorAll("button")).some((b) => b.textContent.trim() === "Stay"),
  );
  if (await button(page, "Stay").isVisible()) await button(page, "Return to Skykeep").click();
  await grounded(page);
  await shot(page, "return");
  // Collect the west courtyard crest. Let the game itself write the save,
  // then reload the page in this browser context and inspect the wall.
  await page.keyboard.down("w");
  await page.waitForFunction(() => window.__controlsTest.getPos().z < 14.95);
  await page.keyboard.up("w");
  await page.keyboard.down("a");
  await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "crest", undefined, {
    timeout: 7500,
  });
  await page.keyboard.up("a");
  await button(page, "Return to Skykeep").click();
  await grounded(page);
  await shot(page, "earned");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(art);
  await button(page, "Continue").click();
  await grounded(page);
  assert.deepEqual(await page.evaluate(() => window.__controlsTest.snapshot().durableFound), [
    "keep-courtyard",
  ]);
  await shot(page, "reloaded");
  await page.close();
  page = await open({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  await button(page, "Start").tap();
  await grounded(page);
  const location = page.locator('[data-keep-hud] [data-keep-part="location"]');
  assert((await location.boundingBox()).width <= 90.1);
  const jump = page.locator('[data-action="jump"]');
  assert((await jump.boundingBox()).width >= 70);
  assert.deepEqual(await page.locator(".touch-actions button").evaluateAll((buttons) =>
    buttons.map((button) => button.getAttribute("aria-label"))), ["Dive", "Jump"]);
  await checkTouchView(page, "portrait");
  await jump.tap();
  await page.waitForFunction(() => !window.__controlsTest.snapshot().grounded);
  await grounded(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () =>
      innerWidth > innerHeight &&
      getComputedStyle(document.querySelector("[data-keep-hud]")).display !== "grid",
  );
  await checkTouchView(page, "landscape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => innerHeight > innerWidth);
  await grounded(page);
  await checkTouchView(page, "portrait-return");
  assert.deepEqual(errors, []);
  console.log("PASS. Integrated gate, return, saved crest through reload, touch jump and rotation.");
} catch (error) {
  console.error(errors);
  if (page && !page.isClosed()) await shot(page, "failure");
  throw error;
} finally {
  await browser.close();
  await server.stop();
}
