import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { CameraCover } from "@/game/camera-cover";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { ChaseView, pipInView } from "@/game/camera-visibility";
import { buildIntegratedContext } from "@/game/content/integrated";
import { M3_FACADE } from "@/game/content/keep-m3";
import { courseFixture } from "@/game/test-fixture";
import { ImpactSample, RouteView } from "@/game/route-view";
import { nearPlaneRect, nearRectIntersectsAabb, sightlineClear, visualSolidBoxes } from "@/game/view-clip";

const context = buildIntegratedContext();
const still = { x: 0, y: 0, z: 0 };
const lensFor = (aspect: number) => ({
  fovDeg: CAMERA_LENS.fov, aspect, near: CAMERA_LENS.near, pad: CHASE_CAMERA.nearPlanePad,
});
type View = ReturnType<ChaseView["frame"]>;
const { lerp } = THREE.MathUtils;
// Calibrated endpoints, independent of the production interpolation.
function arrivalFor(aspect: number) {
  if (aspect < 0.47) return { fov: 71, eyeY: 4.625, eyeZ: 26.2, down: 0.179 };
  if (aspect < 1) return { fov: 78.75, eyeY: 4.7, eyeZ: 26.2, down: 0.197 };
  if (aspect > 2) return { fov: 59, eyeY: 4.55, eyeZ: 26.16, down: 0.152 };
  return { fov: 55.8, eyeY: 4.525, eyeZ: 26.38, down: 0.064 };
}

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
    const feet = project(after, 0, 0, 16).y;
    if (aspect === 1.6) {
      // Composition F. The crest at the left of the lawn stays whole,
      // with a visible gap between Pip's boots and the first hint.
      assert(Math.abs(feet - 0.842) < 0.002);
      assert(project(after, -10.07, 1.5, 14.5).x > 0.004);
      assert(feet - project(after, 0, 1.16, 16).y > 0.10);
    } else assert.ok(feet < (aspect < 1 ? 0.68 : 0.75));
    assert.ok(Math.abs(after.lens.fovDeg - arrivalFor(aspect).fov) < 1e-9);
    assert.deepEqual({ ...after.lens, fovDeg: original.lens.fovDeg }, original.lens);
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

const screens = [[1280, 800], [844, 390], [390, 844], [360, 800], [320, 568]] as const;

/** Compare the framing adjustment on the same simulation step with all castle obstructions active. */
function arrivals(t: test.TestContext, calm = false) {
  const { sim, input, tick } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  if (calm) sim.updatePrefs({ reducedMotion: true });
  tick([], 95);
  const boxes = visualSolidBoxes(sim.solids);
  return (mode: "smart" | "free", aspect: number) => {
    sim.setCameraMode(mode);
    const original = new ChaseView().frame(sim, boxes, lensFor(aspect), still, 0);
    const { player, snapCam, camManual, camYaw, reducedMotion } = sim;
    const unframed = { player, snapCam, camManual, camYaw, reducedMotion, level: { ...sim.level, castle: undefined } };
    return {
      castle: { original, view: new RouteView().frame(sim, original, boxes, 0, () => true) },
      plain: { original, view: new RouteView().frame(unframed, original, boxes, 0, () => true) },
    };
  };
}

test("The castle frames every front gate and the tallest spire from the approved opening angle", t => {
  const arrive = arrivals(t);
  const gates = context.levels.keep!.doors.filter(d => d.course !== "crown");
  assert.equal(gates.length, 3);
  for (const mode of ["smart", "free"] as const) for (const [w, h] of screens) {
    const size = mode + " " + w + "x" + h, { castle, plain } = arrive(mode, w / h);
    const { fov, eyeY, eyeZ, down } = arrivalFor(w / h);
    const { base, look } = castle.view;
    assert.deepEqual(castle.view.shown, base, size);
    assert.ok(Math.abs(base.x) < 1e-9 && Math.abs(base.y - eyeY) < 1e-9 && Math.abs(base.z - eyeZ) < 1e-9, size);
    assert.equal(plain.view.lens, plain.original.lens, size);
    assert.ok(Math.abs(Math.atan2(base.y - look.y, base.z - look.z) - down) < 1e-9, size);
    assert.deepEqual([castle.view.look.x, castle.view.look.z], [plain.view.look.x, plain.view.look.z], size);
    assert.ok(Math.abs(castle.view.lens.fovDeg - fov) < 1e-9, size);
    const seen = (x: number, y: number, z: number) => {
      const at = project(castle.view, x, y, z);
      assert.ok(at.x > 0.02 && at.x < 0.98 && at.y > 0.02 && at.y < 0.98, size + " " + [x, y, z]);
    };
    for (const { x, z } of gates) for (const side of [-1.33, 1.33]) for (const y of [0, 3.3]) seen(x + side, y, z);
    // The great tower stands 16.5 high at z -36. Allow a little room above the 26.24 finial.
    seen(0, 26.3, -36);
  }
});

test("Reduced motion keeps the arrival it had before the castle", t => {
  const arrive = arrivals(t, true);
  for (const mode of ["smart", "free"] as const) for (const [w, h] of screens) {
    const { castle, plain } = arrive(mode, w / h);
    assert.notEqual(castle.view, castle.original);
    assert.deepEqual(castle.view, plain.view);
    assert.equal(castle.view.lens, castle.original.lens);
  }
});

test("The castle's lens closes on the way to the fountain and lets go for a manual look", t => {
  const { sim, input, tick } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  tick([], 95);
  const boxes = visualSolidBoxes(sim.solids);
  const from = () => new ChaseView().frame(sim, boxes, lensFor(1.6), still, 0);
  sim.player.pos.x = 2.4;
  const lenses = [16, 14.5, 13, 11.5, 10].map(z => {
    sim.player.pos.z = z;
    return new RouteView().frame(sim, from(), boxes, 0, () => true).lens.fovDeg;
  });
  for (let i = 1; i < lenses.length; i++) assert.ok(lenses[i] < lenses[i - 1], lenses.join());
  const fov = arrivalFor(1.6).fov;
  assert.ok(lenses[0] > lerp(CAMERA_LENS.fov, fov, 0.9), lenses.join());
  assert.ok(lenses[4] > CAMERA_LENS.fov && lenses[4] < lerp(CAMERA_LENS.fov, fov, 0.1), lenses.join());
  sim.player.pos.z = 8.7;
  const beyond = from();
  assert.equal(new RouteView().frame(sim, beyond, boxes, 0, () => true), beyond);

  Object.assign(sim.player.pos, { x: 0, z: 16 });
  const original = from(), route = new RouteView();
  let { fovDeg } = route.frame(sim, original, boxes, 0, () => true).lens;
  assert.ok(Math.abs(fovDeg - fov) < 1e-9);
  sim.camManual = 0.8;
  for (let i = 0; i < 60; i++) {
    const next = route.frame(sim, original, boxes, 1 / 60, () => true).lens.fovDeg;
    assert.ok(next <= fovDeg);
    fovDeg = next;
  }
  assert.equal(route.frame(sim, original, boxes, 1 / 60, () => true), original);
});

test("A wall behind the arrival shortens the castle's lens and aim with the boom", t => {
  const { sim, input, tick } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  tick([], 95);
  const boxes = visualSolidBoxes(sim.solids);
  const original = new ChaseView().frame(sim, boxes, lensFor(1.6), still, 0);
  const full = new RouteView().frame(sim, original, boxes, 0, () => true);
  const z = lerp(original.base.z, full.base.z, 0.65);
  const wall = { ...boxes[0], minX: -6, maxX: 6, minZ: z, maxZ: z + 1, maxY: 12 };
  const near = new RouteView().frame(sim, original, [...boxes, wall], 0, () => true);
  assert.ok(near.base.z < z);
  const halfway = (start: number, end: number) => lerp(start, end, 0.5);
  assert.ok(Math.abs(near.lens.fovDeg - halfway(original.lens.fovDeg, full.lens.fovDeg)) < 1e-9);
  assert.ok(Math.abs(near.look.y - halfway(original.look.y, full.look.y)) < 1e-9);
});

test("The west flag clears the desktop HUD and the high flags clear both phone counters", t => {
  const arrive = arrivals(t);
  for (const mode of ["smart", "free"] as const) for (const [w, h] of screens) {
    const { view } = arrive(mode, w / h).castle;
    const label = `${mode} ${w}×${h}`;
    const at = (x: number, y: number, z: number) => project(view, x, y, z);
    const tower = at(0, 26.24, -36), boot = at(0, 0, 16);
    if (w > h) {
      const west = at(-27.4, 17.2, -15.4);
      assert.ok(west.x > 0.07 && (west.y * h > 115 || west.x * w > 161), label + " west flag");
      // Both corners of the western roof remain inside the frame.
      assert.ok(at(-30.6, 11, -15.4).x > 0.006, label);
    } else {
      assert.ok(tower.y * h > 78, label + " crest counter");
      for (const side of [-1, 1]) {
        assert.ok(at(side * 14, 19.42, -37.5).y * h > 108, label + " status panel");
      }
      assert.ok(boot.y < 0.68, label + " touch clearance");
      // At 320 × 568 a returning player can have a two-line hint above
      // the controls. Its top is at 380. Leave room for Pip's contact shadow.
      if (h === 568) assert.ok(boot.y * h < 370, label + " two-line hint at " + boot.y * h);
    }
  }
});

test("Backing toward either gatehouse post releases the opening without a cut or a clipped boot", t => {
  for (const mode of ["smart", "free"] as const) for (const aspect of [1.6, 844 / 390, 390 / 844]) {
    for (const x of [-2.35, 0, 2.35]) {
      const { sim, input, tick } = courseFixture("keep", { x, y: 0.58, z: 16 }, context);
      t.after(() => input.dispose());
      sim.setCameraMode(mode);
      tick([], 15);
      sim.snapCam = false;
      // Test the straight backward path with the player's original heading.
      const boxes = visualSolidBoxes(sim.solids);
      const chase = new ChaseView(), route = new RouteView();
      let prior: View | undefined;
      for (let i = 0; i <= 48; i++) {
        sim.player.pos.z = 16 + i * 0.1;
        const original = chase.frame(sim, boxes, lensFor(aspect), still, 1 / 60);
        const view = route.frame(sim, original, boxes, 1 / 60, () => true);
        const eye = view.shown, label = `${mode} at x ${x} z ${sim.player.pos.z} aspect ${aspect}`;
        assert.ok(pipInView(eye, view.look, sim.player.pos, boxes, view.lens), label);
        assert.ok(sightlineClear(eye, { ...sim.player.pos, y: sim.player.pos.y - 0.51 }, boxes), label);
        const near = nearPlaneRect(eye, view.look, view.lens);
        assert(!boxes.some(box => nearRectIntersectsAabb(near, box)), label);
        if (prior) {
          const step = Math.hypot(eye.x - prior.shown.x, eye.y - prior.shown.y, eye.z - prior.shown.z);
          assert.ok(step < 0.36, label + " eye moved " + step);
        }
        prior = view;
      }
      assert.equal(prior?.lens.fovDeg, CAMERA_LENS.fov);
    }
  }
});

test("Manual look turns immediately without a sudden pull from the longer opening boom", t => {
  for (const mode of ["smart", "free"] as const) for (const key of ["KeyQ", "KeyE"]) {
    for (const [w, h] of screens) {
      const { sim, input, tick } = courseFixture("keep", undefined, context);
      t.after(() => input.dispose());
      sim.setCameraMode(mode);
      tick([], 15);
      const chase = new ChaseView(), route = new RouteView(), boxes = visualSolidBoxes(sim.solids);
      const dt = 1 / 60;
      for (let i = 0, previous: View | undefined; i <= 32; i++) {
        if (i) tick([key]);
        const original = chase.frame(sim, boxes, lensFor(w / h), still, dt);
        const next = route.frame(sim, original, boxes, dt, () => true);
        sim.snapCam = false;
        if (previous) {
          const a = previous.shown, b = next.shown;
          const travel = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
          assert.ok(travel < 0.9, mode + " " + key + " " + w + " frame " + i + " travel " + travel);
        }
        if (i === 1) assert.ok(Math.sign(next.base.x) === (key === "KeyQ" ? 1 : -1));
        if (i === 30) assert.equal(next, original);
        previous = next;
      }
    }
  }
});
