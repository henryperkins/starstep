// Test data only. A strip of diagnostic triangles, no Pip model or production clips.
import { readReview, writeReview } from "./art-sources.mjs";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { crc32, deflateSync } from "node:zlib";

// Preserve approvals. Deliveries and their private evidence exist only on the
// actual candidate, not on a fixture representing preparation before delivery.
export function pendingRegister(register) {
  return { ...register, shared: register.shared.map(row => ({ ...row, evidence: {} })) };
}

export function emptyHeroRoot(t) {
  const source = resolve(import.meta.dirname, "../..");
  const root = mkdtempSync(join(tmpdir(), "starstep-undelivered-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const pins = JSON.parse(readFileSync(new URL("pins.json", import.meta.url)));
  const integrated = JSON.parse(readFileSync(new URL("integrated-art.json", import.meta.url)));
  const paths = Object.keys({ ...pins.gameFiles, ...pins.required, ...pins.references, ...integrated, "src/game/geometry.ts": true, "docs/verification/m3-campaign-freeze.json": true });
  const copy = path => cpSync(join(source, path), join(root, path), { recursive: true });
  copy("docs/preproduction");
  copy("node_modules/lucide-react/LICENSE");
  const { runtime_path: hero } = specifications().pipAsset;
  for (const path of paths) {
    if (!path.startsWith("docs/preproduction/") && path !== hero && path !== "qa/pip-import.json") copy(path);
  }
  const register = join(root, "docs/preproduction/stage7/asset-inventory.json");
  writeFileSync(register, JSON.stringify(writeReview(pendingRegister(readReview(JSON.parse(readFileSync(register)))))));
  return root;
}

const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../../docs/preproduction/pip-v0.3/data/" + name, import.meta.url)),
  );
export function specifications() {
  return {
    pipRig: read("pip-rig-targets.proposed.json"),
    pipAsset: read("pip-asset-order.proposed.json"),
  };
}

function word(value, big = false) {
  const b = Buffer.alloc(4);
  if (big) b.writeUInt32BE(value);
  else b.writeUInt32LE(value);
  return b;
}
const pad = (bytes, byte = 0) =>
  Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4, byte)]);
export function pack(gltf, binary) {
  const json = pad(Buffer.from(JSON.stringify(gltf)), 32);
  const bin = pad(binary);
  return Buffer.concat([
    Buffer.from("glTF"),
    word(2),
    word(28 + json.length + bin.length),
    word(json.length),
    Buffer.from("JSON"),
    json,
    word(bin.length),
    word(0x004e4942),
    bin,
  ]);
}

function texture(width = 2, height = 2, gamma) {
  const chunk = (key, data) => {
    const contents = Buffer.concat([Buffer.from(key), data]);
    return Buffer.concat([word(data.length, true), contents, word(crc32(contents), true)]);
  };
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk(
      "IHDR",
      Buffer.concat([word(width, true), word(height, true), Buffer.from([8, 2, 0, 0, 0])]),
    ),
    ...(gamma ? [chunk("gAMA", word(gamma, true))] : []),
    chunk(
      "IDAT",
      deflateSync(
        Buffer.from(
          Array.from({ length: height }, () => [
            0,
            ...Array.from({ length: width }, (_, i) =>
              i % 2 ? [90, 130, 210] : [245, 202, 90],
            ).flat(),
          ]).flat(),
        ),
      ),
    ),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// A separate scene root for the skinned mesh avoids relying on its local transform.
// Joint targets are authored in model space. Derive parent-local offsets explicitly.
export function fixture({
  rootJoint = false,
  rootLast = false,
  triangles = 26,
  materials = 1,
  packedWeights = false,
  width = 2,
  gamma,
  edit,
  alter,
} = {}) {
  const { pipRig, pipAsset } = specifications();
  const joints = pipRig.joints;
  const nodes = joints.map((j) => ({ name: j.name, translation: [...j.rest_local_model] }));
  for (const [n, j] of joints.entries()) {
    if (!j.parent) continue;
    const p = joints.findIndex((k) => k.name === j.parent);
    (nodes[p].children ??= []).push(n);
    nodes[n].translation = j.rest_local_model.map((x, k) => x - joints[p].rest_local_model[k]);
  }
  const palette = nodes.map((_, i) => i).slice(1);
  if (rootJoint) {
    if (rootLast) palette.push(0);
    else palette.unshift(0);
  }
  const gltf = {
    asset: {
      version: "2.0",
      generator: "Starstep contract fixture",
      extras: { purpose: "test-only" },
    },
    scene: 0,
    scenes: [{ nodes: [0, nodes.length] }],
    nodes,
    buffers: [],
    bufferViews: [],
    accessors: [],
    meshes: [],
    skins: [],
    animations: [],
    images: [],
    textures: [{ source: 0 }],
    materials: Array.from({ length: materials }, (_, i) => ({
      name: "test-" + i,
      pbrMetallicRoughness: {
        baseColorTexture: { index: 0 },
        metallicFactor: 0,
        roughnessFactor: 0.9,
      },
    })),
  };
  nodes.push({ name: "probes", mesh: 0, skin: 0 });
  const blocks = [];
  function view(bytes, target) {
    const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const index = blocks.length;
    blocks.push(data);
    gltf.bufferViews.push({ buffer: 0, byteLength: data.length, ...(target ? { target } : {}) });
    return index;
  }
  function add(type, data, target, other = {}) {
    const componentType =
      data instanceof Float32Array
        ? 5126
        : data instanceof Uint16Array
          ? 5123
          : data instanceof Int16Array
            ? 5122
            : 5121;
    const n = { VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16, SCALAR: 1 }[type];
    return (
      gltf.accessors.push({
        bufferView: view(data, target),
        componentType,
        count: data.length / n,
        type,
        ...other,
      }) - 1
    );
  }
  const f32 = (...v) => Float32Array.from(v.flat());
  const bindings = palette.flatMap((i) => {
    const [x, y, z] = joints[i].rest_local_model;
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1];
  });
  gltf.skins.push({
    joints: palette,
    skeleton: 0,
    inverseBindMatrices: add("MAT4", f32(bindings)),
  });
  const verts = [],
    normals = [],
    slots = [],
    weights = [],
    uv = [];
  for (let i = 1; i < joints.length; i++) {
    const [x, y, z] = joints[i].rest_local_model;
    const base = joints[i].name.startsWith("foot.") ? -0.58 : y;
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, 1],
    ]) {
      verts.push(x + dx * 0.021, base + dy * 0.042, z);
      normals.push(0, 0, 1);
      slots.push(palette.indexOf(i), 0, 0, 0);
      weights.push(packedWeights ? 255 : 1, 0, 0, 0);
      uv.push((dx + 1) / 2, dy);
    }
  }
  const positions = f32(verts);
  const limits = (op) => [0, 1, 2].map((k) => op(...positions.filter((_, i) => i % 3 === k)));
  const attrs = {
    POSITION: add("VEC3", positions, 34962, { min: limits(Math.min), max: limits(Math.max) }),
    NORMAL: add("VEC3", f32(normals), 34962),
    TEXCOORD_0: add("VEC2", f32(uv), 34962),
    JOINTS_0: add("VEC4", Uint8Array.from(slots), 34962),
    WEIGHTS_0: add(
      "VEC4",
      packedWeights ? Uint8Array.from(weights) : f32(weights),
      34962,
      packedWeights ? { normalized: true } : {},
    ),
  };
  const primitives = [];
  for (let n = 0; n < materials; n++) {
    const first = Math.floor((triangles * n) / materials),
      end = Math.floor((triangles * (n + 1)) / materials);
    const ids = Uint16Array.from(
      { length: (end - first) * 3 },
      (_, k) => (first * 3 + k) % (verts.length / 3),
    );
    primitives.push({
      attributes: { ...attrs },
      indices: add("SCALAR", ids, 34963),
      mode: 4,
      material: n,
    });
  }
  gltf.meshes.push({ primitives });
  gltf.images.push({ mimeType: "image/png", bufferView: view(texture(width, 2, gamma)) });
  const input = add("SCALAR", f32(0, 0.25, 0.5), undefined, { min: [0], max: [0.5] });
  const y = nodes[1].translation[1];
  for (const [i, name] of pipAsset.required_clips.entries()) {
    const output = add("VEC3", f32(0, y, 0, 0, y + (i + 1) * 0.003, 0, 0, y, 0));
    gltf.animations.push({
      name,
      channels: [{ sampler: 0, target: { node: 1, path: "translation" } }],
      samplers: [{ input, output, interpolation: "LINEAR" }],
    });
  }
  const get = (index) => blocks[gltf.accessors[index].bufferView];
  const ctx = {
    json: gltf,
    attrs,
    blocks,
    add,
    view,
    get,
    skin: gltf.skins[0],
    animation: gltf.animations[0],
    primitive: primitives[0],
  };
  edit?.(ctx);
  const list = [];
  let total = 0;
  for (const [i, bytes] of blocks.entries()) {
    gltf.bufferViews[i].byteOffset = total;
    list.push(pad(bytes));
    total += list.at(-1).length;
  }
  const binary = Buffer.concat(list);
  gltf.buffers.push({ byteLength: total });
  alter?.({ ...ctx, binary });
  return pack(gltf, binary);
}
