import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import { stopProcessTree } from "./qa-port.mjs";
import { exitStatusFromChild, projectRoot } from "./with-app-env.mjs";

const args = process.argv.slice(2);
const fullSpeed = args.length === 1 && args[0] === "--full-speed";
const npm = process.env.npm_execpath;
if (!npm || (args.length && !fullSpeed)) {
  console.error("Usage: npm run check:game [-- --full-speed]");
  process.exit(2);
}

const cache = "node_modules/.cache";
const workers = availableParallelism() >= 16 ? 5 : 4;
const started = performance.now();
const running = new Set();
const seconds = (start) => ((performance.now() - start) / 1000).toFixed(2) + "s";

function cancel(signal) {
  process.exitCode = exitStatusFromChild(null, signal);
  for (const child of running) void stopProcessTree(child);
}
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, cancel);

function run(name, argv) {
  const start = performance.now();
  const child = spawn(process.execPath, argv, {
    cwd: projectRoot(),
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  });
  running.add(child);
  // Group diagnostics so concurrent checks cannot split each other's output.
  const output = [];
  child.stdout.on("data", (data) => output.push(data));
  child.stderr.on("data", (data) => output.push(data));
  child.once("error", (error) => console.error(`[${name}] ${error.message}`));
  return new Promise((resolve) => {
    child.once("close", (code, signal) => {
      running.delete(child);
      const status = exitStatusFromChild(code, signal);
      const duration = seconds(start);
      process.stdout.write(Buffer.concat(output));
      resolve({ name, duration, status, signal });
    });
  });
}

console.log(
  `Checking game with ${fullSpeed ? "Node's default concurrency" : `${workers} test workers`}`,
);
const results = await Promise.all([
  run("typecheck", [
    npm,
    "run",
    "typecheck",
    "--",
    "--incremental",
    "--tsBuildInfoFile",
    `${cache}/game.tsbuildinfo`,
  ]),
  run("lint", [
    npm,
    "run",
    "lint",
    "--",
    "--cache",
    "--cache-strategy",
    "content",
    "--cache-location",
    `${cache}/game.eslintcache`,
  ]),
  run("test:game", [
    "--experimental-strip-types",
    "scripts/check-game-tests.mjs",
    ...(fullSpeed ? [] : [String(workers)]),
  ]),
]);

for (const { name, duration, status, signal } of results) {
  const outcome = status === 0 ? "pass" : `fail (${signal ?? status})`;
  console.log(`[${name}] ${outcome} in ${duration}`);
  if (status !== 0) process.exitCode ||= status;
}
console.log(`[check:game] Total ${seconds(started)}`);
