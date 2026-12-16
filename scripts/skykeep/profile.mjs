// Local-only transfer and traversal probe for the production output. Run after
// npm run build in an isolated checkout. Browser probes are injected by QA,
// with no timing hooks or custom shaders in the production bundle.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { brotliCompressSync } from "node:zlib";
import { chromium } from "playwright";
import { browserOptions, claimOutput, digest, identity, walkToMeadowGate } from "./review.mjs";
import { expectedHero, prepareHero, waitForHero } from "../stage7-assets/hero-profile.mjs";
import { pins } from "../stage7-assets/catalog.mjs";
import { sourceIdentity } from "../m2-ui-pair.mjs";
import { buildInventory } from "../device-harness/server.mjs";

const dir = claimOutput(join("artifacts/game-qa/skykeep/review", "profile-" + Date.now()));
console.log(dir);
const count = Number(process.argv[2] ?? 8);
assert(Number.isInteger(count) && count >= 1 && count <= 50);
const buildRecord = process.env.STARSTEP_QA_BUILD_RECORD;
const source = sourceIdentity();
const outputDigest = buildInventory(process.cwd()).digest;
if (buildRecord) {
  const pair = JSON.parse(readFileSync(buildRecord, "utf8"));
  assert.ok(pair.passed, "UI pair is incomplete");
  assert.deepEqual(pair.source, source, "Sources changed since the UI build");
  assert.equal(pair.outputDigest, outputDigest, "Preview changed since the UI build");
}
const production = join(process.cwd(), ".vercel/output");
const app = (
  await import(pathToFileURL(join(production, "functions/__server.func/index.mjs")).href)
).default;
const types = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};
const build = identity();
const report = {
  ...(buildRecord ? { ...build, source } : { assets: build.assets }),
  outputDigest, matchedBuild: !!buildRecord,
  hero: expectedHero(),
  started: new Date().toISOString(),
  latencyMs: 100,
  downloadMbps: 10,
  mode: "local production, precompressed Brotli",
  files: {},
  runs: [],
};
const save = () => writeFileSync(join(dir, "profile.json"), JSON.stringify(report, null, 2));
const payload = new Map();
function add(path, type, bytes) {
  const compressed = brotliCompressSync(bytes);
  const body = compressed.length < bytes.length ? compressed : bytes;
  report.files[path] = {
    raw: bytes.length,
    body: body.length,
    encoding: body === bytes ? "identity" : "br",
    sha256: digest(bytes),
  };
  payload.set(path, {
    headers: {
      "Content-Type": type,
      "Content-Length": body.length,
      "Cache-Control": path === "/" ? "no-store" : "public, max-age=3600",
      ...(body === bytes ? {} : { "Content-Encoding": "br" }),
    },
    body,
  });
}
for (const name of readdirSync(join(production, "static"), { recursive: true })) {
  const type = types[extname(name)];
  if (type)
    add("/" + name.replaceAll("\\", "/"), type, readFileSync(join(production, "static", name)));
}
const server = createServer((req, res) => {
  const item = payload.get(new URL(req.url, "http://127.0.0.1").pathname);
  if (!item) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, item.headers);
  res.end(item.body);
});
const summary = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const at = (p) => sorted[Math.ceil(p * sorted.length) - 1];
  return {
    n: values.length,
    p50: at(0.5),
    p75: at(0.75),
    p95: at(0.95),
    p99: at(0.99),
    max: at(1),
  };
};
function observe({ instrument, model }) {
  const raf = window.requestAnimationFrame.bind(window);
  const now = () => performance.now();
  const log = (window.study = {
    decode: [],
    uploads: [],
    samples: [],
    times: {},
    phase: "startup",
  });
  const stamp = (label) => {
    log.times[label] ??= now();
  };
  const oncePainted = (label) => raf(() => raf(() => stamp(label)));
  const ready = () => {
    const game = window.__controlsTest;
    if (
      game &&
      document.querySelector("button") &&
      game.snapshot().mode === "title" &&
      Array.from(document.querySelectorAll("button")).some(
        (b) => b.textContent.trim() === "Start" && b.offsetWidth,
      )
    ) {
      oncePainted("title");
    } else raf(ready);
  };
  raf(ready);
  new MutationObserver((_, obs) => {
    if (document.querySelector("canvas[data-pip-model=" + model + "][data-skykeep=illustrated]")) {
      obs.disconnect();
      oncePainted("art");
    }
  }).observe(document, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-pip-model", "data-skykeep"],
  });
  if (!instrument) return;
  const decode = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = async function () {
    const start = now();
    await decode.call(this);
    log.decode.push({
      url: new URL(this.src, location.href).pathname.split("/").at(-1).slice(0, 64),
      width: this.naturalWidth,
      height: this.naturalHeight,
      start,
      ms: now() - start,
    });
  };
  const bitmap = window.createImageBitmap.bind(window);
  window.createImageBitmap = async (...args) => {
    const start = now();
    const image = await bitmap(...args);
    log.decode.push({
      url: "bitmap",
      width: image.width,
      height: image.height,
      start,
      ms: now() - start,
    });
    return image;
  };
  const webgl = WebGL2RenderingContext.prototype;
  for (const method of ["texImage2D", "texSubImage2D", "texStorage2D", "bufferData"]) {
    const original = webgl[method];
    webgl[method] = function (...args) {
      const source = args.at(-1);
      const start = now();
      const result = original.apply(this, args);
      const ms = now() - start;
      if (log.phase === "startup" || log.phase === "hub") {
        const item = { method, ms, start };
        if (method === "bufferData") item.bytes = args[1]?.byteLength ?? args[1];
        else if (method === "texStorage2D")
          Object.assign(item, {
            format: args[2],
            levels: args[1],
            width: args[3],
            height: args[4],
          });
        else if (source?.width) Object.assign(item, { width: source.width, height: source.height });
        log.uploads.push(item);
      }
      return result;
    };
  }
  let gl, timer, previous, active;
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    const context = get.call(this, type, ...args);
    if (!gl && type === "webgl2" && context) {
      gl = context;
      timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      const debug = gl.getExtension("WEBGL_debug_renderer_info");
      log.renderer = gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
      log.timer = !!timer;
    }
    return context;
  };
  const pending = [];
  for (const method of [
    "drawElements",
    "drawElementsInstanced",
    "drawArrays",
    "drawArraysInstanced",
  ]) {
    const original = webgl[method];
    webgl[method] = function (...args) {
      if (active && this === gl) {
        active.draws++;
        if (args[0] === gl.TRIANGLES)
          active.triangles +=
            ((method.startsWith("drawElements") ? args[1] : args[2]) *
              (method.endsWith("Instanced") ? args.at(-1) : 1)) /
            3;
      }
      return original.apply(this, args);
    };
  }
  window.requestAnimationFrame = (callback) =>
    raf((t) => {
      if (!gl || !log.phase.startsWith("traverse")) return callback(t);
      const q = timer && gl.createQuery();
      const sample = { t, phase: log.phase, draws: 0, triangles: 0 };
      if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
      active = sample;
      const start = now();
      try {
        return callback(t);
      } finally {
        sample.cpuMs = now() - start;
        active = undefined;
        if (q) gl.endQuery(timer.TIME_ELAPSED_EXT);
        if (sample.draws) {
          if (previous?.phase === sample.phase) sample.interval = t - previous.t;
          previous = sample;
          log.samples.push(sample);
          if (q) pending.push({ sample, q });
        } else if (q) gl.deleteQuery(q);
      }
    });
  log.finish = async () => {
    const timeout = now() + 3000;
    while (
      pending.length &&
      now() < timeout &&
      !gl.getQueryParameter(pending.at(-1).q, gl.QUERY_RESULT_AVAILABLE)
    )
      await new Promise(raf);
    log.disjoint = !!timer && gl.getParameter(timer.GPU_DISJOINT_EXT);
    log.resolution = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    for (const { sample, q } of pending) {
      if (!log.disjoint && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))
        sample.gpuMs = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(q);
    }
  };
}

async function trial(browser, url, i) {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const run = { index: i, instrument: i % 2 === 1, requests: [], errors: [], transitions: [] };
  report.runs.push(run);
  let phase = "startup";
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  const byId = new Map();
  cdp.on("Network.requestWillBeSent", (e) => {
    const u = new URL(e.request.url);
    if (!u.protocol.startsWith("http")) return;
    const path = u.origin === url ? u.pathname : u.hostname;
    const item = { path, phase };
    run.requests.push(item);
    byId.set(e.requestId, item);
  });
  cdp.on("Network.responseReceived", (e) => {
    const item = byId.get(e.requestId);
    if (!item) return;
    item.status = e.response.status;
    item.cached = !!(e.response.fromDiskCache || e.response.fromServiceWorker);
  });
  cdp.on("Network.loadingFinished", (e) => {
    const item = byId.get(e.requestId);
    if (item) item.transfer = e.encodedDataLength;
  });
  cdp.on("Network.loadingFailed", (e) => {
    const item = byId.get(e.requestId);
    if (item) item.failed = e.errorText;
  });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 100,
    downloadThroughput: 1250000,
    uploadThroughput: 1250000,
    connectionType: "wifi",
  });
  page.on("pageerror", (e) => run.errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("Using the fallback"))
      run.errors.push(m.text().slice(0, 200));
  });
  await prepareHero(page);
  await page.addInitScript(observe, { instrument: run.instrument, model: report.hero.model });
  const now = () => page.evaluate(() => performance.now());
  const change = async (label) => {
    phase = label;
    await page.evaluate((v) => {
      window.study.phase = v;
    }, label);
  };
  const button = (name) => page.getByRole("button", { name, exact: true });
  const arrived = async (course) => {
    await page.waitForFunction(({ id, model }) => {
      const game = window.__controlsTest;
      if (!game) return false;
      const s = game.snapshot();
      return (
        s.course === id &&
        s.mode === "play" &&
        game.getPos().g &&
        !!document.querySelector(
          "canvas[data-pip-model=" + model + "]" +
            (id === "keep" ? "[data-skykeep=illustrated]" : ":not([data-skykeep])"),
        )
      );
    }, { id: course, model: report.hero.model });
    return page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
        ),
    );
  };
  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitForHero(page, "illustrated");
    await page.waitForFunction(() => window.study.times.title && window.study.times.art);
    assert.equal(await page.evaluate(() => typeof window.__controlsTest.pose), "undefined");
    await button("Start").click();
    run.hub = await arrived("keep");
    await change("hub");
    if (i === 1) await page.screenshot({ path: join(dir, "desktop.png") });
    for (const trip of ["cold", "warm"]) {
      await change("traverse-" + trip);
      const { turn, gate } = await walkToMeadowGate(page);
      await change("enter-" + trip);
      const start = await now();
      await page.keyboard.down("g");
      const end = await arrived("meadow");
      await page.keyboard.up("g");
      await page.keyboard.press("Escape");
      await button("Return to Skykeep").waitFor();
      await change("return-" + trip);
      let back = await now();
      await button("Return to Skykeep").click();
      await page.waitForFunction(
        () =>
          window.__controlsTest.snapshot().course === "keep" ||
          Array.from(document.querySelectorAll("button")).some(
            (b) => b.textContent.trim() === "Stay",
          ),
      );
      if (await button("Stay").isVisible()) {
        back = await now();
        await button("Return to Skykeep").click();
      }
      const returned = await arrived("keep");
      run.transitions.push({ trip, turn, gate, enterMs: end - start, returnMs: returned - back });
    }
    await change("done");
    run.study = await page.evaluate(async () => {
      const s = window.study;
      await s.finish?.();
      delete s.finish;
      return s;
    });
    run.startup = run.requests
      .filter((r) => r.phase === "startup" || r.phase === "hub")
      .reduce((a, r) => a + (r.transfer ?? 0), 0);
    const seen = new Set();
    run.duplicates = [];
    run.uniqueRaw = 0;
    for (const request of run.requests) {
      const file = report.files[request.path];
      if (!file || !(request.transfer > 0) || request.status !== 200) continue;
      if (seen.has(file.sha256)) run.duplicates.push({ path: request.path, transfer: request.transfer });
      else run.uniqueRaw += file.raw;
      seen.add(file.sha256);
    }
    const expected = {
      "basin-": build.assets["src/game/art/assets/basin.glb"],
      "greensward-": build.assets["src/game/art/assets/greensward.webp"],
      "stonework-": build.assets["src/game/art/assets/stonework.webp"],
      ...(report.hero.model === "production" ? { "hero/pip.glb": report.hero.sha256 }
        : { "pip-craft-": pins.references["docs/preproduction/specimens/pip-craft/pip-craft.glb"] }),
    };
    for (const [name, hash] of Object.entries(expected)) {
      const requests = run.requests.filter(
        (r) => r.path.startsWith("/assets/" + name) && r.transfer > 0,
      );
      assert(requests.length && requests[0].status === 200, name);
      for (const r of requests) {
        assert(r.transfer >= report.files[r.path].body, r.path);
        assert.equal(report.files[r.path].sha256, hash, "Unreviewed output " + r.path);
      }
    }
    console.log(
      i,
      run.startup,
      run.study.times,
      Math.round(run.hub),
      run.transitions.map((t) => [Math.round(t.enterMs), Math.round(t.returnMs)]),
    );
    assert.deepEqual(run.errors, []);
  } catch (e) {
    run.failure = e.message;
    run.last = await page.evaluate(() => window.__controlsTest?.snapshot());
    await page.screenshot({ path: join(dir, "failure.png") });
    throw e;
  } finally {
    save();
    await page.context().close();
  }
}

server.listen(0, "127.0.0.1");
await once(server, "listening");
let browser;
try {
  const url = "http://127.0.0.1:" + server.address().port;
  const response = await app.fetch(new Request(url + "/"));
  assert.equal(response.status, 200);
  add("/", "text/html; charset=utf-8", Buffer.from(await response.text()));
  browser = await chromium.launch(browserOptions);
  report.browser = browser.version();
  for (let i = 1; i <= count; i++) await trial(browser, url, i);
  const data = report.runs;
  const stats = (report.stats = {
    startup: summary(data.map((r) => r.startup)),
    title: summary(data.map((r) => r.study.times.title)),
    art: summary(data.map((r) => r.study.times.art)),
    hub: summary(data.map((r) => r.hub)),
  });
  const samples = data.flatMap((r) => r.study.samples);
  for (const field of ["interval", "cpuMs", "gpuMs", "draws", "triangles"])
    stats[field] = summary(samples.map((s) => s[field]).filter(Number.isFinite));
  for (const t of ["cold", "warm"]) {
    const transitions = data.flatMap((r) => r.transitions.filter((b) => b.trip === t));
    stats[t] = {
      enter: summary(transitions.map((b) => b.enterMs)),
      back: summary(transitions.map((b) => b.returnMs)),
    };
  }
  assert.equal(identity().observed, build.expected);
  assert.deepEqual(sourceIdentity(), source);
  assert.equal(buildInventory(process.cwd()).digest, outputDigest);
  console.log(stats);
  report.completed = true;
} finally {
  save();
  await browser?.close();
  server.close();
}
