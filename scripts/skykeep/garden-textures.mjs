import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

// Re-export only the two original paintings for the school. As with the
// opening, source-resolution PNGs stay outside the runtime module graph.
const check = process.argv.includes("--check");
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const name of ["blue-valley", "post-garden"]) {
    const source = new URL("../../docs/preproduction/skykeep-garden/" + name + ".png", import.meta.url);
    const output = new URL("../../src/game/art/assets/" + name + ".webp", import.meta.url);
    const result = await page.evaluate(async ({ png, plants }) => {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = plants ? 1024 : image.naturalWidth;
      canvas.height = plants ? 1024 : image.naturalHeight;
      const g = canvas.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(image, 0, 0, canvas.width, canvas.height);
      if (plants) {
        // The foliage is cut out in the depth pass. Discard near-transparent
        // noise and keep intermediate coverage at the petals for mipmaps.
        const pixels = g.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 3; i < pixels.data.length; i += 4) {
          const a = pixels.data[i];
          pixels.data[i] = a < 52 ? 0 : a > 174 ? 255 : Math.round(a * 7 / 255) * 255 / 7;
        }
        g.putImageData(pixels, 0, 0);
      }
      return canvas.toDataURL("image/webp", 0.78);
    }, { png: readFileSync(source).toString("base64"), plants: name === "post-garden" });
    assert(result.startsWith("data:image/webp;base64,"));
    const bytes = Buffer.from(result.split(",")[1], "base64");
    if (check) assert(bytes.equals(readFileSync(output)), name + " export differs");
    else writeFileSync(output, bytes);
    console.log(name, bytes.length);
  }
} finally {
  await browser.close();
}
