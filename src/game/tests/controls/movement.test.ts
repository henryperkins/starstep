import { memoryCampaign } from "@/game/test-fixture";
import assert from "node:assert/strict";
import { test } from "node:test";
import { castleSupport } from "@/game/content/castle";
import { Input } from "@/game/input";
import { Sim, TUNE, type Action } from "@/game/sim";
import { LEVELS, type CourseId } from "@/game/levels";

const memory = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, value); },
    removeItem: (key: string) => { memory.delete(key); },
    clear: () => memory.clear(),
    key: () => null,
    length: 0,
  },
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
});

// Isolated movement fixtures, not legal progression evidence. The campaign
// fixture in replay.test.ts is the input-only, fresh-save proof.
function fixture(course: CourseId = "keep", pos = { x: 7, y: 2, z: 18 }) {
  memory.clear();
  const sim = new Sim(memoryCampaign());
  const input = new Input();
  sim.start();
  if (course !== "keep") sim.load(course, false);
  Object.assign(sim.player.pos, pos);
  Object.assign(sim.player.vel, { x: 0, y: 0, z: 0 });
  sim.player.grounded = false;
  sim.player.support = -1;
  function tick(keys: string[] = [], count = 1) {
    for (let n = 0; n < count; n++) {
      input.setOverride(keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
  }
  tick([], 30);
  return { sim, input, tick };
}

type Fixture = ReturnType<typeof fixture>;

function measure(f: Fixture, keys: string[], releaseAt = 1000, releaseKeys: string[] = []) {
  const p = f.sim.player;
  const start = { ...p.pos };
  let apex = start.y;
  let launch: Action = "idle";
  for (let n = 0; n < 150; n++) {
    f.tick(n < releaseAt ? keys : releaseKeys);
    if (n === 0) launch = p.action;
    apex = Math.max(apex, p.pos.y);
    if (n > 0 && p.grounded) return {
      launch, apex: apex - start.y, ticks: n + 1,
      distance: Math.hypot(p.pos.x - start.x, p.pos.z - start.z),
    };
  }
  throw new Error("jump never landed");
}

function within(value: number, low: number, high: number) {
  assert.ok(value >= low && value <= high, String(value) + " outside [" + low + ", " + high + "]");
}

test("full and short jump envelopes preserve variable height", () => {
  const full = fixture();
  const short = fixture();
  try {
    const a = measure(full, ["Space"]);
    const b = measure(short, ["Space"], 1);
    assert.equal(a.launch, "jump");
    assert.equal(b.launch, "jump");
    within(a.apex, 1.7, 1.85);
    within(a.ticks, 39, 41);
    within(b.apex, .35, .48);
    within(b.ticks, 12, 14);
    assert.ok(a.apex > b.apex * 3);
  } finally {
    full.input.dispose();
    short.input.dispose();
  }
});

test("chained jumps launch as jump, double and triple after valid landings", () => {
  const f = fixture();
  try {
    const a = measure(f, ["Space"]);
    f.tick([]);
    const b = measure(f, ["Space"]);
    f.tick([]);
    const c = measure(f, ["Space"]);
    assert.deepEqual([a.launch, b.launch, c.launch], ["jump", "double", "triple"]);
    within(b.apex, 2.6, 2.75);
    within(b.ticks, 49, 51);
    within(c.apex, 3.7, 3.9);
    within(c.ticks, 59, 61);
    assert.ok(c.distance > 2.5);
  } finally { f.input.dispose(); }
});

test("running crouch-jump is a long jump and stationary crouch-jump is a backflip", () => {
  const running = fixture();
  try {
    running.tick(["KeyW"], 12);
    const a = measure(running, ["KeyW", "ShiftLeft", "Space"]);
    assert.equal(a.launch, "long");
    within(a.apex, .58, .68);
    within(a.ticks, 18, 20);
    within(a.distance, 3.7, 4.1);
  } finally { running.input.dispose(); }
  const still = fixture();
  try {
    const b = measure(still, ["ShiftLeft", "Space"]);
    assert.equal(b.launch, "back");
    within(b.apex, 3.25, 3.5);
    within(b.ticks, 55, 57);
    within(b.distance, 3.8, 4.1);
  } finally { still.input.dispose(); }
});

test("dive transitions to slide and then ordinary idle", () => {
  const f = fixture();
  try {
    f.tick(["KeyW"], 12);
    f.tick(["KeyW", "KeyF"]);
    assert.equal(f.sim.player.action, "dive");
    within(Math.hypot(f.sim.player.vel.x, f.sim.player.vel.z), TUNE.diveSpeed - .01, TUNE.diveSpeed + .01);
    const actions = new Set<Action>();
    for (let n = 0; n < 60; n++) {
      f.tick([]);
      actions.add(f.sim.player.action);
    }
    assert.ok(actions.has("slide"));
    assert.equal(f.sim.player.action, "idle");
  } finally { f.input.dispose(); }
});

test("airborne crouch pounds and landing applies recovery endlag", () => {
  const f = fixture();
  try {
    f.tick(["Space"], 12);
    f.tick(["ShiftLeft"]);
    assert.equal(f.sim.player.action, "pound");
    assert.equal(f.sim.player.vel.y, TUNE.poundV);
    for (let n = 0; n < 30 && !f.sim.player.grounded; n++) f.tick([]);
    assert.equal(f.sim.player.grounded, true);
    assert.equal(f.sim.player.action, "idle");
    assert.ok(f.sim.player.endlag > 0);
  } finally { f.input.dispose(); }
});

test("coyote window allows the sixth airborne input tick and rejects the seventh", () => {
  const jetty = castleSupport(24), edge = LEVELS.keep.solids[jetty].max[2];
  for (const delay of [5, 6]) {
    const f = fixture("keep", { x: 0, y: 2, z: edge - 0.8 });
    try {
      assert.equal(f.sim.player.support, jetty);
      f.sim.player.yaw = Math.PI;
      f.sim.camYaw = Math.PI;
      f.sim.moveYaw = Math.PI;
      for (let n = 0; n < 60 && f.sim.player.grounded; n++) f.tick(["KeyW"]);
      assert.equal(f.sim.player.grounded, false);
      f.tick(["KeyW"], delay);
      f.tick(["KeyW", "Space"]);
      assert.equal(f.sim.player.action === "jump", delay === 5);
    } finally { f.input.dispose(); }
  }
});

test("chain window expires between the sixteenth and seventeenth post-landing input ticks", () => {
  for (const delay of [15, 16]) {
    const f = fixture();
    try {
      measure(f, ["Space"]);
      f.tick([], delay);
      f.tick(["Space"]);
      assert.equal(f.sim.player.action, delay === 15 ? "double" : "jump");
    } finally { f.input.dispose(); }
  }
});

test("buffered landing jump works before expiry and is discarded after expiry", () => {
  for (const [height, expected] of [[.95, true], [1.5, false]] as const) {
    const f = fixture();
    try {
      const p = f.sim.player;
      p.pos.y = TUNE.halfY + height;
      p.vel.y = -6;
      p.grounded = false;
      p.support = -1;
      p.coyote = 0;
      let jumped = false;
      for (let n = 0; n < 25; n++) {
        f.tick(n === 0 ? ["Space"] : []);
        if (p.vel.y > 5) jumped = true;
      }
      assert.equal(jumped, expected);
    } finally { f.input.dispose(); }
  }
});

test("a rider stays on the moving Ring Isles platform while moving, pausing and resuming", () => {
  const f = fixture("clouds", { x: 0, y: 2.5, z: 3 });
  try {
    const p = f.sim.player;
    const platform = f.sim.solids[4];
    p.pos.x = platform.ox;
    p.pos.y = platform.max[1] + TUNE.halfY;
    p.pos.z = -44.35;
    p.grounded = true;
    p.support = 4;
    Object.assign(p.vel, { x: 0, y: 0, z: 0 });
    const initial = platform.ox;
    f.tick([], 50);
    assert.ok(Math.abs(platform.ox - initial) > .1);
    assert.equal(p.support, 4);
    within(Math.abs(p.pos.x - platform.ox), 0, .01);
    f.sim.pause();
    const frozen = f.sim.snapshot();
    const offset = platform.ox;
    f.tick([], 80);
    assert.deepEqual(f.sim.snapshot(), frozen);
    assert.equal(platform.ox, offset);
    f.sim.resume();
    f.tick([], 50);
    assert.equal(p.support, 4);
    within(Math.abs(p.pos.x - platform.ox), 0, .01);
  } finally { f.input.dispose(); }
});

test("fall recovery preserves found crests and resets velocity, jump, and wall state", () => {
  const f = fixture();
  try {
    f.sim.found.add("keep-roof"); // Focused recovery fixture only.
    const p = f.sim.player;
    p.pos.y = f.sim.level.killY - 1;
    p.vel.y = -26;
    p.coyote = 0;
    p.chain = 2;
    p.chainT = .2;
    p.wallT = .1;
    p.grounded = false;
    p.support = -1;
    f.tick([]);
    assert.deepEqual([...f.sim.found], ["keep-roof"]);
    assert.deepEqual(p.pos, { x: f.sim.checkpoint.x, y: f.sim.checkpoint.y, z: f.sim.checkpoint.z });
    assert.deepEqual(p.vel, { x: 0, y: 0, z: 0 });
    assert.equal(p.health, 6);
    assert.equal(p.chain, 0);
    assert.equal(p.coyote, 0);
    assert.equal(p.wallT, 0);
    assert.equal(p.support, -1);
    assert.ok(p.invuln > 0);
    assert.ok(f.sim.snapCam);
  } finally { f.input.dispose(); }
});

test("Ring Isles and Ember reject interaction below their crest thresholds", () => {
  for (const [course, x, need] of [["clouds", 0, 3], ["ember", 8, 6]] as const) {
    for (const allowed of [false, true]) {
      const f = fixture("keep", { x, y: 2, z: -9.2 });
      try {
        const ids = ["meadow-summit", "keep-roof", "meadow-secret", "clouds-far", "keep-lookout", "meadow-reds"];
        for (const id of ids.slice(0, allowed ? need : need - 1)) f.sim.found.add(id);
        f.tick(["KeyG"]);
        assert.equal(f.sim.level.id, allowed ? course : "keep");
      } finally { f.input.dispose(); }
    }
  }
});

test("braking, partial analog, and a diagonal chord stay inside the run speed", () => {
  const full = fixture();
  const half = fixture();
  const diagonal = fixture();
  try {
    full.tick(["KeyW"], 40);
    const peak = Math.hypot(full.sim.player.vel.x, full.sim.player.vel.z);
    within(peak, 6.2, 6.6);
    full.tick([], 20);
    assert.ok(Math.hypot(full.sim.player.vel.x, full.sim.player.vel.z) < 0.2);

    half.input.setSteer(0.5);
    half.tick([], 40);
    const halfSpeed = Math.hypot(half.sim.player.vel.x, half.sim.player.vel.z);
    within(halfSpeed, 2.8, 3.6);

    diagonal.tick(["KeyW", "KeyD"], 40);
    const diagonalSpeed = Math.hypot(diagonal.sim.player.vel.x, diagonal.sim.player.vel.z);
    within(diagonalSpeed, 6.2, 6.6);
    assert.ok(Math.abs(diagonal.sim.player.vel.x) > 1);
    assert.ok(Math.abs(diagonal.sim.player.vel.z) > 1);
  } finally {
    full.input.dispose();
    half.input.dispose();
    diagonal.input.dispose();
  }
});

test("a stalled frame takes fixed steps and consumes the jump once", () => {
  const f = fixture();
  try {
    f.input.setOverride(["Space"]);
    f.input.beginFrame();
    let launches = 0;
    for (let n = 0; n < 3; n++) {
      const before = f.sim.player.action;
      f.sim.step(1 / 60, n === 0, f.input);
      if (before !== "jump" && f.sim.player.action === "jump") launches++;
      f.input.clearEdges();
    }
    assert.equal(launches, 1);
    assert.ok(f.sim.player.vel.y > 0);
  } finally { f.input.dispose(); }
});


