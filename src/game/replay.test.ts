import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { alphaRoute } from "@/game/alpha-route";
import { meadowRoute } from "@/game/meadow-route";
import { ringRoute } from "@/game/ring-route";
import { emberRoute } from "@/game/ember-route";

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
let controlsSurface: typeof import("@/game/diagnostics").controlsSurface;
let createFrameLog: typeof import("@/game/diagnostics").createFrameLog;
let diagEnabled: typeof import("@/game/diagnostics").diagEnabled;
let Input: typeof import("@/game/input").Input;
let Sim: typeof import("@/game/sim").Sim;

before(async () => {
  const diag = await import("@/game/diagnostics");
  checkReplay = diag.checkReplay;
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
