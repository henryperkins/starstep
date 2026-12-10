import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createWriteStream, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { runM1BrowserChecks } from "./alpha-m1-checks.mjs";
import {
  assertPortFree,
  candidateMatches,
  QA_ID_PATH,
  qaPort,
  qaServerCommand,
  stopProcessTree,
} from "./qa-port.mjs";

const mode = process.argv.includes("--production") ? "production" : "dev";
const dir = process.env.STARSTEP_QA_DIR || "artifacts/game-qa";
mkdirSync(dir, { recursive: true });
// The live preview owns 8080. A QA run must bind its own port and must not
// treat another process that already answers there as this candidate.
const port = Number(process.env.STARSTEP_QA_PORT || qaPort(mode));
const origin = `http://127.0.0.1:${port}`;
const candidateId = randomBytes(16).toString("hex");
await assertPortFree(port);
const launch = qaServerCommand(mode, port);
const server = spawn(launch.command, launch.args, {
  stdio: ["ignore", "pipe", "pipe"],
  detached: process.platform !== "win32",
  env: { ...process.env, STARSTEP_QA_ID: candidateId },
});
const log = createWriteStream(dir + "/" + mode + "-server.log");
server.stdout.pipe(log, { end: false });
server.stderr.pipe(log, { end: false });
let browser;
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
  browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const viewports = [
    { name: "desktop", width: 1280, height: 800, touch: false },
    { name: "portrait", width: 390, height: 844, touch: true },
    { name: "landscape", width: 844, height: 390, touch: true },
  ];
  if (process.argv.includes("--m1-only")) {
    assert.equal(mode, "dev", "M1 lifecycle fixture requires the dev server");
    await runM1BrowserChecks({ browser, origin, dir });
  }
  for (const { name, width, height, touch } of process.argv.includes("--m1-only") ? [] : viewports) {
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
        assert.equal(await page.evaluate(() => "setKeys" in window.__controlsTest || "setSteer" in window.__controlsTest || "__starstepFrames" in window || "__starstepQA" in window), false);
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
      if (mode === "dev") {
        const { recording, trace } = await page.evaluate(() => ({
          recording: window.__starstepQA.finishRecording(),
          trace: window.__starstepQA.stopTrace(),
        }));
        assert.equal(recording.invalidReason, null);
        assert.ok(recording.events.some((e) => e.kind === "command" && e.command === "start"));
        assert.ok(trace.frames.length > 0 && trace.resources.length > 0);
        const file = dir + "/dev-" + name + "-replay-v2.json";
        writeFileSync(file, JSON.stringify(recording) + "\n");
        writeFileSync(dir + "/dev-" + name + "-session.json", JSON.stringify(trace) + "\n");
        const verified = spawnSync(process.execPath, [
          "--experimental-strip-types", "--import", "./scripts/game-test-register.mjs",
          "scripts/replay-tool.mjs", "check", file,
        ], { encoding: "utf8", timeout: 90000 });
        writeFileSync(dir + "/dev-" + name + "-replay-check.log", verified.stdout + verified.stderr);
        assert.equal(verified.status, 0, "live recording failed offline verification: " + verified.stdout + verified.stderr);
      }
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
  await browser?.close();
  await stopProcessTree(server);
  log.end();
}
