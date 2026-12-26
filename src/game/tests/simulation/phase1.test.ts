import { memoryCampaign, v2Record } from "@/game/test-fixture";
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

const memory = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
    clear: () => memory.clear(),
    key: () => null,
    length: 0,
  },
  window: {
    addEventListener() {},
    removeEventListener() {},
  },
  document: {
    addEventListener() {},
    removeEventListener() {},
  },
});

let Input: typeof import("@/game/input").Input;
let setTouchButton: typeof import("@/game/input").setTouchButton;
let Sim: typeof import("@/game/sim").Sim;

before(async () => {
  const inputMod = await import("@/game/input");
  const simMod = await import("@/game/sim");
  Input = inputMod.Input;
  setTouchButton = inputMod.setTouchButton;
  Sim = simMod.Sim;
});

function pump(input: InstanceType<typeof Input>, frames: number, dt: number, onFrame?: (frame: number) => void) {
  let acc = 0;
  const fixed = 1 / 60;
  let jumps = 0;
  let releases = 0;
  for (let frame = 0; frame < frames; frame++) {
    onFrame?.(frame);
    acc += dt;
    input.beginFrame();
    let steps = 0;
    while (acc >= fixed && steps < 4) {
      const a = input.sample();
      if (a.jumpPressed) jumps += 1;
      if (a.jumpReleased) releases += 1;
      input.clearEdges();
      acc -= fixed;
      steps += 1;
    }
  }
  return { jumps, releases };
}

describe("phase 1", () => {
  it("keeps a jump that lands between 60 Hz steps", () => {
    const input = new Input();
    const held = pump(input, 6, 1 / 120, (frame) => {
      if (frame === 2) input.setOverride(["Space"]);
    });
    assert.equal(held.jumps, 1);

    const tap = new Input();
    const tapped = pump(tap, 8, 1 / 120, (frame) => {
      if (frame === 2) tap.setOverride(["Space"]);
      if (frame === 4) tap.setOverride([]);
    });
    assert.equal(tapped.jumps, 1);
    assert.equal(tapped.releases, 1);
  });

  it("does not move platforms while paused, and Escape resumes", () => {
    const sim = new Sim(memoryCampaign());
    const input = new Input();
    sim.load("clouds", false);
    sim.start();
    const moving = sim.solids.find((s) => s.move);
    assert.ok(moving);
    for (let i = 0; i < 40; i++) {
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
    const parked = moving.ox;
    sim.pause();
    for (let i = 0; i < 90; i++) {
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
    assert.equal(sim.mode, "pause");
    assert.equal(moving.ox, parked);
    input.setOverride(["Escape"]);
    input.beginFrame();
    sim.step(1 / 60, true, input);
    assert.equal(sim.mode, "play");
  });

  it("drops unknown crests and clears a buffered jump on restart", () => {
    const sim = new Sim(memoryCampaign(v2Record(["keep-roof"])));
    assert.equal(sim.found.has("keep-roof"), true);
    assert.equal(sim.found.has("nope"), false);
    assert.equal(sim.found.size, 1);

    sim.start();
    const input = new Input();
    input.setOverride(["Space"]);
    input.beginFrame();
    sim.step(1 / 60, true, input);
    input.clearEdges();
    sim.player.coyote = 1;
    sim.restart();
    assert.equal(sim.player.coyote, 0);
    input.setOverride([]);
    sim.player.pos.y = 0.7;
    let jumped = false;
    for (let i = 0; i < 8; i++) {
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
      if (sim.player.vel.y > 5) jumped = true;
    }
    assert.equal(jumped, false);
  });

  it("records a press and release that finish before the next poll", () => {
    const input = new Input();
    input.note("jump", true);
    input.note("jump", false);
    input.beginFrame();
    const a = input.sample();
    assert.deepEqual(a.jumpSeq, [true, false]);
  });

  it("applies release then press, and does not release again while held", () => {
    const input = new Input();
    input.setOverride(["Space"]);
    input.beginFrame();
    input.clearEdges();
    input.note("jump", false);
    input.note("jump", true);
    input.beginFrame();
    assert.deepEqual(input.sample().jumpSeq, [false, true]);
    input.clearEdges();
    input.beginFrame();
    const again = input.sample();
    assert.deepEqual(again.jumpSeq, []);
    assert.equal(again.jump, true);
  });

  it("does not cut a held rejump on the following tick", () => {
    const sim = new Sim(memoryCampaign());
    const input = new Input();
    sim.start();
    for (let i = 0; i < 20; i++) {
      input.setOverride([]);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
    assert.equal(sim.player.grounded, true);
    input.setOverride(["Space"]);
    input.beginFrame();
    input.clearEdges();
    input.note("jump", false);
    input.note("jump", true);
    input.beginFrame();
    sim.step(1 / 60, true, input);
    input.clearEdges();
    const jumped = sim.player.vel.y;
    assert.ok(jumped > 8, `rejump was short, vy=${jumped}`);
    input.beginFrame();
    assert.deepEqual(input.sample().jumpSeq, []);
    sim.step(1 / 60, true, input);
    input.clearEdges();
    assert.ok(sim.player.vel.y > 8, `held rejump was cut, vy=${sim.player.vel.y}`);
  });

  it("ignores a touch tap while keyboard jump stays held", () => {
    const input = new Input();
    input.setOverride(["Space"]);
    input.beginFrame();
    input.clearEdges();
    setTouchButton("jump", true);
    setTouchButton("jump", false);
    input.beginFrame();
    const a = input.sample();
    assert.deepEqual(a.jumpSeq, []);
    assert.equal(a.jump, true);
  });

  it("keeps crouch down across two keys, then releases once", () => {
    const input = new Input();
    input.setOverride(["ShiftLeft"]);
    input.beginFrame();
    input.clearEdges();
    input.setOverride(["ShiftLeft", "KeyC"]);
    input.beginFrame();
    assert.equal(input.sample().crouchPressed, false);
    assert.equal(input.sample().crouch, true);
    input.clearEdges();
    input.setOverride(["KeyC"]);
    input.beginFrame();
    assert.equal(input.sample().crouchPressed, false);
    assert.equal(input.sample().crouch, true);
    input.clearEdges();
    input.setOverride([]);
    input.beginFrame();
    assert.equal(input.sample().crouch, false);
    assert.equal(input.sample().crouchPressed, false);
  });

  it("does not re-press jump when the pad flickers under a held key", () => {
    const input = new Input();
    input.setOverride(["Space"]);
    input.beginFrame();
    input.clearEdges();
    input.setForcedPad(true);
    input.beginFrame();
    assert.deepEqual(input.sample().jumpSeq, []);
    input.setForcedPad(false);
    input.beginFrame();
    const a = input.sample();
    assert.deepEqual(a.jumpSeq, []);
    assert.equal(a.jump, true);
    input.setForcedPad(null);
  });
});
