import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test, type TestContext } from "node:test";
import { MeshToonMaterial, Quaternion, SkinnedMesh, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { CLIMB_TUNE } from "@/game/climb";
import { buildIntegratedContext } from "@/game/content/review-context";
import { courseFixture } from "@/game/m2-test-fixture";
import { TUNE, type Action } from "@/game/sim";
import { perform } from "./courier.ts";
import { productionHero } from "./production-hero.ts";

// Exercise the actual production geometry, joints, inverse binds, morphs and
// clips through Three. Only omit the JPEG reference in this in-memory copy.
// The browser lane loads the full file and checks the atlas and digest.
async function setup(t: TestContext) {
  const bytes = readFileSync(new URL("../../../public" + productionHero.url, import.meta.url));
  assert.equal(bytes.length, productionHero.bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), productionHero.sha256);
  const end = 20 + bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20, end).toString());
  delete doc.materials[0].pbrMetallicRoughness.baseColorTexture;
  bytes.fill(32, 20, end).write(JSON.stringify(doc), 20, end - 20);
  const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, "");
  const { sim, input } = courseFixture("keep", undefined, buildIntegratedContext());
  t.after(() => input.dispose());
  const mat = new MeshToonMaterial();
  const body = scene.getObjectByName("Pip") as SkinnedMesh;
  const face = scene.getObjectByName("Expression") as SkinnedMesh;
  const bones = body.skeleton.bones;
  const joint = (id: string) => {
    const b = bones.find(v => v.userData.name === id);
    assert.ok(b, id);
    return b;
  };
  const p = sim.player;
  p.grounded = true;
  p.action = "idle";
  const sync = perform(scene, animations, mat);
  const frame = (dt = 1 / 60, greeting = true, below = false, turn = false) => {
    sync(sim, dt, 0.7, greeting, below, turn);
    scene.updateMatrixWorld(true);
    return scene.userData.pose;
  };
  const matrices = () => bones.flatMap(v => v.matrixWorld.elements).concat(face.morphTargetInfluences!);
  return { sim, p, scene, frame, body, bones, face, animations, joint, matrices, mat };
}

test("M3 selects the 18 clips on the exported skin and never keys the root or writes to play", async t => {
  const { sim, p, frame, animations, bones, matrices, body, face } = await setup(t);
  assert.equal(animations.length, 18);
  assert.equal(bones.length, 27);
  assert.equal(face.skeleton.bones[0], body.skeleton.bones[0]);
  const names = new Set(animations.map(c => c.name));
  function sample(pose: string, dt?: number) {
    const before = sim.replayState();
    assert.equal(frame(dt), pose);
    assert.deepEqual(sim.replayState(), before);
    assert.ok(matrices().every(Number.isFinite));
    assert.deepEqual(bones[0].position.toArray(), [0, 0, 0]);
    assert.ok(bones[0].quaternion.equals(new Quaternion()));
    assert.ok(names.delete(pose), "unexpected or repeated clip " + pose);
  }
  sample("idle");
  p.vel.z = 2; sample("walk");
  p.vel.z = 8; sample("run");
  p.grounded = false;
  p.action = "jump"; p.actionT = 0; p.vel.y = 8; sample("jump_takeoff");
  p.actionT = 0.14; sample("jump_air");
  const moves: [Action, string][] = [
    ["double", "jump_chain_2"], ["triple", "jump_chain_3"], ["long", "jump_long"],
    ["back", "jump_backflip"], ["wall", "wall_kick"], ["pound", "ground_pound"],
    ["dive", "dive"], ["bonk", "bonk"], ["hurt", "hurt"],
  ];
  for (const [action, pose] of moves) {
    p.action = action;
    p.stun = 0.14;
    sample(pose);
  }
  p.grounded = true;
  p.action = "idle"; sample("land");
  p.action = "slide"; sample("slide");
  p.action = "idle"; p.pos.x += 8; sample("recover");
  sim.mode = "crest"; sim.crestId = "keep-roof"; sample("celebrate_crest");
  assert.equal(names.size, 0);
  frame(0.46);
  assert.ok(face.morphTargetInfluences![3] > 0.5);
  sim.mode = "pause";
  const still = matrices();
  frame(0.9);
  assert.deepEqual(matrices(), still);
});

test("Actual deformed outsoles meet the collider through a stride, crouch, slide, hit, reward and cancelled flip", async t => {
  const { frame, body, p, sim, joint } = await setup(t);
  const v = new Vector3();
  const index = body.geometry.attributes.skinIndex;
  const ankle = ["foot.L", "foot.R"].map(n => body.skeleton.bones.indexOf(joint(n)));
  const sole = Array.from({ length: index.count }, (_, i) => i).filter(i => ankle.includes(index.getX(i)));
  assert.ok(sole.length > 30);
  const contact = () => {
    const pose = frame();
    let y = Infinity;
    for (const i of sole) y = Math.min(y, body.getVertexPosition(i, v).y);
    assert.ok(Math.abs(y + TUNE.halfY) < 0.0001, pose + " boot at " + y);
  };
  for (const speed of [0, 2, 6, 9]) {
    for (let i = 0; i < 32; i++) {
      p.vel.z = speed;
      p.runPhase = 2 * Math.PI * i / 32;
      p.crouch = speed === 0 && i > 20;
      p.action = speed === 0 ? "idle" : "run";
      contact();
    }
  }
  p.grounded = false; p.action = "back"; p.vel.y = 0;
  for (let i = 0; i < 12; i++) frame();
  assert.ok(Math.abs(joint("pelvis").quaternion.x) > 0.7);
  p.grounded = true;
  for (const action of ["idle", "slide", "hurt", "bonk"] as const) {
    p.action = action;
    for (let i = 0; i < 16; i++) {
      p.slideT = p.stun = (15 - i) / 60;
      contact();
      assert.ok(joint("pelvis").quaternion.equals(new Quaternion()));
    }
  }
  sim.mode = "crest"; sim.crestId = "keep-roof";
  for (let i = 0; i < 80; i++) contact();
});

test("Grip, mantle, lower and repeated mirrored kicks use live geometry and action time", async t => {
  const { p, joint, frame, scene } = await setup(t);
  const elbow = joint("forearm.L").position.clone();
  p.grounded = false; p.action = "ledge";
  assert.equal(frame(), "ledge_hang");
  for (const suffix of [".L", ".R"]) {
    const hand = joint("hand" + suffix).getWorldPosition(new Vector3());
    assert.ok(hand.y >= CLIMB_TUNE.hangFeet - TUNE.halfY - 0.08, "lip height " + hand.y);
    assert.ok(hand.z >= TUNE.halfX - 0.1, "grip depth " + hand.z);
  }
  p.action = "mantle"; p.actionT = CLIMB_TUNE.mantleSeconds;
  assert.equal(frame(), "ledge_mantle");
  const pressed = joint("upperArm.L").quaternion.clone();
  p.action = "lower"; p.actionT = 0;
  frame();
  assert.ok(pressed.equals(joint("upperArm.L").quaternion));
  p.action = "climb";
  assert.equal(frame(), "wall_climb");
  p.action = "wall"; p.actionT = 0.11; p.yaw = 0; p.wallZ = 0; p.wallX = 1;
  assert.equal(frame(), "wall_kick");
  assert.deepEqual(joint("forearm.L").position, elbow);
  assert.equal(scene.position.y, 0);
  const a = joint("thigh.L").quaternion.clone();
  p.actionT = 0.32; frame();
  p.actionT = 0.11; p.wallX = -1; frame();
  assert.ok(Math.abs(a.x - joint("thigh.R").quaternion.x) < 1e-6);
  assert.ok(Math.abs(a.x - joint("thigh.L").quaternion.x) > 0.05);
});

test("Crest turn and interruption keep the two game headings, fixed root and actual position", async t => {
  const { sim, p, frame, scene, bones } = await setup(t);
  sim.mode = "crest";
  sim.crestId = "meadow-summit";
  sim.camYaw = -0.23;
  const initial = JSON.stringify([p, sim.camYaw]);
  const salute = (dt: number) => frame(dt, true, false, true);
  for (let i = 0; i <= 28; i++) assert.equal(salute(1 / 60), "celebrate_crest");
  assert.ok(Math.abs(Math.sin(scene.rotation.y + p.yaw + Math.PI + 0.19 - sim.camYaw)) < 1e-5);
  assert.ok(Math.cos(scene.rotation.y + p.yaw + Math.PI + 0.19 - sim.camYaw) > 0.99);
  assert.equal(bones[0].quaternion.angleTo(new Quaternion()), 0);
  frame(0, true, false, false);
  assert.equal(scene.rotation.y, 0);
  salute(0);
  assert.ok(Math.abs(scene.rotation.y) > 1);
  assert.equal(JSON.stringify([p, sim.camYaw]), initial);
  sim.prefs = { ...sim.prefs, reducedMotion: true };
  salute(0);
  assert.equal(scene.rotation.y, 0);
  sim.prefs = { ...sim.prefs, reducedMotion: false };
  salute(0);
  sim.mode = "play";
  salute(1 / 60);
  assert.equal(scene.rotation.y, 0);
  assert.equal(JSON.stringify([p, sim.camYaw]), initial);
});

test("Title wave, face, gaze, quick jump release and reduced motion use the same actor", async t => {
  const { p, sim, frame, joint, matrices, face, scene } = await setup(t);
  sim.mode = "title";
  frame();
  frame(0.9);
  assert.ok(joint("upperArm.L").rotation.z > 1.5);
  assert.ok(face.morphTargetInfluences![3] > 0.9);
  frame(2.1);
  assert.ok(joint("upperArm.R").rotation.z < -0.8);
  frame(0, true, true);
  assert.ok(joint("head").rotation.x > 0.3);
  assert.ok(joint("upperArm.L").rotation.z > 0.4);
  assert.ok(joint("upperArm.R").rotation.z < -0.4);
  sim.prefs = { ...sim.prefs, reducedMotion: true };
  frame();
  const still = matrices();
  frame(0.78);
  assert.deepEqual(matrices(), still);
  sim.mode = "play";
  p.action = "jump"; p.grounded = false; p.vel.y = TUNE.jumpV; p.actionT = 0;
  assert.equal(frame(), "jump_takeoff");
  p.vel.y = -0.7;
  assert.equal(frame(), "jump_air");
  assert.ok(scene.userData.phase > 0.5);
  p.action = "back"; p.vel.y = 0;
  frame(); frame(0.13);
  assert.ok(Math.abs(joint("pelvis").rotation.x) < 0.4);
});
