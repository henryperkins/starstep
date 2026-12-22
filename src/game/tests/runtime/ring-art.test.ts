import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { buildRingArt } from "@/game/art/ring";
import { buildRing } from "@/game/content/ring";

function study(t: { after(fn: () => void): void }) {
  const { level } = buildRing();
  const ramp = new THREE.Texture();
  const art = buildRingArt(level, ramp);
  t.after(() => { art.dispose(); ramp.dispose(); });
  const offsets = level.solids.map(() => ({ ox: 0, oy: 0, oz: 0 }));
  function topAt(x: number, y: number, z: number) {
    art.root.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y + 0.5, z), new THREE.Vector3(0, -1, 0), 0, 1);
    return ray.intersectObjects(art.supports)[0]?.point.y;
  }
  return { level, art, offsets, topAt };
}

test("painted treads and rims cover the true floors without bridging the gaps", t => {
  const { level, topAt } = study(t);
  for (const { min: [x0, , z0], max: [x1, y, z1] } of level.solids) {
    for (const [x, z] of [[x0 + 0.025, z0 + 0.025], [x1 - 0.08, z1 - 0.08], [(x0 + x1) / 2, (z0 + z1) / 2]]) {
      assert.ok(Math.abs((topAt(x, y, z) ?? Infinity) - y) < 1e-6, `Missing tread at ${x}, ${y}, ${z}`);
    }
  }
  assert.equal(topAt(0, 0, -7.5), undefined, "the first gap has no artwork that reads as support");
});

test("the shuttle tread and both rim edges move to the same simulated offsets", t => {
  const { level, art, offsets, topAt } = study(t);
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

test("the optional wisp drift never moves the tread or puts decoration in the playable airspace", t => {
  const { level, art, offsets } = study(t);
  const decorations = art.root.getObjectByName("ring-wisps")!;
  art.sync(offsets, 3, true);
  assert.notEqual(decorations.position.x, 0);
  assert.ok(new THREE.Box3().setFromObject(decorations).max.y < level.killY);
  const before = art.supports.map(mesh => mesh.position.toArray());
  art.sync(offsets, 20, false);
  assert.deepEqual(decorations.position.toArray(), [0, 0, 0]);
  assert.deepEqual(art.supports.map(mesh => mesh.position.toArray()), before);
});

test("inner cloudstone tiles meet the brass rim symmetrically on all four edges", t => {
  const { level, art } = study(t);
  art.root.updateMatrixWorld(true);
  const { min: [x0, , z0], max: [x1, y, z1] } = level.solids[0];
  const rim = 0.12;
  const seamColor = new THREE.Color("#95aeb8");
  const colorAt = (x: number, z: number) => {
    const hit = new THREE.Raycaster(new THREE.Vector3(x, y + 0.5, z), new THREE.Vector3(0, -1, 0), 0, 1)
      .intersectObjects(art.supports)[0];
    assert.ok(hit && hit.face);
    const colors = (hit.object as THREE.Mesh).geometry.getAttribute("color");
    return new THREE.Color(colors.getX(hit.face.a), colors.getY(hit.face.a), colors.getZ(hit.face.a));
  };
  for (const [x, z] of [
    [x0 + rim + 0.01, z0 + rim + 0.01],
    [x1 - rim - 0.01, z1 - rim - 0.01],
  ]) {
    const c = colorAt(x, z);
    const delta = Math.abs(c.r - seamColor.r) + Math.abs(c.g - seamColor.g) + Math.abs(c.b - seamColor.b);
    assert.ok(delta > 0.1, `expected cloudstone tile (not seam) just inside rim at (${x}, ${z})`);
  }
});

test("Only the tiles of fixed islands are marked as tread, never the brass lip, a cut side or the shuttle", t => {
  const { level, art } = study(t);
  const fixed = level.solids.filter(s => !s.move);
  const inside = (v: number, from: number, to: number) => v >= from + 0.12 - 1e-5 && v <= to - 0.12 + 1e-5;
  for (const mesh of art.supports) {
    const { position: p, tread } = mesh.geometry.attributes;
    assert.ok(tread, mesh.name + " has no marks");
    let area = 0;
    for (let i = 0; i < p.count; i += 3) {
      const [a, b, c] = [i, i + 1, i + 2].map(k => {
        assert.equal(tread.getX(k), tread.getX(i));
        return new THREE.Vector3().fromBufferAttribute(p, k);
      });
      if (!tread.getX(i)) continue;
      for (const { x, y, z } of [a, b, c]) assert.ok(fixed.some(({ min, max }) =>
        Math.abs(y - max[1]) < 1e-5 && inside(x, min[0], max[0]) && inside(z, min[2], max[2])), "Marked off the tiles: " + [x, y, z]);
      area += b.sub(a).cross(c.sub(a)).length() / 2;
    }
    const tiles = mesh.name === "ring-cloudstone" ? fixed.reduce((sum, { min, max }) => sum + (max[0] - min[0] - 0.24) * (max[2] - min[2] - 0.24), 0) : 0;
    assert.ok(Math.abs(area - tiles) <= tiles * 0.001, `${mesh.name}: marked ${area} of ${tiles}`);
  }
});

test("buildRingArt stays finite and within AABB bounds on narrow solids and disposes owned resources once", t => {
  const { level } = buildRing();
  const solids = [
    ...level.solids,
    { min: [30, 0, 0] as [number, number, number], max: [30.08, 0.1, 0.08] as [number, number, number], mat: "cloud" as const },
    { min: [32, 0, 0] as [number, number, number], max: [32.2, 0.1, 0.2] as [number, number, number], mat: "cloud" as const },
  ];
  const ramp = new THREE.Texture();
  const art = buildRingArt({ ...level, solids }, ramp);
  t.after(() => { ramp.dispose(); });
  for (const mesh of art.supports) {
    const positions = mesh.geometry.getAttribute("position");
    const normals = mesh.geometry.getAttribute("normal");
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), `non-finite vertex ${i}`);
      assert.ok(Number.isFinite(normals.getX(i)) && Number.isFinite(normals.getY(i)) && Number.isFinite(normals.getZ(i)), `non-finite normal ${i}`);
      const inside = solids.some(({ min: [x0, y0, z0], max: [x1, y1, z1] }) =>
        x >= x0 - 1e-5 && x <= x1 + 1e-5 && y >= y0 - 1e-5 && y <= y1 + 1e-5 && z >= z0 - 1e-5 && z <= z1 + 1e-5);
      assert.ok(inside, `vertex ${i} (${x}, ${y}, ${z}) escaped all solid AABBs`);
    }
  }
  let released = 0;
  for (const mesh of art.supports) mesh.geometry.addEventListener("dispose", () => { released++; });
  art.dispose();
  art.dispose();
  assert.equal(released, art.supports.length);
});
