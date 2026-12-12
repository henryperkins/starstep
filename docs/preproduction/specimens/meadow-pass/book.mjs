// Build an offline comparison and a six-page PDF from the same checked captures.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const dir = fileURLToPath(new URL(".", import.meta.url));
const out = resolve(process.argv[2]);
const { hashes, outputs, runs } = JSON.parse(readFileSync(join(out, "report.json")));
const { patrol, frames } = runs.find((r) => r.orientation === "portrait");
const onScreen = (key) =>
  frames.find((f) => f.name === "ART-MR-V01-" + key + "-portrait").framing.inside;
// Prevent previous conclusions from following a changed camera or input route.
assert.equal(onScreen("fixture"), false);
assert.equal(onScreen("t275"), true);
assert.equal(onScreen("t305"), true);
assert.equal(onScreen("t335"), true);
assert.equal(onScreen("t365"), false);
assert.ok(patrol.firstReturn > patrol.firstCrop);

for (const [root, files] of [
  [dir, hashes],
  [out, outputs],
]) {
  for (const [file, hash] of Object.entries(files)) {
    assert.equal(
      createHash("sha256")
        .update(readFileSync(resolve(root, file)))
        .digest("hex"),
      hash,
      file,
    );
  }
}
const entry = (pose, view = "desktop", mode = "A") => ["ART-MR-V01", pose, view, mode].join("-");
const trail = (pose, view = "desktop", mode = "A") => ["ART-MR-V08", pose, view, mode].join("-");
const shots = {
  entry: entry("t305"),
  matte: entry("t305", "desktop", "B"),
  hud: entry("t305", "desktop", "A-HUD"),
  fixed: entry("fixture"),
  paint: entry("rim"),
  grass0: "ART-MR-V02-crown-desktop-prior",
  grass: "ART-MR-V02-crown-desktop-A",
  wood0: "ART-MR-V03-deck-desktop-prior",
  wood: "ART-MR-V03-deck-desktop-A",
  stone0: "ART-SK-V04-G1-desktop-prior",
  stone: "ART-SK-V04-G1-desktop-A",
  tileMeadow: "tile-meadow",
  tileTimber: "tile-timber",
  tileLimestone: "tile-limestone",
  fixture: entry("fixture", "portrait"),
  touchdown: entry("t275", "portrait"),
  settled: entry("t335", "portrait"),
  touch: entry("t305", "portrait", "A-HUD"),
  later: entry("t365", "portrait"),
  coinBase: entry("t305", "portrait"),
  post: entry("low-post", "portrait"),
  rim: entry("rim", "portrait"),
  landingHud: trail("contact", "landscape", "A-HUD"),
};
for (const key of ["approach", "launch", "air", "contact", "brake", "miss", "catch"])
  shots[key] = trail(key);

const images = {};
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
});
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 1020 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const [key, name] of Object.entries(shots)) {
    const file = name + ".png";
    assert.ok(outputs[file], file);
    const uri = "data:image/png;base64," + readFileSync(join(out, file)).toString("base64");
    images[key] = await page.evaluate(async (src) => {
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

  const template = readFileSync(join(dir, "review.html.in"), "utf8");
  const html = template.replace("/* payload */ {}", () => JSON.stringify({ images, patrol }));
  await page.setContent(html);
  const decode = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
  await decode();
  assert.equal(await page.locator("section").count(), 6);
  for (const width of [360, 390, 768, 844, 1180, 1360]) {
    await page.setViewportSize({ width, height: 1020 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      "overflow at " + width,
    );
  }
  for (const control of await page.locator("button[data-view]").all()) {
    await control.click();
    await decode();
    assert.equal(await control.getAttribute("aria-pressed"), "true");
    const mode = await control.getAttribute("data-view");
    assert.equal(
      (await page.locator("#lead").getAttribute("src")) ===
        images[mode === "gray" ? "entry" : mode],
      true,
      mode,
    );
  }
  for (const [control, keys] of [
    ["arrival", ["touchdown", "coinBase", "settled"]],
    ["patrol", ["fixture", "touch", "later"]],
  ]) {
    const button = page.locator('[data-strip="' + control + '"]');
    await button.click();
    await decode();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    for (const [i, key] of keys.entries())
      assert.equal(
        (await page.locator(".phones img").nth(i).getAttribute("src")) === images[key],
        true,
        key,
      );
  }
  for (const button of await page.locator("[data-gray]").all()) {
    for (const value of ["true", "false"]) {
      await button.click();
      assert.equal(await button.getAttribute("aria-pressed"), value);
    }
  }
  await page.locator('[data-view="entry"]').click();
  await decode();
  assert.deepEqual(errors, []);
  await page.emulateMedia({ media: "print" });
  const margins = await page.evaluate(() =>
    [...document.querySelectorAll("section")].map((s) => {
      const foot = s.querySelector("footer");
      const content = [...s.children].filter((c) => c !== foot && c.tagName !== "NAV");
      return Math.floor(
        foot.getBoundingClientRect().top -
          Math.max(...content.map((c) => c.getBoundingClientRect().bottom)),
      );
    }),
  );
  console.log("Print clearance", margins);
  assert(margins.every((n) => n >= 8));
  writeFileSync(join(out, "Meadow.html"), html);
  await page.pdf({ path: join(out, "Meadow.pdf"), preferCSSPageSize: true, printBackground: true });
} finally {
  await browser.close();
}
