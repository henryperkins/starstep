import assert from "node:assert/strict";
import { test } from "node:test";
import { RunCamera } from "@/game/camera-control";
import { CHASE_CAMERA } from "@/game/camera-lens";
import { courseFixture } from "@/game/test-fixture";
import { setTouchMove } from "@/game/input";
import { Sim } from "@/game/sim";

const right = ["KeyD"];
const left = ["KeyA"];
const dt = 1 / 60;
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≠ ${b}`);

test("follow takes the short arc across the yaw seam in either direction", () => {
  for (const sign of [-1, 1]) {
    const camera = new RunCamera();
    const heading = -sign * (Math.PI - 0.12);
    const orbit = { camYaw: -heading, camPitch: CHASE_CAMERA.restPitch, moveYaw: heading, camManual: 0 };
    camera.steer(orbit, heading, 0, 1, true);
    for (let frame = 0; frame < 120; frame++) {
      const before = orbit.camYaw;
      camera.follow(orbit, true, -Math.sin(heading) * 6, -Math.cos(heading) * 6, dt);
      assert.ok((orbit.camYaw - before) * sign >= 0);
    }
    assert.ok(Math.abs(orbit.camYaw * sign - Math.PI - 0.12) < 0.001);
  }
});

for (const mode of ["smart", "free"] as const) {
  test(`${mode}: a light slide correction survives a camera turn without starting a run`, (t) => {
    const { sim, input, tick } = courseFixture("keep");
    t.after(() => { setTouchMove(0, 0); input.dispose(); });
    sim.setCameraMode(mode);
    tick(["KeyW"], 42);
    tick(["KeyW", "KeyF"]);
    tick([], 3);
    assert.equal(sim.player.action, "slide");
    setTouchMove(0.07, 0);
    tick([], 2);
    input.addLook(210, 0);
    tick([], 10);
    assert.equal(sim.player.action, "slide");
    assert.ok(sim.player.pos.x > 0.15 && sim.player.vel.x > 1.3);
    close(sim.moveYaw, 0);
    tick([], 60);
    assert.equal(sim.player.action, "idle");
    close(sim.player.vel.x, 0);
  });

  test(`${mode}: walk from the fountain and climb the Lookout using only movement and jump`, (t) => {
    const { sim, input, tick } = courseFixture("keep");
    t.after(() => input.dispose());
    sim.setCameraMode(mode);
    tick([], 25);
    tick(right, 126);
    assert.ok(Math.abs(sim.camYaw - (mode === "smart" ? -Math.PI / 2 : 0)) < 0.01);
    tick(["KeyD", "Space"], 19);
    tick(["Space"], 18);
    tick([], 4);
    assert.equal(sim.player.support, 8);
    // Once Smart Follow has turned behind the run the next step is on the left.
    tick([mode === "smart" ? "KeyS" : "KeyA"], 2);
    const climb = mode === "smart" ? "KeyA" : "KeyW";
    tick([climb, "Space"], 21);
    tick(["Space"], 23);
    tick([], 3);
    assert.equal(sim.player.support, 9);
    tick([climb, "Space"], 20);
    tick(["Space"], 33);
    assert.equal(sim.crestId, "keep-lookout");
    assert.deepEqual([...sim.found], ["keep-lookout"]);
  });

  for (const [name, keys, sign] of [["Right", right, 1], ["Left", left, -1]] as const) {
    test(`${mode}: holding ${name} survives follow, drag release, Q/E, reset and a jump`, (t) => {
      const { sim, input, tick } = courseFixture("keep");
      t.after(() => input.dispose());
      if (mode === "free") sim.setCameraMode("free");
      tick([], 25);
      tick(keys, 44);
      const yaw = sim.camYaw;
      if (mode === "smart") assert.ok(yaw * sign < -0.4);
      else close(yaw, 0);
      input.setLooking(true);
      for (let i = 0; i < 8; i++) {
        input.addLook(32.625, -7);
        tick(keys);
      }
      input.setLooking(false);
      tick(keys, 16);
      close(sim.camYaw, yaw - 261 * CHASE_CAMERA.mouseYawScale);
      close(sim.player.pos.z, 16);
      tick([...keys, "KeyQ"], 8);
      tick([...keys, "KeyE"], 2);
      tick([...keys, "KeyR"]);
      close(sim.camYaw, sim.player.yaw);
      tick([...keys, "Space"], 8);
      assert.equal(sim.player.grounded, false);
      close(sim.player.vel.z, 0);
      close(sim.player.pos.z, 16);
      assert.ok(sign * sim.player.vel.x > 6);
      close(sim.moveYaw, 0);
      tick([]);
      tick(["KeyW"]);
      close(sim.moveYaw, sim.camYaw);
    });
  }
}

test("follow waits for a committed run, eases toward the first landing and stops on release", (t) => {
  const { sim, input, tick } = courseFixture("keep");
  t.after(() => input.dispose());
  tick([], 25);
  tick(right, 14);
  close(sim.camYaw, 0);
  tick(left, 10);
  tick(right, 10);
  close(sim.camYaw, 0);
  let peak = 0;
  for (let n = 0; n < 100; n++) {
    const before = sim.camYaw;
    tick(right);
    const turn = before - sim.camYaw;
    assert.ok(turn >= 0 && turn < 0.04, "no overshoot or snap");
    peak = Math.max(peak, turn);
    if (n === 8) assert.ok(turn < 0.025);
  }
  assert.ok(peak > 0.02);
  assert.ok(Math.abs(sim.camYaw + Math.PI / 2) < 0.06);
  const atRelease = sim.camYaw;
  tick([], 60);
  close(sim.camYaw, atRelease);
});

test("stationary orbit stays put for multiple revolutions, then new input uses the chosen view", (t) => {
  const { sim, input, tick } = courseFixture("keep");
  t.after(() => input.dispose());
  tick([], 25);
  tick(["KeyE"], 540);
  assert.ok(sim.camYaw < -4 * Math.PI);
  input.addLook(0, -95);
  tick();
  const yaw = sim.camYaw, pitch = sim.camPitch;
  tick([], 240);
  close(sim.camYaw, yaw);
  close(sim.camPitch, pitch);
  tick(right, 10);
  close(sim.moveYaw, yaw);
  input.addLook(130, 50);
  tick(right);
  const newYaw = sim.camYaw;
  tick(["KeyW"]);
  close(sim.moveYaw, newYaw);
  assert.ok(Math.abs(newYaw - yaw) > 0.5);
});

test("manual priority lasts through a held pointer and for a second after its release", (t) => {
  const { sim, input, tick } = courseFixture("keep");
  t.after(() => input.dispose());
  tick([], 25);
  input.setLooking(true);
  input.addLook(100, -100);
  tick(left);
  const yaw = sim.camYaw, pitch = sim.camPitch;
  tick(left, 65);
  input.setLooking(false);
  tick(left, 58);
  close(sim.camYaw, yaw);
  close(sim.camPitch, pitch);
  tick(left, 2);
  assert.ok(Math.abs(sim.camYaw - yaw) < 0.005, "automatic follow must ease back in");
  tick(left, 20);
  assert.ok(sim.camYaw > yaw + 0.1);
  assert.ok(sim.camPitch < pitch);
});

test("no automatic rotation while reversing, jumping, wall kicking or riding a moving platform", (t) => {
  const { sim, input, tick } = courseFixture("keep");
  t.after(() => input.dispose());
  tick([], 25);
  tick(["KeyS"], 45);
  close(sim.camYaw, 0);
  tick(right, 35);
  assert.ok(sim.camYaw < 0);
  const launch = sim.camYaw;
  tick(["KeyD", "Space"], 22);
  assert.equal(sim.player.grounded, false);
  close(sim.camYaw, launch);
  sim.player.action = "wall";
  tick(left, 14);
  assert.equal(sim.player.grounded, false);
  close(sim.camYaw, launch);
  sim.load("clouds", false);
  const mover = sim.colliders[4];
  Object.assign(sim.player.pos, { x: (mover.minX + mover.maxX) / 2, y: mover.maxY + 0.58, z: -44.35 });
  sim.player.support = 4;
  sim.player.grounded = true;
  setTouchMove(0.24, 0);
  tick([], 36);
  assert.equal(sim.player.support, 4);
  close(sim.camYaw, 0);
});

test("analog noise and changes of magnitude do not bend the run, deliberate stick turns reorient it", (t) => {
  const { sim, input, tick } = courseFixture("keep");
  t.after(() => input.dispose());
  tick([], 25);
  for (let i = 0; i < 68; i++) {
    setTouchMove(i % 2 ? 0.67 : 0.87, i === 0 ? 0 : Math.sin(i) * 0.034);
    tick();
  }
  assert.ok(sim.camYaw < -0.65);
  close(sim.player.pos.z, 16);
  const view = sim.camYaw;
  setTouchMove(0.48, 0.83);
  tick();
  close(sim.moveYaw, view);
  tick([], 10);
  close(sim.player.vel.x, 6.5 * (0.48 * Math.cos(view) - 0.83 * Math.sin(view)));
  close(sim.player.vel.z, 6.5 * (-0.48 * Math.sin(view) - 0.83 * Math.cos(view)));
});

test("Smart Follow keeps diagonal steering true and turns to the Meadow gate without a reset", (t) => {
  const { sim, input, tick } = courseFixture("keep");
  t.after(() => input.dispose());
  tick([], 25);
  tick(["KeyA", "KeyW"], 100);
  close(sim.player.pos.x, sim.player.pos.z - 16);
  assert.ok(Math.abs(sim.camYaw - Math.PI / 4) < 0.01);
  tick(["KeyW", "KeyD"], 150);
  tick(["KeyG"], 2);
  assert.equal(sim.level.id, "meadow");
  assert.equal(sim.found.size, 0);
  close(sim.camYaw, 0);
});

test("right stick look takes over on every fixed tick, including catch-up ticks", (t) => {
  const { sim, input, tick } = courseFixture("keep");
  t.after(() => input.dispose());
  tick([], 25);
  tick(right, 44);
  const yaw = sim.camYaw;
  input.stickLook = { x: -0.8, y: -0.5 };
  for (let i = 0; i < 20; i++) sim.step(dt, i % 4 === 0, input);
  close(sim.camYaw, yaw + 20 * dt * CHASE_CAMERA.stickYawSpeed * 0.8);
  close(sim.player.pos.z, 16);
  assert.ok(sim.camPitch > CHASE_CAMERA.restPitch);
});

test("Free Camera and reduced motion keep the chosen view and do not change saved preferences", (t) => {
  const { sim, input, tick, access, storage } = courseFixture("keep");
  t.after(() => input.dispose());
  assert.equal(sim.cameraMode, "smart");
  sim.setSystemReducedMotion(true);
  assert.equal(sim.cameraMode, "free");
  tick([], 25);
  tick(right, 70);
  close(sim.camYaw, 0);
  sim.setSystemReducedMotion(false);
  assert.equal(sim.cameraMode, "smart");
  sim.setCameraMode("free");
  tick(right, 25);
  close(sim.camYaw, 0);
  sim.restart();
  assert.equal(sim.cameraMode, "free");
  assert.equal(storage.size, 0);
  assert.equal(new Sim(access).cameraMode, "smart");
  sim.setCameraMode("smart");
  sim.updatePrefs({ reducedMotion: true });
  assert.equal(sim.cameraMode, "free");
  assert.equal(new Sim(access).cameraMode, "free");
  sim.updatePrefs({ reducedMotion: false });
  assert.equal(sim.cameraMode, "smart");
});
