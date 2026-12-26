#!/usr/bin/env node
/**
 * Samples the dev diagnostics probe, or checks that a production build leaves
 * it inert. Software WebGL in this environment is not a device budget.
 *
 *   node scripts/frame-sample.mjs --url http://127.0.0.1:8080/?diag=1 --out artifacts/game-qa/frame-sample.json
 *   node scripts/frame-sample.mjs --url http://127.0.0.1:8081/?diag=1 --expect production --out artifacts/game-qa/production-probe.json
 */
import { assertGamePage } from "./build-proof.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { checkedUrl } from "./browser-guard.mjs";
import { chromium } from "playwright";

const args = process.argv.slice(2);
function flag(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
}

const url = checkedUrl(flag("--url", "http://127.0.0.1:8080/?diag=1"));
const expect = flag("--expect", "dev");
const out = flag("--out", "");

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const pageErrors = [];
const consoleErrors = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (err) => pageErrors.push(String(err?.message || err)));
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});

await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
await assertGamePage(page);
await page.waitForSelector("canvas", { timeout: 20000 });
await page.waitForFunction(() => window.__controlsTest && typeof window.__controlsTest.snapshot === "function", null, {
  timeout: 20000,
});

if (expect === "dev") {
  const start = page.getByRole("button", { name: "Start" });
  await start.click();
  try {
    await start.waitFor({ state: "hidden", timeout: 3000 });
  } catch {
    await page.keyboard.press("Space");
    await start.waitFor({ state: "hidden", timeout: 5000 });
  }
  await page.waitForTimeout(4500);
}

const sample = await page.evaluate(() => {
  const canvas = document.querySelector("canvas");
  const gl = canvas && (canvas.getContext("webgl2") || canvas.getContext("webgl"));
  let gpu = null;
  if (gl) {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    gpu = ext
      ? {
          vendor: gl.getParameter(ext.UNMASKED_VENDOR_WEBGL),
          renderer: gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        }
      : { vendor: gl.getParameter(gl.VENDOR), renderer: gl.getParameter(gl.RENDERER) };
  }
  const probe = window.__controlsTest ?? null;
  return {
    frames: window.__starstepFrames?.() ?? null,
    render: window.__starstepRender?.() ?? null,
    probeKeys: probe ? Object.keys(probe) : null,
    hasSetKeys: Boolean(probe && "setKeys" in probe),
    hasSetSteer: Boolean(probe && "setSteer" in probe),
    gpu,
    ua: navigator.userAgent,
    dpr: window.devicePixelRatio,
    cores: navigator.hardwareConcurrency ?? null,
    viewport: { w: innerWidth, h: innerHeight },
  };
});

await browser.close();

const report = {
  measuredAt: new Date().toISOString(),
  url,
  expect,
  kind: expect === "production" ? "production-inert-check" : "sandbox-chromium-dev-frame-sample",
  notDevicePerformance: true,
  gddSection11BudgetsRatified: false,
  note:
    expect === "production"
      ? "Production must not expose mutation or the diag frame log, even with ?diag=1."
      : "Raw requestAnimationFrame intervals in seconds, from page load until 240 samples. The simulation still clamps a tick gap at 0.05s; that clamp is not applied here. Sandbox software WebGL is not a phone or desktop GPU budget.",
  pageErrors,
  consoleErrors,
  ...sample,
};

if (out) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify(report, null, 2));

if (pageErrors.length) process.exit(1);
if (expect === "production") {
  if (report.hasSetKeys || report.hasSetSteer || report.frames || report.render) process.exit(1);
  if (!report.probeKeys?.includes("snapshot")) process.exit(1);
} else if (!report.frames || report.frames.n < 8 || !report.render) {
  process.exit(1);
}
