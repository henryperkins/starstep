import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { setTouchMove } from "@/game/input";
import { courseFixture } from "@/game/m2-test-fixture";
import { moveGlyph, TOUCH_HOLD_MS, TouchMoves, type MoveButton, type MoveFeedback } from "@/game/touch-moves";

function setup(t: TestContext) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const game = courseFixture("keep", { x: 7, y: 0.58, z: 18 });
  const feedback: Record<MoveButton, MoveFeedback> = { attack: "idle", jump: "idle" };
  const moves = new TouchMoves((name, state) => { feedback[name] = state; });
  t.after(() => { moves.reset(); game.input.dispose(); });
  game.tick([], 2);
  return { ...game, moves, feedback, wait: (ms: number) => t.mock.timers.tick(ms) };
}

test("a short tap commits one Dive on release and briefly lights only Dive", (t) => {
  const { input, moves, feedback, wait, tick, sim } = setup(t);
  setTouchMove(0, 1);
  tick([], 12);
  moves.press("attack", 1, 0);
  wait(TOUCH_HOLD_MS - 1);
  tick();
  assert.equal(sim.player.action, "run");
  assert.equal(feedback.attack, "press");
  moves.end(1, TOUCH_HOLD_MS - 1);
  moves.end(1, TOUCH_HOLD_MS, true); // lost capture follows a successful release
  assert.deepEqual(feedback, { attack: "tap", jump: "idle" });
  assert.equal(input.sample().attackPressed, true);
  assert.equal(input.sample().crouchPressed, false);
  tick();
  assert.equal(sim.player.action, "dive");
  wait(300);
  assert.equal(input.sample().attackPressed, false);
  assert.equal(feedback.attack, "idle");
});

test("holding Dive crouches once, including across unrelated contacts, without a release attack", (t) => {
  const { input, moves, feedback, wait, tick, sim } = setup(t);
  moves.press("attack", 7, 0);
  assert.equal(moves.press("attack", 8, 5), false);
  moves.slideToJump(8);
  moves.end(8, 40);
  wait(TOUCH_HOLD_MS);
  assert.deepEqual(feedback, { attack: "hold", jump: "idle" });
  assert.equal(input.sample().crouchPressed, true);
  tick();
  assert.equal(sim.player.crouch, true);
  assert.equal(input.sample().crouchPressed, false);
  moves.end(7, 500);
  assert.equal(input.sample().attackPressed, false);
  tick();
  assert.equal(sim.player.crouch, false);
  assert.equal(feedback.attack, "idle");
});

test("Jump responds immediately, a hold changes its feedback, and holding Dive in flight pounds", (t) => {
  const { input, moves, feedback, wait, tick, sim } = setup(t);
  moves.press("jump", 5, 0);
  tick();
  assert.equal(sim.player.action, "jump");
  assert.equal(feedback.jump, "press");
  wait(TOUCH_HOLD_MS);
  tick([], 10);
  assert.equal(feedback.jump, "hold");
  moves.end(5, TOUCH_HOLD_MS);
  assert.equal(feedback.jump, "idle");
  moves.press("attack", 6, 190);
  tick([], 10);
  wait(TOUCH_HOLD_MS);
  tick();
  assert.equal(sim.player.action, "pound");
  moves.end(6, 400);
  assert.equal(input.sample().attackPressed, false);
});

for (const moving of [false, true]) {
  const action = moving ? "long" : "back";
  test(`a fast Dive-to-Jump slide gives one ${action} jump even between ticks`, (t) => {
    const { input, moves, feedback, wait, tick, sim } = setup(t);
    if (moving) setTouchMove(0, 1);
    tick([], 12);
    moves.press("attack", 2, 10);
    moves.slideToJump(2);
    moves.slideToJump(2);
    assert.deepEqual(feedback, { attack: "hold", jump: "combo" });
    moves.end(2, 65);
    assert.deepEqual(feedback, { attack: "idle", jump: "slide" });
    assert.deepEqual(input.sample().jumpSeq, [true, false]);
    assert.equal(input.sample().attackPressed, false);
    tick();
    assert.equal(sim.player.action, action);
    tick();
    assert.equal(sim.player.crouch, false);
    assert.deepEqual(input.sample().jumpSeq, []);
    wait(500);
    assert.deepEqual(feedback, { attack: "idle", jump: "idle" });
  });
}

test("a second finger can jump from Dive and release independently", (t) => {
  const { moves, feedback, tick, sim } = setup(t);
  moves.press("attack", 2, 0);
  moves.press("jump", 3, 30);
  moves.end(2, 40);
  tick();
  assert.equal(sim.player.action, "back");
  assert.deepEqual(feedback, { attack: "idle", jump: "combo" });
  moves.end(3, 200, true);
  assert.equal(feedback.jump, "idle");
});

test("cancellation and teardown discard pending timers, with no late tap, hold or stuck jump", (t) => {
  const { input, moves, feedback, wait, tick, sim } = setup(t);
  moves.press("attack", 1, 0);
  moves.end(1, 40, true);
  wait(500);
  assert.deepEqual(feedback, { attack: "idle", jump: "idle" });
  moves.press("attack", 2, 600);
  moves.reset();
  wait(500);
  moves.end(2, 1200);
  assert.equal(input.sample().attackPressed, false);
  assert.equal(input.sample().crouchPressed, false);
  moves.press("attack", 4, 1210);
  moves.slideToJump(4);
  tick();
  moves.end(4, 1250, true);
  tick();
  assert.equal(sim.player.crouch, false);
  assert.equal(input.sample().jump, false);
  assert.deepEqual(feedback, { attack: "idle", jump: "idle" });
});

test("late hold timer cannot turn a long press into a dive and new presses replace tap feedback", (t) => {
  const { moves, input, feedback, wait } = setup(t);
  moves.press("attack", 1, 0);
  moves.end(1, TOUCH_HOLD_MS);
  assert.equal(input.sample().crouchPressed, true);
  assert.equal(input.sample().attackPressed, false);
  input.clearEdges();
  moves.activate("attack");
  assert.equal(input.sample().attackPressed, true);
  moves.press("attack", 2, 300);
  wait(TOUCH_HOLD_MS - 1);
  assert.equal(feedback.attack, "press");
});

test("while Pip is attached the buttons show what they will do", () => {
  assert.equal(moveGlyph("jump", "idle", "ledge"), "pullUp");
  assert.equal(moveGlyph("jump", "idle", "climb"), "kick");
  assert.equal(moveGlyph("attack", "idle", "ledge"), "letGo");
  assert.equal(moveGlyph("attack", "hold", "climb"), "letGo");
  for (const action of ["mantle", "lower"] as const) {
    assert.equal(moveGlyph("jump", "idle", action), "jump");
    assert.equal(moveGlyph("attack", "idle", action), "attack");
  }
  assert.equal(moveGlyph("jump", "hold", "jump"), "leap");               // unattached glyphs are as before
  assert.equal(moveGlyph("jump", "combo", "long"), "long");
  assert.equal(moveGlyph("jump", "slide", "back"), "back");
  assert.equal(moveGlyph("attack", "hold", "pound"), "pound");
  assert.equal(moveGlyph("attack", "hold", "idle"), "crouch");
  assert.equal(moveGlyph("attack", "press", "run"), "attack");
});
