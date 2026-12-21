import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import * as T from "three";
import { crestCatch } from "@/game/art/crest-catch";
import { buildIntegratedContext } from "@/game/content/review-context";
import { courseFixture } from "@/game/m2-test-fixture";

// A raised forearm leaning outward, the wrist ahead of the elbow. The world
// crest hangs where Pip touched it, turned partway round.
function setup(t: TestContext) {
  const { sim, input } = courseFixture("meadow", undefined, buildIntegratedContext());
  t.after(() => input.dispose());
  const root = new T.Group();
  const source = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial());
  source.position.set(0.1, 1.6, 0.9);
  source.rotation.y = 1.2;
  const forearm = new T.Group(), paw = new T.Object3D();
  forearm.position.set(0.3, 0.9, 0);
  paw.position.set(0.06, 0.1, 0);
  forearm.add(paw);
  root.add(source, forearm);
  sim.mode = "crest";
  sim.crestId = sim.stars[0].id;
  sim.camYaw = -0.23;
  const catcher = crestCatch(root);
  const step = (dt = 1 / 60, on = true, hand: T.Object3D | null = paw) => {
    catcher.observe(sim, dt, on, source, hand ?? undefined);
    return catcher.crest;
  };
  return { sim, root, source, forearm, paw, catcher, step };
}

// The paw grips the crest's lowest ray a tenth of a metre past the wrist.
function grip(forearm: T.Object3D, paw: T.Object3D) {
  const wrist = paw.getWorldPosition(new T.Vector3());
  const along = wrist.clone().sub(forearm.getWorldPosition(new T.Vector3())).normalize();
  return wrist.addScaledVector(along, 0.1);
}
const lowestRay = (crest: T.Object3D) => crest.position.clone().add(new T.Vector3(0, -0.48 * crest.scale.y, 0));
const facing = (yaw: number) => new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0));

test("A touched crest hops into Pip's left paw in a quarter second, at paw size and facing the camera", t => {
  const { sim, root, source, forearm, paw, step } = setup(t);
  const crest = step(0);
  assert.ok(crest && crest.parent === root, "the crest appears in the world");
  assert.ok(crest.geometry === source.geometry && crest.material === source.material, "it is the world crest's own model");
  assert.ok(crest.position.distanceTo(source.position) < 1e-9, "it starts where Pip touched it");
  assert.ok(crest.quaternion.angleTo(source.quaternion) < 1e-9);
  assert.equal(crest.scale.x, 1);
  for (let i = 0; i < 15; i++) step();
  assert.ok(Math.abs(crest.scale.x - 0.62) < 1e-9, `paw size, got ${crest.scale.x}`);
  assert.ok(lowestRay(crest).distanceTo(grip(forearm, paw)) < 0.05, "the paw holds its lowest ray");
  assert.ok(crest.quaternion.angleTo(facing(sim.camYaw)) < 1e-6, "its face turns to the camera");
});

test("The held crest follows the paw, and stays up while Return waits for confirmation", t => {
  const { sim, forearm, paw, step } = setup(t);
  for (let i = 0; i < 20; i++) step();
  forearm.position.x += 0.25;
  forearm.rotation.z = 0.3;
  const crest = step();
  assert.ok(crest && lowestRay(crest).distanceTo(grip(forearm, paw)) < 0.05, "it moves with the paw");
  sim.pendingConfirm = { kind: "crest-return", token: 1, hasUnsavedProgress: false, hasRunProgress: false };
  for (let i = 0; i < 60; i++) assert.equal(step(), crest);
  assert.ok(lowestRay(crest).distanceTo(grip(forearm, paw)) < 0.05);
});

test("The crest is gone the moment the card closes, however it closes", t => {
  const { sim, root, step } = setup(t);
  const reopen = () => {
    sim.mode = "crest";
    sim.crestId = sim.stars[0].id;
    const crest = step();
    assert.ok(crest && crest.parent === root);
    return crest;
  };
  let crest = reopen();
  assert.ok(sim.continueFromCrest());
  assert.equal(step(), undefined);
  assert.equal(crest.parent, null);
  crest = reopen();
  sim.pause();
  assert.equal(step(), undefined);
  assert.equal(crest.parent, null);
  crest = reopen();
  assert.equal(step(1 / 60, false), undefined, "switching the crest moment off");
  assert.equal(crest.parent, null);
  crest = reopen();
  assert.equal(step(1 / 60, true, null), undefined, "Pip's paw is not available");
  assert.equal(crest.parent, null);
});

test("With reduced motion the crest is already in the paw, with no flight", t => {
  const { sim, forearm, paw, step } = setup(t);
  sim.prefs = { ...sim.prefs, reducedMotion: true };
  const crest = step(0);
  assert.ok(crest && Math.abs(crest.scale.x - 0.62) < 1e-9);
  assert.ok(lowestRay(crest).distanceTo(grip(forearm, paw)) < 0.05);
  assert.ok(crest.quaternion.angleTo(facing(sim.camYaw)) < 1e-6);
});

test("Only a caught crest claims its own pickup, so coins keep their sparkle", t => {
  const { sim, catcher, step } = setup(t);
  assert.equal(catcher.claims({ kind: "star" }), false);
  step(0);
  assert.equal(catcher.claims({ kind: "star" }), true);
  assert.equal(catcher.claims({ kind: "coin" }), false);
  assert.ok(sim.continueFromCrest());
  step();
  assert.equal(catcher.claims({ kind: "star" }), false);
});
