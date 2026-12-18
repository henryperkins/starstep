import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { buildEmberArt } from "@/game/art/ember";
import { mountCourseIllustration, type BuildCourseArt, type CourseArt } from "@/game/art/course-illustration";
import { buildEmber } from "@/game/content/ember";
import { reviewArtKits } from "@/game/content/review-context";

function study(t: { after(fn: () => void): void }) {
  const { level } = buildEmber();
  const ramp = new THREE.Texture(), art = buildEmberArt(level, ramp);
  t.after(() => { art.dispose(); ramp.dispose(); });
  const [masonry, engravings] = art.supports;
  function topAt(x: number, y: number, z: number) {
    return new THREE.Raycaster(new THREE.Vector3(x, y + 0.15, z), new THREE.Vector3(0, -1, 0), 0, 0.3)
      .intersectObject(masonry)[0]?.point.y;
  }
  return { level, art, engravings, topAt };
}

test("painted treads stop at the real stair edges and both Vault lips meet the deck", t => {
  const { level, topAt } = study(t);
  const close = (actual: number | undefined, expected: number) =>
    assert.ok(Math.abs((actual ?? Infinity) - expected) < 1e-6, `expected ${expected}, observed ${actual}`);
  for (const index of [0, 3, 4, 5, 6, 7, 8, 9]) {
    const { min: [x0, , z0], max: [x1, y, z1] } = level.solids[index];
    for (const z of [z0 + 0.005, z1 - 0.005]) {
      for (const x of [x0 + 0.005, x1 - 0.005, (x0 + x1) / 2]) close(topAt(x, y, z), y);
    }
  }
  for (const [from, to] of [[0, 3], [3, 4], [4, 5]]) {
    const a = level.solids[from], b = level.solids[to];
    for (const z of [a.min[2] - 0.005, b.max[2] + 0.005]) {
      for (const y of [a.max[1], b.max[1]]) assert.equal(topAt(0, y, z), undefined);
    }
  }
  const vault = level.solids[level.returnPortal!.supportIndex];
  for (const x of [-3, 3]) for (const dz of [-0.005, 0.005]) {
    close(topAt(x, vault.max[1], vault.max[2] + dz), vault.max[1]);
  }
});

test("both engravings face into the real practice lane, shaft and chimneys without protruding", t => {
  const { level, engravings } = study(t);
  const positions = engravings.geometry.getAttribute("position");
  for (const anchor of level.props) {
    if (anchor.k !== "marker" || anchor.kind !== "wall-cue" || !anchor.walls) continue;
    anchor.walls.forEach((index, i) => {
      const wall = level.solids[index], face = i ? wall.min[0] : wall.max[0];
      const matching = Array.from({ length: positions.count }, (_, v) => v).filter(v =>
        Math.abs(positions.getX(v) - face) < 1e-6 && Math.abs(positions.getZ(v) - anchor.z) <= 0.851);
      assert.ok(matching.length > 0);
      assert.ok(matching.every(v => positions.getY(v) > anchor.y && positions.getY(v) < wall.max[1]));
      const [bottom, top] = [Math.min, Math.max].map(extreme => extreme(...matching.map(v => positions.getY(v))));
      const ray = new THREE.Raycaster(
        new THREE.Vector3(anchor.x, (bottom + top) / 2, anchor.z),
        new THREE.Vector3(i ? 1 : -1, 0, 0), 0, Math.abs(face - anchor.x) + 0.001);
      assert.ok(ray.intersectObject(engravings).some(hit => Math.abs(hit.point.x - face) < 1e-6));
    });
  }
});

test("leaving a delayed import cannot create a stale root; one reentry owns and frees the new kit", async () => {
  const { level } = buildEmber();
  const ramp = new THREE.Texture(), course = new THREE.Group();
  let finishImport!: (build: BuildCourseArt) => void;
  const delayed = new Promise<BuildCourseArt>(resolve => { finishImport = resolve; });
  const binding = { ...reviewArtKits.ember, load: () => delayed };
  let builds = 0, released = 0;
  const visit = () => mountCourseIllustration(binding, level, ramp, art => course.add(art.root), error => assert.fail(String(error)));
  visit().dispose();
  const newVisit = visit();
  finishImport((active, gradient) => {
    builds++;
    const art = buildEmberArt(active, gradient);
    const geometry = art.supports[0].geometry;
    geometry.addEventListener("dispose", () => { released++; });
    return art;
  });
  await new Promise(setImmediate);
  assert.equal(builds, 1);
  assert.equal(course.children.length, 1);
  newVisit.dispose();
  newVisit.dispose();
  assert.equal(released, 1);
  assert.equal(course.children.length, 0);
  ramp.dispose();
});

test("an import rejection or interrupted installation leaves only the playable fallback", async () => {
  const { level } = buildEmber();
  const ramp = new THREE.Texture();
  const fault = new Error("test illustration fault");
  const errors: unknown[] = [];
  let installed: CourseArt | undefined;
  const install = (art: CourseArt) => { installed = art; throw fault; };
  const first = mountCourseIllustration({ ...reviewArtKits.ember, load: () => Promise.reject(fault) },
    level, ramp, install, error => errors.push(error));
  await new Promise(setImmediate);
  assert.equal(installed, undefined);
  assert.deepEqual([...errors], [fault]);
  first.dispose();
  let disposed = 0;
  const second = mountCourseIllustration({ ...reviewArtKits.ember, load: async () => (active, gradient) => {
    const art = buildEmberArt(active, gradient);
    art.supports[0].geometry.addEventListener("dispose", () => { disposed++; });
    return art;
  } }, level, ramp, install, error => errors.push(error));
  await new Promise(setImmediate);
  second.dispose();
  assert.equal(disposed, 1);
  assert.deepEqual(errors, [fault, fault]);
  ramp.dispose();
});

test("buildEmberArt stays finite and strictly within AABB bounds on thin and narrow solids", t => {
  const { level } = buildEmber();
  const solids = [
    ...level.solids,
    { min: [30, 0, 0] as [number, number, number], max: [32, 0.1, 2] as [number, number, number], mat: "stone" as const },
    ...Array.from({ length: 40 }, (_, i) => {
      const w = 0.08 + i * 0.05;
      return { min: [40 + i * 4, 0, 0] as [number, number, number], max: [40 + i * 4 + w, 2, w] as [number, number, number], mat: "brick" as const };
    }),
  ];
  const ramp = new THREE.Texture();
  const art = buildEmberArt({ ...level, solids }, ramp);
  t.after(() => { art.dispose(); ramp.dispose(); });
  const positions = art.supports[0].geometry.getAttribute("position");
  const normals = art.supports[0].geometry.getAttribute("normal");
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), `non-finite vertex ${i}: ${x},${y},${z}`);
    assert.ok(Number.isFinite(normals.getX(i)) && Number.isFinite(normals.getY(i)) && Number.isFinite(normals.getZ(i)), `non-finite normal ${i}`);
    const inside = solids.some(({ min: [x0, y0, z0], max: [x1, y1, z1] }) =>
      x >= x0 - 1e-5 && x <= x1 + 1e-5 && y >= y0 - 1e-5 && y <= y1 + 1e-5 && z >= z0 - 1e-5 && z <= z1 + 1e-5);
    assert.ok(inside, `vertex ${i} (${x}, ${y}, ${z}) escaped all solid AABBs`);
  }
  let released = 0;
  for (const mesh of art.supports) mesh.geometry.addEventListener("dispose", () => { released++; });
  art.dispose();
  art.dispose();
  assert.equal(released, art.supports.length);
});
