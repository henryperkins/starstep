import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { buildRingArt } from "@/game/art/ring";
import { buildRing } from "@/game/content/ring";

function study() {
  const { level } = buildRing();
  const art = buildRingArt(level, new THREE.Texture());
  const offsets = level.solids.map(() => ({ ox: 0, oy: 0, oz: 0 }));
  function topAt(x: number, y: number, z: number) {
    art.root.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y + 0.5, z), new THREE.Vector3(0, -1, 0), 0, 1);
    return ray.intersectObjects(art.supports)[0]?.point.y;
  }
  return { level, art, offsets, topAt };
}

test("painted treads and rims cover the true floors without bridging the gaps", () => {
  const { level, topAt } = study();
  for (const { min: [x0, , z0], max: [x1, y, z1] } of level.solids) {
    for (const [x, z] of [[x0 + 0.025, z0 + 0.025], [x1 - 0.08, z1 - 0.08], [(x0 + x1) / 2, (z0 + z1) / 2]]) {
      assert.ok(Math.abs((topAt(x, y, z) ?? Infinity) - y) < 1e-6, `Missing tread at ${x}, ${y}, ${z}`);
    }
  }
  assert.equal(topAt(0, 0, -7.5), undefined, "the first gap has no artwork that reads as support");
});

test("the shuttle tread and both rim edges move to the same simulated offsets", () => {
  const { level, art, offsets, topAt } = study();
  const mover = level.solids.findIndex(s => s.move);
  const { min: [x0, , z0], max: [x1, y, z1] } = level.solids[mover];
  for (const ox of [-3.9, 3.9]) {
    offsets[mover].ox = ox;
    art.sync(offsets, 7, false);
    assert.equal(topAt(x0 + ox + 0.08, y, z0 + 0.08), y);
    assert.equal(topAt(x1 + ox - 0.08, y, z1 - 0.08), y);
    assert.equal(topAt((x0 + x1) / 2, y, (z0 + z1) / 2), undefined, "no rim stays at the old position");
  }
});

test("the optional wisp drift never moves the tread or puts decoration in the playable airspace", () => {
  const { level, art, offsets } = study();
  const decorations = art.root.getObjectByName("ring-wisps")!;
  art.sync(offsets, 3, true);
  assert.notEqual(decorations.position.x, 0);
  assert.ok(new THREE.Box3().setFromObject(decorations).max.y < level.killY);
  const before = art.supports.map(mesh => mesh.position.toArray());
  art.sync(offsets, 20, false);
  assert.deepEqual(decorations.position.toArray(), [0, 0, 0]);
  assert.deepEqual(art.supports.map(mesh => mesh.position.toArray()), before);
});
