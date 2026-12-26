// Same opaque, high-quality Chromium resize as textures.mjs, without touching the opening art.
// Run with --create for a new export. By default, check the committed bytes without writing.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { openingFiles, uniqueBytes } from "./review.mjs";

const source = new URL("../../docs/preproduction/skykeep-yard/packed-earth.png", import.meta.url);
const output = new URL("../../src/game/art/assets/packed-earth.webp", import.meta.url);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const url = await page.evaluate(async (png) => {
    const image = new Image();
    image.src = "data:image/png;base64," + png;
    await image.decode();
    if (image.naturalWidth !== image.naturalHeight || image.naturalWidth < 800)
      throw Error("Expected a square painting at least 800 pixels across");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 800;
    const brush = canvas.getContext("2d", { alpha: false });
    brush.imageSmoothingQuality = "high";
    brush.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.52);
  }, readFileSync(source).toString("base64"));
  assert.match(url, /^data:image\/webp;base64,/);
  const bytes = Buffer.from(url.split(",")[1], "base64");
  if (process.argv.includes("--create")) writeFileSync(output, bytes, { flag: "wx" });
  else assert.ok(readFileSync(output).equals(bytes), "The export differs from the study WebP");
  const files = openingFiles();
  assert.ok(files.includes(fileURLToPath(output)), "count the packed earth in the opening");
  const withPainting = uniqueBytes(files);
  assert.ok(withPainting <= 500_000, "Painted yard exceeds the Skykeep opening allowance");
  console.log(
    "Original opening art",
    uniqueBytes(files.filter((file) => file !== fileURLToPath(output))),
    "| including packed earth",
    withPainting,
    "| limit 500000",
  );
  console.log(
    "packed-earth.webp | Chromium",
    browser.version(),
    "| 800 x 800 | bytes",
    bytes.length,
  );
} finally {
  await browser.close();
}
