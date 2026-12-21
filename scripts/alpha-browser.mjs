import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createWriteStream, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "playwright";
import { runM1BrowserChecks } from "./alpha-m1-checks.mjs";
import { verifyRecordedBrowserSession } from "./replay-browser-evidence.mjs";
import { exitStatusFromChild } from "./with-app-env.mjs";
import {
  assertPortFree,
  candidateMatches,
  findQaPort,
  QA_ID_PATH,
  qaPort,
  qaServerCommand,
  stopProcessTree,
} from "./qa-port.mjs";

const mode = process.argv.includes("--production") ? "production" : "dev";
const m2Camera = process.argv.includes("--m2-camera");
const journeys = process.argv.includes("--m2-journeys");
const studies = process.argv.includes("--m2-studies");
const m2Ui = process.argv.includes("--m2-ui") || journeys || studies;
assert.ok([journeys, studies, process.argv.includes("--m2-ui")].filter(Boolean).length <= 1,
  "Run journeys and studies separately from the complete UI checks");
const m1Only = process.argv.includes("--m1-only");
const accelerated = process.argv.includes("--accelerated");
if (accelerated) assert.ok(!m2Camera && (m1Only || m2Ui), "Use --accelerated with M1 or M2 UI checks");
const dir = process.env.STARSTEP_QA_DIR || (m2Camera
  ? `artifacts/game-qa/m2-camera-${execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim()}`
  : m2Ui ? `artifacts/game-qa/m2-${journeys ? "journeys" : studies ? "studies" : "ui"}-${mode}-${Date.now()}` : "artifacts/game-qa");
mkdirSync(dirname(dir), { recursive: true });
mkdirSync(dir, { recursive: !m2Ui });
// The live preview owns 8080. A QA run must bind its own port and must not
// treat another process that already answers there as this candidate.
const port = Number(process.env.STARSTEP_QA_PORT || (m2Camera ? await findQaPort() : qaPort(mode)));
const origin = `http://127.0.0.1:${port}`;
const candidateId = randomBytes(16).toString("hex");
await assertPortFree(port);
const launch = qaServerCommand(mode, port);
const server = spawn(launch.command, launch.args, {
  stdio: ["ignore", "pipe", "pipe"],
  detached: process.platform !== "win32",
  env: { ...process.env, STARSTEP_GAME_ENTRY: "m2", STARSTEP_QA_ID: candidateId, VITE_STARSTEP_REVISION: process.env.STARSTEP_QA_SHA || "" },
});
const log = createWriteStream(dir + "/" + mode + "-server.log");
server.stdout.pipe(log, { end: false });
server.stderr.pipe(log, { end: false });
let browser;
let closing;
async function shutdown() {
  try {
    await browser?.close();
  } finally {
    await stopProcessTree(server);
    log.end();
  }
}
// The server owns a separate process group. A cancelled parent must still
// release its port, even if the browser has not finished launching.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.once(signal, async () => {
    try {
      await (closing ??= shutdown());
    } finally {
      process.exit(exitStatusFromChild(null, signal));
    }
  });
}
try {
  let ready = false;
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw new Error("dev server exited " + server.exitCode);
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(2000) });
      if (response.ok) {
        if (server.exitCode !== null) throw new Error("dev server exited " + server.exitCode);
        ready = true;
        break;
      }
    } catch { /* Dev server may still be compiling. */ }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  assert.ok(ready, "dev server must become reachable");
  const identity = await fetch(origin + QA_ID_PATH, { signal: AbortSignal.timeout(5000) });
  const body = await identity.text();
  assert.equal(identity.status, 200, "candidate identity route missing");
  assert.ok(candidateMatches(body, candidateId), "served build is not this QA candidate");
  console.log(JSON.stringify({
    candidate: true,
    mode,
    port,
    sha: process.env.STARSTEP_QA_SHA || null,
    identity: QA_ID_PATH,
  }));
  // Keep the standard software run reproducible. This separate optional
  // pass uses the Skykeep review flags and verifies the reported renderer.
  browser = await chromium.launch(accelerated ? {
    channel: "chromium",
    args: ["--enable-gpu", ...(process.platform === "win32" ? ["--use-gl=angle", "--use-angle=d3d11"] : [])],
  } : { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const viewports = [
    { name: "desktop", width: 1280, height: 800, touch: false },
    { name: "portrait", width: 390, height: 844, touch: true },
    { name: "landscape", width: 844, height: 390, touch: true },
  ];
  if (m1Only) {
    assert.equal(mode, "dev", "M1 lifecycle fixture requires the dev server");
    const report = await runM1BrowserChecks({ browser, origin, dir });
    if (accelerated) assert.equal(report.softwareWebGL, false, "Hardware WebGL was not confirmed on every M1 case");
  }
  if (m2Camera) {
    assert.equal(mode, "dev", "M2 sightline fixture requires the dev server");
    const { m2CameraCheck, m2CameraHudCheck, m2CrestBrowserCheck } = await import("./m2-camera-check.mjs");
    await m2CameraCheck({ browser, origin, dir });
    await m2CrestBrowserCheck({ browser, origin, dir });
    await m2CameraHudCheck({ browser, origin, dir });
  }
  if (m2Ui) {
    const { runM2UiChecks } = await import("./m2-ui-check.mjs");
    await runM2UiChecks({ browser, origin, dir, mode, journeys, studies, accelerated });
  }
  for (const { name, width, height, touch } of m1Only || m2Camera || m2Ui ? [] : viewports) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    try {
      await page.goto(origin + "/?diag=1&record=1", { waitUntil: "domcontentloaded", timeout: 90000 });
      await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "title", undefined, { timeout: 90000 });
      assert.equal(await page.locator("canvas").count(), 1);
      if (mode === "production") {
        assert.equal(await page.evaluate(() => ["setKeys", "setSteer", "pose", "project"].some((name) => name in window.__controlsTest) || "__starstepFrames" in window || "__starstepQA" in window), false);
      }
      if (mode === "dev") {
        assert.ok(await page.evaluate(() => window.__starstepQA?.status().recording !== null && Boolean(window.__starstepQA)));
        await page.evaluate(() => window.__starstepQA.startTrace(true));
      }
      await page.screenshot({ path: dir + "/" + mode + "-" + name + "-title.png", timeout: 90000 });
      await page.getByRole("button", { name: "Start", exact: true }).click({ timeout: 90000 });
      await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "play", undefined, { timeout: 90000 });
      if (!touch) {
        const z = await page.evaluate(() => window.__controlsTest.snapshot().z);
        await page.keyboard.down("w");
        try {
          await page.waitForFunction((start) => Math.abs(window.__controlsTest.snapshot().z - start) > 0.5, z, { timeout: 90000 });
        } finally {
          await page.keyboard.up("w");
        }
      }
      await page.screenshot({ path: dir + "/" + mode + "-" + name + "-play.png", timeout: 90000 });
      await page.getByRole("button", { name: "Pause", exact: true }).click();
      await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "pause");
      await page.screenshot({ path: dir + "/" + mode + "-" + name + "-pause.png", timeout: 90000 });
      await page.getByRole("button", { name: "Resume", exact: true }).click();
      await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "play");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
      if (mode === "dev") await verifyRecordedBrowserSession(page, dir, "dev-" + name, { explicitStart: true });
      assert.deepEqual(errors, [], name + ": browser errors");
      console.log(JSON.stringify({ mode, viewport: name, passed: true, movement: !touch, softwareWebGL: true }));
    } catch (error) {
      await page.screenshot({ path: dir + "/" + mode + "-" + name + "-failure.png", timeout: 15000 }).catch(() => {});
      throw error;
    } finally {
      await context.close();
    }
  }
} finally {
  await (closing ??= shutdown());
}
