import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { castleSupport } from "@/game/content/castle";
import { buildIntegratedContext } from "@/game/content/review-context";
import { practiceFittings, townWorks } from "./gatehouse.ts";
import { skyline } from "./skyline.ts";

const { levels } = buildIntegratedContext();

test("Courier school leaves the takeoff planes, ladder, catches and opposed kick faces clear", () => {
  const level = levels.keep!, prior = JSON.stringify(level.solids);
  const mesh = practiceFittings(level);
  const points = mesh.geometry.attributes.position;
  assert(mesh.geometry.index!.count / 3 <= 4500);
  assert(!mesh.castShadow);
  const hit = new Set<number>();
  const ids = Array.from({ length: 13 }, (_, n) => n + 4);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    const solid = ids.find(k => {
      const { min, max } = level.solids[k];
      if (y <= min[1] || y >= max[1]) return false;
      const dx = Math.max(min[0] - x, x - max[0]);
      const dz = Math.max(min[2] - z, z - max[2]);
      return Math.max(dx, dz) > 0 && Math.max(dx, dz) <= .081 && Math.min(dx, dz) < .00001;
    });
    assert(solid, [i, x, y, z].join(","));
    const { min, max } = level.solids[solid];
    hit.add(solid);
    if (solid === 16) assert(z <= max[2] + 1e-5);
    if (solid === 15) assert(y < .46);
    if (solid === 13) assert(x <= max[0] + 1e-5);
    if (solid === 14) assert(x >= min[0] - 1e-5);
    if (solid === 7) assert(z >= min[2] - 1e-5);
  }
  assert.deepEqual(hit, new Set(ids));
  assert.equal(JSON.stringify(level.solids), prior);
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test("Each part of the court compares independently without altering the signed level or coating a grip", () => {
  const level = levels.keep!, original = JSON.stringify(level), root = new T.Group();
  const captured: T.Mesh[] = [];
  const show = townWorks(root, level, (...m) => captured.push(...m));
  assert.deepEqual(captured, root.children.filter(m => m.name !== "gate-ferns"));
  show(false, false, false, true);
  assert(root.getObjectByName("gate-ferns")!.visible);
  for (let on = 0; on < 3; on++) {
    show(on === 0, on === 1, on === 2);
    assert.deepEqual(captured.filter(o => o.visible), [captured[on]]);
    const p = captured[on].geometry.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      assert(Number.isFinite(x + y + z));
      if (on === 1 && z > -0.5 && z < 3.5 && x > 17) assert(x < 18.401 || x > 21.199);
      if (on === 1 && x < -19 && z > 2.6 && z < 7) assert(z <= 5);
      if (on === 2) assert(y > 0.5);
    }
  }
  show(false, false, false);
  assert(!captured.some(m => m.visible));
  assert.equal(JSON.stringify(level), original);
});

test("Roof groups across the valley use one depth-free batch and never drift with the clouds", () => {
  for (const rich of [false, true]) {
    const art = skyline("keep", rich);
    art.local(false);
    assert.equal(art.group.children.length, 2);
    art.local(true);
    const village = art.group.children[2];
    assert(village instanceof T.Mesh);
    assert.equal(village.material.depthWrite, false);
    assert.equal(village.material.fog, false);
    art.drift(12);
    assert.equal(village.rotation.y, 0);
    const p = village.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) assert(Math.hypot(p.getX(k), p.getZ(k)) > 72);
    art.local(false);
    assert.equal(village.visible, false);
    art.local(true);
    assert.equal(art.group.children.length, 3);
  }
});

for (const preset of ["performance", "balanced", "high"]) {
  test(`The village clears the return walk and chase camera without moving the sky or mountains (${preset})`, () => {
    const rich = preset === "high", low = preset === "performance";
    const court = skyline("keep", rich, low), castle = skyline("keep", rich, low, levels.keep!.castle);
    const walks = [87, 88, 89].map(id => levels.keep!.solids[castleSupport(id)]);
    const clearance = CHASE_CAMERA.distance + CAMERA_LENS.near + CHASE_CAMERA.nearPlanePad;
    const points = (mesh: T.Mesh) => {
      mesh.updateWorldMatrix(true, false);
      const p = mesh.geometry.attributes.position;
      return Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
    };
    court.local(true);
    castle.local(true);
    for (const i of [0, 1]) {
      const a = court.group.children[i], b = castle.group.children[i];
      assert(a instanceof T.Mesh && b instanceof T.Mesh);
      assert.deepEqual(points(b), points(a));
      assert.deepEqual(b.geometry.attributes.color.array, a.geometry.attributes.color.array);
      assert.deepEqual(b.geometry.index!.array, a.geometry.index!.array);
    }
    const original = court.group.children[2], village = castle.group.children[2];
    assert(original instanceof T.Mesh && village instanceof T.Mesh);
    const radii = points(original).map(p => Math.hypot(p.x, p.z).toFixed(3));
    assert.deepEqual(new Set(radii), new Set(["73.000", "74.000", "75.000"]));
    assert.deepEqual(village.geometry.index!.array, original.geometry.index!.array);
    for (const air of [0, 7]) {
      castle.local(false);
      assert(!village.visible);
      castle.local(true);
      assert(village.visible);
      castle.drift(air, true, true, true);
      const p = points(village), indices = village.geometry.index!.array, box = new T.Box3();
      // Bound whole faces, including the fluttering flags, in the horizontal plane.
      let nearest = Infinity;
      for (let i = 0; i < indices.length; i += 3) {
        box.setFromPoints([p[indices[i]], p[indices[i + 1]], p[indices[i + 2]]]);
        for (const { min, max } of walks) {
          const dx = Math.max(0, min[0] - box.max.x, box.min.x - max[0]);
          const dz = Math.max(0, min[2] - box.max.z, box.min.z - max[2]);
          nearest = Math.min(nearest, Math.hypot(dx, dz));
        }
      }
      assert(nearest > clearance, `village gap ${nearest.toFixed(2)} must clear ${clearance.toFixed(2)}`);
    }
  });
}
