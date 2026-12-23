import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test, type TestContext } from "node:test";
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshToonMaterial, Quaternion, Raycaster, SkinnedMesh, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { CHASE_CAMERA } from "@/game/camera-lens";
import { CLIMB_TUNE, mantlePose } from "@/game/climb";
import { buildIntegratedContext } from "@/game/content/review-context";
import { courseFixture } from "@/game/m2-test-fixture";
import { CONTACT_TUNE, TUNE, type Action } from "@/game/sim";
import { perform } from "./courier.ts";
import { follow } from "./courier-follow.ts";
import { crestCatch } from "./crest-catch.ts";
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
  const frame = (dt = 1 / 60, greeting = true, below = false, turn = false, motion = false, opening = false, grip = false,
    hold = false) => {
    sync(sim, dt, 0.7, greeting, below, turn, motion, opening, grip, hold);
    scene.updateMatrixWorld(true);
    return scene.userData.pose;
  };
  const matrices = () => bones.flatMap(v => v.matrixWorld.elements).concat(face.morphTargetInfluences!);
  return { sim, p, scene, frame, body, bones, face, animations, joint, matrices, mat, sync };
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

test("The crest moment holds the second lift, turned to the player, until the card closes", async t => {
  const { sim, p, frame, scene, joint, sync } = await setup(t);
  const paw = joint("hand.L");
  assert.ok(sync.paw === paw, "the salute exposes Pip's left paw");
  sim.mode = "crest";
  sim.crestId = "meadow-summit";
  sim.camYaw = -0.23;
  const facing = () => scene.rotation.y + p.yaw + Math.PI + 0.19 - sim.camYaw;
  const salute = (hold: boolean) => frame(1 / 60, true, false, true, false, false, false, hold);
  let raised: number[] = [];
  for (let i = 1; i <= 180; i++) {
    assert.equal(salute(true), "celebrate_crest");
    if (i === 45) raised = paw.matrixWorld.elements.slice();
  }
  // Three seconds in, the crest paw is where it was at 0.75 s, still turned to the player.
  assert.equal(scene.userData.phase, 0.61);
  assert.deepEqual(paw.matrixWorld.elements, raised);
  assert.ok(Math.abs(Math.sin(facing())) < 1e-5);
  assert.ok(Math.cos(facing()) > 0.99);
  sim.mode = "play";
  sim.crestId = null;
  assert.notEqual(salute(true), "celebrate_crest");
  assert.equal(scene.rotation.y, 0);
  // Without the crest moment the same salute lowers the paw and faces the path again.
  sim.mode = "crest";
  sim.crestId = "meadow-summit";
  for (let i = 1; i <= 180; i++) salute(false);
  assert.equal(scene.rotation.y, 0);
  assert.notDeepEqual(paw.matrixWorld.elements, raised);
});

// Pip also faces the path when the crest celebration is compared on its own.
for (const [when, reducedMotion, turn, settle] of [
  ["With reduced motion", true, true, 12],
  ["With Pip's turn switched off", false, false, 45],
] as const) test(when + " the held crest is in plain view on every heading, and Pip neither turns nor moves", async t => {
  const { sim, p, scene, body, face, frame, sync } = await setup(t);
  const hero = new Group(), course = new Group();
  hero.add(scene);
  const source = new Mesh(), catcher = crestCatch(course);
  sim.prefs = { ...sim.prefs, reducedMotion };
  sim.mode = "crest";
  sim.crestId = "keep-roof";
  sim.camYaw = -0.23;
  // The posed skin as plain triangles, so a sight line can be tested quickly.
  const skins = [body, face].map(skin => {
    const { count } = skin.geometry.attributes.position;
    const shape = new BufferGeometry().setIndex(skin.geometry.index);
    shape.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    return { skin, solid: new Mesh(shape) };
  });
  const v = new Vector3(), eye = new Vector3(), ray = new Raycaster();
  const blocked = (point: Vector3) => {
    ray.set(eye, v.subVectors(point, eye).normalize());
    ray.far = point.distanceTo(eye) - 0.01;
    return ray.intersectObjects(skins.map(s => s.solid)).length > 0;
  };
  for (let heading = 0; heading < 360; heading += 9) {
    p.yaw = sim.camYaw - heading * Math.PI / 180;
    hero.position.set(p.pos.x, p.pos.y, p.pos.z);
    hero.rotation.y = p.yaw + Math.PI;
    sim.effectEpoch++;
    const hold = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        frame(1 / 60, true, false, turn, turn, false, turn, true);
        hero.updateMatrixWorld(true);
        catcher.observe(sim, 1 / 60, true, source, sync.paw, turn);
      }
      return sync.paw.matrixWorld.elements.slice();
    };
    const raised = hold(settle);
    assert.deepEqual(hold(60), raised, "the paw stays where it is");
    assert.equal(scene.rotation.y, 0, "Pip keeps facing the path");
    for (const { skin, solid } of skins) {
      const at = solid.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        skin.localToWorld(skin.getVertexPosition(i, v));
        at.setXYZ(i, v.x, v.y, v.z);
      }
      solid.geometry.computeBoundingSphere();
    }
    const crest = catcher.crest;
    assert.ok(crest);
    // The jewel and four points along each long ray.
    const points = [new Vector3()];
    for (const r of [0.1, 0.2, 0.3, 0.4])
      points.push(new Vector3(r, 0, 0), new Vector3(-r, 0, 0), new Vector3(0, r, 0), new Vector3(0, -r, 0));
    course.updateMatrixWorld(true);
    for (const point of points) crest.localToWorld(point);
    for (const pitch of [CHASE_CAMERA.minPitch, CHASE_CAMERA.restPitch, CHASE_CAMERA.maxPitch]) {
      const flat = CHASE_CAMERA.distance * Math.cos(pitch);
      eye.set(p.pos.x + flat * Math.sin(sim.camYaw), p.pos.y + CHASE_CAMERA.targetOffsetY + CHASE_CAMERA.distance * Math.sin(pitch),
        p.pos.z + flat * Math.cos(sim.camYaw));
      const seen = points.filter(point => !blocked(point)).length / points.length;
      assert.ok(seen > 0.6, `heading ${heading}, camera pitch ${pitch}: only ${Math.round(seen * 100)}% of the crest shows`);
    }
  }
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

test("The scarf spring follows the same impulse at 30, 60 and 120 frames, even with held comparisons", () => {
  const travel = (rate: number) => {
    const knot = follow(13);
    knot(0, 0, true);
    let result = 0;
    for (let i = 0; i < rate; i++) {
      result = knot(i < rate / 2 ? 1 : -1, 1 / rate, false);
      assert.equal(knot(0, 0, false), result);
    }
    assert.equal(knot(0.7, 0, true), 0.7);
    return result;
  };
  assert(Math.abs(travel(30) - travel(60)) < 1e-10);
  assert(Math.abs(travel(120) - travel(60)) < 1e-10);
});

test("Secondary motion is reversible on the held rig, with the original grounded soles and grip reach", async t => {
  const { frame, p, sim, joint, body, matrices, face, bones, scene } = await setup(t);
  const v = new Vector3(), index = body.geometry.attributes.skinIndex;
  const feet = [bones.indexOf(joint("foot.L")), bones.indexOf(joint("foot.R"))];
  const sole = Array.from({ length: index.count }, (_, i) => i).filter(i => feet.includes(index.getX(i)));
  const view = (on: boolean, dt = 0) => frame(dt, true, false, true, on, on);
  const grip = () => [joint("hand.L"), joint("hand.R")].flatMap(q => q.getWorldPosition(v).toArray());
  let motion = 0;
  function check() {
    const snapshot = sim.replayState();
    const pose = view(true, 1 / 60);
    view(false);
    const hands = grip(), prior = matrices(), heading = scene.rotation.y;
    assert.equal(view(true), pose);
    const after = matrices();
    assert(after.every(Number.isFinite));
    assert(face.morphTargetInfluences!.every(x => x >= 0 && x <= 1));
    if (p.grounded) {
      let bottom = Infinity;
      for (const i of sole) bottom = Math.min(bottom, body.getVertexPosition(i, v).y);
      assert(Math.abs(bottom + TUNE.halfY) < 0.0001, pose + " sole " + bottom);
    }
    if (pose === "ledge_hang" || pose === "ledge_mantle" || pose === "wall_climb") assert.deepEqual(grip(), hands);
    assert.equal(scene.rotation.y, heading);
    assert(bones[0].quaternion.equals(new Quaternion()));
    view(false); assert.deepEqual(matrices(), prior);
    view(true); assert.deepEqual(matrices(), after);
    assert.deepEqual(sim.replayState(), snapshot);
    if (prior.some((v, i) => Math.abs(v - after[i]) > .003)) motion++;
  }
  p.action = "run";
  for (let i = 0; i < 12; i++) { p.vel.z = i / 1.8; p.runPhase = i * .27; check(); }
  p.grounded = false;
  for (const action of ["jump", "wall", "ledge", "mantle", "climb", "hurt", "dive"] as const) {
    p.action = action;
    p.wallX = 1;
    p.wallZ = 0;
    for (let i = 0; i < 9; i++) { p.actionT = i / 60; p.vel.y = 9 - 1.34 * i; check(); }
  }
  p.grounded = true;
  p.action = "slide";
  for (let i = 0; i < 13; i++) { p.slideT = .2 - i / 60; check(); }
  p.vel.x = p.vel.y = p.vel.z = 0;
  p.action = "idle";
  sim.effectEpoch++;
  for (let i = 0; i < 12; i++) check();
  sim.mode = "crest"; sim.crestId = "keep-roof";
  for (let i = 0; i < 63; i++) check();
  assert(motion > 92);
  sim.prefs = { ...sim.prefs, reducedMotion: true };
  view(true, 1 / 60);
  const still = matrices();
  view(false);
  assert.deepEqual(matrices(), still);
});

test("Pip looks toward Start ahead of the reach and rests on a stable greeting in reduced motion", async t => {
  const { frame, sim, joint, matrices } = await setup(t);
  sim.mode = "title";
  const opening = (dt: number, below = false) => frame(dt, true, below, false, false, true);
  opening(0); opening(2.18);
  const look = joint("head").rotation.y;
  frame(0);
  assert(look < joint("head").rotation.y - 0.23);
  opening(0, true);
  const nod = joint("head").rotation.x;
  frame(0, true, true);
  assert(nod > joint("head").rotation.x + 0.13);
  sim.prefs = { ...sim.prefs, reducedMotion: true };
  opening(.01);
  const a = matrices();
  opening(1.65);
  assert.deepEqual(matrices(), a);
});

test("Both skinned paw pads take the lip on a catch, rise and reverse lower, without moving the body", async t => {
  const { body, bones, p, sim, frame, joint } = await setup(t);
  p.grounded = false;
  const hang = { x: 0, y: TUNE.halfY - CLIMB_TUNE.hangFeet, z: -TUNE.halfX - CONTACT_TUNE.separation };
  const stand = { x: 0, y: TUNE.halfY + CONTACT_TUNE.ledgeSeparation, z: TUNE.halfX + CLIMB_TUNE.standInset };
  const index = body.geometry.attributes.skinIndex, v = new Vector3();
  const pads = ["hand.L", "hand.R"].map(name => {
    const id = bones.indexOf(joint(name));
    return Array.from({ length: index.count }, (_, i) => i).filter(i => index.getX(i) === id);
  });
  for (const reducedMotion of [false, true]) {
    sim.prefs = { ...sim.prefs, reducedMotion };
    for (const action of ["ledge", "mantle", "lower"] as const) {
      for (let i = 0; i <= (action === "ledge" ? 0 : 16); ++i) {
        const phase = i / (4 * 60 * CLIMB_TUNE.mantleSeconds);
        p.action = action;
        p.actionT = (action === "lower" ? 1 - phase : phase) * CLIMB_TUNE.mantleSeconds;
        const pos = mantlePose(hang, stand, phase);
        Object.assign(p.pos, pos);
        frame(1 / 60, true, false, false, true, false, true);
        assert.deepEqual(p.pos, pos);
        for (const pad of pads) {
          let reach = -Infinity, bottom = Infinity, across = 0;
          for (const k of pad) {
            body.localToWorld(body.getVertexPosition(k, v));
            reach = Math.max(reach, v.z + pos.z);
            if (v.z + pos.z < 0) continue;
            across++;
            bottom = Math.min(bottom, v.y + pos.y);
          }
          assert.ok(across >= 10 && reach > .02, action + " reach " + reach);
          assert.ok(Math.abs(bottom) < (i ? .012 : .002), action + " at " + phase + " pad " + bottom);
        }
      }
    }
  }
  p.action = "ledge";
  frame();
  const before = joint("hand.L").matrixWorld.clone();
  frame(0, true, false, false, false, false, true);
  assert.ok(!before.equals(joint("hand.L").matrixWorld));
  frame(0);
  assert.ok(before.equals(joint("hand.L").matrixWorld));
});

/** Two of the real Pip in the same moments. Only the first is asked to shake his head. */
async function twins(t: TestContext, { motion = true, reduced = false } = {}) {
  const both = [await setup(t), await setup(t)];
  const facing = ({ joint }: (typeof both)[number]) => {
    const ahead = new Vector3(0, 0, 1).applyQuaternion(joint("head").getWorldQuaternion(new Quaternion()));
    return Math.atan2(ahead.x, ahead.z);
  };
  /** How far an ear leans to the side, beyond where the other Pip has it. */
  const lean = (ear: string) => {
    const [own, other] = both.map(({ joint }) => joint(ear).quaternion);
    return 2 * other.clone().invert().premultiply(own).z;
  };
  for (const { sim } of both) sim.prefs = { ...sim.prefs, reducedMotion: reduced };
  return {
    pip: both[0], twin: both[1], lean,
    both: (change: (pip: (typeof both)[number]) => void) => both.forEach(change),
    /** One frame for each. `turned` is what the shake adds, and `facing` is where the head really points. */
    frame(dt = 1 / 60, answers = true) {
      for (const { sim, sync, scene } of both) {
        sync(sim, dt, 0.7, true, false, false, motion, false, false, false, answers);
        scene.updateMatrixWorld(true);
      }
      return { turned: facing(both[0]) - facing(both[1]), facing: facing(both[0]) };
    },
    same: () => assert.deepEqual(both[0].matrices(), both[1].matrices()),
  };
}
const degrees = (angle: number) => angle * 180 / Math.PI;

test("Pip says no: about 30 degrees each way, his ears swinging after it, nothing else moved, and the game untouched", async t => {
  const { pip, twin, frame, lean, same } = await twins(t);
  const step = 1 / 120;
  for (let i = 0; i < 60; i++) frame(step);
  same();
  const before = pip.sim.replayState();
  pip.sync.shake();
  const turns: number[] = [], leans = { "ear.L": [] as number[], "ear.R": [] as number[] };
  const below = pip.bones.map((bone, i) => [bone, twin.bones[i]]).filter(([bone]) => !/^(head|ear)/.test(bone.userData.name as string));
  assert.equal(below.length, 24);
  for (let i = 0; i < 119; i++) {
    turns.push(degrees(frame(step).turned));
    for (const ear of ["ear.L", "ear.R"] as const) leans[ear].push(degrees(lean(ear)));
    for (const [bone, other] of below) assert.deepEqual(bone.matrixWorld.elements, other.matrixWorld.elements);
  }
  frame(step);
  same();
  assert.deepEqual(pip.sim.replayState(), before);
  const left = Math.max(...turns), right = -Math.min(...turns);
  assert.ok(left > 25 && left < 35 && right > 25 && right < 35, `${left} one way and ${right} the other`);
  // Each time his head turns back, both ears follow it within a tenth of a second.
  const back = turns.map((_, i) => i).filter(i => i > 0 && i < turns.length - 1 && Math.abs(turns[i]) > 10 &&
    Math.sign(turns[i] - turns[i - 1]) !== Math.sign(turns[i + 1] - turns[i]) && turns[i] !== turns[i + 1]);
  assert.equal(back.length, 3, "one way, the other, and back");
  for (const [ear, all] of Object.entries(leans)) {
    assert.ok(Math.max(...all.map(Math.abs)) > 8, `${ear} can be seen to swing`);
    for (const at of back) {
      const after = all.findIndex((value, i) => i > at && Math.sign(value) !== Math.sign(all[at])) - at;
      assert.ok(after > 0 && after * step <= 0.1, `${ear} follows after ${after * step} s`);
    }
  }
});

test("a look around never adds to a shake of the head, whenever it starts", async t => {
  const { pip, frame } = await twins(t);
  let last = frame().facing, widest = 0, quickest = 0;
  // Pip looks around on two clocks, of 7.8 and 8.96 seconds. These starts fall all over both.
  for (let i = 0; i < 90 * 60; i++) {
    if (i % 83 === 0) pip.sync.shake();
    const { facing } = frame();
    widest = Math.max(widest, Math.abs(facing));
    quickest = Math.max(quickest, Math.abs(facing - last));
    last = facing;
  }
  assert.ok(degrees(widest) < 35, `${degrees(widest)} degrees round`);
  assert.ok(degrees(quickest) < 8, `${degrees(quickest)} degrees in a frame`);
});

test("with reduced motion no is one small turn, and his ears stay still", async t => {
  const { pip, frame, lean, same } = await twins(t, { reduced: true });
  frame();
  pip.sync.shake();
  const turns: number[] = [];
  for (let i = 0; i < 60; i++) {
    turns.push(degrees(frame().turned));
    assert.ok(Math.abs(lean("ear.L")) < 1e-9 && Math.abs(lean("ear.R")) < 1e-9);
  }
  same();
  const left = Math.max(...turns), right = -Math.min(...turns);
  assert.ok(Math.min(left, right) < 1e-6, "one way only");
  assert.ok(Math.max(left, right) > 8 && Math.max(left, right) < 15, `${Math.max(left, right)} degrees`);
});

test("a pause holds a shake of the head, asking again starts nothing, and a new land or the Before view ends it", async t => {
  const shaken = async (change: (v: Awaited<ReturnType<typeof twins>>) => void, answers = true) => {
    const v = await twins(t);
    v.frame();
    v.pip.sync.shake();
    for (let i = 0; i < 15; i++) v.frame();
    change(v);
    return Array.from({ length: 45 }, () => v.frame(1 / 60, answers).turned);
  };
  const plain = await shaken(() => {});
  assert.ok(plain.some(turned => Math.abs(degrees(turned)) > 25));
  assert.deepEqual(await shaken(({ pip }) => pip.sync.shake()), plain, "asking again");
  assert.deepEqual(await shaken(({ pip, both, frame }) => {
    both(({ sim }) => { sim.mode = "pause"; });
    const held = pip.matrices();
    for (let i = 0; i < 30; i++) frame();
    assert.deepEqual(pip.matrices(), held);
    both(({ sim }) => { sim.mode = "play"; });
  }), plain, "a pause");
  assert.ok((await shaken(({ both }) => both(({ sim }) => sim.load("meadow", false)))).every(turned => turned === 0), "a new land");
  assert.ok((await shaken(() => {}, false)).every(turned => turned === 0), "Before");
});

test("running off, jumping or being hurt in the middle of a shake neither doubles it nor leaves it behind", async t => {
  const leaving: Record<string, (pip: Awaited<ReturnType<typeof setup>>) => void> = {
    "running off": ({ p }) => { p.vel.z = 8; p.action = "run"; },
    "jumping": ({ p }) => { p.vel.y = 8; p.grounded = false; p.action = "jump"; p.actionT = 0.14; },
    "being hurt": ({ p }) => { p.action = "hurt"; p.stun = 0.3; },
  };
  for (const [name, leave] of Object.entries(leaving)) for (const motion of [true, false]) for (const reduced of [true, false]) {
    const { pip, both, frame, same } = await twins(t, { motion, reduced });
    for (let i = 0; i < 30; i++) frame();
    pip.sync.shake();
    for (let i = 0; i < 11; i++) frame();
    both(leave);
    let widest = 0;
    for (let i = 0; i < 49; i++) widest = Math.max(widest, Math.abs(degrees(frame().turned)));
    assert.ok(widest < 36, `${name}: ${widest} degrees`);
    same();
  }
});
