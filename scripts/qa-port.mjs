import { spawnSync } from "node:child_process";
import { createServer } from "node:net";

export const QA_DEV_PORT = 8090;
export const QA_PREVIEW_PORT = 8091;
export const QA_ID_PATH = "/__starstep-qa-id";

export function qaPort(mode) {
  return mode === "production" ? QA_PREVIEW_PORT : QA_DEV_PORT;
}

export function qaServerCommand(mode, port) {
  return {
    command: process.execPath,
    args: [
      "scripts/with-app-env.mjs",
      "vite",
      mode === "production" ? "preview" : "dev",
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--strictPort",
    ],
  };
}

/** Terminate a spawned server and all descendant processes across Windows and POSIX. */
export async function stopProcessTree(child) {
  if (!child?.pid) return;
  const exited =
    child.exitCode !== null || child.signalCode !== null
      ? Promise.resolve()
      : new Promise((resolve) => child.once("exit", () => resolve()));
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      try {
        process.kill(child.pid, "SIGTERM");
      } catch {
        /* Server may have exited already. */
      }
    }
  }
  await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 5000))]);
  if (child.exitCode === null && child.signalCode === null && process.platform !== "win32") {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      try {
        process.kill(child.pid, "SIGKILL");
      } catch {
        /* Already exited. */
      }
    }
    await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 2000))]);
  }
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
