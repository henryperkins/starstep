import assert from "node:assert/strict";
import { before, describe, it, test } from "node:test";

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
  it("pauses a crest celebration when the tab hides and does not resume by itself", () => {
    const sim = new Sim();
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
