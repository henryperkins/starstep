// Supply local assets through isolated Playwright responses. Never resolve any external URL.
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";

const [root, game, out, standalone] = process.argv.slice(2).map((x) => resolve(x));
const { chromium } = createRequire(join(game, "package.json"))("playwright");
const browser = await chromium.launch({
  executablePath: process.env.STARSTEP_CHROMIUM || undefined,
});
const origin = "http://localhost/";
const manifest = JSON.parse(readFileSync(join(root, "manifest.json")));
mkdirSync(out, { recursive: true });
async function review(inline) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const errors = [],
    edition = inline ? "portable" : "native";
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  const accessed = new Set();
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = req.url();
    const s = url.slice(origin.length);
    if (url === origin + "Review.html")
      return route.fulfill({ path: inline ? standalone : join(root, "Review.html") });
    if (
      !inline &&
      url.startsWith(origin) &&
      (s === "Motion.mp4" || (s.startsWith("frames/") && Object.hasOwn(manifest.outputs, s)))
    ) {
      accessed.add(s);
      return route.fulfill({ path: join(root, s) });
    }
    errors.push("Unexpected request " + url.slice(0, 70));
    return route.abort();
  });
  await page.goto(origin + "Review.html");
  assert.deepEqual(errors, []);
  const click = (s) => page.locator(s).click();
  const wait = async () => {
    await page.evaluate(async () => {
      await Promise.all([
        document.fonts.ready,
        ...Array.from(document.images)
          .filter((i) => !i.hidden)
          .map((i) => i.decode()),
      ]);
      const b = document.documentElement;
      if (b.scrollWidth > b.clientWidth)
        throw Error("Horizontal overflow " + b.scrollWidth + " > " + b.clientWidth);
    });
    assert.deepEqual(errors, []);
  };
  const snap = async (name) => {
    await wait();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(out, edition + "-" + name + ".png"), fullPage: true });
  };
  await snap("01");
  await click("#marks");
  await click("#wipe");
  await click('[data-variant="held"]');
  await page.locator("#position").press("ArrowRight");
  assert.equal(await page.inputValue("#position"), "51");
  await snap("02");
  await click("#jump");
  await click("#jump");
  assert.equal(await page.inputValue("#moments"), "summit-672");
  assert.equal(await page.locator("#slider").isVisible(), false);
  await click('[data-section="timber"]');
  await click('[data-profile="portrait"]');
  await page.selectOption("#moments", "miss-613");
  await snap("03");
  await click("#wipe");
  await click("#marks");
  await click("#gray");
  await click("#hud");
  await click('[data-variant="graybox"]');
  await click("#prev");
  assert.equal(await page.inputValue("#moments"), "miss-612");
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.inputValue("#moments"), "miss-613");
  await click("#gray");
  await click("#hud");
  await click('[data-section="coins"]');
  await click("#wipe");
  await snap("04");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("05");
  await click('[data-profile="landscape"]');
  await click('[data-section="hedge"]');
  await click("#marks");
  await click("details:first-child summary");
  for (const width of [320, 390, 730, 844, 930, 1100, 1280, 1920]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 844 });
    await wait();
    if ([320, 844, 930].includes(width)) await snap(String(width));
  }
  await click("#watch");
  const video = page.locator("video");
  const media = await video.evaluate(async (el) => {
    const err = new Promise((_, reject) => {
      el.onerror = () => reject(new Error("Video error " + el.error.message));
    });
    await Promise.race([err, el.play()]);
    el.currentTime = 35.2;
    await Promise.race([err, new Promise((r) => (el.onseeked = r))]);
    el.pause();
    return [el.videoWidth, el.videoHeight, Math.round(el.duration)];
  });
  assert.deepEqual(media, [1920, 1080, 42]);
  await click("#close");
  console.log(edition, "film and responsive checks passed");
  const files = await page.evaluate(async () => {
    const $ = (s) => document.querySelector(s),
      many = (s) => Array.from(document.querySelectorAll(s));
    const saved = [];
    if ($("#wipe").checked) $("#wipe").click();
    for (const profile of many("[data-profile]")) {
      profile.click();
      for (const section of many("[data-section]")) {
        section.click();
        for (const o of many("#moments option")) {
          const moments = $("#moments");
          moments.value = o.value;
          moments.dispatchEvent(new Event("change"));
          if (!$("#observation").textContent || $("#observation").textContent === "undefined")
            throw Error("Missing note " + o.value);
          for (const variant of many("[data-variant]")) {
            variant.click();
            for (const hud of [true, false]) {
              if ($("#hud").checked !== hud) $("#hud").click();
              const img = $("#front");
              await img.decode();
              const size = profile.title
                .split(" × ")
                .map(Number)
                .map((n) =>
                  hud || profile.dataset.profile === "desktop" ? n : Math.floor(n * 1.35),
                );
              if ($("#resolution").textContent !== size.join(" × "))
                throw Error("Resolution caption differs");
              if (img.naturalWidth !== size[0] || img.naturalHeight !== size[1])
                throw Error(
                  "Wrong image size for " +
                    $("#record dd:nth-of-type(2)").textContent +
                    " " +
                    img.naturalWidth +
                    "×" +
                    img.naturalHeight +
                    " expected " +
                    size +
                    " saved " +
                    saved.length,
                );
              const path = $("#record dd:nth-of-type(2)").textContent;
              if (
                !path.includes("-" + profile.dataset.profile + "-") ||
                !path.includes("-" + o.value.replace("-", "-t") + "-" + variant.dataset.variant) ||
                hud !== path.endsWith("-HUD.png")
              )
                throw Error("Frame mismatch " + path);
              saved.push(path);
            }
          }
        }
      }
    }
    return saved;
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(
    files.sort(),
    Object.keys(manifest.outputs)
      .filter((s) => s.startsWith("frames/"))
      .sort(),
  );
  if (inline) assert.equal(accessed.size, 0);
  console.log(edition, files.length, "images decoded", errors.length, "errors");
  await page.close();
}
try {
  await review(false);
  if (standalone) await review(true);
} finally {
  await browser.close();
}
