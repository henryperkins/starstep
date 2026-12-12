// Make the matched orbit usable even in browsers without a WebGL context.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const dir = resolve(process.argv[2]);
const { triangles, bytes, outputs } = JSON.parse(readFileSync(join(dir, "report.json")));
const images = {};
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 860 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const [file, hash] of Object.entries(outputs)) {
    const data = readFileSync(join(dir, file));
    assert.equal(createHash("sha256").update(data).digest("hex"), hash, file);
    if (!file.startsWith("ART-")) continue;
    const key = file.replace(/^ART-(PIP-(V01|scale|expression)|MR-V01)-/, "").slice(0, -4);
    const uri = "data:image/png;base64," + data.toString("base64");
    images[key] = file.includes("scale-")
      ? uri
      : await page.evaluate(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          canvas.getContext("2d").drawImage(image, 0, 0);
          return canvas.toDataURL("image/jpeg", 0.93);
        }, uri);
  }
  const template = readFileSync(new URL("review.html.in", import.meta.url), "utf8");
  const html = template.replace("/* data */ {}", () =>
    JSON.stringify({ images, triangles, bytes }),
  );
  const decode = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
  await page.setContent(html);
  await decode();
  assert.equal(await page.locator("section").count(), 3);
  for (const width of [390, 768, 1080, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      "overflow " + width,
    );
  }
  const slider = page.locator("input");
  await slider.focus();
  await slider.press("Home");
  for (let i = 0; i < 24; i++) {
    if (i) await slider.press("ArrowRight");
    await decode();
    assert.equal(await page.locator("output").textContent(), String(i * 15).padStart(3, "0") + "°");
  }
  for (const angle of [0, 90, 180, 45]) {
    const button = page.locator('button[data-angle="' + angle + '"]');
    await button.click();
    await decode();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
  }
  assert.deepEqual(errors, []);
  writeFileSync(join(dir, "Pip.html"), html);
  await page.locator(".pair").screenshot({ path: join(dir, "Pip-comparison.png") });
  await page.emulateMedia({ media: "print" });
  const margins = await page.evaluate(() =>
    [...document.querySelectorAll("section")].map((s) => {
      const foot = s.querySelector("footer");
      return Math.round(
        foot.getBoundingClientRect().top -
          foot.previousElementSibling.getBoundingClientRect().bottom,
      );
    }),
  );
  console.log("Print clearance", margins);
  assert(margins.every((n) => n >= 8));
  await page.pdf({ path: join(dir, "Pip.pdf"), preferCSSPageSize: true, printBackground: true });
} finally {
  await browser.close();
}
