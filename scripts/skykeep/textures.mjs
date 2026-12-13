import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

// Use the project's pinned Chromium WebP encoder. Keep the original paintings
// outside the browser bundle so the export can be retuned without data loss.
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [name, quality] of [
    ["greensward", 0.68],
    ["stonework", 0.75],
  ]) {
    const source = new URL(
      "../../docs/preproduction/skykeep-opening/" + name + ".png",
      import.meta.url,
    );
    const output = new URL("../../src/game/art/assets/" + name + ".webp", import.meta.url);
    const result = await page.evaluate(
      async ({ png, quality, name }) => {
        const image = new Image();
        image.src = "data:image/png;base64," + png;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = name === "stonework" ? 864 : image.naturalWidth;
        canvas.height = canvas.width;
        const context = canvas.getContext("2d", { alpha: false });
        context.imageSmoothingQuality = "high";
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return {
          url: canvas.toDataURL("image/webp", quality),
          width: canvas.width,
          height: canvas.height,
        };
      },
      { png: readFileSync(source).toString("base64"), quality, name },
    );
    if (
      !result.url.startsWith("data:image/webp;base64,") ||
      result.width !== result.height ||
      result.width < 800
    )
      throw Error("Bad texture export");
    const bytes = Buffer.from(result.url.split(",")[1], "base64");
    writeFileSync(output, bytes);
    console.log(name, result.width, result.height, bytes.length);
  }
} finally {
  await browser.close();
}
