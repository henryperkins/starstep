// Assemble the raw study and selected expression/scale references into a
// self-contained review copy. The original captures remain lossless.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { chromium } from "playwright";

const dir = resolve(process.argv[2]);
const local = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const { outputs, head } = JSON.parse(readFileSync(join(dir, "report.json")));
const { colors } = JSON.parse(local("../../pip-v0.3/data/pip-palette.json"));
const pictures = {};
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  for (const [filename, hash] of Object.entries(outputs)) {
    const bytes = readFileSync(join(dir, filename));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), hash, filename);
    const src = "data:image/png;base64," + bytes.toString("base64");
    const key = filename.slice(0, -4);
    if (key.startsWith("ART-PIP-V01") || key.startsWith("tile-")) pictures[key] = src;
    else if (!/wall|V02-air|portrait-B|landscape-B|landing-B|brake-B/.test(key)) {
      pictures[key] = await page.evaluate(async (source) => {
        const img = new Image();
        img.src = source;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        c.getContext("2d").drawImage(img, 0, 0);
        return c.toDataURL("image/jpeg", 0.92);
      }, src);
    }
  }
  const references = ["neutral", "focused", "hurt", "celebrate"].map(
    (e) => "expression-" + e + "-A",
  );
  for (const size of [48, 72, 96])
    for (const bg of ["bright", "dark"]) references.push("readability-" + size + "-" + bg + "-A");
  for (const key of references) {
    const bytes = readFileSync(new URL("../art-02/evidence/" + key + ".png", import.meta.url));
    pictures[key] = "data:image/png;base64," + bytes.toString("base64");
  }
  const html = join(dir, "Starstep.html");
  writeFileSync(
    html,
    local("review.html.in").replace("/* payload */ {}", () =>
      JSON.stringify({ pictures, colors, head }),
    ),
  );
  await page.setContent(readFileSync(html, "utf8"));
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  assert.deepEqual(errors, []);
  assert.equal(await page.locator("section").count(), 8);
  for (const width of [390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction((w) => innerWidth === w, width);
    const overlap = await page.evaluate(() => {
      const errors = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) errors.push("overflow");
      document.querySelectorAll("section").forEach((s, i) => {
        const foot = s.querySelector("footer").getBoundingClientRect();
        for (const item of s.querySelectorAll("p,nav,figcaption")) {
          if (item.getBoundingClientRect().bottom > foot.top)
            errors.push([i + 1, item.textContent.slice(0, 24)]);
        }
      });
      return errors;
    });
    assert.deepEqual(overlap, [], JSON.stringify({ width, overlap }));
  }
  await page.pdf({
    path: join(dir, "Starstep.pdf"),
    preferCSSPageSize: true,
    printBackground: true,
  });
  await page.locator("#angle").press("ArrowRight");
  assert.equal(await page.locator("output").textContent(), "060°");
  await page.locator("#spin").evaluate((i) => i.decode());
  for (const figure of await page.locator("[data-frame]").all()) {
    const buttons = figure.locator("button");
    assert.equal(await buttons.count(), 4);
    for (const b of await buttons.all()) {
      await b.click();
      await figure.locator("img").evaluate((i) => i.decode());
      assert.equal(await b.getAttribute("aria-pressed"), "true");
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
