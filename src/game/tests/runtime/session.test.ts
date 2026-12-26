import { V2_KEY } from "@/game/save-v2";
import { memoryCampaign, testSession } from "@/game/test-fixture";
import assert from "node:assert/strict";
import { before, describe, it, test } from "node:test";
import { PREFS_KEY } from "@/game/prefs";
import type { Actions, InputDevice, TickSource } from "@/game/input";
export type RecordedInput = {
  first: boolean;
  actions: Actions;
  device: InputDevice;
  looking: boolean;
  look: { x: number; y: number };
  stickLook: { x: number; y: number };
};
export function captureTick(input: import("@/game/input").Input, first: boolean, uiCaptured = false): RecordedInput {
  const actions = input.sample();
  if (uiCaptured) {
    // Replay receives the input the simulation could act on, not modal activation.
    actions.jumpPressed = actions.jumpReleased = actions.interactPressed = actions.pausePressed = false;
    actions.jumpSeq = [];
  }
  return {
    first, actions, device: input.device, looking: input.looking,
    look: first ? input.peekLook() : { x: 0, y: 0 }, stickLook: { ...input.stickLook },
  };
}

export function tickSource(input: RecordedInput): TickSource {
  return {
    device: input.device, looking: input.looking, stickLook: { ...input.stickLook },
    sample: () => ({ ...input.actions, jumpSeq: [...input.actions.jumpSeq] }),
    consumeLook: () => ({ ...input.look }),
  };
}


import { SAVE_KEY } from "@/game/save";
import { useHud } from "@/game/store";

type Listener = (event: { code?: string; target?: unknown; preventDefault?: () => void }) => void;
const bags = new Map<string, Listener[]>();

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
    addEventListener(type: string, fn: Listener) {
      const list = bags.get(type) ?? [];
      list.push(fn);
      bags.set(type, list);
    },
    removeEventListener(type: string, fn: Listener) {
      bags.set(type, (bags.get(type) ?? []).filter((item) => item !== fn));
    },
  },
  document: {
    visibilityState: "visible",
    addEventListener(type: string, fn: Listener) {
      const list = bags.get(type) ?? [];
      list.push(fn);
      bags.set(type, list);
    },
    removeEventListener(type: string, fn: Listener) {
      bags.set(type, (bags.get(type) ?? []).filter((item) => item !== fn));
    },
  },
  HTMLElement: class HTMLElement {},
});

let Input: typeof import("@/game/input").Input;
let LookDrag: typeof import("@/game/input").LookDrag;
let releaseLookIfModeChanged: typeof import("@/game/input").releaseLookIfModeChanged;
let Sim: typeof import("@/game/sim").Sim;

before(async () => {
  const input = await import("@/game/input");
  Input = input.Input;
  LookDrag = input.LookDrag;
  releaseLookIfModeChanged = input.releaseLookIfModeChanged;
  Sim = (await import("@/game/sim")).Sim;
});

function press(code: string) {
  for (const fn of bags.get("keydown") ?? []) fn({ code, target: null, preventDefault() {} });
}

describe("session", () => {
  it("a captured start or resume is inert live and remains inert in playback", () => {
    const live = new Sim(memoryCampaign());
    const playback = new Sim(memoryCampaign());
    const input = new Input();
    try {
      live.uiCaptured = true;
      for (const [mode, code] of [["title", "Space"], ["pause", "KeyP"]] as const) {
        live.mode = playback.mode = mode;
        input.applyReplayKeys([code]);
        input.beginFrame();
        const recorded = captureTick(input, true, true);
        live.step(1 / 60, true, input);
        playback.step(1 / 60, true, tickSource(recorded));
        assert.equal(live.mode, mode);
        assert.deepEqual(live.replayState(), playback.replayState());
        input.clearEdges();
      }
      live.uiCaptured = false;
      input.applyReplayKeys([]);
      input.beginFrame();
      input.clearEdges();
      input.applyReplayKeys(["KeyP"]);
      input.beginFrame();
      live.step(1 / 60, true, input);
      assert.equal(live.mode, "play");
    } finally {
      input.dispose();
    }
  });

  it("relabels a live lesson on device switch without restarting or announcing it", () => {
    const sim = new Sim(memoryCampaign());
    const input = new Input();
    try {
      sim.start();
      assert.match(useHud.getState().tip ?? "", /WASD/);
      const before = sim.tipT;
      input.device = "pad";
      sim.step(1 / 60, true, input);
      assert.match(useHud.getState().tip ?? "", /left stick/);
      assert.ok(sim.tipT < before);
      assert.equal(useHud.getState().announcement, null);
    } finally {
      input.dispose();
    }
  });

  it("the system motion preference clears shake without rewriting saved preferences", () => {
    const sim = new Sim(memoryCampaign());
    const prefs = { ...sim.prefs };
    sim.shake = 0.2;
    sim.setSystemReducedMotion(true);
    assert.equal(sim.shake, 0);
    assert.deepEqual(sim.prefs, prefs);
    assert.equal(useHud.getState().systemReducedMotion, true);
  });

  it("pauses a crest celebration when the tab hides and does not resume by itself", () => {
    const sim = new Sim(memoryCampaign());
    sim.start();
    sim.mode = "crest";
    const t = sim.time;
    const z = sim.player.pos.z;
    sim.pause();
    assert.equal(sim.mode, "pause");
    const input = new Input();
    for (let i = 0; i < 90; i++) {
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
    assert.equal(sim.mode, "pause");
    assert.equal(sim.time, t);
    assert.equal(sim.player.pos.z, z);
    sim.resume();
    assert.equal(sim.mode, "play");
    input.dispose();
  });

  it("drops a physical jump when the session is cancelled", () => {
    const input = new Input();
    press("Space");
    input.beginFrame();
    assert.equal(input.sample().jump, true);
    input.clearEdges();
    input.cancelAll();
    input.beginFrame();
    const after = input.sample();
    assert.equal(after.jump, false);
    input.dispose();
  });

  it("does not let a second finger steer, and a cancelled click does not attack", () => {
    const input = new Input();
    const drag = new LookDrag();
    assert.equal(drag.down({ pointerId: 1, pointerType: "touch", clientX: 0, clientY: 0 }, input), true);
    assert.equal(drag.down({ pointerId: 2, pointerType: "touch", clientX: 8, clientY: 0 }, input), false);
    drag.move({ pointerId: 2, clientX: 40, clientY: 0 }, input);
    assert.deepEqual(input.consumeLook(), { x: 0, y: 0 });
    drag.move({ pointerId: 1, clientX: 20, clientY: 0 }, input);
    assert.ok(input.consumeLook().x > 3);

    const click = new LookDrag();
    click.down({ pointerId: 3, pointerType: "mouse", button: 0, clientX: 0, clientY: 0 }, input);
    click.up({ pointerId: 3 }, input, "cancel");
    input.beginFrame();
    assert.equal(input.sample().attackPressed, false);

    const real = new LookDrag();
    real.down({ pointerId: 4, pointerType: "mouse", button: 0, clientX: 0, clientY: 0 }, input);
    real.up({ pointerId: 4 }, input, "up");
    input.beginFrame();
    assert.equal(input.sample().attackPressed, true);

    input.addLook(12, 3);
    releaseLookIfModeChanged("play", "pause", input);
    assert.deepEqual(input.consumeLook(), { x: 0, y: 0 });
    input.addLook(4, 1);
    releaseLookIfModeChanged("play", "play", input);
    assert.deepEqual(input.consumeLook(), { x: 4, y: 1 });
    input.dispose();
  });
});


test("context cancellation releases a camera pointer without an attack", () => {
  const input = new Input();
  const drag = new LookDrag();
  try {
    assert.equal(drag.down({ pointerId: 9, pointerType: "mouse", button: 0, clientX: 0, clientY: 0 }, input), true);
    assert.equal(drag.cancel(input), 9);
    drag.up({ pointerId: 9 }, input, "up");
    input.beginFrame();
    assert.equal(input.sample().attackPressed, false);
    assert.equal(input.looking, false);
    assert.equal(drag.down({ pointerId: 10, pointerType: "touch", clientX: 0, clientY: 0 }, input), true);
  } finally {
    input.dispose();
  }
});

test("earned and confirmed crests separate when storage denies writes, then converge on retry", (t) => {
  const { storage: stored, denyWrites, access, flush } = testSession();
  denyWrites(true);
  const sim = new Sim(access);
  const input = new Input();
  t.after(() => input.dispose());
  sim.start();
  Object.assign(sim.player.pos, { x: -12.2, y: 5.7, z: -11 });
  sim.step(1 / 60, true, input);
  flush(sim);
  assert.ok(sim.found.has("keep-roof"));
  assert.equal(sim.durableFound.has("keep-roof"), false);
  assert.ok(sim.saveWarning);
  assert.equal(stored.has(V2_KEY), false);
  denyWrites(false);
  sim.retrySave();
  flush(sim);
  assert.equal(sim.saveWarning, null);
  assert.ok(sim.durableFound.has("keep-roof"));
  assert.ok(new Sim(access).durableFound.has("keep-roof"));
});

test("preferences persist independently, reduce shake, and scale look without claiming failed writes", (t) => {
  const session = testSession();
  const sim = new Sim(session.access);
  assert.equal(sim.updatePrefs({ volume: 0.4, reducedMotion: true, sensitivity: 1.5 }), true);
  session.flush(sim);
  const reload = new Sim(session.access);
  assert.deepEqual(reload.prefs, { v: 1, volume: 0.4, reducedMotion: true, sensitivity: 1.5 });
  assert.equal(memory.has(SAVE_KEY), false);
  assert.ok(session.storage.has(V2_KEY));
  assert.equal(session.storage.has(PREFS_KEY), false);
  reload.start();
  const input = new Input();
  t.after(() => input.dispose());
  input.addLook(10, 0);
  input.setLooking(true);
  reload.shake = 0.4;
  reload.step(1 / 60, true, input);
  assert.equal(reload.shake, 0);
  assert.ok(Math.abs(reload.camYaw + 0.063) < 1e-8);

  session.denyWrites(true);
  const denied = new Sim(session.access);
  assert.ok(denied.updatePrefs({ volume: 0.2 }));
  session.flush(denied);
  assert.ok(denied.saveWarning);
  assert.equal(new Sim(session.access).prefs.volume, 0.4);
  assert.equal(denied.prefs.volume, 0.2);
  memory.clear();
});

test("fatal recovery retains regular coins and return confirmation executes at most once", (t) => {
  memory.clear();
  const sim = new Sim(memoryCampaign());
  sim.start();
  sim.load("meadow", false);
  const input = new Input();
  t.after(() => input.dispose());
  sim.player.coins = 7;
  sim.player.health = 2;
  sim.player.pos.y = sim.level.killY - 1;
  sim.step(1 / 60, true, input);
  assert.equal(sim.player.health, 8);
  assert.equal(sim.player.coins, 7);
  assert.equal(sim.requestConfirm("return-hub"), false);
  sim.reds = 2;
  assert.equal(sim.requestConfirm("return-hub"), true);
  const pending = sim.pendingConfirm;
  assert.ok(pending);
  const observed = sim.snapshot().pendingConfirm;
  assert.ok(observed);
  observed.token++;
  assert.equal(sim.confirmPending(pending.token), true);
  assert.equal(sim.level.id, "keep");
  const angle = sim.camYaw = 0.5;
  assert.equal(sim.confirmPending(pending.token), false);
  assert.equal(sim.camYaw, angle);
});
