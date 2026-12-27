#!/usr/bin/env node
// Serve a built STARSTEP candidate to physical devices on the local network.
//
//   npm run device:serve -- --candidate <clean checkout> [--host 0.0.0.0] [--port 8095]
//     [--stop-after-hours 12] [--no-build] [--out <dir>]
//
// Builds the candidate in an isolated checkout, serves its production output with
// `vite preview` on loopback, and puts a small proxy in front of it on --host/--port. The proxy
// compresses text responses as a static host would, injects the read-only session recorder
// (recorder.js) into HTML, and stores each device's uploads under
// artifacts/game-qa/<sha>-device-sessions-<timestamp>/sessions/. Open /__starstep-harness/ for a live
// table. The recorder only reads window.__controlsTest.snapshot(); it never drives input or
// changes game state. No IP addresses or tester identities are stored. Only GET and HEAD reach
// the game; the proxy accepts POST only for recorder uploads.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, statSync, writeFileSync,
} from "node:fs";
import { createServer, request } from "node:http";
import { networkInterfaces } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { brotliCompressSync, constants as zlib, gzipSync } from "node:zlib";
import { assertPortFree, candidateMatches, QA_ID_PATH, stopProcessTree } from "../qa-port.mjs";
import { assertLoaded, verifyPreview } from "../build-proof.mjs";
import { previewOutput } from "../game-build.mjs";

const here = dirname(fileURLToPath(import.meta.url));
export const repoRoot = resolve(here, "..", "..");
export const HARNESS = "/__starstep-harness/";
export const recorderSource = () => readFileSync(join(here, "recorder.js"), "utf8");
// Must match recorder.js.
const BIN_MS = 0.25;
const BINS = 1000;
// Platform install pages and share cards are in the output but never requested by the game.
const NOT_GAME = /^(__grok\/|og\.jpg$|x-banner\.jpg$)/;
const COMPRESSIBLE = /^(text\/|application\/(javascript|json|manifest\+json|xml)|image\/svg\+xml)/;

export function inspectCandidate(path) {
  const checkout = resolve(path);
  for (const file of ["scripts/integrated-build.mjs", "scripts/build-proof.mjs", "src/game/content/integrated.ts"]) {
    assert.ok(existsSync(join(checkout, file)), "This checkout predates the integrated campaign. Select a current candidate.");
  }
  const git = (...rest) => spawnSync("git", ["-C", checkout, ...rest], { encoding: "utf8", windowsHide: true });
  const head = git("rev-parse", "HEAD");
  assert.equal(head.status, 0, "Not a Git checkout: " + checkout);
  const clean = () => {
    const state = git("status", "--porcelain", "--untracked-files=all");
    return state.status === 0 && state.stdout === "" && git("rev-parse", "HEAD").stdout === head.stdout;
  };
  assert.ok(clean(), "The candidate checkout must be clean.");
  assert.ok(existsSync(join(checkout, "node_modules", "vite", "package.json")), "Run npm ci in the candidate checkout first.");
  return { checkout, sha: head.stdout.trim(), clean };
}

function walk(root) {
  const files = [];
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else files.push(relative(root, full).replaceAll("\\", "/"));
    }
  };
  visit(root);
  return files.sort();
}

/** Full output verification. Only the transfer budget needs compressed sizes. */
export function buildInventory(checkout, { compression = false } = {}) {
  const proof = verifyPreview(checkout);
  const output = previewOutput(checkout);
  const staticRoot = join(output, "static");
  assert.ok(existsSync(staticRoot), "No production output at " + staticRoot + ". Build the candidate first.");
  const files = walk(staticRoot).map(path => {
    const file = join(staticRoot, path);
    const entry = { path: "/" + path, game: !NOT_GAME.test(path), bytes: statSync(file).size };
    if (compression) {
      const body = readFileSync(file);
      entry.gzip = compressStatic(body, "gzip").length;
      entry.brotli = compressStatic(body, "br").length;
    }
    return entry;
  });
  return { output, digest: proof.digest, payloadDigest: proof.payloadDigest, files };
}

export function frameStats(bucket) {
  if (!bucket?.n) return null;
  const bins = Object.entries(bucket.bins).map(([index, count]) => [Number(index), count]).sort((a, b) => a[0] - b[0]);
  const at = (quantile) => {
    const target = Math.max(1, Math.ceil(bucket.n * quantile));
    let seen = 0;
    for (const [index, count] of bins) {
      seen += count;
      if (seen >= target) return index >= BINS ? bucket.max : (index + 1) * BIN_MS;
    }
    return bucket.max;
  };
  return {
    n: bucket.n, seconds: bucket.sum / 1000, meanMs: bucket.sum / bucket.n,
    p50: at(0.5), p95: at(0.95), p99: at(0.99), max: bucket.max, over50: bucket.over50, over100: bucket.over100,
  };
}

/** Derived view of one recorder payload (see recorder.js). Percentiles are 0.25 ms bin upper edges. */
export function summarizeSession(record) {
  const cold = record.cold ?? {};
  const pressed = cold.startClickAt ?? cold.firstInputAt;
  const startToPlayable = cold.playAt != null && pressed != null ? cold.playAt - pressed : null;
  return {
    session: record.session, label: record.label, final: Boolean(record.final),
    receivedAt: record.receivedAt, ua: record.meta?.ua, gpu: record.meta?.gpu?.renderer ?? null,
    screen: record.meta?.screen, dpr: record.meta?.dpr,
    cold: {
      titleMs: cold.titleAt ?? null, startToPlayableMs: startToPlayable,
      firstPlayableMs: cold.titleAt != null && startToPlayable != null ? cold.titleAt + startToPlayable : null,
      transferAtTitle: cold.resourcesAtTitle?.transfer ?? null, transferAtPlay: cold.resourcesAtPlay?.transfer ?? null,
    },
    crests: record.found?.length ?? 0, found: record.found ?? [],
    frames: Object.fromEntries(Object.entries(record.frames ?? {}).map(([course, bucket]) => [course, frameStats(bucket)])),
    courseEntries: record.courseEntries ?? [], inputs: record.inputs ?? {}, gamepads: record.gamepads ?? [],
    orientations: [...new Set((record.viewports ?? []).map((v) => v.orientation).filter(Boolean))],
    saveWarnings: (record.timeline ?? []).filter((entry) => entry[5]).length, dropped: record.dropped ?? 0,
  };
}

// Budget inventory and the serving proxy can share identical compressed bytes.
const compressedCache = new Map();
function compressStatic(body, encoding) {
  const key = encoding + ":" + createHash("sha256").update(body).digest("hex");
  if (!compressedCache.has(key)) {
    compressedCache.set(key, encoding === "br"
      ? brotliCompressSync(body, { params: { [zlib.BROTLI_PARAM_QUALITY]: 11 } })
      : gzipSync(body, { level: 9 }));
  }
  return compressedCache.get(key);
}
function encode(body, type, acceptEncoding) {
  if (body.length < 1024 || !COMPRESSIBLE.test(type)) return { body, encoding: null };
  const accepts = String(acceptEncoding ?? "");
  const encoding = /\bbr\b/.test(accepts) ? "br" : /\bgzip\b/.test(accepts) ? "gzip" : null;
  if (!encoding) return { body, encoding: null };
  const html = type.startsWith("text/html");
  if (!html) return { body: compressStatic(body, encoding), encoding };
  const out = encoding === "br"
    ? brotliCompressSync(body, { params: { [zlib.BROTLI_PARAM_QUALITY]: 5 } })
    : gzipSync(body, { level: 6 });
  return { body: out, encoding };
}

function readBody(req, limit) {
  return new Promise((done, fail) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        fail(Object.assign(Error("payload too large"), { status: 413 }));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on("end", () => done(Buffer.concat(chunks)));
    req.on("error", fail);
  });
}

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);
const ms = (value) => (value == null ? "—" : Math.round(value).toLocaleString("en-US"));

function statusPage(summaries, candidate) {
  const rows = summaries.map((s) => {
    const frames = Object.entries(s.frames).filter(([, f]) => f)
      .map(([course, f]) => `${course} p95 ${f.p95.toFixed(1)} / max ${Math.round(f.max)} (${Math.round(f.seconds)} s)`).join("<br>");
    return `<tr><td>${escapeHtml(s.label ?? "—")}<br><small>${escapeHtml(s.session.slice(0, 8))}</small></td>` +
      `<td><small>${escapeHtml(s.ua)}</small><br><small>${escapeHtml(s.gpu ?? "")}</small></td>` +
      `<td>${ms(s.cold.titleMs)} / ${ms(s.cold.firstPlayableMs)}</td><td>${s.crests}</td><td>${frames || "—"}</td>` +
      `<td><small>${escapeHtml(JSON.stringify(s.inputs))}<br>${escapeHtml(s.orientations.join(", "))}</small></td>` +
      `<td><small>${escapeHtml(s.receivedAt)}${s.final ? " (hidden)" : ""}</small></td></tr>`;
  }).join("");
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="10">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1"><title>STARSTEP device sessions</title>` +
    `<style>body{font:14px system-ui;margin:16px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 6px;vertical-align:top;text-align:left}</style>` +
    `<h1>Device sessions for ${escapeHtml(candidate.sha.slice(0, 7))}</h1>` +
    `<p>Read-only recorder data. Title / first playable are ms from navigation. Frame percentiles cover play mode only. Refreshes every 10 s.</p>` +
    `<table><tr><th>Device</th><th>Browser and GPU</th><th>Title / playable</th><th>Crests</th><th>Frames</th><th>Input, orientation</th><th>Last upload</th></tr>${rows}</table>`;
}

/**
 * Start `vite preview` for the built candidate on loopback and the recording/compressing proxy.
 * Resolves to { url, upstream, identity, stop }.
 */
export async function serveCandidate({ candidate, out, host = "127.0.0.1", port, previewPort, inject = true, log = () => {}, qaEnv, observeResponse }) {
  const proof = verifyPreview(candidate.checkout, undefined, candidate.sha);
  if (qaEnv) {
    assert.equal(host, "127.0.0.1");
    assert.equal(inject, false);
    assert.equal(qaEnv.STARSTEP_QA_BUILD, "integrated");
    assert.equal(qaEnv.STARSTEP_QA_SHA, candidate.sha);
    assert.equal(qaEnv.DATABASE_URL, undefined);
  }
  await assertPortFree(previewPort);
  await assertPortFree(port);
  const identity = `${candidate.sha}-device-${randomBytes(16).toString("hex")}`;
  const logFd = openSync(join(out, "preview-server.log"), "w");
  const preview = spawn(process.execPath,
    ["scripts/with-app-env.mjs", "vite", "preview", "--host", "127.0.0.1", "--port", String(previewPort), "--strictPort"], {
      cwd: candidate.checkout, stdio: ["ignore", logFd, logFd], windowsHide: true, detached: process.platform !== "win32",
      env: { ...(qaEnv ?? process.env), STARSTEP_QA_ID: identity, DATABASE_URL: undefined,
        VITE_GROK_EXTENSIONS: "0", VITE_AUTH_ENABLED: "false" },
    });
  closeSync(logFd);
  const upstream = `http://127.0.0.1:${previewPort}`;
  const deadline = Date.now() + 60000;
  for (;;) {
    if (preview.exitCode !== null) throw Error("vite preview exited early; see preview-server.log");
    try {
      if (candidateMatches(await (await fetch(upstream + QA_ID_PATH)).text(), identity)) break;
    } catch { /* Still starting. */ }
    if (Date.now() > deadline) {
      await stopProcessTree(preview);
      throw Error("The preview server never reported this run's identity.");
    }
    await new Promise((done) => setTimeout(done, 300));
  }

  const sessionsDir = join(out, "sessions");
  mkdirSync(sessionsDir, { recursive: true });
  const summaries = () => readdirSync(sessionsDir).filter((name) => name.endsWith(".json"))
    .map((name) => summarizeSession(JSON.parse(readFileSync(join(sessionsDir, name), "utf8"))))
    .sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)));

  async function harness(req, res, path) {
    if (path === HARNESS + "recorder.js" && inject) {
      res.writeHead(200, { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" });
      return res.end("window.__starstepHarnessConfig = " + JSON.stringify({ buildDigest: proof.digest }) + ";\n" + recorderSource());
    }
    if (path === HARNESS + "report" && req.method === "POST") {
      const record = JSON.parse((await readBody(req, 1024 * 1024)).toString("utf8"));
      assert.match(String(record.session), /^[A-Za-z0-9-]{8,64}$/, "bad session id");
      assertLoaded(record.assets, proof);
      assert.equal(record.buildDigest, proof.digest, "Unexpected device build");
      record.receivedAt = new Date().toISOString();
      record.candidate = candidate.sha;
      writeFileSync(join(sessionsDir, record.session + ".json"), JSON.stringify(record, null, 1) + "\n");
      res.writeHead(204);
      return res.end();
    }
    if (path === HARNESS + "sessions.json") {
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(JSON.stringify(summaries(), null, 2));
    }
    if (path === HARNESS) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      return res.end(statusPage(summaries(), candidate));
    }
    res.writeHead(404);
    res.end();
  }

  function proxy(req, res) {
    observeResponse?.(req.url, res);
    const upstreamReq = request(upstream + req.url, {
      method: req.method, headers: { ...req.headers, host: `127.0.0.1:${previewPort}`, "accept-encoding": "identity" },
    }, (upstreamRes) => {
      const chunks = [];
      upstreamRes.on("data", (chunk) => chunks.push(chunk));
      upstreamRes.on("end", () => {
        let body = Buffer.concat(chunks);
        const type = String(upstreamRes.headers["content-type"] ?? "");
        const headers = { ...upstreamRes.headers };
        for (const name of ["content-length", "content-encoding", "transfer-encoding", "connection", "keep-alive"]) delete headers[name];
        if (inject && type.startsWith("text/html") && upstreamRes.statusCode === 200) {
          const html = body.toString("utf8");
          const at = html.indexOf("</head>");
          if (at >= 0) body = Buffer.from(html.slice(0, at) + `<script src="${HARNESS}recorder.js" async></script>` + html.slice(at));
        }
        const encoded = encode(body, type, req.headers["accept-encoding"]);
        if (encoded.encoding) {
          headers["content-encoding"] = encoded.encoding;
          headers.vary = headers.vary ? headers.vary + ", Accept-Encoding" : "Accept-Encoding";
        }
        headers["content-length"] = encoded.body.length;
        res.writeHead(upstreamRes.statusCode ?? 502, headers);
        res.end(req.method === "HEAD" ? undefined : encoded.body);
      });
    });
    upstreamReq.on("error", (error) => {
      log("upstream error " + req.url + ": " + error.message);
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    upstreamReq.end();
  }

  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://local").pathname;
    if (path.startsWith(HARNESS)) {
      harness(req, res, path).catch((error) => {
        log("harness " + path + ": " + error.message);
        if (!res.headersSent) res.writeHead(error.status ?? 400);
        res.end();
      });
    } else if (req.method === "GET" || req.method === "HEAD") {
      proxy(req, res);
    } else {
      log("refused " + req.method + " " + path);
      res.writeHead(405, { allow: "GET, HEAD" });
      res.end();
    }
  });
  await new Promise((done, fail) => server.once("error", fail).listen(port, host, done));
  return {
    url: `http://${host === "0.0.0.0" ? "127.0.0.1" : host}:${port}`, upstream, identity, sessionsDir,
    async stop() {
      await new Promise((done) => server.close(() => done()));
      server.closeAllConnections?.();
      await stopProcessTree(preview);
    },
  };
}

function lanAddresses() {
  const all = Object.entries(networkInterfaces()).flatMap(([name, list]) => (list ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254."))
    .map((a) => ({ name, address: a.address })));
  // Hyper-V, WSL and container switches are not reachable from phones.
  const physical = all.filter((a) => !/vEthernet|WSL|Hyper-V|Docker|VirtualBox|VMware/i.test(a.name));
  return physical.length ? physical : all;
}

async function main() {
  const { values: args } = parseArgs({
    options: {
      candidate: { type: "string" }, host: { type: "string", default: "127.0.0.1" },
      port: { type: "string", default: "8095" }, "preview-port": { type: "string", default: "8094" },
      "stop-after-hours": { type: "string", default: "12" }, "no-build": { type: "boolean", default: false },
      out: { type: "string" },
    },
  });
  assert.ok(args.candidate, "Pass --candidate <clean checkout of the candidate commit>.");
  const { isolated, buildIntegrated } = await import("../integrated-build.mjs");
  const candidate = isolated(args.candidate);
  const stamp = new Date().toISOString().replaceAll(":", "-");
  const out = resolve(args.out ?? join(repoRoot, "artifacts", "game-qa", `${candidate.sha}-device-sessions-${stamp}`));
  mkdirSync(out, { recursive: true });
  const log = (line) => console.log(new Date().toISOString() + " " + line);
  const inventory = args["no-build"] ? buildInventory(candidate.checkout) :
    buildIntegrated(candidate, join(out, "build.log"));
  const served = await serveCandidate({
    candidate, out, host: args.host, port: Number(args.port), previewPort: Number(args["preview-port"]), inject: true, log,
  });
  const urls = args.host === "0.0.0.0" ? lanAddresses().map((a) => `http://${a.address}:${args.port}/`) : [served.url + "/"];
  writeFileSync(join(out, "harness.json"), JSON.stringify({
    candidate: candidate.sha, checkout: candidate.checkout, buildDigest: inventory.digest, startedAt: new Date().toISOString(),
    node: process.version, listen: `${args.host}:${args.port}`, urls, recorder: "scripts/device-harness/recorder.js",
    server: "vite preview of the production build on loopback; Grok extensions and auth off; no database URL; proxy adds brotli/gzip",
  }, null, 2) + "\n");
  log(`Serving ${candidate.sha.slice(0, 7)} (build ${inventory.digest.slice(0, 12)}). Evidence: ${out}`);
  for (const url of urls) log(`Open on a device: ${url}?device=<short label>   sessions: ${url}__starstep-harness/`);
  log(`On this PC: http://127.0.0.1:${args.port}/   Stop with Ctrl+C.`);
  const hours = Number(args["stop-after-hours"]);
  let stopping = false;
  const stop = async (why) => {
    if (stopping) return;
    stopping = true;
    log("Stopping: " + why);
    await served.stop();
    process.exit(0);
  };
  if (hours > 0) setTimeout(() => stop(`--stop-after-hours ${hours} elapsed`), hours * 3600 * 1000).unref();
  process.on("SIGINT", () => stop("SIGINT"));
  process.on("SIGTERM", () => stop("SIGTERM"));
  await new Promise(() => {});
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.stack);
    process.exit(1);
  });
}
