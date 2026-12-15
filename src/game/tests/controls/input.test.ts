import assert from "node:assert/strict";
import { test } from "node:test";
import { BINDINGS, Input, LookDrag, setTouchButton, releaseTouch } from "@/game/input";

type Listener = (event: { code: string; target: null; repeat: boolean; preventDefault(): void }) => void;
const listeners = new Map<string, Set<Listener>>();
Object.assign(globalThis, {
  window: {
    addEventListener(name: string, listener: Listener) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name)?.add(listener);
    },
    removeEventListener(name: string, listener: Listener) {
      listeners.get(name)?.delete(listener);
    },
  },
  document: { addEventListener() {}, removeEventListener() {} },
});

function key(name: string, code: string, repeat = false) {
  for (const fn of listeners.get(name) ?? []) fn({ code, target: null, repeat, preventDefault() {} });
}
function withInput(fn: (input: Input) => void) {
  releaseTouch();
  const input = new Input();
  try {
    fn(input);
  } finally {
    input.dispose();
    releaseTouch();
  }
}
test("slow mouse and touch drags keep the initial motion and never fire a click attack", () => withInput((input) => {
  const drag = new LookDrag();
  for (const pointerType of ["mouse", "touch"]) {
    assert.ok(drag.down({ pointerId: 3, pointerType, button: 0, clientX: 0, clientY: 1 }, input));
    assert.equal(drag.down({ pointerId: 4, pointerType, button: 0, clientX: 2, clientY: 4 }, input), false);
    for (let x = 1; x <= 20; x++) drag.move({ pointerId: 3, clientX: x, clientY: 1 }, input);
    drag.up({ pointerId: 3 }, input, "up");
    input.beginFrame();
    assert.deepEqual(input.consumeLook(), { x: 20, y: 0 });
    assert.equal(input.sample().attackPressed, false);
    input.clearEdges();
  }
}));

test("only a close pair of short playfield touches resets the camera, once", () => withInput((input) => {
  const drag = new LookDrag();
  function tap(timeStamp: number, x = 20, duration = 45, kind: "up" | "cancel" = "up", move = 0) {
    const event = { pointerId: 1, pointerType: "touch", clientX: x, clientY: 20, timeStamp };
    drag.down(event, input);
    if (move) drag.move({ ...event, clientX: x + move }, input);
    drag.up({ pointerId: 1, timeStamp: timeStamp + duration }, input, kind);
    input.beginFrame();
    const a = input.sample();
    input.clearEdges();
    assert.equal(a.attackPressed, false);
    assert.equal(a.camReset, false);
    return a.camResetPressed;
  }
  assert.equal(tap(0), false);
  assert.equal(tap(160, 30), true);
  assert.equal(input.device, "touch");
  assert.equal(tap(250), false);
  assert.equal(tap(650), false);
  assert.equal(tap(730, 130), false);
  assert.equal(tap(810, 130, 260), false);
  assert.equal(tap(1100, 130), false);
  assert.equal(tap(1180, 130, 30, "cancel"), false);
  assert.equal(tap(1260, 130), false);
  assert.equal(tap(1340, 130, 40, "up", 18), false);
  assert.equal(tap(1420, 130), false);
  drag.cancel(input);
  assert.equal(tap(1500, 130), false);
}));

test("every keyboard alias produces a hold and a fresh edge", () => withInput((input) => {
  for (const action of Object.keys(BINDINGS) as (keyof typeof BINDINGS)[]) {
    for (const code of BINDINGS[action].keys) {
      key("keydown", code);
      input.beginFrame();
      assert.equal(input.sample()[action], true, code);
      assert.equal(input.sample()[`${action}Pressed`], true, code);
      input.clearEdges();
      key("keyup", code);
      input.beginFrame();
      assert.equal(input.sample()[action], false, code);
      input.clearEdges();
    }
  }
}));
test("keyboard to touch handoff does not emit a logical release", () => withInput((input) => {
  key("keydown", "Space");
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, [true]);
  input.clearEdges();
  setTouchButton("jump", true);
  key("keyup", "Space");
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, []);
  assert.equal(input.sample().jump, true);
  input.clearEdges();
  setTouchButton("jump", false);
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, [false]);
}));
test("touch to keyboard handoff before the first poll preserves order", () => withInput((input) => {
  setTouchButton("jump", true);
  key("keydown", "Space");
  setTouchButton("jump", false);
  key("keyup", "Space");
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, [true, false]);
}));
test("cancellation discards unconsumed press and suppresses OS repeat", () => withInput((input) => {
  key("keydown", "Space");
  input.cancelAll();
  key("keydown", "Space", true);
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, []);
  assert.equal(input.sample().jump, false);
}));
test("cancellation releases consumed hold once", () => withInput((input) => {
  key("keydown", "Space");
  input.beginFrame();
  input.clearEdges();
  input.cancelAll();
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, [false]);
  input.clearEdges();
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, []);
}));
test("held controller input cannot re-press after cancellation until neutral", () => withInput((input) => {
  input.setForcedPad(true);
  input.beginFrame();
  input.clearEdges();
  input.cancelAll();
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, [false]);
  assert.equal(input.sample().jump, false);
  input.clearEdges();
  input.setForcedPad(false);
  input.beginFrame();
  input.clearEdges();
  input.setForcedPad(true);
  input.beginFrame();
  assert.deepEqual(input.sample().jumpSeq, [true]);
}));
for (const hz of [30, 60, 120, 144]) {
  test("tap delivered once at " + hz + " Hz", () => withInput((input) => {
    let accumulator = 0;
    const seen: boolean[] = [];
    for (let frame = 0; frame < hz; frame++) {
      if (frame === 1) {
        key("keydown", "Space");
        key("keyup", "Space");
      }
      input.beginFrame();
      accumulator += 1 / hz;
      while (accumulator + 1e-9 >= 1 / 60) {
        seen.push(...input.sample().jumpSeq);
        input.clearEdges();
        accumulator -= 1 / 60;
      }
    }
    assert.deepEqual(seen, [true, false]);
  }));
}
