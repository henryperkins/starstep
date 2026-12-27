#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { globSync, mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { testCounts, verifyTests } from "./evidence-gate.mjs";
import { git, integratedEnvironment } from "./integrated-build.mjs";
import { lastPass, simulationInputs } from "./qa-inputs.mjs";
import { quickTests, verificationPlan } from "./qa-plan.mjs";
import { stopProcessTree } from "./qa-port.mjs";
import { exitStatusFromChild, projectRoot } from "./with-app-env.mjs";

const root = projectRoot();
const npm = process.env.npm_execpath;
assert.ok(npm, "Use npm run qa:quick, qa:standard or verify:release");
const script = process.env.npm_lifecycle_event;
const plan = verificationPlan(script, process.argv.slice(2));
const release = script === "verify:release";
const revision = git(root, "rev-parse", "HEAD");
const changed = [...git(root, "-c", "core.safecrlf=false", "diff", "--name-only", "-z", "HEAD").split("\0"),
  ...git(root, "ls-files", "--others", "--exclude-standard", "-z").split("\0")].filter(Boolean);
const env = { ...process.env };
// Tests exercise product defaults. Servers own their overrides. Never pass a deployment DB.
for (const name of ["DATABASE_URL", "VITE_AUTH_ENABLED", "VITE_GROK_EXTENSIONS", "VITE_STARSTEP_REVISION", "STARSTEP_QA_SHA"]) delete env[name];
assert.ok(!env.VERCEL && !env.VERCEL_ENV && !env.VERCEL_TARGET_ENV, "Verification needs a local checkout");
const started = performance.now();
const running = new Set();
const failed = [];
const tests = new Map();
const seconds = start => ((performance.now() - start) / 1000).toFixed(2) + "s";
console.log(JSON.stringify({ revision, dirty: changed.length > 0, node: process.version, ...plan }));
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, () => {
  process.exitCode = exitStatusFromChild(null, signal);
  for (const child of running) void stopProcessTree(child);
});

function command(step) {
  if (step === "targeted") {
    const available = globSync(["src/**/*.test.ts", "scripts/**/*.test.mjs"], { exclude: ["**/node_modules/**"] });
    const files = quickTests(changed, available.map(file => file.replaceAll("\\", "/")));
    console.log("Targeted tests", files);
    return ["--experimental-strip-types", "--import", "./scripts/game-test-register-sync.mjs",
      "--test", "--test-reporter=tap", "--test-concurrency=4", ...files];
  }
  if (step === "test:game") return ["--experimental-strip-types", "scripts/check-game-tests.mjs",
    availableParallelism() >= 16 ? "5" : "4", "tap"];
  return [npm, "run", step, ...(step === "verify:browser" ? ["--", "--reuse"] : [])];
}

async function run(step) {
  const start = performance.now();
  if (process.exitCode) return;
  const output = [];
  const errors = [];
  try {
    // Simulated time and in-process storage only. Release and CI always rerun.
    let cached;
    if (step === "test:game" && !release && !env.CI && !env.STARSTEP_QA_FRESH) {
      cached = lastPass(root, "simulation", () => simulationInputs(root, env));
      if (cached.hit) {
        const [count] = testCounts(cached.hit, 1);
        tests.set(step, cached.hit);
        console.log("[test:game] reused", count, "passing tests in", seconds(start));
        return;
      }
    }
    let childEnv = env;
    if (release && step === "build") childEnv = { ...integratedEnvironment({ sha: revision }), VITE_GROK_EXTENSIONS: "1" };
    const child = spawn(process.execPath, command(step), { cwd: root, env: childEnv,
      windowsHide: true, detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });
    running.add(child);
    child.stdout.on("data", chunk => output.push(chunk));
    child.stderr.on("data", chunk => errors.push(chunk));
    const status = await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("close", (code, signal) => {
        running.delete(child);
        resolve(exitStatusFromChild(code, signal));
      });
    });
    const log = Buffer.concat(output).toString();
    assert.equal(status, 0, step + " exited " + status);
    let detail = "";
    if (step.startsWith("test:") || step === "targeted") {
      detail = testCounts(log, 1)[0] + " tests";
      tests.set(step, log);
      cached?.save(log);
    } else if (step === "asset:check") {
      const report = JSON.parse(log.slice(log.indexOf("{")));
      assert.ok(report.ok && report.manifest.ok && report.glbInspection.ok && report.models.items.length);
      detail = "Pip " + (report.reused ? "reused" : "validated") + ", " + report.models.items.length +
        " other models " + (report.models.reused ? "reused" : "validated") +
        ", Skykeep artwork " + report.skykeepArtBytes.used + "/" + report.skykeepArtBytes.limit + " bytes";
    } else if (step === "build") {
      detail = log.match(/(?:Verified|Reused verified) integrated STARSTEP [a-f0-9]+/)?.[0];
      assert.ok(detail, "Missing build proof");
    } else if (step === "smoke:game") {
      detail = log.split(/\r?\n/).find(line => line.startsWith('{"dir"'));
      assert.ok(detail, "Missing browser evidence directory");
    } else {
      process.stdout.write(log);
    }
    if (errors.length) {
      const diagnostics = Buffer.concat(errors);
      if (step === "test:assets" && diagnostics.length > 4096) {
        const dir = "node_modules/.cache/starstep";
        mkdirSync(dir, { recursive: true });
        writeFileSync(dir + "/renderer.log", diagnostics);
        const kinds = new Set(Array.from(diagnostics.toString().matchAll(/^\[([A-Z_]+)\]/gm), m => m[1]));
        console.warn("Renderer diagnostics", [...kinds].join(", "), "in", dir + "/renderer.log");
      } else process.stderr.write(diagnostics);
    }
    console.log("[" + step + "] pass in " + seconds(start), detail);
  } catch (error) {
    failed.push(step);
    process.stdout.write(Buffer.concat(output));
    process.stderr.write(Buffer.concat(errors));
    console.error("[" + step + "] failed in " + seconds(start), error.message);
  }
}

await Promise.all(plan.checks.map(run));
if (plan.browser) {
  const suites = ["test:scripts", "test:lib", "test:game"];
  if (suites.every(s => tests.has(s))) {
    try { console.log("Verified TAP counts", verifyTests(suites.map(s => tests.get(s)).join("\n"))); }
    catch (error) { console.error(error.message); failed.push("required tests"); }
  }
  if (failed.includes("build")) failed.push(plan.browser + " blocked by build");
  else await run(plan.browser);
}
for (const check of plan.certification) await run(check);
if (release) console.log("Automated release checks only. Certification also requires owner acceptance, physical Android and iOS evidence, performance budgets and full endurance results on the reviewed candidate. See docs/verification/README.md.");
console.log(JSON.stringify({ revision, script, failed, elapsed: seconds(started) }));
if (failed.length) process.exitCode = 1;
