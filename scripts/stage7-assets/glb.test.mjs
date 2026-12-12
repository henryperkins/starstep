import test from "node:test";
import assert from "node:assert/strict";
import { inspectGlbContract } from "../asset-contract-check.mjs";
import { fixture, specifications } from "./fixtures.mjs";
import { invalid } from "./invalid-fixtures.mjs";
import { controls } from "./controls.mjs";

const spec = specifications();
const check = (buffer) => inspectGlbContract(buffer, spec);
test("assigns raw byte contributions once even when 18 clips share one time stream", () => {
  const buf = fixture();
  const { rawAllocation } = check(buf).measurements;
  assert.equal(rawAllocation.animationTracks, 3 * 4 + 18 * 3 * 3 * 4);
  assert.ok(rawAllocation.embeddedImages > 0);
  assert.equal(
    rawAllocation.animationTracks +
      rawAllocation.embeddedImages +
      rawAllocation.geometrySkinAndContainer,
    buf.length,
  );
  assert.equal(rawAllocation.networkTransferBytes, null);
  assert.deepEqual(rawAllocation.planningOverages, []);
});
for (const [name, input, form] of [
  ["fixed ancestor", {}, "ancestor"],
  ["unweighted root in skin", { rootJoint: true }, "unweighted-joint"],
  [
    "reordered skin and normalized integer weights",
    { rootJoint: true, rootLast: true, packedWeights: true },
    "unweighted-joint",
  ],
]) {
  test("accepts " + name + " and measures indexed skinned geometry", () => {
    const r = check(fixture(input)),
      m = r.measurements;
    assert.equal(r.ok, true, JSON.stringify(r.findings));
    assert.equal(m.rootForm, form);
    assert.equal(m.transforms, 27);
    assert.equal(m.deformJoints, 26);
    assert.equal(m.joints, input.rootJoint ? 27 : 26);
    assert.equal(m.triangles, 26);
    assert.equal(m.clips, 18);
    assert.equal(m.usableClips, 18);
    assert.equal(m.textures[0].width, 2);
    assert.equal(m.textures[0].colorSpace, "srgb");
    assert.ok(Math.abs(m.bounds.min[1] + 0.58) < 1e-6);
    assert.equal(m.maxInfluences, 1);
    assert.ok(m.maxBindError < 1e-6);
    assert.equal(m.purpose, "test-only");
  });
}
test("an authored label cannot override either diagnostic generator", () => {
  for (const generator of ["Starstep importer test only", "Starstep contract fixture", "Other"]) {
    const sample = fixture({
      edit: ({ json }) => {
        json.asset.generator = generator;
        json.asset.extras.purpose = "authored";
      },
    });
    const result = check(sample);
    assert.equal(result.ok, true, JSON.stringify(result.findings));
    assert.equal(result.measurements.purpose, generator === "Other" ? "authored" : "test-only");
  }
});

test("an animated parent still needs a weight on referenced geometry", () => {
  const sample = fixture({
    edit: ({ get, attrs }) => {
      // Move the pelvis triangle to the spine. Pelvis motion still reaches its children.
      const joints = get(attrs.JOINTS_0);
      for (let vertex = 0; vertex < 3; vertex++) joints[vertex * 4] = 1;
    },
  });
  const result = check(sample);
  assert.equal(result.ok, false);
  const issue = result.findings.find((f) => f.code === "influence" && f.message.includes("pelvis"));
  assert.equal(issue?.location, "glb/nodes/1");
});

test("a joint weighted only on vertices outside the index stream is unused", () => {
  const sample = fixture({
    rootJoint: true,
    edit: ({ get, primitive }) => {
      // Skip the last scarf triangle while retaining its positions and weights.
      const indices = get(primitive.indices);
      indices.copy(indices, indices.length - 6, 0, 6);
    },
  });
  const result = check(sample);
  assert.equal(result.ok, false);
  const issue = result.findings.find(
    (f) => f.code === "influence" && f.message.includes("scarf.back.R.02"),
  );
  assert.equal(issue?.location, "glb/nodes/26");
});

test("preserves the original 8000-triangle two-material compliance and reports all 18 tracks", () => {
  const r = check(fixture({ rootJoint: true, triangles: 8000, materials: 2 }));
  assert.equal(r.ok, true, JSON.stringify(r.findings));
  const m = r.measurements;
  assert.deepEqual([m.triangles, m.materials, m.joints, m.clips], [8000, 2, 27, 18]);
  assert.equal(m.tracks[17].name, "celebrate_crest");
  assert.equal(m.tracks[17].duration, 0.5);
});
test("each rendered material needs the base atlas even when another material has it", () => {
  const sample = fixture({
    materials: 2,
    edit: ({ json }) => {
      delete json.materials[1].pbrMetallicRoughness.baseColorTexture;
    },
  });
  const result = check(sample);
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.code === "texture" && f.location === "glb/materials/1"));
});

test("rejects an extra clip that the engine would reject at load time", () => {
  const sample = fixture({
    edit: ({ json, animation }) => {
      json.animations.push({ ...animation, name: "unscheduled" });
    },
  });
  const result = check(sample);
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((f) => f.code === "clip"));
});

test("an identity root track alongside actual deform animation is harmless", () => {
  const r = check(
    fixture({
      edit: ({ animation: a, add }) => {
        a.channels.push({ target: { node: 0, path: "rotation" }, sampler: 1 });
        a.samplers.push({
          input: a.samplers[0].input,
          output: add("VEC4", new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1])),
        });
      },
    }),
  );
  assert.equal(r.ok, true, JSON.stringify(r.findings));
});
for (const [name, code, make] of invalid) {
  test("rejects " + name + " at " + code, () => {
    const result = check(make());
    assert.equal(result.ok, false, "unexpected pass for " + name);
    assert.ok(
      result.findings.some((f) => f.code === code && f.severity === "error"),
      JSON.stringify(result.findings.slice(0, 6)),
    );
  });
}
test("bad metadata never escapes as an uncaught parser exception", () => {
  for (const edit of [
    ({ json }) => (json.meshes[0].primitives = null),
    ({ json }) => (json.nodes[0] = null),
    ({ json }) => (json.skins[0].joints = {}),
    ({ json }) => (json.animations[0].channels = [null]),
    ({ json }) => (json.meshes = [{ primitives: [false] }]),
    ({ json }) => (json.images = [null]),
  ])
    assert.equal(check(fixture({ edit })).ok, false);
});

for (const [name, opts] of controls.slice(4, -1))
  test("valid control " + name, () => {
    const r = check(fixture(opts));
    assert.ok(r.ok, JSON.stringify(r.findings));
    if (name === "four-influences") assert.equal(r.measurements.maxInfluences, 4);
    if (name === "color-and-data") assert.equal(r.measurements.textures[1].colorSpace, "linear");
    if (name === "face-morph") assert.equal(r.measurements.morphTargets, 1);
  });
