// Matched material study in a disposable browser. Placement cannot prove a route.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { assertLoaded, contract } from "../build-proof.mjs";
import { git, serve } from "../integrated-build.mjs";
import { projectRoot } from "../with-app-env.mjs";
import { browserOptions } from "./review.mjs";

const root = projectRoot();
const sha = git(root, "rev-parse", "HEAD");
const expected = contract(root);
mkdirSync(join(root, "screenshots"), { recursive: true });
const out = mkdtempSync(join(root, "screenshots", "yard-"));
console.log(out);
const frames = {};
const errors = [];
const views = [
  { name: "arch", pos: { x: 34.8, y: 0.58, z: 12.8 }, camYaw: 0.49, camPitch: 0.265 },
  { name: "lawn", pos: { x: 27, y: 0.58, z: 16 }, camYaw: 0.38, camPitch: 0.38 },
];
// Three counts every uploaded texture, even after it goes off screen.
// Show the same people and their props before comparing the two angles.
const warmup = [
  [-10.6, 5.6],
  [5.8, 12.4],
  [12, 0.8],
];
const records = {
  sha,
  dirty: !!git(root, "status", "--porcelain"),
  expected,
  views,
  warmup,
  frames,
  errors,
};

async function capture(browser, origin, variant, screen, width, height) {
  const touch = screen !== "desktop";
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: "reduce",
  });
  let downloads = 0;
  page.on("request", (request) => {
    // Vite serves inline imports as JS modules in development.
    if (request.resourceType() !== "script" && /\/packed-earth[^/]*\.webp$/.test(new URL(request.url()).pathname))
      downloads++;
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("requestfailed", (r) => errors.push(r.url()));
  page.on("console", (m) => {
    if (m.type() === "error" || /fallback courtyard|yard painting unavailable/i.test(m.text()))
      errors.push(m.text().slice(0, 200));
  });
  try {
    // Observe the real scene without wrapping the renderer or shipping a new probe.
    await page.addInitScript(() => {
      const scenes = [];
      window.__THREE_DEVTOOLS__ = new EventTarget();
      window.__THREE_DEVTOOLS__.addEventListener("observe", ({ detail }) => {
        if (detail.isScene) scenes.push(detail);
      });
      window.court = () => scenes.find((s) => s.getObjectByName("terrain-sand"));
      window.yardMap = () => window.court()?.getObjectByName("terrain-sand").material.map;
    });
    const suffix = variant === "painted" ? "" : "&yard=" + variant;
    await page.goto(origin + "/?diag=1" + suffix, { waitUntil: "domcontentloaded" });
    const art = page.locator('canvas[data-skykeep="illustrated"][data-pip-model="production"]');
    await art.waitFor({ timeout: 90000 });
    assertLoaded(await art.evaluate((node) => ({ ...node.dataset })), expected);
    await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "title");
    const start = page.getByRole("button", { name: "Start", exact: true });
    if (touch) await start.tap();
    else await start.click();
    await page.waitForFunction(
      (name) => {
        const state = window.__controlsTest.snapshot();
        return state.mode === "play" && state.grounded && window.yardMap()?.name === name;
      },
      variant === "today" ? "" : "yard-" + variant,
    );
    await page.waitForFunction(() =>
      ["Pell", "Desk", "Quince", "Handsel", "Bag"].every((name) =>
        window.court().getObjectByName(name),
      ),
    );
    await page.evaluate(async (stops) => {
      await document.fonts.ready;
      for (let i = 0; i < 16; i++) await new Promise(requestAnimationFrame);
      window.__controlsTest.holdFrame(true);
      for (const [x, z] of stops) {
        window.__controlsTest.pose({
          course: "keep",
          support: 0,
          pos: { x, y: 0.58, z },
          camYaw: 0,
          camPitch: 0.2,
        });
      }
    }, warmup);

    for (const { name, ...pose } of views) {
      const key = [screen, name, variant].join("-");
      const frame = await page.evaluate(
        (setup) => {
          const s = window.__controlsTest.pose(setup);
          const map = window.yardMap();
          return {
            tick: s.tick,
            support: s.support,
            found: s.found,
            preset: window.__starstepQA.graphics().effective,
            fits: document.documentElement.scrollWidth === innerWidth,
            counts: window.__starstepRender(),
            texture: [map.name, map.image.width, map.image.height],
          };
        },
        { course: "keep", support: 21, ...pose },
      );
      frames[key] = { ...frame, downloads };
      assert.equal(frame.support, 21);
      assert.deepEqual(frame.found, []);
      assert.ok(frame.fits);
      assert.equal(downloads, 0, "no separate image request");
      assert.deepEqual(frame.texture.slice(1), [512, 512]);
      const base = frames[[screen, name, "today"].join("-")];
      assert.equal(frame.preset, base.preset);
      for (const field of ["calls", "triangles", "textures"])
        assert.equal(frame.counts[field], base.counts[field], key + " " + field);
      await page.screenshot({ path: join(out, key + ".png") });
      console.log(key, frame.counts.calls, frame.counts.triangles, frame.counts.textures);
    }
    if (!touch) {
      const url = await page.evaluate(() => window.yardMap().image.toDataURL());
      writeFileSync(
        join(out, "tile-" + variant + ".png"),
        Buffer.from(url.split(",")[1], "base64"),
      );
    }
  } finally {
    await page.evaluate(() => window.__controlsTest?.holdFrame?.(false)).catch(() => {});
    await page.close();
  }
}

const server = await serve({ checkout: root, sha }, "dev", out);
try {
  const browser = await chromium.launch(browserOptions);
  try {
    records.chromium = browser.version();
    for (const size of [
      ["desktop", 1280, 800],
      ["wide", 844, 390],
      ["tall", 390, 844],
    ]) {
      for (const variant of ["today", "code", "painted"])
        await capture(browser, server.origin, variant, ...size);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
} finally {
  writeFileSync(join(out, "frames.json"), JSON.stringify(records, null, 2) + "\n");
  await server.stop();
}
