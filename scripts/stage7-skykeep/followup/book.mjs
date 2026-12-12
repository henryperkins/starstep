// Create a portable comparison and check its controls, narrow layout and print pages.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { here, read, launch } from "./common.mjs";
import { evidence } from "./evidence.mjs";
const [input, out] = process.argv.slice(2);
const path = (f) => join(input, f);
const report = evidence(path("finish"), path("hud"), path("touch"));
assert.deepEqual(report, read(path("measurements.json")));
const images = {};
const png = (f) => "data:image/png;base64," + readFileSync(path(f)).toString("base64");
for (const f of Object.keys(report.files)) {
  if (/^(touch|hud)\/.*\.png$/.test(f) && !f.match(/-(failed|journal).png$/))
    images[f.split("/")[1].slice(0, -4)] = png(f);
}
for (const k of ["lit", "brass-map"]) images[k] = png("finish/desktop/" + k + ".png");
mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 980 } });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  for (const p of Object.keys(report.gray)) {
    for (const k of ["pending-first", "saved-first", "saved-brass", "denied-brass"]) {
      images[p + "-" + k] = await page.evaluate(
        async (url) => {
          const frame = new Image();
          frame.src = url;
          await frame.decode();
          const c = document.createElement("canvas");
          c.width = Math.round(frame.height * 0.28);
          c.height = Math.round(frame.height * 0.148);
          c.getContext("2d").drawImage(frame, -Math.round((frame.width - c.width) / 2), 0);
          return c.toDataURL();
        },
        png("finish/" + p + "/" + k + ".png"),
      );
    }
  }
  const payload = JSON.stringify({ images, report }).replaceAll("<", "\\u003c");
  const html = readFileSync(join(here, "return.html"), "utf8").replace(
    "__PAYLOAD__",
    () => payload,
  );
  const base = "https://courtyard.test/";
  await page.route("**/*", (r) =>
    r.request().url() === base ? r.fulfill({ contentType: "text/html", body: html }) : r.abort(),
  );
  await page.goto(base);
  const ready = () =>
    page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));
  await ready();
  await page.screenshot({ path: path("viewer.png") });
  await page.emulateMedia({ media: "print" });
  const spaces = await page.locator("section").evaluateAll((pages) =>
    pages.map((s) => {
      const foot = s.querySelector("footer");
      return Math.round(
        foot.getBoundingClientRect().top -
          foot.previousElementSibling.getBoundingClientRect().bottom,
      );
    }),
  );
  console.log("Space before footer", spaces);
  await page
    .locator("section")
    .first()
    .screenshot({ path: path("Return.png") });
  await page.pdf({ path: path("Return.pdf"), printBackground: true, preferCSSPageSize: true });
  await page.emulateMedia({ media: "screen" });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    if (width === 390) await page.screenshot({ path: path("viewer-mobile.png") });
    for (const id of ["history", "version", "size", "profile", "checkWidth"]) {
      const count = await page.locator("#" + id + " option").count();
      for (let i = 0; i < count; i++) {
        await page.locator("#" + id).selectOption({ index: i });
        await ready();
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          id + " overflow",
        );
      }
    }
    for (const id of ["mono", "gray"]) {
      await page.locator("#" + id).check();
      assert.ok(
        await page
          .locator(id === "mono" ? ".phones" : "#wall img")
          .first()
          .evaluate((el) => getComputedStyle(el).filter === "grayscale(1)"),
      );
      await page.locator("#" + id).uncheck();
    }
  }
  assert.deepEqual(errors, []);
  assert.equal(spaces.length, 4);
  assert.ok(
    spaces.every((n) => n >= 12),
    "Footer spacing",
  );
  writeFileSync(join(out, "Return.html"), html);
  for (const n of ["Return.png", "Return.pdf", "measurements.json"])
    copyFileSync(path(n), join(out, n));
  console.log("Offline report checked");
} finally {
  await browser.close();
}
