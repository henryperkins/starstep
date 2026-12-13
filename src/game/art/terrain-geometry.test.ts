import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { LEVELS } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import { paints } from "@/game/art/terrain-paint";
import { addTerrain, orchardAnchors, terrainGeometry } from "@/game/art/terrain";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-5;

for (const level of [LEVELS.keep, LEVELS.meadow]) {
  test(level.name + " batches preserve every walking surface and its signed silhouette", () => {
    const batches = terrainGeometry(level.id, level.solids);
    const corners: T.Vector3[] = [];
    for (const geo of batches.values()) {
      const { position, normal, uv } = geo.attributes;
      assert.ok(geo.index?.array.every((index) => index < position.count));
      assert.ok(uv.array.every(Number.isFinite));
      for (let i = 0; i < position.count; i++) {
        if (normal.getY(i) === 1) corners.push(new T.Vector3().fromBufferAttribute(position, i));
      }
      geo.dispose();
    }
    const scale = level.id === "meadow" ? 1.012 : 1;
    for (const [i, { min, max }] of level.solids.entries()) {
      for (const x of [min[0], max[0]])
        for (const z of [min[2], max[2]]) {
          const dx = (x - (min[0] + max[0]) / 2) * (scale - 1);
          const dz = (z - (min[2] + max[2]) / 2) * (scale - 1);
          assert.ok(
            corners.some((p) => near(p.y, max[1]) && near(p.x, x + dx) && near(p.z, z + dz)),
            "platform " + i,
          );
        }
    }
  });
}

test("The orchard holds both unsupported M05 trees and retains the M03 edge and M04 hedge", () => {
  const placements = orchardAnchors(LEVELS.meadow);
  assert.equal(placements.length, 8);
  assert.ok(!placements.some(({ x }) => x === 7.2 || x === 7.4));
  assert.ok(
    placements.some(({ x, y, z, name }) => x === -6 && y === 3.4 && z === -19 && name === "Tiered"),
  );
  assert.ok(placements.some(({ x, z, name }) => x === 8.5 && z === -4 && name === "Hedge"));
  assert.equal(orchardAnchors(LEVELS.keep).length, 7);
});

test("The playable Meadow uses one Orchard atlas with the original morph-ready Moss Critter", (t) => {
  // Exercise the real meshes and mounting path without a browser's canvas rasterizer.
  for (const role of Object.keys(paints) as (keyof typeof paints)[]) {
    t.mock.method(paints, role, () => ({ width: 512, height: 512 }));
  }
  const { sim } = courseFixture("meadow");
  const root = new T.Group(),
    ramp = new T.Texture();
  const critter = addTerrain(root, sim, ramp);
  assert.ok(critter);
  assert.equal(critter.name, "MossCritter");
  assert.equal(critter.geometry.index?.count, 864 * 3);
  assert.deepEqual(critter.morphTargetDictionary, { StepLeft: 0, StepRight: 1 });
  assert.ok(critter.material instanceof T.MeshToonMaterial);
  assert.equal(critter.material.gradientMap, ramp);
  assert.equal(critter.material.map?.flipY, false);
  const foliage = root.children.filter((o) => o instanceof T.InstancedMesh);
  assert.ok(foliage.every((o) => o.material === critter.material));
  assert.equal(
    foliage.reduce((n, o) => n + o.count, 0),
    8,
  );
});
