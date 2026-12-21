#!/usr/bin/env node
// Hardware-backed desktop soak for a STARSTEP candidate (M1 long-session protocol).
//
//   npm run soak:desktop -- --candidate <clean checkout> --cli <agent-browser executable>
//     [--profile m2-study|m2-production] or [--profile ring|ember|crown|integrated --hero study|production --art graybox|illustrated]
//     [--chrome <chrome.exe>] [--expect-renderer <regex>] [--out <dir>] [--rehearsal]
//
// Serves the candidate checkout's own dev server on 127.0.0.1:8092 with a fresh QA identity,
// drives installed Chrome on the hardware GPU through agent-browser 0.45.x (headless, isolated
// profile, page helper from probe.js), and writes evidence to
// artifacts/game-qa/<sha>-desktop-soak-<timestamp>/ in this repository.
//
// A full run lasts at least 30 minutes and 18 tours, with five in-document remounts and
// two warm-up tours per renderer before resource counts are compared. --rehearsal runs four tours
// and one remount to check the setup; it is not soak evidence. On Windows the runner holds a
// keep-awake request (system and display) for its own lifetime only.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { arch, cpus, release, totalmem, version as osVersion } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { assertPortFree, candidateMatches, QA_ID_PATH, stopProcessTree } from "../qa-port.mjs";
import { classifyRenderer } from "../webgl-renderer.mjs";
import { assertCampaign, assertIdentity, assertIntegratedSave, assertTurretView, createResourceCheck, groundedView as checkView, soakBinding } from "./checks.mjs";
import { observePip } from "../stage7-assets/hero-profile.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");
const PORT = 8092; // probe.js only activates on this origin.
const { values: args } = parseArgs({
  options: {
    candidate: { type: "string" },
    profile: { type: "string", default: "m2-study" },
    hero: { type: "string" },
    art: { type: "string" },
    cli: { type: "string", default: process.env.AGENT_BROWSER ?? "agent-browser" },
    chrome: { type: "string", default: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" },
    "expect-renderer": { type: "string" },
    out: { type: "string" },
    rehearsal: { type: "boolean", default: false },
  },
});

assert.ok(args.candidate, "Pass --candidate <clean checkout of the candidate commit>.");
const checkout = resolve(args.candidate);
const git = (...rest) => spawnSync("git", ["-C", checkout, ...rest], { encoding: "utf8", windowsHide: true });
const head = git("rev-parse", "HEAD");
assert.equal(head.status, 0, "Not a Git checkout: " + checkout);
const candidate = head.stdout.trim();
assert.equal(git("status", "--porcelain", "--untracked-files=all").stdout, "", "The candidate checkout must be clean.");
const { hero, section, order, warmup, env: profileEnv, scope } = soakBinding(args, checkout);
const groundedView = record => checkView(record, hero, section);
assert.ok(existsSync(join(checkout, "node_modules", "vite", "package.json")), "Run npm ci in the candidate checkout first.");
const cliVersion = spawnSync(args.cli, ["--version"], { encoding: "utf8", windowsHide: true });
assert.equal(cliVersion.status, 0, "agent-browser is not runnable: " + args.cli + ". Pass --cli <executable path>.");
assert.ok(existsSync(args.chrome), "Chrome not found: " + args.chrome + ". Pass --chrome <path>.");
const expectRenderer = args["expect-renderer"] ? new RegExp(args["expect-renderer"], "i") : null;
const rehearsal = args.rehearsal;
const stamp = new Date().toISOString().replaceAll(":", "-");
const out = resolve(args.out ?? join(repoRoot, "artifacts", "game-qa",
  `${candidate}-desktop-soak-${stamp}${rehearsal ? "-rehearsal" : ""}`));
assert.ok(!existsSync(out), "Output directory already exists: " + out);
mkdirSync(join(out, "screenshots"), { recursive: true });
const init = join(out, "probe.js");
const observe = `if (location.origin === "http://127.0.0.1:${PORT}") (${observePip})(${JSON.stringify(hero)});\n`;
const configure = section ? `if (location.origin === "http://127.0.0.1:${PORT}") window.__soakSection = ${JSON.stringify({ ...section, hero })};\n` : "";
writeFileSync(init, observe + configure + readFileSync(join(here, "probe.js"), "utf8"), { flag: "wx" });

const identity = `${candidate}-desktop-soak-${randomBytes(16).toString("hex")}`;
const session = `starstep-soak-${candidate.slice(0, 7)}-${randomBytes(4).toString("hex")}`;
const url = `http://127.0.0.1:${PORT}`;
const gameUrl = url + "/?diag=1" + (args.profile === "integrated" && args.hero === "study" ? "&p5=before" : "");
const full = !!section?.finish;
const requiredMs = rehearsal ? 0 : 30 * 60 * 1000;
const targetVisits = (rehearsal ? 4 : 18) * order.length;
const remountRounds = Array.from({ length: 5 }, (_, index) => 3 * (index + 1) * order.length - 1);

function optional(command, commandArgs) {
  const result = spawnSync(command, commandArgs, { encoding: "utf8", windowsHide: true });
  return result.status === 0 ? result.stdout.trim() : null;
}

let startTime;
let firstReady;
let initialStorage;
const report = {
  profile: args.profile, hero, section, scope,
  candidate, attempt: basename(out), rehearsal, startedAt: new Date().toISOString(),
  acceptanceScope: scope + ". Automated hardware-backed desktop Chrome dev session. No human input or physical audio listening.",
  environment: {
    browser: null,
    automation: cliVersion.stdout.trim() + ", synthetic DOM keyboard events for the soak path and trusted Start clicks",
    hardware: [cpus()[0]?.model.trim(), (totalmem() / 2 ** 30).toFixed(1) + " GiB RAM",
      optional("nvidia-smi", ["--query-gpu=name,driver_version", "--format=csv,noheader"])].filter(Boolean).join(", "),
    os: [osVersion(), release(), arch()].join(" "),
    node: process.version,
    power: process.platform === "win32" ? optional("powercfg", ["/getactivescheme"]) : null,
    chrome: args.chrome,
    checkout,
    server: `Candidate dev server on 127.0.0.1:${PORT} with a fresh QA identity; Grok extensions and auth off; no database URL.`,
    network: "Loopback without throttling; dev SSR warm from local readiness and initial probe. Browser profile initially cold.",
    profiling: "Cold navigation and first visit traversal Chrome DevTools traces. Separate light requestAnimationFrame sampling with read-only position checks. Brief in-game diagnostic traces at rest inspect the actual camera and counts outside timed traversal. Per-video-frame intervals, not GPU execution time.",
    traversal: full ? "All four gates and five areas. Normal arrival samples follow two warm tours per renderer. Each Crown visit also crosses the three checkpoints and the summit ring with accelerated diagnostic inputs."
      : "Repeated motion and jumps around each course's initial area, with actual hub gate approaches/entries and menu returns. Metrics do not represent every obstacle on each route.",
    resources: "Interrupt and restore every renderer, look up toward the turret, then restart at the same grounded camera. Keep first-contact and settling peaks separate. Compare two submitted views per arrival after two complete tours per renderer.",
    transitionTiming: "Gate interact event or hub menu click to first grounded frame. Cold means the first load of that scene after new Game mount, not a fresh HTTP cache.",
    save: (section ? `Empty-save ${args.profile} inputs earn ${section.identity.includedIds.length} crests through the V2 adapter.`
      : "Verified empty-save M2 campaign earns all eleven crests in the isolated profile.") +
      " Select Free Camera in Settings on every Continue for the world-axis keyboard path. Check progress after recovery, remounts and full reload.",
  },
  transitions: [], remounts: [], interruptions: {}, rendererPreparations: [], audio: {}, failures: [],
};
const hostAt = () => startTime === undefined ? null : performance.now() - startTime;
const evidence = (name, value) => writeFileSync(join(out, name), JSON.stringify(value, null, 2) + "\n");
const checkpoint = () => evidence("desktop-soak-summary.json", report);
function log(event, data = {}) {
  const entry = { event, elapsedMs: hostAt(), at: new Date().toISOString(), ...data };
  appendFileSync(join(out, "events.jsonl"), JSON.stringify(entry) + "\n");
  console.log(JSON.stringify(entry));
  checkpoint();
}
function command(commandArgs, { json = true, input = undefined, timeout = 50000 } = {}) {
  const result = spawnSync(args.cli, ["--session", session, ...(json ? ["--json"] : []), ...commandArgs], {
    input, encoding: "utf8", windowsHide: true, timeout, maxBuffer: 48 * 1024 * 1024,
  });
  if (result.stderr) appendFileSync(join(out, "browser-cli.stderr.log"), result.stderr);
  if (result.error || result.status !== 0) {
    throw Error(commandArgs.join(" ") + ": " + (result.error?.message || result.stdout || result.stderr || result.status));
  }
  if (!json) return result.stdout;
  const data = JSON.parse(result.stdout);
  if (!data.success) throw Error(commandArgs.join(" ") + ": " + data.error);
  return data.data;
}
const page = (expression) => command(["eval", "--stdin"], { input: expression }).result;
function mountedTour(revisit = false) {
  assert.equal(page(`window.__desktopSoak.beginTour(${revisit})`), true);
  command(["wait", "--fn", "window.__desktopSoak.tourReady()", "--timeout", "180000"], { timeout: 190000 });
  return page("window.__desktopSoak.readTour()");
}
const waitForMode = (mode, course, grounded = false) => page(
  "window.__desktopSoak.settled(" + JSON.stringify(mode) + ", " + JSON.stringify(course) + ", " + grounded + ")"
);
function waitForGame() {
  command(["wait", "--fn", "Boolean(window.__desktopSoak?.snapshot())", "--timeout", "35000"]);
}
function startGame() {
  if (section) assertIdentity(page("window.__desktopSoak.readyTitle()"), hero, section);
  const state = page("window.__desktopSoak.snapshot()");
  assert.equal(state.saveWarning, null);
  if (state.durableFound.length) {
    command(["click", "[data-pause-action=settings]"]);
    command(["click", "[data-pause-action=camera-free]"]);
    assert.equal(page("document.querySelector('[data-pause-action=camera-free]')?.getAttribute('aria-pressed')"), "true");
    command(["click", "[data-pause-action=back]"]);
  }
  const label = state.durableFound.length ? "Continue" : "Start";
  command(["find", "role", "button", "click", "--name", label, "--exact"]);
  return waitForMode("play", "keep", true);
}
const screen = (name) => command(["screenshot", join(out, "screenshots", name + ".png")]);
const sceneKey = (record) => record.state.course + "/" + record.state.mode;
const maximums = {};
const transientMaximums = {};
const resourceCheck = createResourceCheck(hero, section);
const observations = {};
const warmedObservations = {};
const warmedSamples = [];
const mountedCourses = new Set(["keep"]);
let rendererGeneration = 0;
const resourceGrowth = [];
report.resources = {
  warmup: `Two full tours (${warmup} entries) per renderer. Only matching warmed pairs establish session and renderer baselines. Record settling peaks separately.`,
  observations, warmedObservations, warmedSamples, baselines: resourceCheck.baselines,
  rendererBaselines: resourceCheck.perRenderer, maximums, transientMaximums, resourceGrowth,
};
const intervals = {};
const tracedIntervals = {};
const distances = {};
let activeSeconds = 0;
let visits = 0;
let traced = false;
const sampledAmbient = new Set();
function updateMaximums(table, key, counts) {
  const current = table[key] ??= {};
  for (const [name, value] of Object.entries(counts)) current[name] = Math.max(current[name] ?? 0, value);
}
function sampleResources(record) {
  assert.equal(classifyRenderer(record.renderer), false,
    "app canvas must use a hardware renderer, got " + record.renderer);
  if (expectRenderer) assert.match(record.renderer, expectRenderer, "unexpected renderer");
  const counts = record.metrics;
  assert.ok(counts?.geometries > 0 && counts?.textures > 0, "resource counters missing");
  if (args.profile === "integrated") assert.ok(Number.isInteger(counts.programs) && counts.programs > 0,
    "integrated soak needs shader program counts");
  const key = sceneKey(record);
  observations[key] = (observations[key] ?? 0) + 1;
  updateMaximums(maximums, key, counts);
  if (record.transientMaximums) updateMaximums(transientMaximums, key, record.transientMaximums);
}
function sampleArrival(transition, warmed) {
  const { ready, repeated } = transition;
  const key = sceneKey(transition);
  sampleResources(transition);
  updateMaximums(transientMaximums, key, transition.metrics);
  for (const sample of [ready, repeated]) {
    assert.equal(sample.state.course, transition.state.course);
    sampleResources(sample);
  }
  assert.ok(repeated.at > ready.at, "expected two distinct submitted frames");
  if (!warmed) {
    assert.deepEqual(groundedView(ready), groundedView(repeated));
    return;
  }
  const comparison = resourceCheck.compare(ready, repeated, rendererGeneration);
  for (const [index, record] of [ready, repeated].entries()) {
    const { view, baseline, generationBaseline, growth } = comparison[index];
    const counts = record.metrics;
    const byScene = warmedObservations[rendererGeneration] ??= {};
    byScene[key] = (byScene[key] ?? 0) + 1;
    warmedSamples.push({
      rendererGeneration, scene: key, atMs: hostAt(), pageMs: record.at, counts, ...view,
    });
    if (growth) {
      const increase = { rendererGeneration, scene: key, elapsedMs: hostAt(), visits, counts, baseline, generationBaseline,
        firstInPair: ready.metrics };
      resourceGrowth.push(increase);
      log("resource-count-increase", increase);
    }
  }
}
function assertSave(expected = initialStorage) {
  const saved = page("window.__desktopSoak.storage()");
  assert.deepEqual(saved, expected);
  if (full) {
    const queue = page("window.__desktopSoak.liveSave()");
    assertIntegratedSave(queue, section);
    assert.deepEqual(queue.persisted, expected);
  }
  const state = page("window.__desktopSoak.snapshot()");
  assert.equal(state.saveWarning, null);
  assert.deepEqual(state.found, expected.stars.slice().sort());
  assert.deepEqual(state.durableFound, expected.stars.slice().sort());
}
function traversal(seconds) {
  const rec = page("window.__desktopSoak.traverse(" + seconds + ")");
  const { course, initial, timestamps } = rec;
  let last = initial;
  const deltas = timestamps.map((time) => {
    const interval = time - last;
    last = time;
    return interval;
  });
  assert.ok(deltas.length > seconds * 8, "Insufficient visible frames in " + course);
  assert.ok(rec.distance > seconds * 0.3, "Player did not traverse " + course);
  const table = traced ? tracedIntervals : intervals;
  (table[course] ??= []).push(...deltas);
  distances[course] = (distances[course] ?? 0) + rec.distance;
  activeSeconds += deltas.reduce((sum, delta) => sum + delta, 0) / 1000;
  appendFileSync(join(out, "traversals.jsonl"), JSON.stringify({ hostElapsedMs: hostAt(), profiled: traced, ...rec }) + "\n");
}
function moveProfiled(course) {
  command(["profiler", "start", "--categories", "devtools.timeline,v8.execute,blink.user_timing"]);
  traced = true;
  try { traversal(3); }
  finally {
    traced = false;
    command(["profiler", "stop", join(out, "traversal-" + course + "-trace.json")]);
  }
  sampledAmbient.add(course);
}
function enter(course, condition, warmed) {
  const transition = page("window.__desktopSoak.gate(" + JSON.stringify(course) + ")");
  transition.condition = condition;
  report.transitions.push({ ...transition, sourceState: transition.from, from: "keep", to: course, rendererGeneration });
  sampleArrival(transition, warmed);
  visits++;
  log("course-entry", { course, condition, visit: visits, ms: transition.elapsedMs });
}
function returnToHub(warmed) {
  const source = page("window.__desktopSoak.snapshot().course");
  const summit = full && source === "crown";
  const transition = summit ? mountedTour(true) : page("window.__desktopSoak.returnHub()");
  if (summit) {
    assert.deepEqual(transition.crown.checkpoints, [1, 2, 3]);
    assert.deepEqual(transition.crown.portals, ["crown"]);
    assert.deepEqual(transition.crown.awards, []);
    assertSave();
  }
  // The accelerated climb is not a measured load time.
  report.transitions.push({ from: source, to: "keep", condition: summit ? "summit-traversal" : "warm", ...transition, rendererGeneration });
  sampleArrival(transition, warmed);
  log("hub-return", { ms: transition.elapsedMs });
}
function restartCourse() {
  page("window.__desktopSoak.restart()");
}
function prepareRenderer() {
  const hub = () => {
    const result = page("window.__desktopSoak.settledResources('keep')");
    sampleResources(result);
    return result;
  };
  restartCourse();
  const before = hub();
  const graphics = page("window.__desktopSoak.contextInterruption()");
  if (rendererGeneration === 0) report.interruptions.graphics = graphics;
  log("graphics-interruption", { rendererGeneration, ...graphics });
  assert.ok(graphics.supported && graphics.pausedUntilResume && graphics.movementAfterResume,
    "every renderer must complete graphics loss, restoration, resume and movement");
  restartCourse();
  const restored = hub();
  // 46 CSS pixels from the grounded lawn. The wider 165-pixel drag also
  // brings in the pennant and would change the texture comparison.
  command(["mouse", "move", "640", "310"]);
  command(["mouse", "down", "left"]);
  try {
    command(["mouse", "move", "640", "356"]);
  } finally {
    command(["mouse", "up", "left"]);
  }
  const look = hub();
  restartCourse();
  const recentered = hub();
  const settings = page("window.__starstepQA.graphics()");
  report.rendererPreparations.push({ rendererGeneration, graphics, settings, before, restored, look, recentered });
  assert.equal(settings.effective, "balanced");
  const home = groundedView(before);
  assert.deepEqual(groundedView(restored), home);
  assert.deepEqual(groundedView(look).spawn, home.spawn);
  assertTurretView(look, report.rendererPreparations[0].look, hero, section);
  assert.deepEqual(groundedView(recentered), home);
  assert.deepEqual(home, groundedView(report.rendererPreparations[0].before));
  assertSave();
  log("renderer-prepared", { rendererGeneration, cameraMode: "free", assets: home.assets,
    spawn: home.spawn, eye: home.camera.eye, turretEye: look.camera.eye,
    textures: [before, restored, look, recentered].map((r) => r.metrics.textures) });
}
function remount() {
  const recovered = page("window.__desktopSoak.remount()");
  assert.equal(recovered.timeOrigin, firstReady.timeOrigin, "expected in-document React unmount/remount");
  assert.deepEqual(recovered.restored.found, initialStorage.stars.slice().sort());
  startGame();
  const next = page("window.__desktopSoak.renderState()");
  sampleResources(next);
  assertSave();
  report.remounts.push({ ...recovered, restoredAfterStart: next });
  log("remount", { number: report.remounts.length });
  prepareRenderer();
}
function audioExercise() {
  const before = page("window.__desktopSoak.audioState()");
  assert.equal(before.contexts.length, 1);
  assert.equal(before.contexts[0].state, "running");
  const mute = page("(async () => {const d = window.__desktopSoak; d.click('Pause'); await d.settled('pause'); d.click('Sound on'); return { saved: await d.savedMute(true), audio: d.audioState() };})()");
  assert.equal(section ? mute.saved.settings.muted : mute.saved.muted, true);
  const muted = page("(async () => {const d = window.__desktopSoak; d.click('Resume'); await d.settled('play'); d.keys('Space'); await d.wait(175); d.keys(); await d.wait(650); return d.audioState();})()");
  assert.equal(muted.starts, mute.audio.starts, "audio sources started while muted");
  const restored = page("(async () => {const d = window.__desktopSoak; d.click('Pause'); await d.settled('pause'); d.click('Sound off'); const saved = await d.savedMute(false); await d.wait(150); d.click('Resume'); await d.settled('play'); return { saved, audio: d.audioState() };})()");
  assert.ok(restored.audio.starts > muted.starts, "unmute did not schedule a UI sound");
  if (section) {
    assert.ok(mute.saved.revision > initialStorage.revision && restored.saved.revision > mute.saved.revision);
    assert.deepEqual(mute.saved, { ...initialStorage, revision: mute.saved.revision, settings: { ...initialStorage.settings, muted: true } });
    initialStorage = { ...initialStorage, revision: restored.saved.revision };
  }
  assert.deepEqual(restored.saved, initialStorage);
  report.audio = { before, mute, muted, restored, physicalListening: "pending" };
  log("audio-controls", { audioContext: before.contexts[0].state, noMutedOscillators: true, resumed: true });
}
function tabExercise() {
  const before = page("window.__desktopSoak.snapshot()");
  command(["keydown", "W"]);
  command(["tab", "new", "about:blank"]);
  command(["tab", "t1"]);
  const after = page("({ visibility: window.__desktopSoak.interruptions, state: window.__desktopSoak.snapshot(), audio: window.__desktopSoak.audioState() })");
  command(["keyup", "W"]);
  if (!after.visibility.some((event) => event.visible === "hidden") || after.state.mode !== "pause") {
    report.interruptions.tab = { status: "inconclusive", before, after, reason: "Headless tab switch did not produce a hidden/paused application state." };
  } else {
    const at = page("window.__desktopSoak.snapshot().tick");
    page("window.__desktopSoak.wait(300).then(() => true)");
    assert.equal(page("window.__desktopSoak.snapshot().tick"), at, "paused tick advanced");
    command(["find", "role", "button", "click", "--name", "Resume", "--exact"]);
    waitForMode("play", "keep", true);
    const afterBraking = page("(async () => {const d = window.__desktopSoak; await d.wait(550); return d.snapshot()})()");
    const stable = page("(async () => {const d = window.__desktopSoak; await d.wait(300); return d.snapshot()})()");
    assert.ok(Math.hypot(stable.vx, stable.vz) < .1 && Math.hypot(stable.x - afterBraking.x, stable.z - afterBraking.z) < .05, "movement persisted beyond the braking window after tab resume");
    report.interruptions.tab = { status: "pass", before, after, tickWhilePaused: at, recovered: stable };
  }
  command(["tab", "close", "t2"]);
  log("tab-interruption", { status: report.interruptions.tab.status });
}
function percentileStats(list) {
  const ordered = list.slice().sort((a, b) => a - b);
  const at = (percentile) => ordered[Math.max(0, Math.ceil(ordered.length * percentile) - 1)];
  return { n: ordered.length, p50: at(.5), p95: at(.95), p99: at(.99), max: ordered.at(-1) };
}

/** Hold ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED while this runner lives. */
function keepAwake() {
  if (process.platform !== "win32") return null;
  const script = "$t = Add-Type -Name Power -Namespace StarstepSoak -PassThru -MemberDefinition " +
    "'[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint flags);'; " +
    "[void]$t::SetThreadExecutionState([uint32]2147483651); " +
    `while (Get-Process -Id ${process.pid} -ErrorAction SilentlyContinue) { Start-Sleep -Seconds 15 }`;
  return spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand",
    Buffer.from(script, "utf16le").toString("base64")], { stdio: "ignore", windowsHide: true });
}

async function fetchText(path) {
  try {
    return await (await fetch(url + path)).text();
  } catch {
    return null;
  }
}

let server;
async function startServer() {
  await assertPortFree(PORT);
  const logFd = openSync(join(out, "server.log"), "w");
  server = spawn(process.execPath,
    ["scripts/with-app-env.mjs", "vite", "dev", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"], {
      cwd: checkout, stdio: ["ignore", logFd, logFd], windowsHide: true, detached: process.platform !== "win32",
      env: { ...process.env, ...profileEnv, STARSTEP_QA_ID: identity, DATABASE_URL: "", VITE_GROK_EXTENSIONS: "0", VITE_AUTH_ENABLED: "false" },
    });
  closeSync(logFd);
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw Error("The candidate dev server exited early; see server.log.");
    if (candidateMatches(await fetchText(QA_ID_PATH), identity)) return;
    await new Promise((done) => setTimeout(done, 500));
  }
  throw Error("The server on port " + PORT + " never reported this run's identity.");
}

let keeper = null;
let browserOpen = false;
checkpoint();
try {
  keeper = keepAwake();
  await startServer();
  writeFileSync(join(out, "server-identity.txt"), identity);
  report.serverIdentity = identity;
  command(["--executable-path", args.chrome, "--args", "--enable-gpu,--use-angle=d3d11",
    "--init-script", init, "open", "about:blank"]);
  browserOpen = true;
  command(["set", "viewport", "1280", "800"]);
  command(["profiler", "start", "--categories", "devtools.timeline,v8.execute,blink.user_timing,loading"]);
  command(["open", gameUrl]);
  waitForGame();
  report.environment.browser = page("navigator.userAgent") + " (isolated agent-browser profile; --enable-gpu --use-angle=d3d11)";
  assert.equal(page("window.__desktopSoak.storage()"), null, "browser must begin with an empty save");
  startGame();
  const coldGrounded = page("({ at: performance.now(), timing: window.__desktopSoak.cold() })");
  report.cold = {
    ...coldGrounded.timing,
    firstPlayableHubMs: coldGrounded.timing.firstGroundedMs,
    groundedByMs: coldGrounded.at,
    totalTransferBytes: coldGrounded.timing.resources.reduce((sum, item) => sum + item.transferSize, 0),
  };
  command(["profiler", "stop", join(out, "cold-start-trace.json")]);
  screen("hardware-hub");
  if (full) {
    // Separate cold-start timing from the deterministic, tick-zero launch.
    assert.equal(page("window.__desktopSoak.storage()"), null);
    command(["open", gameUrl + "&campaignTour=1"]);
    waitForGame();
    assertIdentity(page("window.__desktopSoak.readyTitle()"), hero, section);
  }
  const fixture = full ? mountedTour() : section ? page("window.__desktopSoak.playSectionRoute()") : page(`(async () => {
    const [{ m2Campaign }, { checkReplay }] = await Promise.all([
      import('/src/game/m2-routes.ts'), import('/src/game/diagnostics.ts')
    ]);
    const check = checkReplay(m2Campaign);
    return { verified: check.ok, reason: check.reason, result: check.snapshot, expected: m2Campaign.expected,
      startSave: m2Campaign.startSave, ticks: m2Campaign.tickInputs.length, persisted: window.__desktopSoak.storage() };
  })()`);
  evidence(full ? "mounted-campaign-tour.json" : "pre-soak-replay.json", fixture);
  assertCampaign(fixture, section);
  initialStorage = fixture.persisted;
  command(["reload"]);
  waitForGame();
  assertSave();
  if (full) evidence("reloaded-campaign-v2.json", page("window.__desktopSoak.liveSave()"));
  startGame();
  firstReady = page("window.__desktopSoak.renderState()");
  sampleResources(firstReady);
  assert.ok(firstReady.viewport[0] === 1280 && firstReady.viewport[1] === 800);
  report.graphics = page("window.__starstepQA.graphics()");
  assert.equal(report.graphics.effective, "balanced");
  report.renderer = firstReady.renderer;
  report.viewport = firstReady.viewport;
  report.firstGame = firstReady;
  startTime = performance.now();
  report.soakStartedAt = new Date().toISOString();
  log("soak-started", { renderer: report.renderer, minimumMs: requiredMs, targetVisits });
  moveProfiled("keep");
  audioExercise();
  tabExercise();
  prepareRenderer();
  let rounds = 0;
  let visitsOnRenderer = 0;
  while (visits < targetVisits || hostAt() < requiredMs) {
    const course = order[rounds % order.length];
    const cold = !mountedCourses.has(course);
    mountedCourses.add(course);
    const warmed = visitsOnRenderer >= warmup;
    enter(course, cold ? "first-load-after-mount" : "warm", warmed);
    if (!sampledAmbient.has(course)) {
      screen(course);
      moveProfiled(course);
    }
    for (let i = 0; i < 3; i++) traversal(7);
    const visited = report.transitions.at(-1);
    returnToHub(warmed);
    visitsOnRenderer++;
    if (remountRounds.includes(rounds)) {
      rendererGeneration++;
      visitsOnRenderer = 0;
      remount();
      mountedCourses.clear();
      mountedCourses.add("keep");
    }
    if (rounds > 0 && rounds % order.length === 0 && !rehearsal) {
      traversal(5);
      restartCourse();
    }
    assert.equal(page("window.__desktopSoak.snapshot().course"), "keep");
    assert.equal(visited.state.course, course);
    rounds++;
  }

  assert.ok(hostAt() >= requiredMs);
  assert.ok(visits >= targetVisits);
  assert.equal(report.remounts.length, rehearsal ? 1 : 5);
  assert.equal(report.rendererPreparations.length, report.remounts.length + 1);
  assertSave();
  report.elapsedMs = hostAt();
  report.soakEndedAt = new Date().toISOString();
  report.foregroundTraversalSeconds = activeSeconds;
  report.distancePerCourse = distances;
  report.frameTimeMs = Object.fromEntries(Object.entries(intervals).map(([course, times]) => [course, percentileStats(times)]));
  report.frameTimeProfiledMs = Object.fromEntries(Object.entries(tracedIntervals).map(([course, times]) => [course, percentileStats(times)]));
  report.transitionMs = Object.fromEntries(["first-load-after-mount", "warm"].map((condition) =>
    [condition, percentileStats(report.transitions.filter((t) => t.condition === condition).map((t) => t.elapsedMs))]));
  if (rehearsal) {
    assert.ok(Object.values(warmedObservations).some((byScene) => Object.keys(byScene).length === order.length + 1));
  } else {
    assert.equal(Object.keys(warmedObservations).length, 6);
    for (const byScene of Object.values(warmedObservations)) {
      assert.equal(Object.keys(byScene).length, order.length + 1);
      assert.ok(Object.values(byScene).every((n) => n >= 2), "missing repeated warmed sample");
    }
  }
  report.errorsDuringSoak = page("window.__desktopSoak.errors");
  report.audioAfterSoak = page("window.__desktopSoak.audioState()");
  evidence("browser-console.json", command(["console"]));
  evidence("browser-errors.json", command(["errors"]));
  assert.equal(report.errorsDuringSoak.length, 0, "browser error events during soak");
  report.storedBeforeReload = page("window.__desktopSoak.storage()");
  command(["reload"]);
  waitForGame();
  assertSave();
  report.storedAfterReload = page("window.__desktopSoak.storage()");
  startGame();
  report.final = page("window.__desktopSoak.renderState()");
  sampleResources(report.final);
  screen("hardware-final-reload");
  report.status = resourceGrowth.length ? "fail-resource-growth" : rehearsal ? "rehearsal-pass" : "pass";
  if (resourceGrowth.length) process.exitCode = 1;
  log("soak-ended", { visits, remounts: report.remounts.length, elapsedMs: report.elapsedMs });
} catch (error) {
  report.status = "failed";
  report.failures.push(error.stack);
  if (browserOpen) {
    try {
      report.failureState = page("({state: window.__desktopSoak?.snapshot(), visibility: document.visibilityState, errors: window.__desktopSoak?.errors})");
      screen("failure");
    } catch (secondary) {
      report.failures.push(secondary.message);
    }
  }
  log("failed", { message: error.message });
  process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString();
  checkpoint();
  if (browserOpen) {
    try { command(["close"]); }
    catch (error) { appendFileSync(join(out, "browser-cli.stderr.log"), error.stack + "\n"); }
  }
  await stopProcessTree(server);
  keeper?.kill();
  console.log("Evidence: " + out);
}
