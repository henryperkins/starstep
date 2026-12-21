#!/usr/bin/env node
// Local acceptance runner. No hosted CI, production credentials, or deployment.
import { execFileSync, spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { platform, release, arch } from "node:os";
import { QA_DEV_PORT, QA_ID_PATH, QA_PREVIEW_PORT } from "./qa-port.mjs";
import { checkUiPair, sourceIdentity } from "./m2-ui-pair.mjs";
import { buildInventory } from "./device-harness/server.mjs";
import assert from "node:assert/strict";

const m2 = process.argv.includes("--m2");
const productionHero = m2 && process.argv.includes("--production-pip");
const uiFlags = process.argv.includes("--accelerated-ui") ? ["--accelerated"] : [];
const m1 = m2 || process.argv.includes("--m1");
const M2_CHECKS = ["course-check", "freeze-check", "browser-m2-camera", "browser-m2-ui-dev", "browser-m2-ui-production",
  "browser-m2-pair", "validator-install", "production-import", "asset-inventory", "production-manifest"];
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const root = git("rev-parse", "--show-toplevel");
process.chdir(root);
const sha = git("rev-parse", "HEAD");
if (git("status", "--porcelain", "--untracked-files=all")) {
  throw new Error("Use an isolated, clean checkout before running npm run verify:alpha.");
}
if (readdirSync(root).some((name) => name === ".env" || name.startsWith(".env.") && name !== ".env.example")) {
  throw new Error("Remove local .env configuration from this dedicated QA checkout; do not use production secrets.");
}
const dir = resolve(root, "artifacts/game-qa", sha + "-" + new Date().toISOString().replaceAll(":", "-"));
mkdirSync(dir, { recursive: true });
const env = { ...process.env, STARSTEP_GAME_ENTRY: "m2", DATABASE_URL: "", VITE_GROK_EXTENSIONS: "1", STARSTEP_QA_DIR: dir };
delete env.VITE_AUTH_ENABLED;
if (m2) {
  env.STARSTEP_HERO_PROFILE = productionHero ? "m2-production" : "m2-study";
  env.STARSTEP_QA_SHA = env.VITE_STARSTEP_REVISION = sha;
}
for (const key of ["VITE_PUBLIC_HOSTNAME", "VITE_PROJECT_ID", "X_CREATOR", "X_CREATOR_ID", "VITE_OG_SERVICE_URL"]) delete env[key];
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const summary = {
  sha, node: process.version, npm: execFileSync(npm, ["-v"], { encoding: "utf8", shell: process.platform === "win32" }).trim(),
  os: [platform(), release(), arch()].join(" "), startedAt: new Date().toISOString(),
  environment: "isolated local checkout; no database URL; unit tests see the default auth flag; build and browser force auth off; browser extension disabled only for interaction smoke",
  artifacts: dir,
  qaPorts: { dev: QA_DEV_PORT, preview: QA_PREVIEW_PORT },
  identityPath: QA_ID_PATH,
  checks: [], physicalDevices: "not exercised", legalAllCrests: "eight-crest replay fixture is present; check native game logs for the candidate result"
};
function record() {
  writeFileSync(resolve(dir, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
}
function run(name, command, args, enabled = true, overrides = {}) {
  if (!enabled) {
    summary.checks.push({ name, status: "blocked" });
    record();
    return false;
  }
  const file = resolve(dir, name + ".log");
  const fd = openSync(file, "w");
  // A whole software-rendered UI suite shares this budget across 40–47
  // fresh contexts. Individual browser actions keep their own timeouts.
  const uiSuite = name === "browser-m2-ui-dev" || name === "browser-m2-ui-production";
  const timeoutMs = (uiSuite ? 30 : 20) * 60 * 1000;
  const started = performance.now();
  let result;
  try {
    result = spawnSync(command, args, { env: { ...env, ...overrides }, stdio: ["ignore", fd, fd], shell: process.platform === "win32" && command === npm, timeout: timeoutMs });
  } finally {
    closeSync(fd);
  }
  const status = !result.error && result.status === 0 ? "pass" : "fail";
  const elapsedMs = Math.round(performance.now() - started);
  summary.checks.push({ name, status, elapsedMs, timeoutMs, exitCode: result.status, signal: result.signal, error: result.error?.message, log: name + ".log" });
  console.log(name + ": " + status + " (" + file + ")");
  record();
  return status === "pass";
}
record();
const installed = run("install", npm, ["ci"]);
if (m2) {
  summary.heroProfile = env.STARSTEP_HERO_PROFILE;
  summary.uiBackend = uiFlags.length ? "accelerated" : "software";
  const validator = run("validator-install", npm, ["ci", "--prefix", "scripts/stage7-assets", "--ignore-scripts"], installed);
  if (productionHero) {
    run("production-import", process.execPath, ["scripts/stage7-assets/hero-profile.mjs"], validator);
    run("asset-inventory", process.execPath, ["scripts/stage7-assets/inventory.mjs", "--gate"], validator);
    run("production-manifest", process.execPath, ["--experimental-strip-types", "scripts/stage7-assets/runtime.mjs",
      "--check", "assets/manifest.json"], validator);
  }
}
run("typecheck", npm, ["run", "typecheck"], installed);
run("lint", npm, ["run", "lint"], installed);
run("test", npm, ["test"], installed);
run("game", npm, ["run", "verify:game"], installed);
if (m2) summary.source = sourceIdentity();
const built = run("build", npm, ["run", "build"], installed, { VITE_AUTH_ENABLED: "false" });
if (m2 && built) summary.outputDigest = buildInventory(root).digest;
const browser = run("browser-install", npm, ["exec", "--", "playwright", "install", "chromium"], installed);
run("browser-dev", process.execPath, ["scripts/alpha-browser.mjs"], browser, { VITE_GROK_EXTENSIONS: "0", VITE_AUTH_ENABLED: "false", STARSTEP_QA_SHA: sha });
run("browser-production", process.execPath, ["scripts/alpha-browser.mjs", "--production"], browser && built, { VITE_GROK_EXTENSIONS: "0", VITE_AUTH_ENABLED: "false", STARSTEP_QA_SHA: sha });
if (m1) run("browser-m1", process.execPath, ["scripts/alpha-browser.mjs", "--m1-only"], browser, { VITE_GROK_EXTENSIONS: "0", VITE_AUTH_ENABLED: "false", STARSTEP_QA_SHA: sha });
if (m2) {
  // Each M2 browser pass writes its own summary, so give each one its own evidence directory.
  const browserEnv = (name) => ({ VITE_GROK_EXTENSIONS: "0", VITE_AUTH_ENABLED: "false", STARSTEP_QA_SHA: sha, STARSTEP_QA_DIR: resolve(dir, name) });
  run("course-check", npm, ["run", "course:check"], installed);
  run("freeze-check", npm, ["run", "freeze:graybox"], installed);
  run("browser-m2-camera", process.execPath, ["scripts/alpha-browser.mjs", "--m2-camera"], browser, browserEnv("m2-camera"));
  const devUI = run("browser-m2-ui-dev", process.execPath, ["scripts/alpha-browser.mjs", "--m2-ui", ...uiFlags], browser, browserEnv("m2-ui-dev"));
  const prodUI = run("browser-m2-ui-production", process.execPath, ["scripts/alpha-browser.mjs", "--m2-ui", "--production", ...uiFlags], browser && built, browserEnv("m2-ui-production"));
  const pair = { name: "browser-m2-pair", status: "blocked" };
  if (devUI && prodUI) {
    try {
      const result = mode => JSON.parse(readFileSync(resolve(dir, "m2-ui-" + mode, "m2-ui-summary.json"), "utf8"));
      checkUiPair(result("dev"), result("production"), productionHero ? "production" : "craft");
      assert.deepEqual(sourceIdentity(), summary.source, "Inputs changed after the build");
      assert.equal(buildInventory(root).digest, summary.outputDigest, "Preview output changed");
      pair.status = "pass";
    } catch (error) {
      pair.status = "fail";
      pair.error = String(error);
    }
  }
  summary.checks.push(pair);
  summary.legalAllCrests = "11-crest input-only replay with reload and the preserved 5,460-tick eight-crest replay run inside the test check";
  summary.replayTests = [
    "m2-replay.test.ts: the deterministic M2 campaign earns and reloads all 11 unique crests through real gates",
    "replay.test.ts: all-eight replay crosses only real gates, acquires every red objective with eight red coins, and returns durably",
    "replay.test.ts: V1 compatibility preserves all eight 69-tick holds and the 4902 M1 camera play ticks",
    "replay-recording.test.ts: v2 round-trip of existing legal eight-crest fixture preserves all acquisitions and final save",
    "graybox-freeze.test.ts: the committed freeze matches the live graybox",
  ];
}
summary.checkoutUnchanged = !git("status", "--porcelain", "--untracked-files=all") && git("rev-parse", "HEAD") === sha;
summary.finishedAt = new Date().toISOString();
summary.passed = summary.checkoutUnchanged && summary.checks.every((check) => check.status === "pass");
const m0Checks = summary.checks.filter((check) => check.name !== "browser-m1" && !M2_CHECKS.includes(check.name));
summary.milestoneM0 = summary.checkoutUnchanged && m0Checks.every((check) => check.status === "pass")
  ? "local automated M0 checks passed; review artifacts before sign-off"
  : "blocked or failed";
summary.milestoneM1 = m1 && summary.passed
  ? "automated candidate checks passed; physical-device traversal, camera and long-soak evidence still required"
  : "not accepted; native M1 browser checks and physical-device evidence required";
if (m2) {
  summary.m2ProductionChecks = !productionHero ? "study only" : summary.passed ? "passed" : "blocked or failed";
  summary.milestoneM2Stage6 = summary.passed
    ? "automated Stage 6 checks passed; human graybox and owner review still required"
    : "blocked or failed";
}
record();
console.log("Evidence: " + dir);
process.exitCode = summary.passed ? 0 : 1;
