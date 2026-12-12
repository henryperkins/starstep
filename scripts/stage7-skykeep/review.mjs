// Assemble an offline viewer with original PNGs, then check it before printing.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { verify } from "./verify.mjs";
import { makeMap } from "./map.mjs";

const [art, geom, out, qa] = process.argv.slice(2);
assert.ok(art && geom && out && qa, "Expected ART, GEOM, output and screenshot directories");
const proof = verify(art, geom);
const manifest = JSON.parse(readFileSync(join(art, "manifest.json")));
const frames = {};
for (const f of Object.keys(manifest.files)) {
  if (f.endsWith(".png") && !f.endsWith("-gray.png"))
    frames[f] = "data:image/png;base64," + readFileSync(join(art, f)).toString("base64");
}
// Sample native gray PNGs, avoiding interpolation from the enlarged review cards.
// One quarter of the 8-bit range is a descriptive cutoff, never an acceptance rule.
async function measure({ urls, seal }) {
  const [x, y] = seal.center,
    radius = 0.66 * seal.pixelWidth;
  const left = Math.floor(x - radius),
    top = Math.floor(y - radius),
    size = Math.ceil(2 * radius) + 1;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const rows = [];
  for (const url of urls) {
    const image = new Image();
    image.src = url;
    await image.decode();
    ctx.drawImage(image, -left, -top);
    const rgba = ctx.getImageData(0, 0, size, size).data;
    const row = [];
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        if (Math.abs(i + left + 0.5 - x) < radius && Math.abs(j + top + 0.5 - y) < radius)
          row.push(rgba[(j * size + i) * 4]);
      }
    rows.push(row);
  }
  function count(a, b) {
    return a.filter((v, i) => Math.abs(v - b[i]) >= 64).length;
  }
  const [stone, pending, saved] = rows;
  return {
    samplePixels: stone.length,
    stoneToPending: count(stone, pending),
    pendingToSaved: count(pending, saved),
  };
}
async function compareGray(page) {
  const result = {};
  for (const [name, { worlds }] of Object.entries(manifest.profiles)) {
    const seal = worlds.empty.seals.find((s) => s.id === "keep-courtyard");
    result[name] = {};
    for (const version of ["signed", "study"]) {
      const urls = ["empty", "pending", "saved"].map((key) => {
        const file = worlds[key].images[version].replace(".png", "-gray.png");
        return "data:image/png;base64," + readFileSync(join(art, name, file)).toString("base64");
      });
      result[name][version] = await page.evaluate(measure, { urls, seal });
    }
  }
  return result;
}
mkdirSync(out, { recursive: true });
mkdirSync(qa, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({ viewport: { width: 1320, height: 920 } });
  const changes = await compareGray(page);
  console.log("Courtyard gray comparisons", changes);
  const contents = JSON.stringify({ map: makeMap(), manifest, proof, frames, changes }).replaceAll(
    "<",
    "\\u003c",
  );
  const html = readFileSync(new URL("./review.html", import.meta.url), "utf8").replace(
    "__SKYKEEP__",
    () => contents,
  );
  const errors = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
    console.error(error.message);
  });
  await page.route("**/*", (r) =>
    r.request().url() === "https://skykeep.test/"
      ? r.fulfill({ body: html, contentType: "text/html" })
      : r.abort(),
  );
  await page.goto("https://skykeep.test/");
  await page.waitForSelector('body[data-ready="true"]');
  const screenshot = (name) => page.screenshot({ path: join(qa, name + ".png") });
  await screenshot("review");
  await page.emulateMedia({ media: "print" });
  const spacings = await page
    .locator(".sheet")
    .evaluateAll((els) =>
      els.map((el) =>
        Math.round(
          el.querySelector(".folio").getBoundingClientRect().top -
            el.querySelector(".body").getBoundingClientRect().bottom,
        ),
      ),
    );
  console.log("Page clearance above footer in px", spacings);
  await page
    .locator(".sheet")
    .first()
    .screenshot({ path: join(qa, "Skykeep.png") });
  await page.pdf({ path: join(qa, "Skykeep.pdf"), printBackground: true, preferCSSPageSize: true });
  await page.emulateMedia({ media: "screen" });
  for (const size of ["Desktop", "Portrait", "Landscape"]) {
    await page.getByRole("button", { name: size, exact: true }).click();
    for (const state of ["Nothing earned", "Earned, unsaved", "Save confirmed", "Save denied"]) {
      await page.getByRole("button", { name: new RegExp("^" + state) }).click();
      const modes = await page
        .locator("#mode option")
        .evaluateAll((opts) => opts.map((o) => o.value));
      assert.equal(
        modes.length,
        { "Nothing earned": 4, "Earned, unsaved": 6, "Save confirmed": 4, "Save denied": 8 }[state],
      );
      for (const mode of modes) {
        await page.locator("#mode").selectOption(mode);
        const width = await page.locator("#frame").evaluate(async (img) => {
          await img.decode();
          return img.naturalWidth;
        });
        assert.equal(width, { Desktop: 1920, Portrait: 390, Landscape: 844 }[size]);
      }
    }
  }
  await page.getByRole("button", { name: "Portrait", exact: true }).click();
  await page.locator("#mode").selectOption("hud");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await screenshot("mobile-review");
  await page.locator("#gray").check();
  assert.equal(
    await page.locator("#frame").evaluate((el) => getComputedStyle(el).filter),
    "grayscale(1)",
  );
  await page.locator("#query").fill("prop.keep.beacon");
  assert.ok((await page.locator("#results details").count()) > 0);
  await page.locator("#query").fill("");
  await page.getByRole("button", { name: "Skykeep", exact: true }).click();
  assert.equal(await page.locator("#results details").count(), 8);
  await page.locator("#query").fill("Restore the facade");
  assert.equal(await page.locator("#results details").count(), 1);
  await page.locator("summary").click();
  await screenshot("map-review");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  assert.equal(spacings.length, 8);
  assert.ok(
    spacings.every((x) => x >= 10),
    "Page overlapped footer",
  );
  for (const f of ["Skykeep.png", "Skykeep.pdf"]) copyFileSync(join(qa, f), join(out, f));
  writeFileSync(join(out, "Skykeep.html"), html);
  writeFileSync(join(out, "gray-comparison.json"), JSON.stringify(changes, null, 2) + "\n");
  console.log("Checked 66 frame selections, filters, viewport fit, grayscale, PDF and overview");
} finally {
  await browser.close();
}
