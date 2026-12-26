import { globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { run } from "node:test";
import { spec, tap } from "node:test/reporters";
import { prepareGameModules } from "./game-test-cache.mjs";

// Use the last run only to order the queue. Every file still gets its own process.
const cache = resolve("node_modules/.cache");
const timings = resolve(cache, "game-test-times.json");
const files = globSync("src/game/**/*.test.ts").map((file) => resolve(file));
if (!files.length) throw new Error("No game test files found");
mkdirSync(cache, { recursive: true });
try {
  const last = JSON.parse(readFileSync(timings, "utf8"));
  files.sort((a, b) => (last[b] ?? 0) - (last[a] ?? 0));
} catch {
  // The first run or an interrupted cache write can use discovery order.
}

process.env.NODE_COMPILE_CACHE ??= resolve(cache, "game-node");
prepareGameModules();
const tests = run({
  files,
  concurrency: process.argv[2] ? Number(process.argv[2]) : true,
  execArgv: ["--import", "./scripts/game-test-register-sync.mjs"],
});
const durations = {};
let passed = false;
tests.on("test:summary", ({ file, duration_ms, success, counts }) => {
  if (file) durations[file] = duration_ms;
  else passed = success && counts.tests > 0;
});
for await (const chunk of tests.compose(process.argv[3] === "tap" ? tap : spec)) process.stdout.write(chunk);
if (!passed) process.exitCode = 1;
writeFileSync(timings, JSON.stringify(durations));
