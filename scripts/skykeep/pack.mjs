// Rebuild with Blender export in artifacts/game-qa/skykeep and @gltf-transform/cli 4.5.1.
// The --check path needs just the app dependencies and scripts/stage7-assets dependencies.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Box3, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { same, unpack } from "../stage7-assets/binary.mjs";
import { standardReport } from "../stage7-assets/standards.mjs";
import { skykeepBudget } from "./review.mjs";

const root = resolve(import.meta.dirname, "../..");
const input = join(root, "artifacts/game-qa/skykeep/Basin.glb");
export const output = join(root, "src/game/art/assets/basin.glb");
const roles = ["BasinStone", "BasinMetal", "BasinEnamel"];
const meshopt = "EXT_meshopt_compression";
const encoded = [meshopt, "KHR_mesh_quantization"];
const tolerance = 0.0005;

// This profile accepts one self-contained unrigged asset. Check before GLTFLoader
// creates any resources. Hero assets continue to have a separate rig/clip contract.
export function checkProfile(json, packed) {
  const allowed = packed ? encoded : [];
  for (const list of [json.extensionsUsed, json.extensionsRequired]) {
    assert.deepEqual([...(list ?? [])].sort(), allowed, "unexpected extensions");
  }
  for (const key of ["skins", "animations", "cameras", "images", "samplers", "textures"]) {
    assert(!(key in json), "unexpected " + key);
  }
  assert.equal(json.buffers.length, packed ? 2 : 1);
  for (const buffer of json.buffers) {
    assert(!("uri" in buffer), "external or data URI");
    assert(buffer.byteLength <= 4_000_000, "buffer exceeds decode budget");
  }
  if (packed) {
    assert(json.buffers[1].extensions?.[meshopt]?.fallback);
    for (const view of json.bufferViews) {
      const ext = view.extensions?.[meshopt];
      assert(ext?.buffer === 0 && view.buffer === 1, "invalid meshopt source");
      assert(
        Number.isInteger(ext.count) &&
          ext.count > 0 &&
          Number.isInteger(ext.byteStride) &&
          ext.byteStride >= 2 &&
          ext.byteStride <= 256 &&
          ext.count * ext.byteStride === view.byteLength &&
          (view.byteOffset ?? 0) + view.byteLength <= json.buffers[1].byteLength,
        "invalid decoded size",
      );
      assert(
        (ext.byteOffset ?? 0) + ext.byteLength <= json.buffers[0].byteLength,
        "truncated stream",
      );
    }
  }
  assert.equal(json.scenes.length, 1);
  const nodes = json.nodes;
  assert.equal(nodes.length, roles.length, "incomplete spring");
  assert.equal(nodes.length, json.meshes.length);
  assert.equal(nodes.length, json.materials.length);
  assert.deepEqual(
    [...json.scenes[0].nodes].sort(),
    nodes.map((_, i) => i),
    "stray nodes",
  );
  const seen = new Set();
  for (const node of nodes) {
    const name = node.name;
    assert(roles.includes(name) && !seen.has(name), "unknown or duplicate role");
    seen.add(name);
    assert(
      !["children", "skin", "camera", "matrix", "extensions"].some((k) => k in node),
      "unexpected node transform or attachment",
    );
    assert(same(node.translation ?? [], [0, 1, 10]), "wrong pivot");
    assert(same(node.scale ?? [1, 1, 1], [1, 1, 1]), "wrong scale");
    assert(same(node.rotation ?? [0, 0, 0, 1], [0, 0, 0, 1]), "wrong rotation");
    const mesh = json.meshes[node.mesh];
    assert.equal(mesh?.name, name, "incorrect mesh role");
    const primitives = mesh.primitives;
    assert.equal(primitives?.length, 1, "expected one primitive");
    const [p] = primitives;
    assert(
      (p.mode ?? 4) === 4 && Number.isInteger(p.indices) && !p.targets && !p.extensions,
      "expected indexed static triangles",
    );
    assert.equal(json.materials[p.material]?.name, name, "incorrect material role");
    assert.deepEqual(Object.keys(p.attributes).sort(), [
      "COLOR_0",
      "NORMAL",
      "POSITION",
      "TEXCOORD_0",
    ]);
  }
  assert(seen.has("BasinStone"), "missing support");
}

function checkFaces({ index, attributes: { position, normal } }) {
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    n = new Vector3();
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(position, index.getX(i));
    b.fromBufferAttribute(position, index.getX(i + 1));
    c.fromBufferAttribute(position, index.getX(i + 2));
    n.fromBufferAttribute(normal, index.getX(i));
    const face = b.sub(a).cross(c.sub(a));
    assert(face.lengthSq() > 1e-18, "degenerate triangle " + i / 3);
    assert(face.dot(n) > 0, "inverted winding " + i / 3);
  }
}

// The ordinary repository tests run with only the application dependencies.
// Packing and --check also require the isolated Khronos package.
export async function decode(bytes, packed = true) {
  assert(bytes.length <= (packed ? 250000 : 4000000), "asset exceeds size budget");
  checkProfile(unpack(bytes).json, packed);
  // The pinned Khronos validator does not decode EXT_meshopt_compression.
  // Always open the shipped stream with the actual runtime decoder as well.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, "");
  scene.updateMatrixWorld(true);
  const meshes = new Map();
  const bounds = new Box3();
  let triangles = 0;
  for (const mesh of scene.children) {
    assert(mesh.isMesh && mesh.material.name === mesh.name, "lost material role");
    const geo = mesh.geometry;
    const { position, uv, normal, color } = geo.attributes;
    assert(geo.index.count % 3 === 0);
    triangles += geo.index.count / 3;
    assert(
      geo.index.array.every((i) => i < position.count),
      "index outside vertex stream",
    );
    for (const attr of [position, uv, normal, color]) {
      assert(
        attr.count === position.count && attr.array.every(Number.isFinite),
        "invalid vertex data",
      );
    }
    const n = new Vector3();
    for (let i = 0; i < normal.count; i++) {
      assert(Math.abs(n.fromBufferAttribute(normal, i).length() - 1) < 0.01, "invalid normal");
    }
    checkFaces(geo);
    meshes.set(mesh.name, geo);
    bounds.expandByObject(mesh, true);
  }
  assert(
    same(bounds.min.toArray(), [-1.7, 0, 8.3], tolerance) &&
      same(bounds.max.toArray(), [1.7, 1, 11.7], tolerance),
    "outside signed K03 bounds",
  );
  return { meshes, triangles, bounds };
}

async function inspect(bytes, packed = true) {
  const result = await decode(bytes, packed);
  const report = await standardReport(bytes);
  assert(report.status === "passed" && !report.numWarnings, JSON.stringify(report));
  return { ...result, report };
}

// Compare every indexed face. Meshopt can rotate a triangle's first vertex,
// but reversing winding or changing an attribute is a failed round trip.
export function compare(before, after) {
  assert.equal(before.meshes.size, after.meshes.size);
  for (const [name, source] of before.meshes) {
    const dest = after.meshes.get(name);
    assert(dest, "lost " + name);
    const a = source.index.array,
      b = dest.index.array;
    assert.equal(a.length, b.length);
    for (let i = 0; i < a.length; i += 3) {
      assert(
        [0, 1, 2].some(
          (k) =>
            a[i] === b[i + k] &&
            a[i + 1] === b[i + ((k + 1) % 3)] &&
            a[i + 2] === b[i + ((k + 2) % 3)],
        ),
        "triangle changed",
      );
    }
    for (const key of ["position", "normal", "uv", "color"]) {
      const s = source.attributes[key],
        t = dest.attributes[key];
      assert.equal(s.count, t.count);
      assert.equal(s.itemSize, t.itemSize);
      const epsilon = { position: 0.00007, normal: 0.00004, uv: 0.00007, color: 0.002 }[key];
      for (let i = 0; i < s.count; i++) {
        for (let c = 0; c < s.itemSize; c++) {
          assert(
            Math.abs(s.getComponent(i, c) - t.getComponent(i, c)) <= epsilon,
            name + " changed " + key,
          );
        }
      }
    }
  }
}

// Blender 5.3 exports roots alphabetically. Keep the original stone, metal,
// enamel order for deterministic Meshopt streams. checkProfile has already
// established a flat scene with one mesh and one primitive per named role.
export function orderCarvings(json) {
  const { meshes, materials, accessors } = json;
  json.nodes.sort((a, b) => roles.indexOf(a.name) - roles.indexOf(b.name));
  json.meshes = [];
  json.materials = [];
  json.accessors = [];
  const use = (index) => json.accessors.push(accessors[index]) - 1;
  json.scenes[0].nodes = json.nodes.map((node, i) => {
    const mesh = meshes[node.mesh];
    const [prim] = mesh.primitives;
    json.meshes.push(mesh);
    json.materials.push(materials[prim.material]);
    node.mesh = i;
    prim.material = i;
    for (const key of ["POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0"]) {
      prim.attributes[key] = use(prim.attributes[key]);
    }
    prim.indices = use(prim.indices);
    return i;
  });
}

async function encode(bytes) {
  // Resolve the CLI's own SDK. Using its individual transforms instead of the
  // meshopt preset keeps the authored pivots and unit scales intact.
  const cli =
    process.env.GLTF_TRANSFORM_CLI ||
    process.env.PATH.split(delimiter)
      .flatMap((dir) =>
        ["node_modules", "../lib/node_modules"].map((m) =>
          resolve(dir, m, "@gltf-transform/cli/package.json"),
        ),
      )
      .find((p) => existsSync(p));
  assert(cli, "Set GLTF_TRANSFORM_CLI to the installed CLI package.json");
  const req = createRequire(resolve(cli));
  assert.equal(req("./package.json").version, "4.5.1");
  const { NodeIO } = req("@gltf-transform/core");
  const { quantize } = req("@gltf-transform/functions");
  const { EXTMeshoptCompression, KHRMeshQuantization } = req("@gltf-transform/extensions");
  const { MeshoptEncoder } = req("meshoptimizer");
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  const source = await io.binaryToJSON(bytes);
  orderCarvings(source.json);
  const doc = await io.readJSON(source);
  for (const mesh of doc.getRoot().listMeshes()) {
    const [prim] = mesh.listPrimitives();
    // Snap to a subpixel grid without clipping negative or repeating UVs.
    for (const key of ["POSITION", "TEXCOORD_0"]) {
      const array = prim.getAttribute(key).getArray();
      for (let i = 0; i < array.length; i++) array[i] = Math.round(array[i] * 8192) / 8192;
    }
  }
  await doc.transform(
    quantize({ pattern: /^(NORMAL|COLOR_0)$/, quantizeNormal: 16, quantizeColor: 8 }),
  );
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  return Buffer.from(await io.writeBinary(doc));
}

async function main() {
  const args = process.argv.slice(2);
  assert(
    !args.length || (args.length === 1 && args[0] === "--check"),
    "usage: node scripts/skykeep/pack.mjs [--check]",
  );
  const source = args.length ? null : readFileSync(input);
  const before = source && (await inspect(source, false));
  const bytes = source ? await encode(source) : readFileSync(output);
  const after = await inspect(bytes);
  if (before) {
    compare(before, after);
    mkdirSync(dirname(output), { recursive: true });
    if (!existsSync(output) || !readFileSync(output).equals(bytes)) writeFileSync(output, bytes);
  }
  console.log({
    nodes: [...after.meshes.keys()],
    triangles: after.triangles,
    bounds: after.bounds,
    raw: source?.length,
    packed: bytes.length,
    skykeepArtBytes: skykeepBudget(),
    sha256: createHash("sha256").update(bytes).digest("hex"),
    khronos: after.report.status,
    information: after.report.messages.map((m) => m.code),
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
