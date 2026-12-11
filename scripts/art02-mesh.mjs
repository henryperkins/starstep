/** Checks specific to the unrigged, faceted Pip proxy, before accepting a capture. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Matrix4, Triangle, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const rigPath = new URL("../docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json", import.meta.url);
const rig = JSON.parse(readFileSync(rigPath, "utf8"));
const pelvis = rig.joints.find((joint) => joint.name === "pelvis").rest_local_model;

function checkShells(meshes) {
  const counts = {};
  const torso = [];
  const tailEdges = new Map();
  const seat = new Vector3().fromArray(pelvis);
  const cap = new Set();
  let total = 0;
  for (const { name, positions, indices } of meshes) {
    const vertices = [];
    const center = new Vector3();
    for (let i = 0; i < positions.length; i += 3) {
      const point = new Vector3().fromArray(positions, i);
      vertices.push(point);
      center.add(point);
    }
    center.divideScalar(vertices.length);
    for (let i = 0; i < indices.length; i += 3) {
      const a = vertices[indices[i]];
      const b = vertices[indices[i + 1]];
      const c = vertices[indices[i + 2]];
      const triangle = new Triangle(a, b, c);
      const normal = triangle.getNormal(new Vector3());
      // Each proxy part is star-shaped around its vertex mean. The open
      // inner-ear patches instead have a designated +Z viewing direction.
      const facing = name.startsWith("body-inner-ear-") ? normal.z : normal.dot(a.clone().sub(center));
      assert.ok(facing > 0, `${name} triangle ${i / 3} is inward or degenerate`);
      if (name === "body-torso") torso.push(triangle);
      if (name.startsWith("body-tail-")) {
        const corners = [a, b, c];
        if (corners.some((p) => p.distanceTo(seat) < 1e-6)) {
          for (const point of corners) cap.add(point);
        }
        // Material groups duplicate positions. Pair the edges by position
        // so a gap, reversed seam, or extra internal cap fails the check.
        for (const [from, to] of [[a, b], [b, c], [c, a]]) {
          const edge = `${from.toArray()}>${to.toArray()}`;
          assert.ok(!tailEdges.has(edge), `duplicate tail edge in ${name}`);
          tailEdges.set(edge, name);
        }
      }
    }
    counts[name] = indices.length / 3;
    total += counts[name];
  }
  assert.equal(counts["body-head"], 196);
  assert.equal(counts["body-torso"], 144);
  assert.equal(cap.size, 11, "expected the pelvic center and ten points on its rim");
  let capInset = Infinity;
  for (const triangle of torso) {
    const normal = triangle.getNormal(new Vector3());
    for (const point of cap) {
      capInset = Math.min(capInset, normal.dot(triangle.a.clone().sub(point)));
    }
  }
  assert.ok(capInset > 0, "the entire tail root must sit inside the torso");
  let acrossBands = 0;
  for (const [edge, name] of tailEdges) {
    const reverse = tailEdges.get(edge.split(">").reverse().join(">"));
    assert.ok(reverse, `open tail edge in ${name}`);
    if (reverse !== name) acrossBands++;
  }
  assert.equal(acrossBands / 2, 30, "expected three ten-edge joins between tail colors");
  return {
    groups: meshes.length,
    outward: total,
    headOutward: counts["body-head"],
    torsoOutward: counts["body-torso"],
    tail: { pelvis, capInset, sharedBandEdges: acrossBands / 2 },
  };
}

export async function checkPipExports(obj, glb) {
  const objResult = checkShells(obj);
  const data = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength);
  const { scenes, scene: initial } = await new GLTFLoader().parseAsync(data, "");
  const expressions = scenes.map((scene) => scene.name);
  assert.deepEqual(expressions, ["neutral", "focused", "hurt", "celebrate"]);
  assert.equal(initial.name, "neutral");
  const unique = new Map();
  for (const scene of scenes) {
    scene.updateMatrixWorld();
    const expected = new Map(obj.filter(({ name }) => name.startsWith("body-")
      || name.startsWith(`expr-${scene.name}-`)).map((part) => [part.name, part]));
    scene.traverse((node) => {
      if (!node.isMesh) return;
      const name = node.userData.name;
      const part = expected.get(name);
      assert.ok(part, `unexpected ${name} in ${scene.name}`);
      assert.ok(node.matrixWorld.equals(new Matrix4()), `unexpected transform in ${name}`);
      assert.equal(node.userData.role, part.role);
      const positions = node.geometry.attributes.position.array;
      const indices = node.geometry.index.array;
      assert.deepEqual(positions, Float32Array.from(part.positions), `${name} positions differ`);
      assert.deepEqual(Array.from(indices), part.indices, `${name} faces differ`);
      unique.set(name, { name, positions, indices });
      expected.delete(name);
    });
    assert.equal(expected.size, 0, `missing parts in ${scene.name}`);
  }
  assert.equal(unique.size, obj.length);
  return { obj: objResult, glb: checkShells([...unique.values()]), expressions };
}
