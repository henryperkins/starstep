// Build, serve and smoke the isolated integrated and Ember QA bundles of the
// scratch copy (a70436f + the crest celebration working tree), the way
// scripts/m3-browser.mjs does: dev smoke first as the baseline, then each
// built bundle behind `npm run preview` with the same guarded environment.
//
//   node prod-smoke.mjs <checkout> <outDir>
import { spawn, spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { randomBytes } from "node:crypto";

const [checkout, out] = process.argv.slice(2);
if (!checkout || !out) throw new Error("usage: node prod-smoke.mjs <checkout> <outDir>");
mkdirSync(out, { recursive: true });
const load = (p) => import(pathToFileURL(join(checkout, p)).href);
const { localEnv, studyEnvironment, studyRoot, serve } = await load("scripts/study-build.mjs");
const { buildInventory } = await load("scripts/device-harness/server.mjs");
const { QA_ID_PATH, findQaPort, stopProcessTree } = await load("scripts/qa-port.mjs");

const candidate = { sha: "a70436f55a7914e579802cc7f906771c7939d7f5", checkout };
// browser-smoke.mjs only writes under /workspace on Linux; earlier QA runs on
// this machine used /workspace/screenshots/<run>.
const shots = "/workspace/screenshots/crest-celebration";
mkdirSync(shots, { recursive: true });
const report = { checkout, base: candidate.sha, tree: "a70436f + crest celebration working tree", runs: [] };
const save = () => writeFileSync(join(out, "prod-smoke.json"), JSON.stringify(report, null, 2) + "\n");
const now = () => new Date().toISOString();

function smoke(kind, origin, baseline) {
  const png = join(shots, kind + ".png");
  const args = [join(checkout, "scripts/browser-smoke.mjs"), origin + "/", png];
  if (baseline) args.push("--baseline", baseline);
  const started = Date.now();
  const result = spawnSync(process.execPath, args, {
    cwd: checkout,
    env: { ...localEnv(candidate), STARSTEP_QA_BUILD: kind === "ember" ? "ember" : "integrated",
      BROWSER_SMOKE_TIMEOUT_MS: "90000" },
    timeout: 240000, encoding: "utf8",
  });
  writeFileSync(join(out, kind + "-smoke.log"), [result.stdout, result.stderr, result.error?.message ?? ""].join("\n"));
  const verdict = JSON.parse(readFileSync(join(shots, kind + ".json"), "utf8"));
  const views = Object.fromEntries(Object.entries(verdict.viewports).map(([name, v]) => [name, {
    status: v.status, hasCanvas: v.hasCanvas, bodyTextLen: v.bodyTextLen, horizontalOverflow: v.horizontalOverflow,
    consoleErrors: v.consoleErrors, pageErrors: v.pageErrors,
  }]));
  return { kind, origin, exit: result.status, seconds: (Date.now() - started) / 1000, views,
    brandWarnings: verdict.brandWarnings, authWarnings: verdict.authWarnings,
    divergesFromBaseline: verdict.divergesFromBaseline ?? null, baselineReasons: verdict.baselineReasons ?? [] };
}

async function devServer() {
  const id = randomBytes(16).toString("hex");
  const port = await findQaPort();
  const origin = "http://127.0.0.1:" + port;
  const fd = openSync(join(out, "dev-server.log"), "wx");
  const child = spawn(process.execPath,
    ["scripts/with-app-env.mjs", "vite", "dev", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
      cwd: checkout, detached: true, stdio: ["ignore", fd, fd],
      // `npm run` would put the local vite on PATH; this spawn has to do it itself.
      env: { ...localEnv(candidate), STARSTEP_QA_ID: id,
        PATH: join(checkout, "node_modules/.bin") + ":" + process.env.PATH },
    });
  closeSync(fd);
  const stop = () => stopProcessTree(child);
  for (let i = 0; i < 150; i++) {
    if (child.exitCode !== null) throw new Error("dev server exited early");
    const r = await fetch(origin + QA_ID_PATH, { signal: AbortSignal.timeout(2000) }).catch(() => null);
    if (r && (await r.text()) === id) return { origin, stop };
    await delay(500);
  }
  await stop();
  throw new Error("dev server readiness timed out");
}

function build(stage) {
  const env = { ...studyEnvironment(candidate, stage), VITE_GROK_EXTENSIONS: "1" };
  const root = studyRoot(candidate, stage);
  mkdirSync(root, { recursive: true });
  const fd = openSync(join(out, stage + "-build.log"), "wx");
  const started = Date.now();
  const child = spawnSync("npm", ["run", "build"], { cwd: checkout, env, stdio: ["ignore", fd, fd], timeout: 600000 });
  closeSync(fd);
  if (child.status !== 0) throw new Error(stage + " build failed; see " + stage + "-build.log");
  const inventory = buildInventory(root);
  const game = inventory.files.filter((f) => f.game);
  return { stage, seconds: (Date.now() - started) / 1000, output: inventory.output, digest: inventory.digest,
    files: inventory.files.length, gameBytes: game.reduce((n, f) => n + f.bytes, 0),
    gameGzip: game.reduce((n, f) => n + f.gzip, 0) };
}

try {
  report.started = now();
  const dev = await devServer();
  try { report.runs.push(smoke("dev", dev.origin)); } finally { await dev.stop(); }
  save();
  for (const stage of ["integrated", "ember"]) {
    const built = build(stage);
    save();
    const server = await serve(candidate, stage, out);
    try {
      report.runs.push({ ...smoke(stage, server.origin, stage === "integrated" ? join(shots, "dev.json") : null), build: built });
    } finally { await server.stop(); }
    save();
  }
  report.finished = now();
  save();
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  report.error = String(error?.stack ?? error);
  save();
  console.error(report.error);
  process.exit(1);
}
