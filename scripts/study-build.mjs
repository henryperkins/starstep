// Loopback-only QA products. Never write the ordinary or publisher's bundle.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { buildInventory, inspectCandidate } from "./device-harness/server.mjs";
import { gameEntry } from "./game-entry.mjs";
import { QA_ID_PATH, findQaPort, stopProcessTree } from "./qa-port.mjs";
import { isMainModule } from "./with-app-env.mjs";

export const windows = process.platform === "win32";
export const git = (root, ...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8", windowsHide: true }).trim();
export const m2Study = "818a15d210df061628972b24aa0c5ea58cad14a0";
export const signed = "61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961";
export function isolated(root) {
  const candidate = inspectCandidate(root);
  assert.equal(git(root, "remote"), "", "Use an isolated QA checkout without a publishing remote");
  assert.ok(!readdirSync(root).some(f => /^\.env($|\.)/.test(f) && f !== ".env.example"), "Unexpected local environment file");
  assert.ok(!existsSync(join(root, ".vercel", "project.json")), "Unexpected project link");
  return candidate;
}

export function localEnv(candidate) {
  const env = { ...process.env };
  for (const key of ["STARSTEP_GAME_ENTRY", "STARSTEP_M3_BUILD", "STARSTEP_QA_BUILD", "VITE_STARSTEP_REVIEW_STAGE",
    "VITE_STARSTEP_REVIEW_ART", "VERCEL", "VERCEL_ENV", "VERCEL_TARGET_ENV", "VERCEL_PROJECT_ID", "VERCEL_ORG_ID"]) {
    assert.ok(!env[key], "Conflicting environment variable " + key);
  }
  for (const key of ["DATABASE_URL", "VITE_PUBLIC_HOSTNAME", "VITE_PROJECT_ID", "X_CREATOR", "X_CREATOR_ID", "VITE_OG_SERVICE_URL"])
    delete env[key];
  return { ...env, STARSTEP_QA_SHA: candidate.sha, VITE_STARSTEP_REVISION: candidate.sha,
    VITE_AUTH_ENABLED: "false", VITE_GROK_EXTENSIONS: "0" };
}

export function studyEnvironment(candidate, stage) {
  const env = { ...localEnv(candidate), STARSTEP_QA_BUILD: stage,
    ...(stage === "integrated" ? {} : { VITE_STARSTEP_REVIEW_STAGE: stage, VITE_STARSTEP_REVIEW_ART: "illustrated" }) };
  gameEntry(env, { command: "build", mode: "production" });
  return env;
}

export function studyRoot(candidate, stage) {
  assert.ok(["integrated", "ember", "ring"].includes(stage));
  return join(candidate.checkout, "artifacts", "game-qa", "study-" + stage);
}

export function buildStudy(candidate, stage, logPath) {
  const root = studyRoot(candidate, stage);
  const env = { ...studyEnvironment(candidate, stage), VITE_GROK_EXTENSIONS: "1" };
  mkdirSync(root, { recursive: true });
  const fd = openSync(logPath, "wx");
  try {
    const child = spawnSync(windows ? "npm.cmd" : "npm", ["run", "build"], {
      cwd: candidate.checkout, env, shell: windows, stdio: ["ignore", fd, fd], windowsHide: true, timeout: 600_000,
    });
    assert.equal(child.status, 0, "Study build failed. See " + logPath);
  } finally { closeSync(fd); }
  assert.ok(candidate.clean(), "Build changed tracked inputs");
  const result = buildInventory(root);
  assert.equal(result.output, join(root, ".output"));
  return result;
}

export async function serve(candidate, kind, out) {
  const id = randomBytes(16).toString("hex");
  const dev = kind === "dev";
  const env = dev || kind === "m2" ? localEnv(candidate) : studyEnvironment(candidate, kind);
  const port = await findQaPort();
  const origin = "http://127.0.0.1:" + port;
  const fd = openSync(join(out, kind + "-server.log"), "wx");
  const child = spawn(windows ? "npm.cmd" : "npm",
    ["run", dev ? "dev" : "preview", "--", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
      env: { ...env, STARSTEP_QA_ID: id }, cwd: candidate.checkout, detached: !windows,
      stdio: ["ignore", fd, fd], windowsHide: true, shell: windows,
    });
  closeSync(fd);
  const stop = () => stopProcessTree(child);
  try {
    for (let i = 0; i < 150; i++) {
      assert.equal(child.exitCode, null, "QA server exited before reporting its identity");
      const response = await fetch(origin + QA_ID_PATH, { signal: AbortSignal.timeout(2000) }).catch(() => null);
      if (response) {
        assert.equal(await response.text(), id, "Unexpected server identity");
        return { origin, stop };
      }
      await delay(500);
    }
    throw Error("Server readiness timed out " + kind);
  } catch (error) { await stop(); throw error; }
}

if (isMainModule(import.meta.url)) {
  const candidate = isolated(resolve("."));
  const stage = process.argv[2] ?? "integrated";
  const log = join(studyRoot(candidate, stage), "build-" + Date.now() + ".log");
  console.log({ stage, sha: candidate.sha, log });
  const { digest, output } = buildStudy(candidate, stage, log);
  console.log({ digest, output });
}
