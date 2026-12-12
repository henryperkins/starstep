import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import {
  ART,
  GAME,
  PIP,
  ORDER,
  WINDOWS,
  ROLES,
  MAPS,
  CASES,
  confirmPair,
  summary,
  keyOf,
} from "./protocol.mjs";
import { portableSha, sha } from "./digest.mjs";
import { contacts, sha256, verifyProfile } from "./evidence.mjs";
import { rgba } from "./pixels.mjs";
import { aggregate, stepsPerPass, verifyTrial } from "./debrief.mjs";
import { projectParts } from "./review/figure.mjs";
import { timingComparison } from "./review/report.mjs";
import { serveReview } from "./review/serve.mjs";
import { serve } from "./serve.mjs";

const profile = {
  viewport: [390, 844],
  buffer: [526, 1139],
  touch: true,
  ratio: 1.35,
  dpr: 2,
  output: "srgb",
  three: "187",
  antialias: false,
  shadows: true,
  shadowType: 1,
  ramp: [62, 62, 108, 148, 196, 228, 255, 255],
  toneMapping: 0,
  shadowMap: [1024, 1024],
  gpu: "SwiftShader test fixture",
  browser: "Test browser",
};
function pair() {
  const base = {
    camera: { eye: [0, 2, 3] },
    lights: { shadow: 1024 },
    scene: "full",
    support: "boxes",
    state: "replay",
    pose: { foot: 0 },
    contact: { surface: 1.5 },
    profile,
    draw: { calls: 52, triangles: 100 },
    samples: "buffers",
    subject: { vertices: 5649 },
    input: { tick: 2349 },
    roles: ["pip", "timber"],
  };
  const a = { ...structuredClone(base), mode: "A", color: "toon" };
  const b = { ...structuredClone(base), mode: "B", color: "matte" };
  return [a, b, { mode: "A", scene: a.scene, color: a.color }];
}
test("the order counterbalances materials and covers the three signed replay segments", () => {
  assert.deepEqual(ORDER, ["A", "B", "B", "A"]);
  assert.equal(stepsPerPass, 240);
  assert.deepEqual(
    WINDOWS.map((w) => w.end - w.start + 1),
    [60, 120, 60],
  );
  assert.ok(
    Object.values(CASES)
      .filter((c) => c.route)
      .every((c) =>
        WINDOWS.some((w) => w.route === c.route && w.start <= c.tick && c.tick <= w.end),
      ),
  );
  assert.deepEqual(
    Object.keys(CASES).filter((k) => CASES[k].fit),
    ["crown", "deck", "gate"],
  );
});
test("nearest-rank percentiles retain stalls, with population deviation and no interpolation", () => {
  const sample = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.deepEqual([summary(sample).p50, summary(sample).p95, summary(sample).p99], [50, 95, 99]);
  assert.equal(summary([0, 4]).sd, 2);
  assert.equal(sample[0], 100);
  for (const bad of [[], [NaN], [-1], [Infinity], [1, null]])
    assert.throws(() => summary(bad), /samples/);
});
test("the material cache includes role, paint, mode, vertex colors, tint and emission", () => {
  const unique = new Set([
    keyOf("meadow", "A", 2),
    keyOf("sod", "A", 2),
    keyOf("meadow", "B", 2),
    keyOf("meadow", "A", 3),
    keyOf("meadow", "A", 2, true),
    keyOf("meadow", "A", 2, false, 1),
    keyOf("meadow", "A", 2, false, 0xffffff, 1),
  ]);
  assert.equal(unique.size, 7);
  assert.equal(keyOf("meadow", "A", 2), keyOf("meadow", "A", 2, false, 0xffffff, 0));
  assert.throws(() => keyOf("constructor", "A", 4));
  assert.throws(() => keyOf("meadow", "C", 0));
  for (const [role, [, rough]] of Object.entries(ROLES))
    assert.deepEqual(JSON.parse(keyOf(role, "B", 2)).at(-1), [rough, 0]);
});
test("handset HTTP checksum agrees with Node for padding boundaries, typed views and a GLB-sized payload", async () => {
  for (const n of [0, 1, 55, 56, 63, 64, 65, 1023, 8192, 333756]) {
    const bytes = randomBytes(n + 19).subarray(19);
    assert.equal(portableSha(bytes), sha256(bytes));
    assert.equal(await sha(bytes), sha256(bytes));
  }
});
test("the original and return renders must match for either first material", () => {
  const [a, b, again] = pair();
  confirmPair(a, b, again);
  confirmPair(a, b, b);
  for (const bad of [
    { ...again, color: "bad" },
    { ...again, mode: "B" },
    { ...again, scene: "changed" },
  ])
    assert.throws(() => confirmPair(a, b, bad), /Repeat/);
  assert.throws(() => confirmPair(a, { ...b, color: a.color }, again), /pixels/);
  assert.throws(() => confirmPair(b, a, b), /order/);
});
for (const field of [
  "camera",
  "lights",
  "scene",
  "support",
  "state",
  "pose",
  "contact",
  "profile",
  "draw",
  "samples",
  "subject",
  "input",
  "roles",
]) {
  test("a change in " + field + " invalidates the pair", () => {
    const p = pair();
    p[1][field] = null;
    assert.throws(() => confirmPair(...p), /mismatch|Role/);
  });
}
test("the signed phone quality settings include the real capped render size", () => {
  verifyProfile("portrait", profile);
  assert.throws(() => verifyProfile("portrait", { ...profile, buffer: [780, 1688] }), /buffer/);
  assert.throws(() => verifyProfile("portrait", { ...profile, shadowMap: [2048, 2048] }), /PCF/);
  assert.throws(() => verifyProfile("portrait", { ...profile, toneMapping: 1 }), /renderer/);
});
test("world-space contact distinguishes a shared plane and rounding noise from a penetration", () => {
  const positions = [
    { local: [0, 0, 0], part: "sole" },
    { local: [0, -0.0000001, 0], part: "sole" },
    { local: [0, -0.043, 0], part: "paw" },
  ];
  const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -8, 1.5, 14, 1];
  const solids = [{ index: 7, min: [-9.2, 1.1, 12.8], max: [-6.8, 1.5, 15.2] }];
  const result = contacts(positions, matrix, solids);
  assert.deepEqual(result.hits[0].counts, { paw: 1 });
  assert.ok(Math.abs(result.hits[0].depth - 0.043) < 1e-9);
  assert.equal(result.low.part, "paw");
  matrix[13] = 2;
  assert.equal(contacts(positions, matrix, solids).hits.length, 0);
});
test("the PNG reader decodes all five row filters and rejects a changed size", () => {
  const head = Buffer.from(
    "89504e470d0a1a0a0000000d494844520000000200000005080600000000000000",
    "hex",
  );
  const a = [22, 23, 24, 255],
    b = [40, 41, 42, 255];
  const row = [...a, ...b];
  const data = Buffer.from([
    0,
    ...row,
    1,
    ...a,
    18,
    18,
    18,
    0,
    2,
    ...new Array(8).fill(0),
    3,
    ...a.map((x) => x - Math.floor(x / 2)),
    9,
    9,
    9,
    0,
    4,
    ...new Array(8).fill(0),
  ]);
  const zipped = deflateSync(data);
  const chunk = Buffer.alloc(8);
  chunk.writeUInt32BE(zipped.length);
  chunk.write("IDAT", 4);
  const sample = Buffer.concat([head, chunk, zipped, Buffer.alloc(4)]);
  assert.deepEqual(rgba(sample, 2, 5), Buffer.from(Array(5).fill(row).flat()));
  assert.throws(() => rgba(sample, 1, 1), /RGBA8/);
});
test("the kit serves cacheable assets only from the explicit allowlist and refuses uploads", async () => {
  const server = await serve(dirname(fileURLToPath(import.meta.url)));
  const base = "http://127.0.0.1:" + server.address().port;
  try {
    const response = await fetch(base + "/");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.match(response.headers.get("content-security-policy"), /frame-ancestors 'none'/);
    await response.arrayBuffer();
    for (const path of [
      "/serve.mjs",
      "/build.json",
      "/assets/../protocol.mjs",
      "/trial.css/foo.js",
      "/assets/%2f..%2fserve.mjs",
    ])
      assert.equal((await fetch(base + path)).status, 404);
    assert.equal((await fetch(base + "/", { method: "POST" })).status, 404);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test("the optional local reader serves only review assets on loopback", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "art02-reader-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, "Review.html"), "Review");
  writeFileSync(join(root, "Trial.pdf"), "PDF");
  writeFileSync(join(root, "Decision.md"), "Private");
  const server = await serveReview(root);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  assert.equal(server.address().address, "127.0.0.1");
  const base = "http://127.0.0.1:" + server.address().port;
  assert.equal(await (await fetch(base + "/")).text(), "Review");
  const head = await fetch(base + "/Trial.pdf", { method: "HEAD" });
  assert.equal(head.headers.get("content-type"), "application/pdf");
  assert.equal(await head.text(), "");
  for (const file of [
    "Decision.md",
    "tools/README.md",
    "Study.png",
    "timings/manifest.json",
    "%2e%2e%2fReview.html",
  ])
    assert.equal((await fetch(base + "/" + file)).status, 404);
  assert.equal((await fetch(base + "/", { method: "POST" })).status, 404);
});

const maps = Object.fromEntries(Object.keys(MAPS).map((k) => [k, sha256(k)]));
function example() {
  const trial = (mode, i) => {
    const cold = {},
      warm = {},
      assetTiming = {};
    for (const [k, hash] of Object.entries({ pip: PIP, ...maps })) {
      cold[k] = { sha256: hash, raw: 9, encoded: 8, transfer: 308, fetchMs: 0.5 };
      warm[k] = { ...cold[k], transfer: 0 };
      const n = k === "pip" ? 896 : 512;
      assetTiming[k] = { decodeMs: 1, uploadAndSyncMs: 1, size: [n, n] };
    }
    const loads = [...WINDOWS, ...WINDOWS].map((w) => ({
      course: w.course,
      env: { id: w.course },
      fit: false,
    }));
    const passes = ["cold", "warm"].map((name, p) => {
      const windows = WINDOWS.map((window) => {
        const n = window.end - window.start + 1;
        const frameMs = new Array(n).fill(10 + i + p),
          cpuSubmitMs = new Array(n).fill(1);
        const counts = Array.from({ length: n }, () => [50, 500]);
        return {
          window,
          raw: { frameMs, cpuSubmitMs, stepAndSyncMs: cpuSubmitMs, counts },
          intervals: summary(frameMs),
          cpuSubmit: summary(cpuSubmitMs),
          stepAndSync: summary(cpuSubmitMs),
          afterFirst: summary(frameMs.slice(1)),
          firstInterval: frameMs[0],
          calls: summary(counts.map((x) => x[0])),
          triangles: summary(counts.map((x) => x[1])),
          after: { geometries: 22, textures: 33, calls: 50, triangles: 500 },
          gpu: { status: "unavailable" },
          first: { a: 0 },
          last: { a: 1 },
          stateDigest: sha256("state"),
          transformDigest: sha256("camera"),
          countsDigest: sha256(JSON.stringify(counts)),
        };
      });
      const intervals = summary(windows.flatMap((w) => w.raw.frameMs));
      return {
        name,
        windows,
        intervals,
        cpu: summary(windows.flatMap((w) => w.raw.cpuSubmitMs)),
        fps: 1000 / intervals.mean,
      };
    });
    return {
      mode,
      cold,
      warm,
      passes,
      fetchAndVerifyMs: 8,
      warmFetchAndVerifyMs: 6,
      contextDecodeAndUploadMs: 21,
      assetTiming,
      loads,
      disposed: { textures: 0, geometries: 0 },
    };
  };
  return {
    game: GAME,
    art: ART,
    pip: PIP,
    schema: 1,
    profile,
    device: "Example",
    software: true,
    smoke: false,
    fit: false,
    recorded: "2026-01-01T00:01Z",
    completed: "2026-01-01T00:02Z",
    order: ORDER,
    trials: ORDER.map(trial),
  };
}
test("the results reader counts frames by material and treats absent GPU queries as missing", () => {
  const record = example();
  const result = verifyTrial(record, maps);
  assert.equal(result.frames, 1920);
  const rows = aggregate(record);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].frame.n, 480);
  assert.deepEqual(rows[0].repeatP95, [10, 13]);
  assert.equal(rows[0].gpu, null);
  assert.equal(rows[1].frame.p95, 12);
  assert.match(result.notes[0], /unavailable/);
});
test("stale art, altered timing and unequal replays cannot qualify as a valid run", () => {
  for (const edit of [
    (d) => (d.trials[0].warm.pip.sha256 = sha256("earlier proxy")),
    (d) => d.trials[0].cold.meadow.raw++,
    (d) => d.trials[0].passes[0].windows[0].raw.frameMs.pop(),
    (d) => (d.trials[0].passes[0].windows[0].transformDigest = sha256("movement")),
    (d) => d.trials[1].passes[1].windows[1].first.a++,
    (d) => d.trials[1].passes[1].windows[1].raw.counts[0][0]++,
    (d) => d.trials[0].passes[0].intervals.p95++,
    (d) => (d.trials[0].mode = "B"),
    (d) => d.trials[2].disposed.textures++,
    (d) => (d.trials[3].loads[0].fit = true),
    (d) => (d.software = false),
    (d) => (d.smoke = true),
  ]) {
    const record = example();
    edit(record);
    assert.throws(() => verifyTrial(record, maps));
  }
});

test("part labels use camera projection, front faces and the closest visible triangle", () => {
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const eye = {
    source: { pose: { hero: identity }, camera: { projection: identity, view: identity } },
    frames: { A: { profile: { buffer: [16, 16] } } },
  };
  const sample = {
    points: [
      [-1, -1, 0.5],
      [1, -1, 0.5],
      [0, 1, 0.5],
      [-1, -1, -0.5],
      [1, -1, -0.5],
      [0, 1, -0.5],
    ],
    triangles: [
      [0, 1, 2, 1],
      [3, 4, 5, 2],
      [5, 4, 3, 3],
    ],
  };
  const frame = projectParts(sample, eye);
  assert.equal(frame[8 * 16 + 8], 2);
  assert.equal(frame[0], 0);
  const moved = structuredClone(eye);
  moved.source.pose.hero[12] = 0.95;
  assert.equal(projectParts(sample, moved)[8 * 16 + 8], 0);
  assert.equal(frame.includes(3), false);
});

test("the timing report separates fitted geometry, ties and overlapping repeats", () => {
  const rows = [];
  for (const profile of ["desktop", "portrait", "landscape"]) {
    for (const pass of ["cold", "warm"]) {
      const group = { profile, pass, scope: "signed" };
      rows.push(
        { ...group, mode: "B", frame_p95: 9, p95_run1: 10, p95_run2: 8 },
        { ...group, mode: "A", frame_p95: 5, p95_run1: 4, p95_run2: 6 },
        { ...group, scope: "fit", mode: "B", frame_p95: 2, p95_run1: 3, p95_run2: 1 },
      );
    }
  }
  rows[1].frame_p95 = 11;
  rows[1].p95_run1 = 12;
  rows[4].frame_p95 = 9;
  rows[4].p95_run2 = 10;
  assert.deepEqual(timingComparison(rows), { pairs: 6, lowerA: 4, lowerB: 1, tied: 1, overlap: 2 });
  assert.throws(() => timingComparison(rows.slice(1)), /Incomplete timing pair/);
  rows[0].p95_run1 = null;
  assert.throws(() => timingComparison(rows), /Missing repeat p95/);
});
