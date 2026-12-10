#!/usr/bin/env node
import { execSync, spawnSync } from "node:child_process";

function sha() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execSync("git rev-parse HEAD", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "unavailable";
  }
}

let npm = "unknown";
try {
  npm = execSync("npm -v", { encoding: "utf8" }).trim();
} catch {
  npm = "unknown";
}

console.log(
  JSON.stringify({
    sha: sha(),
    node: process.version,
    npm,
    gate: ["typecheck", "test:lib", "test:game"],
    note: "Correctness gate only. Timing in this job is not a device frame-time measurement.",
  }),
);

for (const step of ["typecheck", "test:lib", "test:game"]) {
  const result = spawnSync("npm", ["run", step], { stdio: "inherit", shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
