import { spawn } from "node:child_process";
import { closeSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gameMetadata, gameSteps } from "./game-verify.mjs";
import { stopProcessTree } from "./qa-port.mjs";

const suites = ["test:scripts", "test:lib", "test:game"];
const timeoutMs = 20 * 60 * 1000;
export const chromiumInstall = ["exec", "--", "playwright", "install", "chromium"];

// Only expand the known npm wrappers. A new lifecycle hook or a different
// command must run through npm in full until it has been reviewed.
export function canShareChecks(scripts) {
  return (
    scripts.test === suites.map((name) => "npm run " + name).join(" && ") &&
    scripts["verify:game"] === "node scripts/game-verify.mjs" &&
    !["pretest", "posttest", "preverify:game", "postverify:game"].some((key) => scripts[key])
  );
}

// Keep independent stages under the same process tree and timeout policy.
export async function runParallel({ dir, env }, schedule) {
  const children = new Set();
  let interrupted;
  const cancel = (signal) => {
    interrupted = signal;
    for (const child of children) void stopProcessTree(child);
  };
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
  for (const signal of signals) process.once(signal, cancel);

  async function execute(name, command, args, overrides = {}) {
    const log = name.replace(":", "-") + ".log";
    const fd = openSync(join(dir, log), "wx");
    const started = performance.now();
    let child;
    try {
      child = spawn(command, args, {
        env: { ...env, ...overrides },
        stdio: ["ignore", fd, fd],
        shell: process.platform === "win32" && command === "npm.cmd",
        detached: process.platform !== "win32",
      });
    } finally {
      closeSync(fd);
    }
    children.add(child);
    let error;
    const timer = setTimeout(() => {
      error = "Timed out after " + timeoutMs + " ms";
      void stopProcessTree(child);
    }, timeoutMs);
    child.once("error", (cause) => {
      error = cause.message;
    });
    const result = await new Promise((resolve) => {
      child.once("close", (exitCode, signal) => resolve({ exitCode, signal }));
    });
    clearTimeout(timer);
    children.delete(child);
    const elapsedMs = Math.round(performance.now() - started);
    const status = !error && !interrupted && result.exitCode === 0 ? "pass" : "fail";
    return { name, status, elapsedMs, timeoutMs, ...result, error, log };
  }

  try {
    await schedule(execute);
    if (interrupted) throw new Error("Verification interrupted by " + interrupted);
  } finally {
    for (const signal of signals) process.off(signal, cancel);
    await Promise.all([...children].map(stopProcessTree));
  }
}

// Each process writes its own log. The two gates share the result of the
// same invocation, including failures. Never read a previous run's results.
export function runIndependentChecks({ dir, npm, env, summary, report }) {
  return runParallel({ dir, env }, async (execute) => {
    const jobs = new Map();
    const once = (name) => {
      if (!jobs.has(name)) jobs.set(name, execute(name, npm, ["run", name]));
      return jobs.get(name);
    };
    async function gate(name, steps, header = "") {
      const started = performance.now();
      const inputs = await Promise.all(steps.map(once));
      const failed = inputs.find((input) => input.status !== "pass");
      const log = name + ".log";
      const logs = inputs.map((input) => readFileSync(join(dir, input.log), "utf8"));
      writeFileSync(join(dir, log), header + logs.join("\n"), { flag: "wx" });
      report({
        name,
        status: failed ? "fail" : "pass",
        log,
        inputs,
        timeoutMs,
        elapsedMs: Math.round(performance.now() - started),
        exitCode: failed ? failed.exitCode : 0,
        signal: failed?.signal ?? null,
        error: failed?.error,
      });
    }
    const metadata = gameMetadata(summary.sha, summary.npm);
    await Promise.all([
      once("typecheck").then(report),
      once("lint").then(report),
      gate("test", suites),
      gate("game", gameSteps, JSON.stringify(metadata) + "\n"),
      execute("browser-install", npm, chromiumInstall).then(report),
    ]);
  });
}
