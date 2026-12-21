import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { CameraCover } from "@/game/camera-cover";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { ChaseView, pipInView } from "@/game/camera-visibility";
import { buildIntegratedContext } from "@/game/content/review-context";
import { M3_FACADE } from "@/game/content/keep-m3";
import { courseFixture } from "@/game/m2-test-fixture";
import { ImpactSample, RouteView } from "@/game/route-view";
import { visualSolidBoxes } from "@/game/view-clip";

const context = buildIntegratedContext();
const still = { x: 0, y: 0, z: 0 };
const lensFor = (aspect: number) => ({
  fovDeg: CAMERA_LENS.fov, aspect, near: CAMERA_LENS.near, pad: CHASE_CAMERA.nearPlanePad,
});
type View = ReturnType<ChaseView["frame"]>;

function project({ shown, look, lens }: View, x: number, y: number, z: number) {
  const cam = new THREE.PerspectiveCamera(lens.fovDeg, lens.aspect, lens.near, CAMERA_LENS.far);
  cam.position.copy(shown);
  cam.lookAt(look.x, look.y, look.z);
  cam.updateMatrixWorld();
  const v = new THREE.Vector3(x, y, z).project(cam);
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
}

test("M3 arrival separates the peak coin from the tablet and keeps the restored crown above all sixteen seals", t => {
  const { sim, input, tick } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  tick([], 95);
  const coin = sim.coins.find(c => c.id === "k3")!;
  const ring = sim.level.doors.find(d => d.course === "clouds")!;
  const [x, y, z] = M3_FACADE.beacon;
  const boxes = visualSolidBoxes(sim.solids);
  for (const mode of ["smart", "free"] as const) for (const aspect of [390 / 844, 360 / 640, 1.6, 844 / 390]) {
    sim.setCameraMode(mode);
    const state = sim.snapshot();
    const original = new ChaseView().frame(sim, boxes, lensFor(aspect), still, 0);
    const route = new RouteView();
    const before = route.frame(sim, original, boxes, 0, () => false);
    assert.equal(before, original);
    const after = route.frame(sim, original, boxes, 0, key => key === "courtyardView");
    const separation = (view: View) => project(view, coin.x, coin.y + 0.45, coin.z).y -
      project(view, ring.x, 0.51, ring.z + 0.128).y;
    assert.ok(separation(before) < 0);
    assert.ok(separation(after) > 0.015);
    assert.ok(project(after, x, y + 1.36, z).y > 0.04);
    assert.ok(project(after, 0, 0, 16).y < (aspect < 1 ? 0.68 : 0.75));
    assert.equal(after.lens, original.lens);
    assert.ok(pipInView(after.shown, after.look, sim.player.pos, boxes, after.lens));
    assert.deepEqual(sim.snapshot(), state);
    assert.deepEqual(route.frame(sim, original, boxes, 0, () => true), after);
  }
});

test("Ring reserves room for the shuttle face at contact in both cameras without chasing its phase", t => {
  const { sim, input } = courseFixture("clouds", { x: 0, y: 1.08, z: -42.07 }, context);
  t.after(() => input.dispose());
  const boxes = visualSolidBoxes(sim.solids);
  const rail = sim.level.solids.find(s => s.move?.axis === "x")!;
  for (const mode of ["smart", "free"] as const) {
    sim.setCameraMode(mode);
    const lens = lensFor(390 / 844);
    const base = new ChaseView().frame(sim, boxes, lens, still, 0);
    const route = new RouteView();
    const changed = route.frame(sim, base, boxes, 0, key => key === "ringView");
    const bottom = (v: View) => project(v, 0, rail.min[1], rail.max[2]).y;
    assert.ok(bottom(base) > 0.74);
    assert.ok(bottom(changed) < 0.68);
    assert.ok(project(changed, rail.min[0], rail.max[1], rail.max[2]).x > 0.025);
    assert.ok(project(changed, rail.max[0], rail.max[1], rail.max[2]).x < 0.975);
    assert.deepEqual(changed.lens, lens);
    const heading = (v: View) => Math.atan2(v.base.x - v.look.x, v.base.z - v.look.z);
    assert.ok(Math.abs(heading(changed) - heading(base)) < 1e-8);
    assert.equal(route.frame(sim, base, boxes, 0, key => key === "courtyardView"), base);
    sim.time += 1.25;
    assert.deepEqual(route.frame(sim, base, boxes, 1 / 60, () => true), changed);
  }
});

test("Arrival and shuttle changes yield to a manual view and do not extend a boom into a wall", t => {
  const { sim, input, tick } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  tick([], 60);
  const boxes = visualSolidBoxes(sim.solids);
  const before = new ChaseView().frame(sim, boxes, lensFor(0.46), still, 0);
  const wall = { ...boxes[0], minX: -6, maxX: 6, minZ: before.base.z + 0.3, maxZ: 29, maxY: 12 };
  assert.equal(new RouteView().frame(sim, before, [...boxes, wall], 0, () => true), before);
  sim.camManual = 0.8;
  assert.equal(new RouteView().frame(sim, before, boxes, 1 / 60, () => true), before);
});

test("Holding a landing keeps its first offset through a comparison flip without changing the next tick", () => {
  const sample = new ImpactSample();
  let calls = 0;
  const random = () => (++calls % 8) / 8;
  const first = sample.offset(17, 0.06, random, true);
  assert.deepEqual(sample.offset(17, 0.06, random, true), first);
  assert.equal(calls, 2);
  assert.notDeepEqual(sample.offset(17, 0.06, random, false), first);
  assert.deepEqual(sample.offset(17, 0.06, random, true), first);
  assert.notDeepEqual(sample.offset(18, 0.06, random, true), first);
  assert.deepEqual(sample.offset(19, 0, random, true), still);
});

test("The gate header is a reversible cover variant and never replaces a shared tree or live tablet", () => {
  const cover = new CameraCover();
  const camera = new THREE.PerspectiveCamera();
  const geometry = new THREE.BoxGeometry();
  const source = new THREE.MeshToonMaterial();
  const gate = new THREE.Mesh(geometry, source);
  gate.name = "gate-meadow";
  const tree = new THREE.InstancedMesh(geometry, source, 1);
  const body = { x: 0, y: 0.58, z: -0.5 };
  cover.add(gate, tree);
  cover.update(camera, body, undefined, true);
  const variant = gate.material;
  assert.equal(variant.customProgramCacheKey(), "pip-emblem");
  assert.equal(tree.material.customProgramCacheKey(), "pip-object");
  cover.restore();
  assert.equal(gate.material, source);
  cover.update(camera, body);
  assert.equal(gate.material.customProgramCacheKey(), "pip-object");
  cover.restore();
  cover.update(camera, body, undefined, true);
  assert.equal(gate.material, variant);
  let disposed = 0;
  variant.addEventListener("dispose", () => disposed++);
  cover.remove([gate]);
  assert.equal(gate.material, source);
  assert.equal(disposed, 1);
  cover.clear();
  assert.equal(disposed, 1);
  tree.dispose();
  geometry.dispose();
  source.dispose();
});
