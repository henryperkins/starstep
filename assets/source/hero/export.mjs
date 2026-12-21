// Core glTF 2.0 only. The production actor needs no plug-ins or decoders.
// Run with node assets/source/hero/export.mjs. The previous accepted study is
// intentionally never read or overwritten. Its derivative source is editable.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname } from "node:path";
import { inspectGlbContract } from "../../../scripts/stage7-assets/glb.mjs";
import { standardReport } from "../../../scripts/stage7-assets/standards.mjs";
import pipRig from "../../../docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json" with { type: "json" };
import pipAsset from "../../../docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json" with { type: "json" };
import palette from "../../../docs/preproduction/pip-v0.3/data/pip-palette.json" with { type: "json" };
import { paintAtlas } from "./atlas.mjs";
import { expressions, knit, skeleton } from "./skin.mjs";
import { actions } from "./animation.mjs";

const project = new URL("../../../", import.meta.url);
const sizes = { VEC3: 3, VEC4: 4, VEC2: 2, SCALAR: 1, MAT4: 16 };
const types = { 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5126: Float32Array };
const align = n => (n + 3) & ~3;

export function courier({ size = 672, quality = 77 } = {}) {
  const atlas = paintAtlas(palette);
  const appearance = atlas.jpeg(size, quality);
  const { nodes, inverse } = skeleton();
  const doc = {
    asset: { version: "2.0", generator: "STARSTEP • Courier workshop", copyright: "STARSTEP" },
    scene: 0, scenes: [{ name: "Courier", nodes: [0] }], nodes, skins: [], meshes: [],
    materials: [{ name: "Fox and fibre", pbrMetallicRoughness: {
      baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.92,
    } }],
    images: [], textures: [{ source: 0 }],
    buffers: [], bufferViews: [], accessors: [], animations: [],
  };
  const chunks = [];
  let cursor = 0;
  function put(bytes) {
    const start = cursor;
    chunks.push(bytes);
    cursor += bytes.length;
    if (align(cursor) !== cursor) {
      chunks.push(Buffer.alloc(align(cursor) - cursor));
      cursor = align(cursor);
    }
    return start;
  }
  const view = (bytes, extra) => doc.bufferViews.push({
    buffer: 0, byteOffset: put(bytes), byteLength: bytes.length, ...extra,
  }) - 1;
  const keys = new Map();
  let animationView = -1, start;
  function stream(raw, type, componentType, { bounds, target, normalized, animated } = {}) {
    const width = sizes[type];
    assert.equal(raw.length % width, 0);
    assert(raw.every(Number.isFinite));
    const values = new types[componentType](raw);
    const bytes = Buffer.from(values.buffer);
    // Tracks of the same shape can share key arrays and input schedules.
    const key = animated && [type, componentType, bytes.toString("base64")].join(":");
    if (key && keys.has(key)) return keys.get(key);
    const entry = {
      bufferView: animated ? animationView : view(bytes, target && { target }),
      componentType, count: raw.length / width, type,
    };
    if (animated) entry.byteOffset = put(bytes) - start;
    if (normalized) entry.normalized = true;
    if (bounds) {
      entry.min = Array(width).fill(Infinity);
      entry.max = Array(width).fill(-Infinity);
      values.forEach((x, i) => {
        const k = i % width;
        entry.min[k] = Math.min(entry.min[k], x);
        entry.max[k] = Math.max(entry.max[k], x);
      });
    }
    const id = doc.accessors.push(entry) - 1;
    if (key) keys.set(key, id);
    return id;
  }
  const positions = data => stream(data, "VEC3", 5126, { target: 34962, bounds: true });
  const skin = { name: "Pip", skeleton: 0, joints: nodes.map((_, i) => i),
    inverseBindMatrices: stream(inverse, "MAT4", 5126) };
  doc.skins.push(skin);
  for (const { name, p, n, uv, joints, w, triangles, deltas } of knit(atlas.uv)) {
    const primitive = {
      attributes: {
        POSITION: positions(p), NORMAL: stream(n, "VEC3", 5126, { target: 34962 }),
        TEXCOORD_0: stream(uv, "VEC2", 5123, { target: 34962, normalized: true }),
        JOINTS_0: stream(joints, "VEC4", 5121, { target: 34962 }),
        WEIGHTS_0: stream(w, "VEC4", 5121, { target: 34962, normalized: true }),
      },
      material: 0, indices: stream(triangles, "SCALAR", 5123, { target: 34963 }),
    };
    const mesh = { name, primitives: [primitive] };
    if (deltas.length) {
      primitive.targets = deltas.map(d => ({ POSITION: positions(d) }));
      mesh.weights = expressions.map(() => 0);
      mesh.extras = { targetNames: expressions };
    }
    doc.scenes[0].nodes.push(doc.nodes.length);
    doc.nodes.push({ name, mesh: doc.meshes.length, skin: 0 });
    doc.meshes.push(mesh);
  }
  const geometry = cursor;
  doc.images.push({ mimeType: "image/jpeg", bufferView: view(appearance) });
  // A single buffer view, aligned, accommodates both time and transform data.
  animationView = doc.bufferViews.length;
  start = cursor;
  for (const clip of pipAsset.required_clips) {
    const { name, tracks } = actions.find(a => a.name === clip);
    const samplers = [], channels = [];
    for (const { node, path, times, keys } of tracks) {
      const input = stream(times, "SCALAR", 5126, { bounds: true, animated: true });
      const rows = keys.flat();
      let output;
      if (path === "rotation")
        output = stream(rows.map(v => Math.round(v * 32767)), "VEC4", 5122, { normalized: true, animated: true });
      else if (path === "weights")
        output = stream(rows.map(v => Math.round(v * 255)), "SCALAR", 5121, { normalized: true, animated: true });
      else output = stream(rows, "VEC3", 5126, { animated: true });
      let sampler = samplers.findIndex(s => s.input === input && s.output === output);
      if (sampler < 0) sampler = samplers.push({ input, output }) - 1;
      channels.push({ sampler, target: { node, path } });
    }
    doc.animations.push({ name, channels, samplers });
  }
  doc.bufferViews.push({ buffer: 0, byteOffset: start, byteLength: cursor - start });
  doc.buffers.push({ byteLength: cursor });
  const header = Buffer.from(JSON.stringify(doc));
  const bytes = Buffer.alloc(28 + align(header.length) + cursor);
  const uint = (value, at) => bytes.writeUInt32LE(value, at);
  bytes.write("glTF");
  uint(2, 4);
  uint(bytes.length, 8);
  uint(align(header.length), 12);
  bytes.write("JSON", 16);
  header.copy(bytes, 20);
  const binary = align(header.length) + 20;
  bytes.fill(32, 20 + header.length, binary);
  uint(cursor, binary);
  bytes.write("BIN\x00", binary + 4);
  Buffer.concat(chunks).copy(bytes, binary + 8);
  const allocation = { bytes: bytes.length, geometry, atlas: appearance.length, keys: cursor - start,
    header: binary + 8, size, quality };
  return { bytes, allocation };
}

export async function inspect(bytes) {
  const { measurements, findings, ok } = inspectGlbContract(bytes, { pipAsset, pipRig });
  const standards = await standardReport(bytes);
  return {
    sha256: createHash("sha256").update(bytes).digest("hex"),
    ok: ok && standards.status === "passed" && !standards.numWarnings, measurements, findings, standards,
  };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { bytes, allocation } = courier();
  const result = await inspect(bytes);
  console.log(JSON.stringify({ allocation, ...result }, null, 2));
  assert(result.ok, "GLB must pass both importers before export");
  const file = fileURLToPath(new URL(pipAsset.runtime_path, project));
  if (process.argv.includes("--check")) {
    assert.deepEqual(readFileSync(file), bytes, "Rebuild the courier before checking in");
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
}
