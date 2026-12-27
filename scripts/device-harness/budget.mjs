#!/usr/bin/env node
// Production cold-load and transfer measurements for a STARSTEP candidate (GDD §11 budget inputs).
//
//   npm run budget:measure -- --candidate <clean checkout> [--runs 7] [--chrome <chrome.exe>]
//     [--expect-renderer <regex>] [--out <dir>]
//
// Builds the candidate in an isolated checkout and serves it through the same
// compressing proxy as the device harness (loopback only, recorder not injected). Each run launches a
// fresh installed Chrome with the hardware GPU and an empty profile, loads the game, presses Start
// as soon as the title is interactive, and reads timings from recorder.js added as an init script.
// Profiles: desktop over loopback, desktop at 10 Mbps / 100 ms, and an emulated midrange-mobile proxy
// (Pixel 7 viewport, touch and user agent, 10 Mbps / 100 ms, 4x CPU slowdown) on this desktop GPU.
// The proxy is not phone evidence. Writes budget-summary.json to
// artifacts/game-qa/<sha>-budget-<timestamp>/.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { arch, cpus, release, totalmem, version as osVersion } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { chromium, devices } from "playwright";
import { measurementHero } from "../stage7-assets/hero-profile.mjs";
import { buildIntegrated, isolated, integratedEnvironment } from "../integrated-build.mjs";
import { assertLoaded, contract } from "../build-proof.mjs";
import { artLimits } from "../art-contract.mjs";
import { observeLocalResponse, settledOpening, startupTransferBudget } from "./transfer-budget.mjs";
import {
  buildInventory, recorderSource, repoRoot, serveCandidate,
} from "./server.mjs";

const { values: args } = parseArgs({
  options: {
    candidate: { type: "string" },
    profile: { type: "string", default: "integrated" },
    "no-build": { type: "boolean", default: false },
    runs: { type: "string", default: "7" },
    chrome: { type: "string", default: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" },
    "expect-renderer": { type: "string" },
    out: { type: "string" },
    port: { type: "string", default: "8096" },
    "preview-port": { type: "string", default: "8093" },
  },
});
assert.ok(args.candidate, "Pass --candidate <clean checkout of the candidate commit>.");
const runs = Number(args.runs);
assert.ok(Number.isInteger(runs) && runs > 0, "--runs must be a positive integer");
const expectRenderer = args["expect-renderer"] ? new RegExp(args["expect-renderer"], "i") : null;
const SOFTWARE_RENDERER = /SwiftShader|llvmpipe|softpipe|Basic Render/i;
assert.equal(args.profile, "integrated", "Only --profile integrated is supported");
const candidate = isolated(args.candidate);
const expected = contract(candidate.checkout);
const stamp = new Date().toISOString().replaceAll(":", "-");
const out = resolve(args.out ?? join(repoRoot, "artifacts", "game-qa", `${candidate.sha}-budget-${stamp}`));
mkdirSync(out, { recursive: true });

const hero = measurementHero(candidate.checkout, result =>
  writeFileSync(join(out, "technical-pip.json"), JSON.stringify(result, null, 2) + "\n"));
assert.equal(hero.sha256, expected.hero.sha256);
const NETWORK = { offline: false, latency: 100, downloadThroughput: 10e6 / 8, uploadThroughput: 10e6 / 8 };
const desktop = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const { defaultBrowserType: _ignored, ...pixel7 } = devices["Pixel 7"];
const profiles = [
  { name: "desktop-loopback", context: desktop, network: null, cpu: 1, tap: false },
  { name: "desktop-10mbps-100ms", context: desktop, network: NETWORK, cpu: 1, tap: false },
  { name: "mobile-proxy-10mbps-100ms-cpu4x", context: pixel7, network: NETWORK, cpu: 4, tap: true },
];

function stats(values) {
  const list = values.filter((v) => v != null).sort((a, b) => a - b);
  if (!list.length) return null;
  const at = (q) => list[Math.max(0, Math.ceil(list.length * q) - 1)];
  return { n: list.length, min: list[0], p50: at(0.5), p75: at(0.75), p95: at(0.95), p99: at(0.99), max: list.at(-1) };
}

// Each trial owns a fresh browser. The proxy also observes terrain workers.
const local = [];
async function measure(profile, index, url) {
  local.length = 0;
  const browser = await chromium.launch({
    executablePath: args.chrome, headless: true, args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"],
  });
  try {
    const context = await browser.newContext(profile.context);
    await context.addInitScript({ content: "window.__starstepHarnessConfig = { upload: false };\n" + recorderSource() });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    const requests = new Map();
    cdp.on("Network.requestWillBeSent", (event) => {
      const { host, pathname, protocol } = new URL(event.request.url);
      if (/^https?:$/.test(protocol) && host !== new URL(url).host) {
        requests.set(event.requestId, { host, path: pathname, thirdParty: true });
      }
    });
    cdp.on("Network.responseReceived", (event) => {
      const headers = Object.fromEntries(Object.entries(event.response.headers).map(([k, v]) => [k.toLowerCase(), v]));
      const { host, pathname, protocol } = new URL(event.response.url);
      if (!/^https?:$/.test(protocol)) return;
      requests.set(event.requestId, {
        host, path: pathname, status: event.response.status, encoding: headers["content-encoding"] ?? "identity",
        thirdParty: host !== new URL(url).host,
      });
    });
    cdp.on("Network.loadingFinished", (event) => {
      const entry = requests.get(event.requestId);
      if (entry) entry.wireBytes = event.encodedDataLength;
    });
    if (profile.network) await cdp.send("Network.emulateNetworkConditions", profile.network);
    if (profile.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
    await page.goto(url, { waitUntil: "commit", timeout: 120000 });
    await page.waitForFunction(() => window.__starstepHarness?.payload().cold.titleAt != null, undefined, { timeout: 120000, polling: 50 });
    const start = page.getByRole("button", { name: "Start", exact: true });
    if (profile.tap) await start.tap();
    else await start.click();
    await page.waitForFunction(() => window.__starstepHarness?.payload().cold.playAt != null, undefined, { timeout: 120000, polling: 50 });
    const record = await page.evaluate(() => window.__starstepHarness.payload());
    const wire = structuredClone([...requests.values()]);
    let identity;
    {
      // Retain the original first-play boundary. Also require the actual
      // illustrated assets to become ready, capturing any deferred traffic.
      const canvas = page.locator('canvas[data-pip-model="production"][data-skykeep="illustrated"]');
      await canvas.waitFor({ timeout: 30000 });
      identity = await canvas.evaluate(node => ({ ...node.dataset, observedMs: performance.now() }));
      assertLoaded(identity, expected);
      const campaign = JSON.parse(identity.campaign);
      assert.equal(campaign.campaign, "m3-16");
      assert.equal(campaign.stage, "integrated");
      assert.equal(campaign.treatment, "illustrated");
      assert.equal(campaign.includedIds.length, 16);
      assert.equal(identity.pipDigest, hero.sha256);
      const actors = [...requests.values()].filter(r => r.path === hero.url);
      assert.equal(actors.length, 1, "A cold launch must fetch just one production Pip");
      assert.equal(actors[0].status, 200);
      assert.ok(actors[0].wireBytes > 0 && actors[0].wireBytes <= artLimits.pip, "Pip transfer budget");
      assert.ok(![...requests.values()].some(r => r.path.includes("pip-craft")), "Comparison-only payload on cold launch");
    }
    const atArtReady = structuredClone([...requests.values()]);
    const opening = await settledOpening(local, requests);
    assert.ok([...requests.values()].every(r => r.status < 400), "Failed startup request");
    if (index === 0) await page.screenshot({ path: join(out, profile.name + "-playable.png") });
    const cold = record.cold;
    const startToPlayable = cold.playAt - (cold.startClickAt ?? cold.firstInputAt);
    const renderer = record.meta.gpu?.renderer ?? null;
    assert.ok(renderer && !SOFTWARE_RENDERER.test(renderer), "expected a hardware renderer, got " + renderer);
    if (expectRenderer) assert.match(renderer, expectRenderer, "unexpected renderer");
    assert.deepEqual(errors, [], "browser errors");
    return {
      run: index + 1, browser: browser.version(), renderer, viewport: [record.meta.screen, record.meta.dpr],
      titleMs: cold.titleAt, startToPlayableMs: startToPlayable, firstPlayableMs: cold.titleAt + startToPlayable,
      automationDelayMs: (cold.startClickAt ?? cold.firstInputAt) - cold.titleAt,
      navigation: cold.navigation, resourcesAtTitle: cold.resourcesAtTitle, resourcesAtPlay: cold.resourcesAtPlay,
      wireBytes: wire.reduce((sum, r) => sum + (r.wireBytes ?? 0), 0),
      thirdPartyWireBytes: wire.filter((r) => r.thirdParty).reduce((sum, r) => sum + (r.wireBytes ?? 0), 0),
      requests: wire, identity,
      atArtReady, wireBytesAtArtReady: atArtReady.reduce((sum, r) => sum + (r.wireBytes ?? 0), 0),
      opening,
    };
  } finally {
    await browser.close();
  }
}

const report = {
  profile: args.profile, hero,
  candidate: candidate.sha, checkout: candidate.checkout, startedAt: new Date().toISOString(),
  scope: "Automated production cold-load and transfer measurement on this desktop. The mobile profile is emulation on a desktop GPU, not phone evidence.",
  environment: {
    hardware: [cpus()[0]?.model.trim(), (totalmem() / 2 ** 30).toFixed(1) + " GiB RAM"].join(", "),
    gpu: spawnSync("nvidia-smi", ["--query-gpu=name,driver_version", "--format=csv,noheader"], { encoding: "utf8", windowsHide: true }).stdout?.trim() || null,
    os: [osVersion(), release(), arch()].join(" "), node: process.version, chrome: args.chrome,
    server: "vite preview of the gate-environment production build on loopback, behind a proxy that serves brotli (quality 11 for assets, 5 for HTML) like a static host; Grok extensions and auth off; no database URL.",
    network: { ...NETWORK, note: "Chrome DevTools emulation: 100 ms added latency per request, 10 Mbps each way. The game's web fonts come from Google Fonts over the live internet, so those requests also see real network conditions." },
    timing: "titleMs: navigation start to the first frame in title mode with a visible, enabled Start button after the game script ran. startToPlayableMs: Start click to the first grounded play frame. firstPlayableMs = titleMs + startToPlayableMs, excluding the automation's reaction time.",
  },
  profiles: {},
};
const write = () => writeFileSync(join(out, "budget-summary.json"), JSON.stringify(report, null, 2) + "\n");
let served;
try {
  console.log((args["no-build"] ? "Checking verified output for " : "Building ") + candidate.sha + " ...");
  const logPath = join(out, "build.log");
  const options = { compression: true };
  const inventory = args["no-build"] ? buildInventory(candidate.checkout, options) : buildIntegrated(candidate, logPath, options);
  report.buildDigest = inventory.digest;
  served = await serveCandidate({
    qaEnv: integratedEnvironment(candidate),
    candidate, out, host: "127.0.0.1", port: Number(args.port), previewPort: Number(args["preview-port"]), inject: false,
    log: (line) => console.log(line),
    observeResponse: (path, response) => observeLocalResponse(local, path, response),
  });
  // Warm the preview server's render path and the OS file cache for Chrome; the warm-up run is discarded.
  for (let i = 0; i < 3; i++) await (await fetch(served.url + "/")).text();
  await measure(profiles[0], -1, served.url + "/");
  report.warmup = "Three server-side renders and one desktop-loopback browser run before measurement, discarded.";
  for (const profile of profiles) {
    const results = [];
    for (let i = 0; i < runs; i++) {
      const result = await measure(profile, i, served.url + "/");
      results.push(result);
      writeFileSync(join(out, profile.name + "-" + (i + 1) + ".json"), JSON.stringify(result, null, 2));
      console.log(JSON.stringify({ profile: profile.name, run: i + 1, titleMs: Math.round(result.titleMs),
        firstPlayableMs: Math.round(result.firstPlayableMs), wireBytes: result.wireBytes }));
    }
    const startup = stats(results.map(r => r.opening.bytes));
    report.profiles[profile.name] = {
      emulation: { context: { ...profile.context, userAgent: profile.context.userAgent ?? "default" }, network: profile.network, cpuSlowdown: profile.cpu, input: profile.tap ? "tap" : "click" },
      titleMs: stats(results.map((r) => r.titleMs)),
      startToPlayableMs: stats(results.map((r) => r.startToPlayableMs)),
      firstPlayableMs: stats(results.map((r) => r.firstPlayableMs)),
      wireBytesAtPlayable: stats(results.map((r) => r.wireBytes)),
      thirdPartyWireBytesAtPlayable: stats(results.map((r) => r.thirdPartyWireBytes)),
      artObservedMs: stats(results.map(r => r.identity.observedMs)),
      wireBytesAtArtReady: stats(results.map(r => r.wireBytesAtArtReady)),
      startup, startupBudget: startupTransferBudget(startup.max),
      runs: results,
    };
    write();
  }
  const fetched = new Set(Object.values(report.profiles).flatMap((p) => p.runs.flatMap((r) => r.requests.map((q) => q.path))));
  const game = inventory.files.filter((f) => f.game);
  report.inventory = {
    files: inventory.files,
    gameTotals: ["bytes", "gzip", "brotli"].reduce((totals, key) => ({ ...totals, [key]: game.reduce((sum, f) => sum + f[key], 0) }), {}),
    gameFilesFetchedBeforePlayable: game.filter((f) => fetched.has(f.path)).map((f) => f.path),
    gameFilesNotFetchedBeforePlayable: game.filter((f) => !fetched.has(f.path)).map((f) => ({ path: f.path, brotli: f.brotli })),
  };
  assert.ok(candidate.clean(), "The candidate checkout changed during measurement.");
  report.status = "pass";
} catch (error) {
  report.status = "failed";
  report.failure = error.stack;
  process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString();
  write();
  await served?.stop();
  console.log("Evidence: " + out);
}
