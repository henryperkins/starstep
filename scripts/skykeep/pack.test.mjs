import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { unpack } from "../stage7-assets/binary.mjs";
import { checkProfile, compare, decode, output } from "./pack.mjs";

const bytes = readFileSync(output);
test("the shipped spring decodes at the signed K03 support with its three material roles", async () => {
  const result = await decode(bytes);
  assert.deepEqual([...result.meshes.keys()].sort(), ["BasinEnamel", "BasinMetal", "BasinStone"]);
  assert(result.triangles > 0 && result.triangles <= 14000);
});

for (const [label, mutate] of [
  ["network buffer", (j) => (j.buffers[0].uri = "https://example.invalid/mesh")],
  ["image", (j) => (j.images = [{ bufferView: 0 }])],
  ["animation", (j) => (j.animations = [{}])],
  ["light", (j) => (j.nodes[0].extensions = { KHR_lights_punctual: { light: 0 } })],
  ["camera", (j) => (j.nodes[0].camera = 0)],
  ["skin", (j) => (j.nodes[0].skin = 0)],
  ["orphan", (j) => j.scenes[0].nodes.pop()],
  ["wrong pivot", (j) => (j.nodes[0].translation[2] *= -1)],
  ["mirrored scale", (j) => (j.nodes[0].scale = [-1, 1, 1])],
  ["unbound material", (j) => (j.materials[0].name = "unknown")],
  ["lost UV", (j) => delete j.meshes[0].primitives[0].attributes.TEXCOORD_0],
  ["lost color", (j) => delete j.meshes[0].primitives[0].attributes.COLOR_0],
  [
    "truncated stream",
    (j) => (j.bufferViews[0].extensions.EXT_meshopt_compression.byteLength = bytes.length),
  ],
  ["inflated buffer", (j) => (j.buffers[1].byteLength = 1e8)],
]) {
  test("static asset preflight rejects " + label, () => {
    const { json } = unpack(bytes);
    mutate(json);
    assert.throws(() => checkProfile(json, true), assert.AssertionError);
  });
}

test("round-trip validation detects winding loss and altered vertex paint", async () => {
  const asset = await decode(bytes);
  const copy = await decode(bytes);
  compare(asset, copy);
  const stone = copy.meshes.get("BasinStone");
  const t = stone.index.array.subarray(0, 3);
  t.reverse();
  assert.throws(() => compare(asset, copy), /triangle changed/);
  t.reverse();
  const color = stone.attributes.color;
  color.setX(0, color.getX(0) > 0.5 ? 0 : 1);
  assert.throws(() => compare(asset, copy), /changed color/);
});
test("the three opening assets fit Skykeep's 500 kB allocation", () => {
  const total = ["basin.glb", "greensward.webp", "stonework.webp"].reduce(
    (sum, name) =>
      sum + readFileSync(new URL("../../src/game/art/assets/" + name, import.meta.url)).length,
    0,
  );
  assert(total <= 500000, "opening assets use " + total + " bytes");
});
