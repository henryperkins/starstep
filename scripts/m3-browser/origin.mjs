// D12 only. Serve untouched builds through a single new loopback origin.
// The proxy runs off-thread so the synchronous browser CLI cannot block it.
import assert from "node:assert/strict";
import { once } from "node:events";
import { appendFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { join } from "node:path";
import { Worker, parentPort, workerData } from "node:worker_threads";
import { serve } from "../study-build.mjs";

export async function oneOrigin(entries, out) {
  const servers = {};
  let worker;
  const close = async () => {
    if (worker) await worker.terminate();
    for (const server of Object.values(servers)) await server.stop();
  };
  try {
    const sources = {};
    for (const [kind, { candidate, inventory }] of Object.entries(entries)) {
      const server = servers[kind] = await serve(candidate, kind, out);
      sources[kind] = { origin: server.origin, paths: inventory.files.map(f => f.path) };
    }
    worker = new Worker(new URL(import.meta.url), { execArgv: [], workerData: { sources, out } });
    const [origin] = await once(worker, "message");
    assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
    return { origin, close };
  } catch (error) { await close(); throw error; }
}

function proxy({ sources, out }) {
  const hosts = new Map(Object.entries(sources));
  const log = join(out, "requests.jsonl");
  const server = createServer((req, res) => {
    const origin = "http://127.0.0.1:" + server.address().port;
    const url = new URL(req.url, origin);
    if (req.headers.host !== url.host || url.origin !== origin || req.method !== "GET") {
      res.writeHead(403).end();
      return;
    }
    if (url.pathname === "/fixture") {
      res.writeHead(200, { "content-type": "text/html", "cache-control": "no-store" });
      res.end('<!doctype html><title>Disposable storage</title><link rel="icon" href="data:,">');
      return;
    }
    const ref = new URL(req.headers.referer || origin, origin);
    const entry = url.pathname === "/";
    const requested = (entry ? url : ref).searchParams.get("client");
    const owners = [...hosts.keys()].filter(id => hosts.get(id).paths.includes(url.pathname));
    const kind = entry || url.pathname === "/__grok/manifest.webmanifest" || owners.includes(requested)
      ? requested : owners[0];
    if (!hosts.has(kind)) {
      appendFileSync(log, JSON.stringify({ path: url.pathname, requested, status: 404 }) + "\n");
      res.writeHead(404).end();
      return;
    }
    const upstream = hosts.get(kind).origin;
    // Forward only the validated document or exact inventoried paths.
    const upstreamRequest = request(new URL(entry ? "/" : url.pathname, upstream), response => {
      appendFileSync(log, JSON.stringify({ path: url.pathname, requested, kind, status: response.statusCode }) + "\n");
      res.writeHead(response.statusCode, { ...response.headers, "cache-control": "no-store" });
      response.pipe(res);
    });
    upstreamRequest.on("error", () => res.writeHead(502).end());
    upstreamRequest.end();
  });
  server.listen(0, "127.0.0.1", () => parentPort.postMessage("http://127.0.0.1:" + server.address().port));
}
if (workerData?.sources) proxy(workerData);
