#!/usr/bin/env node
import { execSync, spawnSync } from "node:child_process";
import { isMainModule } from "./with-app-env.mjs";

export const gameSteps = ["typecheck", "test:lib", "test:game"];

export function gameMetadata(sha, npm) {
  return {
    sha,
    node: process.version,
    npm,
    gate: gameSteps,
    note: "Correctness gate only. Timing in this job is not a device frame-time measurement.",
  };
}

function sha() {
  try {
    return execSync("git rev-parse HEAD", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "unavailable";
  }
}

if (isMainModule(import.meta.url)) {
  let npm = "unknown";
  try {
    npm = execSync("npm -v", { encoding: "utf8" }).trim();
  } catch {
    npm = "unknown";
  }
  console.log(JSON.stringify(gameMetadata(sha(), npm)));
  for (const step of gameSteps) {
    const result = spawnSync("npm", ["run", step], { stdio: "inherit", shell: true });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}
