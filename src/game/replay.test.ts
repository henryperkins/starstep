import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { alphaRoute } from "@/game/alpha-route";
import { meadowRoute } from "@/game/meadow-route";
import { ringRoute } from "@/game/ring-route";
import { emberRoute } from "@/game/ember-route";
import { LEGACY_M1_CREST_IDS } from "@/game/catalog";
import type { Snapshot } from "@/game/diagnostics";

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
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
});

let checkReplay: typeof import("@/game/diagnostics").checkReplay;
let runReplay: typeof import("@/game/diagnostics").runReplay;
let controlsSurface: typeof import("@/game/diagnostics").controlsSurface;
let createFrameLog: typeof import("@/game/diagnostics").createFrameLog;
let diagEnabled: typeof import("@/game/diagnostics").diagEnabled;
let Input: typeof import("@/game/input").Input;
let Sim: typeof import("@/game/sim").Sim;

before(async () => {
  const diag = await import("@/game/diagnostics");
  checkReplay = diag.checkReplay;
  runReplay = diag.runReplay;
  controlsSurface = diag.controlsSurface;
  createFrameLog = diag.createFrameLog;
  diagEnabled = diag.diagEnabled;
  Input = (await import("@/game/input")).Input;
  Sim = (await import("@/game/sim")).Sim;
});

describe("replay gate", () => {
  it("keeps a known crest, drops an unknown one, and repeats exactly", () => {
    const result = checkReplay({
      manifestVersion: 1,
      startSave: { v: 1, stars: ["nope", "keep-roof", "keep-roof"], muted: true },
      seed: 7,
      tickInputs: [],
      expected: {
        found: ["keep-roof"],
        muted: true,
        mode: "title",
        course: "keep",
        saveWarning: null,
      },
    });
    assert.equal(result.ok, true, result.ok ? "" : result.reason);
  });

  it("fails the gate when the expected crest is wrong", () => {
    const result = checkReplay({
      manifestVersion: 1,
      startSave: { v: 1, stars: ["keep-roof"], muted: false },
      tickInputs: [],
      expected: { found: ["nope"] },
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.match(result.reason, /found/);
  });

  it("walks forward from the title and stays paused after Escape", () => {
    const hold = [{ keys: ["Space"] }, { keys: ["KeyW"] }];
    for (let i = 0; i < 40; i++) hold.push({ keys: ["KeyW"] });
    const moved = checkReplay({
      manifestVersion: 1,
      startSave: null,
      tickInputs: hold,
      expected: { mode: "play", course: "keep" },
    });
    assert.equal(moved.ok, true, moved.ok ? "" : moved.reason);
    if (moved.ok) {
      const distance = Math.hypot(moved.snapshot.x, moved.snapshot.z - 16);
      assert.ok(distance > 0.5, `did not move, z=${moved.snapshot.z}`);
    }

    const paused = checkReplay({
      manifestVersion: 1,
      startSave: null,
      tickInputs: [{ keys: ["Space"] }, { keys: ["Escape"] }, { keys: [] }, { keys: [] }],
      expected: { mode: "pause" },
    });
    assert.equal(paused.ok, true, paused.ok ? "" : paused.reason);
  });

  it("exposes a read-only probe in production and frame stats only in dev", () => {
    const sim = new Sim();
    const input = new Input();
    const prod = controlsSurface(sim, input, false);
    assert.equal("setKeys" in prod, false);
    assert.equal("setSteer" in prod, false);
    const before = sim.snapshot();
    prod.snapshot();
    assert.deepEqual(sim.snapshot(), before);
    const dev = controlsSurface(sim, input, true);
    assert.equal(typeof dev.setKeys, "function");
    assert.equal(diagEnabled(false, "?diag=1"), false);
    assert.equal(diagEnabled(true, ""), false);
    assert.equal(diagEnabled(true, "?diag=1"), true);
    const log = createFrameLog();
    log.push(0.016);
    log.push(0.02);
    log.push(0.04);
    const summary = log.summary();
    assert.ok(summary);
    assert.equal(summary.n, 3);
    assert.ok(summary.p95 >= summary.p50);
    input.dispose();
  });
});


it("collects meadow-secret and meadow-summit from a new title, returns via pause, and reloads", () => {
  const result = checkReplay(alphaRoute);
  assert.equal(result.ok, true, result.ok ? "" : result.reason);
  const reloaded = new Sim();
  assert.deepEqual([...reloaded.found].sort(), ["meadow-secret","meadow-summit"]);
  assert.equal(reloaded.level.id, "keep");
  assert.equal(reloaded.mode, "title");
});


it("collects the roof and all three Meadow crests via legal inputs, returns and reloads", () => {
  const result = checkReplay(meadowRoute);
  assert.equal(result.ok, true, result.ok ? "" : result.reason);
  assert.deepEqual([...new Sim().found].sort(), ["keep-roof","meadow-reds","meadow-secret","meadow-summit"]);
});


it("collects 6 original crests through the real Ring Isles gate, returns and reloads", () => {
  const result = checkReplay(ringRoute);
  assert.equal(result.ok, true, result.ok ? "" : result.reason);
  assert.deepEqual([...new Sim().found].sort(), ["clouds-far","clouds-reds","keep-roof","meadow-reds","meadow-secret","meadow-summit"]);
});


it("collects 8 original crests through the real Ember gate, returns and reloads", () => {
  const result = checkReplay(emberRoute);
  assert.equal(result.ok, true, result.ok ? "" : result.reason);
  assert.deepEqual([...new Sim().found].sort(), ["clouds-far","clouds-reds","ember-reds","ember-vault","keep-roof","meadow-reds","meadow-secret","meadow-summit"]);
});

it("all-eight replay crosses only real gates, acquires every red objective with eight red coins, and returns durably", () => {
  const acquisitions: { tick: number; id: string; course: string; reds: number }[] = [];
  const visits: { from: string; to: string; crests: number }[] = [];
  let previous: Snapshot | null = null;
  const snapshot = runReplay(emberRoute, (current, tick) => {
    if (previous) {
      if (current.course !== previous.course) {
        visits.push({ from: previous.course, to: current.course, crests: previous.found.length });
      }
      for (const id of current.found) {
        if (!previous.found.includes(id)) acquisitions.push({ tick, id, course: current.course, reds: current.reds });
      }
      assert.ok(current.found.length >= previous.found.length, "durable progress regressed");
    }
    previous = current;
  });

  const expected = [...LEGACY_M1_CREST_IDS].sort();
  assert.equal(expected.length, 8);
  assert.deepEqual(snapshot.found, expected);
  assert.deepEqual(acquisitions.map((entry) => entry.id).sort(), expected);
  assert.deepEqual(acquisitions.map((entry) => entry.tick), [583, 1463, 1941, 2682, 3809, 4200, 5077, 5389]);
  assert.deepEqual(acquisitions.filter((entry) => entry.id.endsWith("-reds")).map((entry) => entry.reds), [8, 8, 8]);
  assert.deepEqual(visits, [
    { from: "keep", to: "meadow", crests: 0 }, { from: "meadow", to: "keep", crests: 1 },
    { from: "keep", to: "meadow", crests: 1 }, { from: "meadow", to: "keep", crests: 2 },
    { from: "keep", to: "meadow", crests: 3 }, { from: "meadow", to: "keep", crests: 4 },
    { from: "keep", to: "clouds", crests: 4 }, { from: "clouds", to: "keep", crests: 6 },
    { from: "keep", to: "ember", crests: 6 }, { from: "ember", to: "keep", crests: 8 },
  ]);
  assert.equal(snapshot.course, "keep");
  assert.equal(snapshot.mode, "play");
  assert.equal(snapshot.saveWarning, null);
  assert.deepEqual([...new Sim().found].sort(), expected);
});

it("V1 compatibility preserves all eight 69-tick holds and the 4902 M1 camera play ticks", () => {
  const holds: number[] = [];
  let play = 0;
  let enteredAt = 0;
  let firstContinue = 0;
  runReplay(emberRoute, ({ mode }, tick) => {
    if (mode === "crest" && enteredAt === 0) enteredAt = tick;
    if (mode === "play") {
      play++;
      if (enteredAt > 0) {
        if (firstContinue === 0) firstContinue = tick;
        holds.push(tick - enteredAt);
        enteredAt = 0;
      }
    }
  });
  assert.equal(firstContinue, 652);
  assert.equal(play, 4902);
  assert.deepEqual(holds, [69, 69, 69, 69, 69, 69, 69, 69]);
});

it("M2 crest mode holds simulation time and moving platforms until explicit Continue", (t) => {
  memory.clear();
  const sim = new Sim();
  const input = new Input();
  t.after(() => input.dispose());
  sim.start();
  sim.load("clouds", false);
  Object.assign(sim.player.pos, { x: 0, y: 4.1, z: -45.4 });
  sim.step(1 / 60, true, input);
  assert.equal(sim.mode, "crest");
  const time = sim.time;
  const platform = sim.solids.find((solid) => solid.move);
  assert.ok(platform);
  const offset = platform.ox;
  for (let i = 0; i < 600; i++) sim.step(1 / 60, true, input);
  assert.equal(sim.mode, "crest");
  assert.equal(sim.time, time);
  assert.equal(platform.ox, offset);
  assert.equal(sim.continueFromCrest(), true);
  assert.equal(sim.mode, "play");
  assert.equal(sim.continueFromCrest(), false);
});
