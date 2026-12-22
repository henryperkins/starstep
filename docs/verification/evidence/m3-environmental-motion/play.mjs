// Open a finished bundle on a desktop and a phone screen, start playing, and
// report anything the console complains about.
//   node play.mjs <address> <label> <out.json>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const [origin, label, out] = process.argv.slice(2);
const shots = "/workspace/screenshots/environmental-motion";
mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const screens = [{ name: "desktop", width: 1280, height: 800 }, { name: "phone", width: 390, height: 844 }];
const views = await Promise.all(screens.map(async ({ name, width, height }) => {
  const page = await browser.newPage({ viewport: { width, height } }), errors = [];
  page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
  page.on("pageerror", e => errors.push(String(e?.message ?? e)));
  await page.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  const start = page.locator('[data-pause-action="start"]:enabled');
  await start.waitFor({ timeout: 90000 });
  await page.screenshot({ path: join(shots, `${label}-${name}-title.png`) });
  await start.evaluate(button => button.click());
  await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "play", null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: join(shots, `${label}-${name}-play.png`) });
  const { pipModel, skykeep } = await page.locator("canvas").first().evaluate(c => ({ ...c.dataset }));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  return { name, width, height, pipModel, skykeep, overflow, errors };
}));
await browser.close();
writeFileSync(out, JSON.stringify({ label, views }, null, 1) + "\n");
console.log(label, JSON.stringify(views));
