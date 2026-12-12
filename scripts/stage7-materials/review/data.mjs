import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ART,
  GAME,
  PIP,
  FREEZE,
  MAPS,
  ROLES,
  PROFILES,
  ORDER,
  WINDOWS,
  summary,
  check,
} from "../protocol.mjs";
import { rootOf, equal } from "../evidence.mjs";
import { aggregate } from "../debrief.mjs";
import { inspectEvidence, scopes } from "../verify.mjs";
import { notes } from "./notes.mjs";
import { modelParts, figureSamples } from "./figure.mjs";

// Internal, controlled fields only. User-supplied device labels never enter CSV.
const escapeCell = (x) => {
  if (x === null || x === undefined) return "";
  if (typeof x === "number") return String(Math.round(x * 1000000) / 1000000);
  const s = String(x);
  return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};
export function csv(rows) {
  const keys = Object.keys(rows[0]);
  const lines = rows.map((row) => {
    equal(Object.keys(row), keys, "CSV columns");
    return keys.map((k) => escapeCell(row[k])).join(",");
  });
  return [keys.join(","), ...lines, ""].join("\r\n");
}
const stats = (s, prefix) =>
  Object.fromEntries(
    ["n", "p50", "p95", "p99", "mean", "sd", "max"].map((k) => [prefix + "_" + k, s?.[k] ?? null]),
  );
const m = (obj, k) => obj?.[k]?.mean ?? null;
const decimal = (x) => Number(x.toFixed(3));
function visualRow(p, c, verification) {
  const f = c.frames.A,
    g = c.result,
    id = c.id,
    area = c.fit ? "fit" : "signed",
    r = g.byRole;
  const pl = f.pose.player,
    lit = f.lights.lighting[1],
    sample = verification.comparison;
  const intersections = verification.pose.hits;
  return {
    profile: p,
    scope: area,
    shot: id,
    view: notes[area][id][0],
    course: pl.course,
    route: c.input.route ?? "fixture",
    replay_tick: c.input.tick,
    x: pl.x,
    y: pl.y,
    z: pl.z,
    action: pl.action,
    support: pl.support,
    yaw: f.pose.yaw,
    pitch: f.pose.pitch,
    fov: f.camera.fov,
    eye_x: f.camera.eye.x,
    eye_y: f.camera.eye.y,
    eye_z: f.camera.eye.z,
    eye_distance: f.camera.eyeDist,
    sun_x: lit.position[0],
    sun_y: lit.position[1],
    sun_z: lit.position[2],
    pixels: sample.size,
    changed_pixels: sample.changed,
    black_mask_pixels: sample.background,
    changed_black_mask: sample.outside,
    blended_changed: sample.fringe,
    width: f.profile.buffer[0],
    height: f.profile.buffer[1],
    stride: g.stride,
    pip_samples: r.pip.A.n,
    pip_A: m(r.pip, "A"),
    pip_B: m(r.pip, "B"),
    edge_samples: g.edge.A.n,
    outline_A: m(g.edge, "A"),
    outline_B: m(g.edge, "B"),
    seam_samples: g.soil.A?.n ?? 0,
    turf_A: m(g.soil, "A"),
    turf_B: m(g.soil, "B"),
    stone_samples: sample.stoneEdge?.n ?? 0,
    stone_A: sample.stoneEdge?.A,
    stone_B: sample.stoneEdge?.B,
    timber_A: m(r.timber, "A"),
    timber_B: m(r.timber, "B"),
    tablet_A: m(r.tablet, "A"),
    tablet_B: m(r.tablet, "B"),
    lowest_part: verification.pose.low.part,
    min_vs_landing: f.subject.lowestVsSurface,
    expected_bob: f.subject.expectedBob,
    vertices_inside_solid: intersections.reduce((n, o) => n + o.total, 0),
    max_point_depth: Math.max(0, ...intersections.map((o) => o.depth)),
    active_roles: f.roles.length,
    scene_meshes: f.meshes,
    draw_calls: f.draw.calls,
    triangles: f.draw.triangles,
    first: c.first,
    repeat_equal: c.again.color === c.frames[c.first].color,
    native_restored: c.controlRestored,
    folder: "visual/" + verification.path,
  };
}
export function processData(root) {
  const path = join(root, "reports");
  mkdirSync(path, { recursive: true });
  const json = (...p) => JSON.parse(readFileSync(join(root, ...p)));
  const save = (name, data) => writeFileSync(join(path, name), data);
  const serialize = (name, data) => save(name, JSON.stringify(data, null, 2) + "\n");
  const table = (name, rows) => save(name, csv(rows));
  const proof = inspectEvidence(root);
  serialize("verification.json", proof);
  const vis = json("visual", "manifest.json"),
    net = json("network", "manifest.json");
  const build = json("Device", "build.json"),
    pip = json("sources", "pip-craft", "report.json");
  const accepted = modelParts(readFileSync(join(root, "Device", "assets", "Pip.glb")), pip);
  const garment = [],
    sampling = [];
  const visuals = [],
    roles = [],
    frames = [],
    traversals = [],
    timings = [],
    assets = [],
    network = [],
    devices = [];
  const counters = { frames: 0, gpu: 0, contexts: 0, warmAssets: 0, warmNetwork: 0 };
  for (const r of vis.runs) {
    const profile = r.profile;
    for (const c of r.cases) {
      const evidence = proof.frames.find((t) => t.path === rootOf(profile, c));
      const row = visualRow(profile, c, evidence);
      visuals.push(row);
      const parts = figureSamples(accepted, c, (k) =>
        readFileSync(join(root, row.folder, k + ".png")),
      );
      const key = { profile, scope: row.scope, shot: c.id };
      check(parts.fraction > 0.99, "Inspect projection " + row.folder + " " + parts.fraction);
      sampling.push({
        ...key,
        masked: parts.inside,
        matched: parts.matched,
        ratio: parts.fraction,
        interior: parts.parts.reduce((n, p) => n + p.n, 0),
      });
      for (const detail of parts.parts) garment.push({ ...key, ...detail });
      for (const [key, o] of Object.entries(c.result.byRole)) {
        roles.push({
          profile,
          scope: row.scope,
          shot: c.id,
          role: key,
          asset: ROLES[key][0],
          mask_hex: "#" + c.palette[key].toString(16).padStart(6, "0"),
          pixels: o.A.n,
          A_mean: o.A.mean,
          A_p05: o.A.p05,
          A_p50: o.A.p50,
          A_p95: o.A.p95,
          B_mean: o.B.mean,
          B_p05: o.B.p05,
          B_p50: o.B.p50,
          B_p95: o.B.p95,
          A_minus_B: o.A.mean - o.B.mean,
          mean_abs: o.absolute.mean,
          p95_abs: o.absolute.p95,
        });
      }
    }
  }
  for (const r of net.runs)
    for (const q of r.requests)
      network.push({
        profile: r.profile,
        path: q.path,
        raw_bytes: q.raw,
        encoded_bytes: q.encoded,
        transfer_bytes: q.transfer,
        duration_ms: q.ms,
        download_Mbps: 10,
        latency_ms: 100,
        classification: "detached page",
      });
  for (const profile of Object.keys(PROFILES))
    for (const scope of scopes) {
      const t = json("timings", profile + "-" + scope + ".json");
      const rec = { profile, scope, software: t.software };
      for (const row of aggregate(t))
        timings.push({
          ...rec,
          pass: row.pass,
          mode: row.mode,
          ...stats(row.frame, "frame"),
          fps: row.fps,
          p95_run1: row.repeatP95[0],
          p95_run2: row.repeatP95[1],
          p95_spread: Math.abs(row.repeatP95[0] - row.repeatP95[1]),
          slowest_pass_fps: row.slowestFPS,
          worst_segment_p95: row.worstWindowP95,
          slowest_segment_fps: row.slowestWindowFPS,
          ...stats(row.cpu, "cpu_submit"),
          ...stats(row.gpu, "gpu_query"),
        });
      for (const [j, tr] of t.trials.entries()) {
        counters.contexts++;
        const id = { ...rec, sequence: j + 1, mode: tr.mode };
        devices.push({
          ...id,
          fetch_hash_ms: tr.fetchAndVerifyMs,
          context_decode_upload_ms: tr.contextDecodeAndUploadMs,
          warm_fetch_hash_ms: tr.warmFetchAndVerifyMs,
          released_geometries_remaining: tr.disposed.geometries,
          released_textures_remaining: tr.disposed.textures,
        });
        for (const role of Object.keys(ROLES)) {
          const cold = tr.cold[role],
            warm = tr.warm[role],
            cost = tr.assetTiming[role];
          assets.push({
            ...id,
            role,
            raw_bytes: cold.raw,
            encoded_bytes: cold.encoded,
            cold_transfer_bytes: cold.transfer,
            warm_transfer_bytes: warm.transfer,
            cold_fetch_ms: cold.fetchMs,
            warm_fetch_ms: warm.fetchMs,
            decode_ms: cost.decodeMs,
            upload_sync_ms: cost.uploadAndSyncMs,
            width: cost.size[0],
            height: cost.size[1],
            sha256: cold.sha256,
          });
          counters.warmAssets++;
          counters.warmNetwork += warm.transfer ?? 0;
        }
        for (const pass of tr.passes) {
          const group = { ...id, pass: pass.name };
          traversals.push({
            ...group,
            ...stats(pass.intervals, "frame"),
            fps: pass.fps,
            ...stats(pass.cpu, "cpu_submit"),
          });
          for (const w of pass.windows) {
            counters.frames += w.intervals.n;
            counters.gpu += w.gpu.times?.length ?? 0;
            frames.push({
              ...group,
              segment: w.window.id,
              route: w.window.route,
              first_tick: w.window.start,
              last_tick: w.window.end,
              setup_ms: w.setupMs,
              entry_ms: w.firstInterval,
              ...stats(w.intervals, "frame"),
              fps: w.fps,
              after_entry_p95: w.afterFirst.p95,
              ...stats(w.stepAndSync, "simulation"),
              ...stats(w.cpuSubmit, "cpu_submit"),
              gpu_status: w.gpu.status,
              ...stats(w.gpu.summary, "gpu_query"),
              calls_p50: w.calls.p50,
              calls_peak: w.calls.max,
              triangles_p50: w.triangles.p50,
              triangles_peak: w.triangles.max,
              geometry_pre: w.before.geometries,
              textures_pre: w.before.textures,
              geometry_post: w.after.geometries,
              textures_post: w.after.textures,
              state_sha: w.stateDigest,
              transforms_sha: w.transformDigest,
              counts_sha: w.countsDigest,
            });
          }
        }
      }
    }
  for (const [file, rows] of Object.entries({
    visual: visuals,
    roles,
    "pip-parts": garment,
    "pip-samples": sampling,
    network,
    assets,
    contexts: devices,
    traversals,
    "frame-times": frames,
    summary: timings,
  }))
    table(file + ".csv", rows);
  const primary = visuals.filter((v) => v.scope === "signed");
  const compare = (k) => ({
    A: primary.filter((v) => v[k + "_A"] > v[k + "_B"]).length,
    B: primary.filter((v) => v[k + "_A"] < v[k + "_B"]).length,
    tied: primary.filter((v) => v[k + "_A"] != null && v[k + "_A"] === v[k + "_B"]).length,
    absent: primary.filter((v) => v[k + "_A"] == null).length,
  });
  const sums = Object.fromEntries(
    ["pixels", "changed_pixels", "black_mask_pixels", "changed_black_mask", "blended_changed"].map(
      (k) => [k, visuals.reduce((n, v) => n + v[k], 0)],
    ),
  );
  const overview = {
    signed: {
      n: primary.length,
      outline: compare("outline"),
      turf: compare("turf"),
      pip: compare("pip"),
      stone: compare("stone"),
    },
    all: sums,
    counters,
    transfer: proof.transfer[0].art,
    devicePage: proof.transfer[0].devicePage,
    captures: proof.checks,
    overall: { contexts: devices.length, segments: frames.length, traversals: traversals.length },
  };
  equal(overview.signed.outline, { A: 12, B: 24, tied: 0, absent: 0 }, "Pip finding");
  equal(overview.signed.turf, { A: 25, B: 0, tied: 1, absent: 10 }, "turf finding");
  check(counters.frames === proof.checks.intervals, "Missing measurements");
  serialize("overview.json", overview);
  const profiles = Object.fromEntries(vis.runs.map((r) => [r.profile, r.info.profile]));
  const rolesUsed = Object.fromEntries(
    Object.entries(ROLES).map(([k, [role, roughness]]) => [
      k,
      {
        role,
        B_roughness: roughness,
        B_metalness: 0,
        A_gradient: "signed",
        source: MAPS[k] ?? ["pip-craft", "pip-craft.glb"],
        sha256: k === "pip" ? PIP : build.expected[k],
        ...vis.runs[0].info.assets[k],
      },
    ]),
  );
  serialize("material-profile.json", {
    name: "ART-02 material trial",
    date: "2026-12-12",
    revisions: { runtime: GAME, art: ART, freeze: FREEZE },
    lab: proof.lab,
    status: "Open for physical measurements and owner decision",
    recommendation: "Retain A as working default",
    approved: null,
    exceptionReview: [
      "M01 side penetration",
      "M07 slide penetration",
      "signed cap extends beyond collision",
      "signed G1 is open",
    ],
    A: { material: "MeshToonMaterial", gradient: profiles.desktop.ramp },
    B: { material: "MeshStandardMaterial", metalness: 0 },
    both: {
      baseTint: "#ffffff",
      emission: "#000000",
      colorSpace: "srgb",
      maps: "baked",
      toneMapping: "NoToneMapping",
      shadows: "PCFShadowMap",
      fill: { type: "HemisphereLight", intensity: 1.15 },
      key: {
        type: "DirectionalLight",
        intensity: 2.35,
        position: ["player.x + 16", 26, "player.z + 10"],
        target: ["player.x", 0, "player.z"],
      },
    },
    studio: {
      roles: rolesUsed,
      profiles,
      arrival: vis.runs[0].cases[0].source,
      approvedFigure: { triangles: pip.triangles, vertices: pip.vertices, rawBytes: pip.bytes },
      scopes: {
        signed: "Native level buffers with role UVs and material slots",
        fit: "Separate archived surface and seal forms with signed supports",
      },
      order: ORDER,
      windows: WINDOWS,
      raw: "../timings",
      visual: "../visual/manifest.json",
    },
    provisional: {
      desktopP95ms: 20,
      phoneP95ms: 40,
      phoneFps: 30,
      heroRawBytes: 350000,
      heroTransferKB: 350,
      startupKB: 3000,
      uncachedCourseKB: 4000,
      bandwidthMbps: 10,
      latencyMs: 100,
    },
  });
  const initial = assets.filter((r) => r.role === "pip");
  const entry = summary(initial.map((v) => v.decode_ms)),
    upload = summary(initial.map((v) => v.upload_sync_ms));
  console.log(
    "Views",
    visuals.length,
    "segments",
    frames.length,
    "frames",
    counters.frames,
    "Pip median decode and sync",
    decimal(entry.p50),
    decimal(upload.p50),
  );
  return {
    overview,
    visuals,
    roles,
    network,
    assets,
    devices,
    frames,
    traversals,
    timings,
    profiles,
    garment,
    sampling,
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  processData(resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), "../..")));
}
