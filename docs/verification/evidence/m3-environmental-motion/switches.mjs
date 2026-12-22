// Turn the wind off and on, and reduced motion on, with the game's own menu
// buttons in a finished M3 bundle. Counts every pixel that differs over two
// seconds in the sky and on the ivy of the far wall. Birds share that sky, so
// their switch goes off first.
//   node switches.mjs <address> <out.json> [simple]
// With "simple" it first turns Distant scenery off, which leaves the simple
// sky that Performance draws.
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [origin, out, simple] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 640, height: 400 } }), lens = await browser.newPage();
const press = async name => {
  const button = page.locator(`[data-pause-action="${name}"]:enabled`);
  await button.waitFor({ timeout: 60000 });
  await button.evaluate(b => b.click());
};
const playing = () => page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "play", null, { timeout: 60000 });
await page.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
await press("start");
await playing();

async function choose(...path) {
  await page.keyboard.press("Escape");
  for (const name of path) await press(name);
  for (let i = 0; i < 6 && await page.evaluate(() => window.__controlsTest.snapshot().mode !== "play"); i++) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(120);
  }
  await playing();
  await page.waitForTimeout(700);
}
async function changed() {
  const clip = { x: 185, y: 0, width: 280, height: 80 }, shots = [];
  for (let i = 0; i < 2; i++) {
    if (i) await page.waitForTimeout(2000);
    shots.push((await page.screenshot({ clip })).toString("base64"));
  }
  return lens.evaluate(async shots => {
    const [p, q] = await Promise.all(shots.map(async s => {
      const image = await createImageBitmap(await (await fetch("data:image/png;base64," + s)).blob());
      const c = new OffscreenCanvas(image.width, image.height).getContext("2d");
      c.drawImage(image, 0, 0);
      return c.getImageData(0, 0, image.width, image.height).data;
    }));
    let n = 0;
    for (let i = 0; i < p.length; i += 4) if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) n++;
    return n;
  }, shots);
}

const scenery = ["settings", "graphics", "scenery"], result = {};
await choose(...scenery, "scene-wildlife");
if (simple) await choose(...scenery, "scene-horizon");
result["wind on"] = await changed();
await choose(...scenery, "scene-wind");
result["wind off"] = await changed();
await choose(...scenery, "scene-wind");
result["wind on again"] = await changed();
await choose("settings", "reduce-motion");
result["reduced motion"] = await changed();
await browser.close();
writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
console.log(simple ?? "painted", "sky", JSON.stringify(result));
