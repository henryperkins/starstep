import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { clipView } from "@/game/view-clip";

Object.assign(globalThis, {
  localStorage: {
    getItem: () => null,
    setItem() {},
    removeItem() {},
    clear() {},
    key: () => null,
    length: 0,
  },
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
});

let Input: typeof import("@/game/input").Input;
let Sim: typeof import("@/game/sim").Sim;

before(async () => {
  Input = (await import("@/game/input")).Input;
  Sim = (await import("@/game/sim")).Sim;
});

function tick(sim: InstanceType<typeof Sim>, input: InstanceType<typeof Input>, codes: string[]) {
  input.setOverride(codes);
  input.beginFrame();
  sim.step(1 / 60, true, input);
  input.clearEdges();
}

describe("phase 2", () => {
  it("keeps the camera in front of a wall, even a close one", () => {
    const from = { x: 0, y: 1, z: 0 };
    const far = clipView(from, { x: 0, y: 1, z: 10 }, [
      { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: 3, maxZ: 4 },
    ]);
    assert.ok(far.z < 3);
    assert.ok(far.z > 1);

    const near = clipView(from, { x: 0, y: 1, z: 6 }, [
      { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: 0.45, maxZ: 1.2 },
    ]);
    assert.ok(near.z < 0.45, `camera passed the wall at z=${near.z}`);
  });

  it("scales air steering with how far the stick is pushed", () => {
    const half = airSpeed(0.45);
    const full = airSpeed(1);
    assert.ok(half < 4, `half stick ran at ${half}`);
    assert.ok(full > 5.5, `full stick only reached ${full}`);
  });

  it("walks off a ledge instead of sticking, and does not enter a wall", () => {
    const sim = new Sim();
    const input = new Input();
    sim.start();
    sim.player.pos.x = 0;
    sim.player.pos.y = 0.58;
    sim.player.pos.z = 22.2;
    sim.player.yaw = Math.PI;
    sim.camYaw = Math.PI;
    sim.moveYaw = Math.PI;
    sim.player.vel.z = 7;
    sim.player.grounded = true;
    let left = false;
    for (let i = 0; i < 36; i++) {
      tick(sim, input, ["KeyW"]);
      if (sim.player.pos.z > 23.3 && sim.player.pos.y < 0.3 && !sim.player.grounded) left = true;
    }
    assert.ok(left, `did not leave the ledge, z=${sim.player.pos.z} y=${sim.player.pos.y}`);

    sim.player.pos.x = 0;
    sim.player.pos.y = 0.58;
    sim.player.pos.z = 6.2;
    sim.player.vel.x = 0;
    sim.player.vel.y = 0;
    sim.player.vel.z = 16;
    sim.player.grounded = true;
    for (let i = 0; i < 30; i++) tick(sim, input, []);
    assert.ok(sim.player.pos.z < 8.2, `ran inside the block, z=${sim.player.pos.z}`);
  });

  it("strafes left on A and right on D from the chase camera", () => {
    const sim = new Sim();
    const input = new Input();
    sim.start();
    const x0 = sim.player.pos.x;
    const z0 = sim.player.pos.z;
    for (let i = 0; i < 20; i++) tick(sim, input, ["KeyW", "KeyA"]);
    assert.ok(sim.player.pos.z < z0 - 0.4, `W did not move forward, z=${sim.player.pos.z}`);
    assert.ok(sim.player.pos.x < x0 - 0.3, `A moved right, x=${sim.player.pos.x}`);

    sim.player.pos.x = x0;
    sim.player.pos.z = z0;
    sim.player.vel.x = 0;
    sim.player.vel.z = 0;
    sim.player.yaw = 0;
    sim.camYaw = 0;
    sim.moveYaw = 0;
    for (let i = 0; i < 20; i++) tick(sim, input, ["KeyW", "KeyD"]);
    assert.ok(sim.player.pos.x > x0 + 0.3, `D moved left, x=${sim.player.pos.x}`);
  });

  it("reaches the meadow summit, the first cloud gap, and the ember vault", () => {
    const meadow = new Sim();
    const keys = new Input();
    meadow.start();
    meadow.load("meadow", false);
    let meadowTop = 0;
    let meadowFar = 18;
    for (let i = 0; i < 60 * 12; i++) {
      const p = meadow.player;
      meadowTop = Math.max(meadowTop, p.pos.y);
      meadowFar = Math.min(meadowFar, p.pos.z);
      const jump = p.grounded && p.pos.z < 8 && p.pos.y < 4.6;
      tick(meadow, keys, jump ? ["KeyW", "Space"] : ["KeyW"]);
    }
    assert.ok(meadowFar < -16, `meadow stalled at z=${meadowFar}`);
    assert.ok(meadowTop > 4.2, `meadow never climbed, y=${meadowTop}`);

    const clouds = new Sim();
    const pad = new Input();
    clouds.load("clouds", false);
    clouds.start();
    let crossed = false;
    for (let i = 0; i < 60 * 8; i++) {
      const p = clouds.player;
      const speed = Math.hypot(p.vel.x, p.vel.z);
      if (p.pos.z < -9 && p.pos.y > 0.2) crossed = true;
      const jump = p.grounded && p.pos.z < -3.4 && speed > 5;
      tick(clouds, pad, jump ? ["KeyW", "ShiftLeft", "Space"] : ["KeyW"]);
    }
    assert.equal(crossed, true);

    const ember = new Sim();
    const wall = new Input();
    ember.load("ember", false);
    ember.start();
    for (let i = 0; i < 50; i++) tick(ember, wall, []);
    ember.player.pos.x = 0;
    ember.player.pos.y = 3.9;
    ember.player.pos.z = -34;
    ember.player.vel.x = 0;
    ember.player.vel.y = 0;
    ember.player.vel.z = 0;
    ember.player.grounded = true;
    let vault = 0;
    for (let i = 0; i < 60 * 8; i++) {
      const p = ember.player;
      vault = Math.max(vault, p.pos.y);
      const towardLeft = p.vel.x <= 0;
      const codes = [towardLeft ? "KeyA" : "KeyD"];
      if (p.grounded || p.pos.x < -1.05 || p.pos.x > 1.05) codes.push("Space");
      tick(ember, wall, codes);
    }
    assert.ok(vault > 6.4, `second wall kick never reached the vault, y=${vault}`);
  });
});

function airSpeed(deflection: number) {
  const sim = new Sim();
  const input = new Input();
  sim.start();
  sim.player.pos.y = 40;
  sim.player.grounded = false;
  sim.player.vel.y = 2;
  input.setSteer(deflection);
  for (let i = 0; i < 50; i++) {
    input.setOverride([]);
    input.beginFrame();
    sim.step(1 / 60, true, input);
    input.clearEdges();
  }
  return Math.hypot(sim.player.vel.x, sim.player.vel.z);
}
