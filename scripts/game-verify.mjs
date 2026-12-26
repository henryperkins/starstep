#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { verifyTests } from "./evidence-gate.mjs";
import { git } from "./integrated-build.mjs";
import { projectRoot } from "./with-app-env.mjs";

const args = process.argv.slice(2);
const release = args.length === 1 && args[0] === "--release";
assert.ok(process.env.npm_execpath && (args.length === 0 || release), "Use npm run verify:game or npm run verify:release");
const root = projectRoot();
const env = { ...process.env };
// Tests exercise both product defaults and opt-outs. Browser environment
// overrides belong only to the isolated server that uses them.
for (const name of ["VITE_AUTH_ENABLED", "VITE_GROK_EXTENSIONS", "VITE_STARSTEP_REVISION", "STARSTEP_QA_SHA"]) delete env[name];
// Verification is local. Never pass a deploy-time database to the build.
delete env.DATABASE_URL;
assert.ok(!env.VERCEL && !env.VERCEL_ENV && !env.VERCEL_TARGET_ENV, "Verification needs a local checkout");
const steps = ["typecheck", "lint", "test", "course:check", "replay:check", "build", "smoke:game"];
if (release) steps.push("test:assets", "asset:check", "freeze:m3", "verify:browser");
const identity = { revision: git(root, "rev-parse", "HEAD"), dirty: !!git(root, "status", "--porcelain"), node: process.version };
console.log(JSON.stringify({ ...identity, steps }));
let built = false;
const failed = [];
for (const step of steps) {
  if (!built && ["smoke:game", "verify:browser"].includes(step)) {
    failed.push(step + " blocked by build");
    continue;
  }
  console.log("Running", step);
  const argv = [env.npm_execpath, "run", step];
  if (step === "verify:browser") argv.push("--", "--reuse");
  const result = spawnSync(process.execPath, argv, { env, cwd: root, windowsHide: true,
    stdio: ["ignore", step === "test" ? "pipe" : "inherit", "inherit"], encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.stdout) process.stdout.write(result.stdout);
  try {
    if (result.error) throw result.error;
    assert.equal(result.status, 0, step + " failed");
    if (step === "test") console.log("Verified TAP counts", verifyTests(result.stdout));
    if (step === "build") built = true;
  } catch (error) {
    failed.push(step);
    console.error(error.message);
  }
}
console.log(JSON.stringify({ ...identity, failed, scope: release ? "automated release checks only" : "integrated correctness" }));
if (failed.length) process.exitCode = 1;
