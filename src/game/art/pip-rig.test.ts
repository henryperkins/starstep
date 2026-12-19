import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { courseFixture } from "@/game/m2-test-fixture";
import { PIP_SHA256, rigPip } from "./pip-rig.ts";
import { animatePip } from "./pip-motion.ts";
import type { Action } from "../sim";
import { CLIMB_TUNE } from "@/game/climb";
import { TUNE } from "@/game/sim";

// Read the actual neutral vertices without creating browser GPU resources.
function createRig() {
  const bytes = readFileSync(new URL("../../../docs/preproduction/specimens/pip-craft/pip-craft.glb", import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), PIP_SHA256);
  const chunk = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + chunk).toString());
  const primitive = gltf.meshes[0].primitives[0];
  const view = (index: number) => gltf.bufferViews[gltf.accessors[index].bufferView];
  const positions = view(primitive.attributes.POSITION), indices = view(primitive.indices);
  const offset = bytes.byteOffset + chunk + 28;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(
    new Float32Array(bytes.buffer, offset + positions.byteOffset, positions.byteLength / 4), 3,
  ));
  geometry.setIndex(new THREE.BufferAttribute(
    new Uint16Array(bytes.buffer, offset + indices.byteOffset, indices.byteLength / 2), 1,
  ));
  return rigPip(geometry, new THREE.MeshToonMaterial());
}

test("Pip preserves every approved bind vertex and directly weights all 26 deform targets", () => {
  const { mesh } = createRig();
  const { position, skinWeight, skinIndex } = mesh.geometry.attributes;
  const joints = new Set<number>();
  const v = new THREE.Vector3(), origin = new THREE.Vector3();
  assert.equal(mesh.skeleton.bones.length, 27);
  assert.equal(mesh.skeleton.bones[0].name, "root");
  for (let i = 0; i < position.count; i++) {
    const a = skinWeight.getX(i), b = skinWeight.getY(i);
    if (a > 0) joints.add(skinIndex.getX(i));
    if (b > 0) joints.add(skinIndex.getY(i));
    assert.ok(a >= 0 && b >= 0 && Math.abs(a + b - 1) < 1e-6);
    origin.fromBufferAttribute(position, i);
    assert.ok(mesh.getVertexPosition(i, v).distanceTo(origin) < 1e-6);
  }
  assert.equal(joints.size, 26);
  assert.equal(joints.has(0), false);
});

test("grounded stride retains deck contact through walking, running, crouch, and slide", (t) => {
  const rig = createRig(), animate = animatePip(rig);
  const { sim, input } = courseFixture("keep");
  t.after(() => input.dispose());
  const p = sim.player, v = new THREE.Vector3();
  p.grounded = true;
  animate(sim, 0);
  const minHeight = (i: number) => {
    let bottom = Infinity;
    for (let j = i; j < i + 70; j++) {
      rig.mesh.getVertexPosition(j, v);
      if (p.action === "slide") v.applyAxisAngle(new THREE.Vector3(1, 0, 0), 1.15);
      bottom = Math.min(bottom, v.y);
    }
    return bottom;
  };
  for (const speed of [0, 2, 5, 9]) {
    for (let i = 0; i < 32; i++) {
      p.runPhase = Math.PI * i / 16;
      p.vel.z = speed;
      p.crouch = speed === 0 && i > 0;
      p.action = speed === 0 ? "idle" : i === 31 ? "slide" : "run";
      animate(sim, 0.14);
      rig.mesh.updateMatrixWorld(true);
      const y = Math.min(minHeight(3913), minHeight(4601));
      assert.ok(Math.abs(y + 0.58) < 0.004, `${p.action} speed ${speed}, frame ${i}: sole ${y}`);
    }
  }
});

test("a quiet glance and scarf gust keep the boots planted and yield to input and reduced motion", (t) => {
  const rig = createRig(), animate = animatePip(rig);
  const { sim, input } = courseFixture("keep");
  t.after(() => input.dispose());
  sim.player.grounded = true;
  const before = sim.replayState();
  const feet = () => {
    rig.mesh.updateMatrixWorld(true);
    return [3913, 4601].map(i => rig.mesh.getVertexPosition(i, new THREE.Vector3()).toArray());
  };
  const frame = () => animate(sim, 1 / 60, 0, 1);
  for (let i = 0; i < 35; i++) frame();
  const planted = feet();
  assert.equal(rig.head.rotation.y, 0);
  for (let i = 35; i < 233; i++) frame();
  assert.ok(rig.head.rotation.y > 0.2);
  assert.ok(rig.limbs[0].ear.rotation.z > 0.15);
  assert.ok(rig.limbs[1].tip.rotation.z > 0.2);
  assert.deepEqual(feet(), planted);
  assert.deepEqual(sim.replayState(), before);
  sim.player.vel.x = 5;
  frame();
  assert.equal(rig.mesh.userData.pose, "run");
  assert.equal(rig.head.rotation.y, 0);
  sim.player.vel.x = 0;
  sim.prefs = { ...sim.prefs, reducedMotion: true };
  for (let i = 0; i < 225; i++) frame();
  assert.equal(rig.head.rotation.y, 0);
  assert.equal(rig.limbs[0].ear.rotation.z, 0);
  assert.equal(rig.limbs[1].tip.rotation.z, 0);
  assert.deepEqual(feet(), planted);
});

test("Pip selects all 18 presentation states from gameplay, without writing to the simulation", (t) => {
  const rig = createRig(), animate = animatePip(rig);
  const { sim, input } = courseFixture("keep");
  t.after(() => input.dispose());
  const p = sim.player;
  const poses = new Set<string>();
  function frame(expected: string) {
    const before = sim.replayState();
    animate(sim, 1 / 60);
    assert.deepEqual(sim.replayState(), before);
    assert.equal(rig.mesh.userData.pose, expected);
    assert.ok(rig.mesh.skeleton.bones[0].quaternion.equals(new THREE.Quaternion()));
    poses.add(expected);
  }
  p.grounded = true;
  frame("recover");
  animate(sim, 0.15);
  frame("idle");
  p.vel.z = 2; frame("walk");
  p.vel.z = 9; frame("run");
  p.grounded = false;
  p.action = "jump"; p.vel.y = 8; p.actionT = 0; frame("jump_takeoff");
  p.actionT = 0.2; frame("jump_air");
  const jumps: [Action, string][] = [
    ["double", "jump_chain_2"], ["triple", "jump_chain_3"], ["back", "jump_backflip"],
    ["long", "jump_long"], ["wall", "wall_kick"], ["pound", "ground_pound"], ["dive", "dive"],
    ["bonk", "bonk"], ["hurt", "hurt"],
  ];
  for (const [action, expected] of jumps) {
    p.action = action; p.stun = 0.15;
    frame(expected);
  }
  p.grounded = true; p.action = "idle"; frame("land");
  p.action = "slide"; frame("slide");
  sim.mode = "crest"; sim.crestId = "keep-roof"; frame("celebrate_crest");
  assert.equal(poses.size, 18);
  const pose = rig.limbs[0].upper.quaternion.clone();
  sim.mode = "pause";
  animate(sim, 1);
  assert.ok(rig.limbs[0].upper.quaternion.equals(pose));
});

test("Pip shows a hang, a climb and a pull-up from the action alone", (t) => {
  const rig = createRig(), animate = animatePip(rig);
  const { sim, input } = courseFixture("keep");
  t.after(() => input.dispose());
  const p = sim.player;
  animate(sim, 0.2);
  p.grounded = false;
  for (const [action, pose] of [["ledge", "ledge_hang"], ["climb", "wall_climb"], ["mantle", "ledge_mantle"], ["lower", "ledge_mantle"]] as const) {
    p.action = action;
    p.actionT = 0.1;
    const before = sim.replayState();
    animate(sim, 1 / 60);
    assert.deepEqual(sim.replayState(), before);
    assert.equal(rig.mesh.userData.pose, pose);
  }
  p.action = "ledge";
  animate(sim, 1 / 60);
  for (const limb of rig.limbs) assert.ok(limb.upper.rotation.x < -2, "both arms reach overhead");
  p.action = "mantle"; p.actionT = 0;
  animate(sim, 1 / 60);
  const start = rig.limbs[0].upper.rotation.x;
  p.actionT = 0.24;
  animate(sim, 1 / 60);
  const pressed = rig.limbs[0].upper.rotation.x;
  assert.ok(pressed > start + 1, "the arms press down through the pull-up");
  p.action = "lower"; p.actionT = 0;
  animate(sim, 1 / 60);
  assert.equal(rig.limbs[0].upper.rotation.x, pressed, "lowering is the pull-up in reverse");
});

test("Pip's hands reach the lip in the hang pose and the rig resets on standing", (t) => {
  const rig = createRig(), animate = animatePip(rig);
  const { sim, input } = courseFixture("keep");
  t.after(() => input.dispose());
  const arms = rig.limbs.map((limb) => ({ elbow: limb.elbow.position.clone(), paw: limb.paw.position.clone() }));
  const p = sim.player;
  p.grounded = false;
  p.action = "ledge";
  for (let n = 0; n < 30; n++) animate(sim, 1 / 60);
  rig.mesh.updateMatrixWorld(true);
  for (const limb of rig.limbs) {
    const hand = limb.paw.getWorldPosition(new THREE.Vector3());
    assert.ok(hand.y >= CLIMB_TUNE.hangFeet - TUNE.halfY - 0.08, "hands reach the ledge height");
    assert.ok(hand.z >= TUNE.halfX - 0.1, "hands reach forward to the face");
  }
  p.action = "idle";
  p.grounded = true;
  animate(sim, 1 / 60);
  assert.equal(rig.mesh.position.y, 0);
  for (const [i, limb] of rig.limbs.entries()) {
    assert.deepEqual(limb.elbow.position, arms[i].elbow);
    assert.deepEqual(limb.paw.position, arms[i].paw);
  }
});
