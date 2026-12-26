import { spawnSync } from "node:child_process";
import { createServer } from "node:net";

export const QA_DEV_PORT = 8090;
export const QA_PREVIEW_PORT = 8091;
export const QA_ID_PATH = "/__starstep-qa-id";

export function qaPort(mode) {
  return mode === "production" ? QA_PREVIEW_PORT : QA_DEV_PORT;
}

export function qaServerCommand(mode, port, npm = process.env.npm_execpath) {
  if (!["dev", "production"].includes(mode)) throw Error("Choose dev or production");
  const script = mode === "production" ? "preview" : "dev";
  return {
    command: process.execPath,
    args: [
      ...(npm ? [npm, "run", script, "--"] : ["scripts/with-app-env.mjs", "vite", script]),
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--strictPort",
    ],
  };
}

async function waitGroupGone(pid, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      process.kill(-pid, 0);
    } catch (error) {
      if (error?.code !== "EPERM") return true;
    }
    if (Date.now() >= deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/** Stop a spawned server. On POSIX, spawn detached to include its descendants. */
export async function stopProcessTree(child) {
  if (!child?.pid) return;
  const hasExited = () => child.exitCode !== null || child.signalCode !== null;
  const exited = hasExited()
    ? Promise.resolve()
    : new Promise((resolve) => child.once("exit", () => resolve()));
  // A completed shutdown should not keep the CLI alive for the grace period.
  async function waitForExit(timeoutMs) {
    let timer;
    const timeout = new Promise((resolve) => {
      timer = setTimeout(resolve, timeoutMs);
    });
    await Promise.race([exited, timeout]);
    clearTimeout(timer);
  }
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    await waitForExit(5000);
    return;
  }
  const signalTree = (signal) => {
    try {
      process.kill(-child.pid, signal);
      return true;
    } catch {
      try {
        process.kill(child.pid, signal);
        return true;
      } catch {
        /* Server may have exited already. */
        return false;
      }
    }
  };
  const deadline = Date.now() + 5000;
  signalTree("SIGTERM");
  await waitForExit(5000);
  // A non-detached child can still be running even when no group has its PID.
  if (hasExited() && (await waitGroupGone(child.pid, Math.max(0, deadline - Date.now())))) return;
  signalTree("SIGKILL");
  await waitForExit(2000);
  await waitGroupGone(child.pid, 2000);
}

/** Bind and release. An existing listener is another program, not this candidate. */
export function assertPortFree(port) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", (error) => {
      if (error.code === "EADDRINUSE") {
        reject(new Error(`QA port ${port} is already occupied. Refusing to treat another process as this candidate.`));
        return;
      }
      reject(error);
    });
    probe.listen(port, "127.0.0.1", () => {
      probe.close(() => resolve());
    });
  });
}

export function findQaPort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

export function candidateMatches(body, id) {
  return typeof body === "string" && body === id;
}

async function main() {
  if (!process.argv.includes("--check")) return;
  await assertPortFree(QA_DEV_PORT);
  await assertPortFree(QA_PREVIEW_PORT);
  console.log(JSON.stringify({ qaPortsFree: [QA_DEV_PORT, QA_PREVIEW_PORT] }));
}

const calledDirectly = process.argv[1] && process.argv[1].endsWith("qa-port.mjs");
if (calledDirectly) await main();
