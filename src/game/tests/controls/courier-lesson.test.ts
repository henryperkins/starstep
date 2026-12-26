import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { BINDINGS, releaseTouch, setTouchMove } from "@/game/input";
import { contextCue, cueVisible } from "@/game/hud-model";
import { lessonText } from "@/game/lessons";
import { useHud } from "@/game/store";
import { TOUCH_HOLD_MS, TouchMoves } from "@/game/touch-moves";
import { C, F, J, W, station } from "@/game/tests/simulation/courier-inputs";

const keyboard = "Run, press Space to jump, then F to dive in midair.";
const controller = "Run, press A (✕) to jump, then B (○) to dive in midair.";
const touch = "Run, tap Jump, then tap Dive in the air.";

function visible() {
  const hud = useHud.getState();
  return cueVisible(hud) ? contextCue(hud)?.text : null;
}

test("the second deck gives a repeatable lesson on every retry without replacing the running dive lesson", t => {
  const q = station(84, 28.6, 17);
  t.after(() => q.input.dispose());
  assert.equal(visible(), keyboard);
  q.tick([], 340);
  assert.equal(visible(), keyboard);
  q.tick([W], 38);
  q.tick([W, F]);
  assert.equal(visible(), null);
  q.until(() => q.p.grounded, [W]);
  q.on(21);
  assert.notEqual(visible(), keyboard);
  q.tick([], 40);
  q.tick(["KeyS"], 24);
  q.tick(["KeyS", J], 25);
  q.until(() => q.p.grounded, ["KeyS"]);
  q.on(84);
  assert.equal(visible(), keyboard);
  assert.equal(lessonText("dive", "touch"), "Tap Dive while running. Hold it to crouch.");
  q.sim.load("meadow");
  q.tick();
  assert.notEqual(visible(), keyboard);
});

test("the local hint reads the current action labels and follows the current inputs", t => {
  const q = station(84, 28.6, 17);
  t.after(() => q.input.dispose());
  const jump = BINDINGS.jump.keys, attack = BINDINGS.attack.keys;
  Object.assign(BINDINGS.jump, { keys: ["KeyZ"] });
  Object.assign(BINDINGS.attack, { keys: ["KeyV"] });
  t.after(() => {
    Object.assign(BINDINGS.jump, { keys: jump });
    Object.assign(BINDINGS.attack, { keys: attack });
  });
  q.tick([W], 38);
  assert.equal(visible(), "Run, press Z to jump, then V to dive in midair.");
  q.tick([W, "KeyZ"], 20);
  q.tick([W, "KeyV"]);
  q.until(() => q.p.grounded, [W]);
  q.on(85);
});

function padInput(t: TestContext) {
  const pad = { index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
  const prior = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { getGamepads: () => [pad] } });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, "navigator", prior);
    else Reflect.deleteProperty(globalThis, "navigator");
  });
  return pad;
}

test("standard controller follows the two-button instruction with different launch and dive timings", t => {
  const pad = padInput(t);
  for (const run of [35, 37, 39]) for (const delay of [12, 20, 29]) {
    pad.axes[1] = 0;
    const q = station(84, 28.6, 17);
    pad.axes[1] = -1;
    q.tick([], run);
    assert.equal(visible(), controller);
    pad.buttons[0].pressed = true;
    q.tick([], delay);
    pad.buttons[0].pressed = false;
    pad.buttons[1].pressed = true;
    q.tick();
    pad.buttons[1].pressed = false;
    assert.equal(q.p.action, "dive");
    q.until(() => q.p.grounded);
    q.on(85);
    assert.deepEqual(q.awards, ["dive"]);
    q.input.dispose();
  }
});

test("a touch tap crosses from several launch points. Holding Dive pounds, cancelling it leaves a jump", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const run of [37, 38, 39]) for (const delay of [19, 21, 23]) for (const kind of ["tap", "hold", "cancel"]) {
    const q = station(84, 28.6, 17, "smart");
    const moves = new TouchMoves(() => {});
    const frames = (count: number) => {
      t.mock.timers.tick(count * 1000 / 60);
      q.tick([], count);
    };
    try {
      q.sim.setSystemReducedMotion(run === 38);
      setTouchMove(0, 1);
      frames(run);
      assert.equal(visible(), touch);
      moves.press("jump", 1, 0);
      frames(8);
      moves.end(1, 8 * 1000 / 60);
      assert.equal(visible(), null);
      frames(delay - 14);
      const when = (delay - 6) * 1000 / 60;
      moves.press("attack", 2, when);
      frames(6);
      if (kind === "hold") t.mock.timers.tick(TOUCH_HOLD_MS - 100);
      moves.end(2, when + (kind === "hold" ? TOUCH_HOLD_MS : 100), kind === "cancel");
      q.tick();
      assert.equal(q.p.action, kind === "tap" ? "dive" : kind === "hold" ? "pound" : "jump");
      q.until(() => q.p.grounded);
      q.on(kind === "tap" ? 85 : 21);
      assert.deepEqual(q.awards, kind === "tap" ? ["dive"] : []);
    } finally {
      moves.reset();
      releaseTouch();
      q.input.dispose();
    }
  }
});

for (const device of ["touch", "pad"] as const) {
  test(`a failed ground dive and return on ${device} restore the local instruction`, t => {
    const pad = device === "pad" ? padInput(t) : null;
    const q = station(84, 28.6, 17);
    const moves = new TouchMoves(() => {});
    t.after(() => {
      moves.reset();
      releaseTouch();
      q.input.dispose();
    });
    const steer = (y: number) => {
      if (pad) pad.axes[1] = -y;
      else setTouchMove(0, y);
    };
    steer(1);
    q.tick([], 38);
    if (pad) pad.buttons[1].pressed = true;
    else {
      moves.press("attack", 2, 0);
      moves.end(2, 100);
    }
    q.tick();
    if (pad) pad.buttons[1].pressed = false;
    assert.equal(q.p.action, "dive");
    q.until(() => q.p.grounded);
    q.on(21);
    steer(0);
    q.tick([], 40);
    steer(-1);
    q.tick([], 24);
    if (pad) pad.buttons[0].pressed = true;
    else moves.press("jump", 3, 1400);
    q.tick([], 25);
    if (pad) pad.buttons[0].pressed = false;
    else moves.end(3, 1820);
    q.until(() => q.p.grounded);
    q.on(84);
    assert.equal(visible(), pad ? controller : touch);
  });
}

test("approach lessons reuse the action labels for the lane, shaft, wax and runway", () => {
  for (const [piece, x, z, lesson] of [
    [83, 28.6, 24, "long-jump"], [21, 44, -6, "wall-kick"], [21, 38.6, 7.7, "chain"],
    [21, 33.6, -1.6, "pound"], [75, 33.6, -3.8, "backflip"],
  ] as const) {
    const q = station(piece, x, z);
    assert.equal(visible(), lessonText(lesson, "key"));
    q.input.dispose();
  }
});

test("a jump ended by a pound on the yard does not carry the local hint", t => {
  const q = station(84, 28.6, 17);
  t.after(() => q.input.dispose());
  q.tick([W], 38);
  q.tick([W, J], 10);
  q.tick([W, C]);
  q.until(() => q.p.grounded);
  q.on(21);
  assert.notEqual(visible(), keyboard);
});
