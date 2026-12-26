import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { inspectGlbContract, parseCsv } from "./asset-contract-check.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function makeMinimalGlb(gltfJson, paddingBytes = 0) {
  const jsonText = JSON.stringify(gltfJson);
  const rawJson = Buffer.from(jsonText, "utf8");
  const jsonPad = (4 - (rawJson.length % 4)) % 4;
  const jsonChunk = Buffer.concat([rawJson, Buffer.alloc(jsonPad, 0x20)]);

  const binPad = (4 - (paddingBytes % 4)) % 4;
  const binLen = paddingBytes + binPad;
  const hasBin = binLen > 0;
  const totalLen = 12 + 8 + jsonChunk.length + (hasBin ? 8 + binLen : 0);

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // "glTF"
  header.writeUInt32LE(2, 4); // version 2
  header.writeUInt32LE(totalLen, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // "JSON"

  if (!hasBin) return Buffer.concat([header, jsonHeader, jsonChunk]);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binLen, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // "BIN\0"
  return Buffer.concat([header, jsonHeader, jsonChunk, binHeader, Buffer.alloc(binLen)]);
}

function makeNamesOnlyGlb(overrides = {}) {
  const pipAsset = JSON.parse(
    readFileSync(join(REPO_ROOT, "docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json"), "utf8"),
  );
  const pipRig = JSON.parse(
    readFileSync(join(REPO_ROOT, "docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json"), "utf8"),
  );
  const jointNames = overrides.jointNames ?? pipRig.joints.map((j) => j.name);
  const clipNames = overrides.clipNames ?? pipAsset.required_clips;
  const triangleCount = overrides.triangleCount ?? 8000;
  const materialCount = overrides.materialCount ?? 2;
  const paddingBytes = overrides.paddingBytes ?? 0;

  const nodes = jointNames.map((name) => ({ name }));
  const gltf = {
    asset: { version: "2.0" },
    nodes,
    skins: [{ joints: nodes.map((_, i) => i) }],
    materials: Array.from({ length: materialCount }, (_, i) => ({ name: "mat_" + i })),
    accessors: [{ count: triangleCount * 3, componentType: 5123, type: "SCALAR" }],
    meshes: [{ name: "pip_mesh", primitives: [{ attributes: { POSITION: 0 }, indices: 0, material: 0, mode: 4 }] }],
    animations: clipNames.map((name) => ({ name, channels: [], samplers: [] })),
  };
  return makeMinimalGlb(gltf, paddingBytes);
}

test("parseCsv handles quoted fields containing commas and escaped quotes", () => {
  const rows = parseCsv('id,note\r\na,"one, two"\r\nb,"say ""hi"""\n');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { id: "a", note: "one, two" });
  assert.deepEqual(rows[1], { id: "b", note: 'say "hi"' });
});

test("inspectGlbContract rejects names without skin or keyframe data and still reports all declaration overages", () => {
  const pipAsset = JSON.parse(
    readFileSync(join(REPO_ROOT, "docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json"), "utf8"),
  );
  const pipRig = JSON.parse(
    readFileSync(join(REPO_ROOT, "docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json"), "utf8"),
  );

  const okResult = inspectGlbContract(makeNamesOnlyGlb(), { pipAsset, pipRig });
  assert.equal(okResult.ok, false, "An accessor count and 18 empty clips cannot demonstrate a working GLB");
  assert.equal(okResult.measurements.triangles, 8000);
  assert.equal(okResult.measurements.materials, 2);
  assert.equal(okResult.measurements.joints, 27);
  assert.equal(okResult.measurements.clips, 18);

  const badResult = inspectGlbContract(
    makeNamesOnlyGlb({
      triangleCount: 15000,
      materialCount: 4,
      paddingBytes: 360_000,
      clipNames: pipAsset.required_clips.slice(0, 17),
      jointNames: pipRig.joints.slice(0, 26).map((j) => j.name),
    }),
    { pipAsset, pipRig },
  );
  assert.equal(badResult.ok, false);
  assert.ok(badResult.findings.some((f) => f.message.includes("GLB size")));
  assert.ok(badResult.findings.some((f) => f.message.includes("triangle count")));
  assert.ok(badResult.findings.some((f) => f.message.includes("material slots")));
  assert.ok(badResult.findings.some((f) => f.message.includes("missing required joints")));
  assert.ok(badResult.findings.some((f) => f.message.includes("missing required clips")));
});
