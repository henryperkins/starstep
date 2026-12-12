// Inspect one or more exported trials locally. No writes, network or dependencies.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { GAME, ART, PIP, ORDER, WINDOWS, ROLES, summary, check } from "./protocol.mjs";

const digest = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex");
const isHash = (h) => /^[a-f0-9]{64}$/.test(h);
const same = (a, b, message) => check(isDeepStrictEqual(a, b), "Inconsistent " + message);
const valid = (ms) => Number.isFinite(ms) && ms >= 0;
const msFields = (record, keys) =>
  check(
    keys.every((key) => valid(record[key])),
    "Invalid measurements",
  );
const nominal = (xs) => xs.every((n) => Number.isFinite(n) && n >= 0);
const modes = ["A", "B"],
  passes = ["cold", "warm"];
export const stepsPerPass = WINDOWS.reduce((n, w) => n + w.end - w.start + 1, 0);
export function verifyTrial(record, expected) {
  same(
    [record.schema, record.game, record.art, record.pip, record.smoke],
    [1, GAME, ART, PIP, false],
    "trial version",
  );
  same(record.order, ORDER, "trial order");
  same(
    record.trials.map((t) => t.mode),
    ORDER,
    "trial repetitions",
  );
  check(
    typeof record.device === "string" && record.device.trim() && typeof record.fit === "boolean",
    "Missing device or scope",
  );
  check(Date.parse(record.completed) >= Date.parse(record.recorded), "Unfinished run");
  const p = record.profile;
  const mobile = p.touch || p.viewport[0] < 820;
  const size = mobile ? 1024 : 2048;
  check(
    p.browser && p.gpu && p.dpr > 0 && p.viewport.length === 2 && p.viewport.every((n) => n > 0),
    "Device profile",
  );
  same(
    [p.antialias, p.shadows, p.shadowMap, p.shadowType, p.toneMapping, p.output, p.three, p.ramp],
    [!mobile, true, [size, size], 1, 0, "srgb", "187", [62, 62, 108, 148, 196, 228, 255, 255]],
    "renderer settings",
  );
  same(p.ratio, Math.min(p.dpr, mobile ? 1.35 : 1.7), "pixel ratio");
  same(
    p.buffer,
    p.viewport.map((n) => Math.floor(n * p.ratio)),
    "buffer size",
  );
  const software = /swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(p.gpu);
  same(record.software, software, "software renderer flag");
  const reference = new Map(),
    profiles = new Map();
  const notes = new Set();
  const sources = { pip: PIP, ...expected };
  const raws = {};
  for (const t of record.trials) {
    msFields(t, ["fetchAndVerifyMs", "warmFetchAndVerifyMs", "contextDecodeAndUploadMs"]);
    for (const load of [t.cold, t.warm]) {
      same(Object.keys(load).sort(), Object.keys(ROLES).sort(), "asset inventory");
      for (const [role, obj] of Object.entries(load)) {
        check(isHash(obj.sha256) && obj.sha256 === sources[role], "Unexpected map " + role);
        check(obj.raw > 0 && valid(obj.fetchMs), "Missing bytes " + role);
        raws[role] ??= obj.raw;
        same(obj.raw, raws[role], "asset length " + role);
        if (!Number.isFinite(obj.transfer) || !Number.isFinite(obj.encoded))
          notes.add("Transfer timing unavailable for at least one asset.");
        else if (load === t.warm && obj.transfer > 0)
          notes.add("At least one warm request used the network.");
        else if (load === t.cold && obj.transfer === 0)
          notes.add("At least one cold request had zero reported transfer.");
      }
    }
    for (const role of Object.keys(ROLES)) {
      const data = t.assetTiming[role];
      msFields(data, ["decodeMs", "uploadAndSyncMs"]);
      const edge = role === "pip" ? 896 : 512;
      same(data.size, [edge, edge], "texture dimensions");
    }
    same(
      t.passes.map((s) => s.name),
      passes,
      "cold and warm order",
    );
    same(
      t.loads.map((l) => l.course),
      [...WINDOWS, ...WINDOWS].map((w) => w.course),
      "course sequence",
    );
    for (const l of t.loads) {
      same(l.fit, record.fit, "geometry scope");
      if (!profiles.has(l.course)) profiles.set(l.course, l.env);
      same(l.env, profiles.get(l.course), "course profile");
    }
    check(
      !isDeepStrictEqual(profiles.get("meadow"), profiles.get("keep")),
      "Course environment did not reset",
    );
    same([t.disposed.geometries, t.disposed.textures], [0, 0], "disposal");
    for (const s of t.passes) {
      same(
        s.windows.map((w) => w.window),
        WINDOWS,
        "recorded trace",
      );
      for (const w of s.windows) {
        const { start, end, id } = w.window;
        const n = end - start + 1;
        const { frameMs, cpuSubmitMs, stepAndSyncMs, counts } = w.raw;
        check(
          [frameMs, cpuSubmitMs, stepAndSyncMs, counts].every((a) => a.length === n),
          "Missing frame in " + id,
        );
        check(
          counts.every(
            (pair) => pair.length === 2 && pair.every((x) => Number.isInteger(x) && x > 0),
          ),
          "Invalid draw counts",
        );
        same(w.intervals, summary(frameMs), "frame summary");
        same(w.cpuSubmit, summary(cpuSubmitMs), "submission summary");
        same(w.stepAndSync, summary(stepAndSyncMs), "step summary");
        same(w.afterFirst, summary(frameMs.slice(1)), "post-entry summary");
        same(w.firstInterval, frameMs[0], "first frame");
        same(w.calls, summary(counts.map((pair) => pair[0])), "calls");
        same(w.triangles, summary(counts.map((pair) => pair[1])), "triangles");
        same([w.after.calls, w.after.triangles], counts.at(-1), "last submission");
        check(w.after.geometries > 0 && w.after.textures > 0, "No resources recorded");
        const g = w.gpu;
        if (g.status === "available") {
          check(g.times.length === n && nominal(g.times), "Invalid timer data");
          same(g.summary, summary(g.times), "timer summary");
        } else {
          check(
            ["incomplete", "unavailable", "disjoint"].includes(g.status),
            "Missing timer status",
          );
          notes.add("GPU timer " + g.status + " in at least one window.");
        }
        check(
          [w.stateDigest, w.transformDigest, w.countsDigest].every(isHash),
          "Missing trace digest",
        );
        same(w.countsDigest, digest(counts), "draw-count digest");
        const signature = [w.stateDigest, w.transformDigest, w.countsDigest, w.first, w.last];
        if (!reference.has(id)) reference.set(id, signature);
        same(signature, reference.get(id), "paired camera, state or draws in " + id);
      }
      const frames = s.windows.flatMap((w) => w.raw.frameMs);
      same(s.intervals, summary(frames), "pass times");
      same(s.cpu, summary(s.windows.flatMap((w) => w.raw.cpuSubmitMs)), "pass submission");
      same(s.fps, 1000 / s.intervals.mean, "fps");
    }
  }
  return { software, notes: [...notes], frames: stepsPerPass * passes.length * ORDER.length, raws };
}

export function aggregate(record) {
  const rows = [];
  for (const pass of passes)
    for (const mode of modes) {
      const runs = record.trials
        .filter((t) => t.mode === mode)
        .map((t) => t.passes.find((s) => s.name === pass));
      const segments = runs.flatMap((r) => r.windows);
      const frame = summary(segments.flatMap((w) => w.raw.frameMs));
      const complete = segments.every((w) => w.gpu.status === "available");
      const gpu = complete ? summary(segments.flatMap((w) => w.gpu.times)) : null;
      const cpu = summary(segments.flatMap((w) => w.raw.cpuSubmitMs));
      const fps = 1000 / frame.mean;
      rows.push({
        pass,
        mode,
        frame,
        cpu,
        gpu,
        fps,
        repeatP95: runs.map((r) => r.intervals.p95),
        slowestFPS: Math.min(...runs.map((r) => r.fps)),
        worstWindowP95: Math.max(...segments.map((w) => w.intervals.p95)),
        slowestWindowFPS: Math.min(...segments.map((w) => w.fps)),
      });
    }
  return rows;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  check(files.length, "Usage — node debrief.mjs path/to/run.json [another.json …]");
  const build = JSON.parse(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), "build.json"), "utf8"),
  );
  const fmt = (x) => x.toFixed(2);
  for (const file of files) {
    const trial = JSON.parse(readFileSync(file, "utf8"));
    const result = verifyTrial(trial, build.expected);
    console.log(
      "\n" +
        trial.device.replace(/\p{Cc}/gu, " ") +
        " · " +
        trial.profile.viewport.join(" × ") +
        " · " +
        (trial.fit ? "separate study" : "signed") +
        " · " +
        result.frames +
        " frames",
    );
    console.log(trial.profile.gpu.replace(/\p{Cc}/gu, " "));
    console.table(
      aggregate(trial).map(({ pass, mode, frame, cpu, gpu, fps, repeatP95, slowestWindowFPS }) => ({
        pass,
        mode,
        p50: fmt(frame.p50),
        p95: fmt(frame.p95),
        p99: fmt(frame.p99),
        "p95 per run": repeatP95.map(fmt).join(" / "),
        fps: fmt(fps),
        "min segment fps": fmt(slowestWindowFPS),
        "CPU p95": fmt(cpu.p95),
        "GPU query p95": gpu ? fmt(gpu.p95) : "—",
      })),
    );
    console.log(
      result.software
        ? "Software rasterizer. Correctness data only."
        : "Confirm the physical model, browser and GPU with the operator. No automatic approval.",
    );
    for (const note of result.notes) console.log(note);
  }
  console.log(
    "\nAll times are milliseconds. Desktop p95 ≤ 20 ms. Phone p95 ≤ 40 ms and sustained ≥ 30 fps in both orientations. Keep the two geometry scopes separate.",
  );
}
