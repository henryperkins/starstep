// Walks Pip into the Courtyard crest on a stepped clock and captures the
// celebration beats. Reference copy of the capture used for this record. It
// is not part of the test suites.
//
// Serve the integrated entry from a separate checkout, for example
//   node scripts/with-app-env.mjs vite dev --mode starstep-m3 --host 127.0.0.1 --port 8474 --strictPort
// then run
//   node capture.mjs http://127.0.0.1:8474 <out-dir> <tag> [query] [desktop|landscape|portrait] [pending] [return] [reduced]
// The query is appended to ?diag, for example "&p5=salute" or "&view=before".
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [origin, out, tag, query = "", view = "desktop", ...flags] = process.argv.slice(2);
const sizes = {
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  landscape: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  portrait: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const reduced = flags.includes("reduced"), pending = flags.includes("pending");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ ...sizes[view], reducedMotion: reduced ? "reduce" : "no-preference" });
if (pending) {
  // Keep the earned crest's write pending, as a full or denied store would.
  await context.addInitScript(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, raw) {
      if (this === localStorage && /^starstep-save-v/.test(key)) throw new DOMException("capture denial", "QuotaExceededError");
      return write.call(this, key, raw);
    };
  });
}
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const errors = [];
page.on("pageerror", e => errors.push(String(e.message || e)));
page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
await page.clock.install();
await page.goto(`${origin}/?diag${query}`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__controlsTest?.snapshot, null, { timeout: 90000 });
await page.getByRole("button", { name: "Start", exact: true }).click({ timeout: 90000 });
const snap = () => page.evaluate(() => {
  const s = window.__controlsTest.snapshot();
  return { mode: s.mode, x: s.x, y: s.y, z: s.z, grounded: s.grounded, pose: document.querySelector("canvas")?.dataset.pipPose };
});
await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "play" && window.__controlsTest.snapshot().grounded, null, { timeout: 90000 });
await page.waitForTimeout(2500);
// Under load the page clock can pass a near target before the call lands.
for (let attempt = 0; ; attempt++) {
  const now = await page.evaluate(() => Date.now());
  try { await page.clock.pauseAt(now + 400 + attempt * 600); break; }
  catch (error) { if (attempt === 6) throw error; }
}
const FRAME = 16;
let frames = 0;
const step = async (n = 1) => { for (let i = 0; i < n; i++) { await page.clock.runFor(FRAME); frames++; } };
const until = async (test, limit) => {
  for (let i = 0; i < limit; i++) { await step(); if (test(await snap())) return true; }
  throw new Error("condition not reached: " + JSON.stringify(await snap()));
};
await page.keyboard.down("w");
await until(s => s.z < 14.95, 240);
await page.keyboard.up("w");
await page.keyboard.down("a");
await until(s => s.mode === "crest", 600);
await page.keyboard.up("a");
const touched = frames;
const record = [];
const shot = async (beat) => {
  await page.waitForTimeout(250); // let the card's DOM settle in real time
  const s = await snap();
  record.push({ beat, frame: frames - touched, seconds: +((frames - touched) * FRAME / 1000).toFixed(3), ...s });
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${out}/${tag}-${view}-${beat}.png`, Buffer.from(data, "base64"));
};
await shot("touch");
await step(7); await shot("catch");
await step(9); await shot("caught");
await step(31); await shot("hold");
await step(80); await shot("held");
const card = page.getByRole("dialog").filter({ hasText: "Courtyard" });
record.push({ card: (await card.textContent().catch(() => null))?.replace(/\s+/g, " ").slice(0, 160) });
if (flags.includes("return")) {
  // Return asks first while the write is pending. Pip keeps the crest up.
  await card.getByRole("button", { name: "Return to Skykeep" }).click();
  const warning = page.getByRole("dialog").filter({ hasText: "Progress not saved" });
  await warning.waitFor({ timeout: 20000 });
  await step(30); await shot("confirm");
  record.push({ warning: (await warning.textContent())?.replace(/\s+/g, " ").slice(0, 160) });
  await warning.getByRole("button", { name: "Stay" }).click();
  await card.waitFor({ timeout: 20000 });
  await step(30); await shot("stayed");
}
await card.getByRole("button", { name: "Continue exploring" }).click();
await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "play", null, { timeout: 20000 }).catch(() => {});
await step(1); await shot("continue");
await step(20); await shot("continued");
writeFileSync(`${out}/${tag}-${view}.json`, JSON.stringify({ origin, query, view, flags, record, errors }, null, 2));
console.log(tag, view, "ok", errors.length ? "errors: " + errors.slice(0, 3).join(" | ") : "no console errors");
await browser.close();
