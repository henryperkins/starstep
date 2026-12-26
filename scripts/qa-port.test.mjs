import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import {
  assertPortFree,
  candidateMatches,
  QA_DEV_PORT,
  QA_ID_PATH,
  QA_PREVIEW_PORT,
  qaPort,
  qaServerCommand,
  stopProcessTree,
} from "./qa-port.mjs";

test("QA ports stay off the live preview", () => {
  assert.equal(qaPort("dev"), QA_DEV_PORT);
  assert.equal(qaPort("production"), QA_PREVIEW_PORT);
  assert.equal(QA_DEV_PORT, 8090);
  assert.equal(QA_PREVIEW_PORT, 8091);
  assert.notEqual(QA_DEV_PORT, 8080);
  assert.equal(QA_ID_PATH, "/__starstep-qa-id");
});

test("an unrelated server on a QA port is rejected", async () => {
  const server = createServer((_req, res) => {
    res.end("foreign preview");
  });
  await new Promise((resolve) => server.listen(QA_DEV_PORT, "127.0.0.1", resolve));
  try {
    await assert.rejects(() => assertPortFree(QA_DEV_PORT), /already occupied/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("a free port can be claimed and the identity must match exactly", async () => {
  await assertPortFree(QA_PREVIEW_PORT);
  assert.equal(candidateMatches("abc", "abc"), true);
  assert.equal(candidateMatches("foreign preview", "abc"), false);
  assert.equal(candidateMatches("abc\n", "abc"), false);
});

test("QA uses ordinary npm paths and refuses unknown modes", () => {
  for (const [mode, script] of [["dev", "dev"], ["production", "preview"]]) {
    const cmd = qaServerCommand(mode, 5010, "npm-cli.js");
    assert.equal(cmd.command, process.execPath);
    assert.deepEqual(cmd.args, ["npm-cli.js", "run", script, "--", "--host", "127.0.0.1", "--port", "5010", "--strictPort"]);
  }
  assert.throws(() => qaServerCommand("ember", 5010), /Choose/);
});

test("a standalone script uses the same app environment wrapper", () => {
  const dev = qaServerCommand("dev", QA_DEV_PORT, null);
  assert.equal(dev.command, process.execPath);
  assert.deepEqual(dev.args, [
    "scripts/with-app-env.mjs",
    "vite",
    "dev",
    "--host",
    "127.0.0.1",
    "--port",
    String(QA_DEV_PORT),
    "--strictPort",
  ]);
  const prod = qaServerCommand("production", QA_PREVIEW_PORT, null);
  assert.equal(prod.command, process.execPath);
  assert.deepEqual(prod.args, [
    "scripts/with-app-env.mjs",
    "vite",
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    String(QA_PREVIEW_PORT),
    "--strictPort",
  ]);
});

test("stopProcessTree terminates a parent and child server tree and frees the QA port", async () => {
  const childScript = `
    const http = require("node:http");
    const s = http.createServer((_req, res) => res.end("child"));
    s.listen(${QA_PREVIEW_PORT}, "127.0.0.1", () => process.stdout.write("READY\\n"));
    setInterval(() => {}, 1000);
  `;
  const parentScript = `
    const { spawn } = require("node:child_process");
    const c = spawn(process.execPath, ["-e", ${JSON.stringify(childScript)}], { stdio: ["ignore", "pipe", "inherit"] });
    c.stdout.pipe(process.stdout);
    setInterval(() => {}, 1000);
  `;
  const parent = spawn(process.execPath, ["-e", parentScript], {
    stdio: ["ignore", "pipe", "pipe"],
    detached: process.platform !== "win32",
  });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("child server did not become ready")), 10000);
      parent.stdout.on("data", (chunk) => {
        if (String(chunk).includes("READY")) {
          clearTimeout(timer);
          resolve();
        }
      });
      parent.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error("parent exited early with " + code));
      });
    });
    await assert.rejects(() => assertPortFree(QA_PREVIEW_PORT), /already occupied/);
  } finally {
    await stopProcessTree(parent);
  }
  await assertPortFree(QA_PREVIEW_PORT);
});

const windows = process.platform === "win32";
test(windows
  ? "stopProcessTree forcibly terminates a non-detached Windows server"
  : "stopProcessTree escalates when a non-detached server ignores SIGTERM", {
  timeout: 15000,
}, async (t) => {
  const script = `
    process.on("SIGTERM", () => {});
    const server = require("node:net").createServer();
    server.listen(0, "127.0.0.1", () => process.send(server.address().port));
  `;
  const child = spawn(process.execPath, ["-e", script], {
    detached: false,
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  t.after(() => child.kill("SIGKILL"));
  const [port] = await once(child, "message", { signal: t.signal });
  if (windows) {
    // Windows uses taskkill /T /F with no POSIX grace period or signal.
    await assert.rejects(() => assertPortFree(port), /already occupied/);
    await stopProcessTree(child);
    assert.notEqual(child.exitCode, null);
    assert.notEqual(child.exitCode, 0);
    await assertPortFree(port);
    return;
  }
  // Advance the grace period, keeping the child, signals and socket real.
  t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
  const stopping = stopProcessTree(child);
  t.mock.timers.runAll();
  await stopping;
  assert.equal(child.signalCode, "SIGKILL");
  await assertPortFree(port);
});
