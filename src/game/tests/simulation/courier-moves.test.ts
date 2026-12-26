import assert from "node:assert/strict";
import { test } from "node:test";
import { CourierMoves, type MovementFact } from "@/game/courier-moves";
import type { Action } from "@/game/sim";
import { support } from "@/game/tests/simulation/courier-inputs";

const launch = (piece: number, action: Action = "jump"): MovementFact => ({ kind: "launch", support: support(piece), action });
const land = (piece: number, preLandAction: Action): MovementFact => ({ kind: "land", support: support(piece), preLandAction });
const kick = (piece: number): MovementFact => ({ kind: "kick", support: support(piece) });
const ledge = (piece: number): MovementFact => ({ kind: "ledge", support: support(piece) });
const climb = (piece: number, below = true): MovementFact => ({ kind: "climb", support: support(piece), below });
const hold = (n: number) => Array<MovementFact>(n).fill("held");
const interruptions: MovementFact[] = [
  { kind: "damage" }, { kind: "reset" }, { kind: "respawn" }, { kind: "override" },
  "dive", land(21, "idle"), kick(27), ledge(31), "release",
];

function read(...facts: MovementFact[]) {
  const tracker = new CourierMoves();
  return facts.map(f => tracker.read(f)).filter(Boolean);
}

test("High jump needs six rising holds, one of three launches and a direct landing", () => {
  for (const action of ["jump", "double", "triple"] as const) {
    for (const n of [1, 5, 6, 19]) {
      assert.deepEqual(read(launch(9, action), ...hold(n), land(10, action)), n >= 6 ? ["high"] : []);
    }
    for (const event of interruptions) assert.deepEqual(read(launch(9, action), ...hold(6), event, land(10, action)), []);
    assert.deepEqual(read(launch(9, action), ...hold(5), "released", ...hold(2), land(10, action)), []);
    assert.deepEqual(read(launch(9, action), ...hold(6), "released", land(10, action)), ["high"]);
  }
  assert.deepEqual(read(launch(9, "back"), ...hold(8), land(10, "back")), []);
  assert.deepEqual(read(launch(8), ...hold(6), land(10, "jump")), []);
  assert.deepEqual(read(launch(9), ...hold(6), "dive", land(10, "dive")), []);
});

test("both long jumps need an uninterrupted long-jump launch and the right landing", () => {
  for (const [from, to, other] of [[11, 12, 84], [83, 84, 12]]) {
    assert.deepEqual(read(launch(from, "long"), land(to, "long")), ["long"]);
    assert.deepEqual(read(launch(from), land(to, "jump")), []);
    assert.deepEqual(read(launch(from, "long"), land(other, "long")), []);
    for (const event of interruptions) assert.deepEqual(read(launch(from, "long"), event, land(to, "long")), []);
  }
});

test("the last two kicks have to alternate within one physical pair, without interruption", () => {
  for (const [a, b, other] of [[13, 14, 78], [14, 13, 77], [77, 78, 13], [78, 77, 14]]) {
    assert.deepEqual(read(kick(a), kick(b)), ["wall"]);
    assert.deepEqual(read(kick(a), kick(a)), []);
    assert.deepEqual(read(kick(a), kick(other), kick(b)), []);
    assert.deepEqual(read(kick(other), kick(a), kick(b)), ["wall"]);
    assert.deepEqual(read(kick(a), ledge(b), land(b, "mantle")), []);
    for (const event of interruptions) assert.deepEqual(read(kick(a), event, kick(b)), []);
  }
});

test("Triple and backflip carry through one matching catch, then expire", () => {
  for (const [from, action, to, slot] of [[21, "triple", 76, "triple"], [75, "back", 74, "back"]] as const) {
    assert.deepEqual(read(launch(from, action), land(to, action)), [slot]);
    assert.deepEqual(read(launch(from, action), ledge(to), land(to, "mantle")), [slot]);
    assert.deepEqual(read(launch(from, action), land(to, "mantle")), []);
    assert.deepEqual(read(launch(from, action), ledge(to), ledge(to), land(to, "mantle")), []);
    assert.deepEqual(read(launch(from, action), ledge(32), land(to, "mantle")), []);
    for (const event of interruptions) {
      assert.deepEqual(read(launch(from, action), event, land(to, action)), []);
      assert.deepEqual(read(launch(from, action), ledge(to), event, land(to, "mantle")), []);
    }
    for (const shortcut of ["jump", "double", "wall"] as const) {
      assert.deepEqual(read(launch(from, shortcut), land(to, shortcut)), []);
      assert.deepEqual(read(launch(from, shortcut), ledge(to), land(to, "mantle")), []);
    }
  }
  assert.deepEqual(read(launch(75, "triple"), land(76, "triple")), []);
  assert.deepEqual(read(launch(21, "back"), land(74, "back")), ["back"]);
});

test("Pound uses the wax impact, including a same-step start and landing", () => {
  assert.deepEqual(read({ kind: "override" }, land(75, "pound")), ["pound"]);
  assert.deepEqual(read(land(75, "jump"), land(21, "pound")), []);
});

test("Dive requires the launch, an airborne dive on that jump and 85 as the next diving touchdown", () => {
  assert.deepEqual(read(launch(84), "held", "dive", land(85, "dive")), ["dive"]);
  assert.deepEqual(read(launch(84), land(85, "dive")), []);
  assert.deepEqual(read("dive", land(85, "dive")), []);
  assert.deepEqual(read(launch(84), "dive", land(85, "slide")), []);
  assert.deepEqual(read(launch(83), "dive", land(85, "dive")), []);
  for (const event of [...interruptions, ledge(85)]) {
    assert.deepEqual(read(launch(84), event, "dive", land(85, "dive")), []);
    assert.deepEqual(read(launch(84), "dive", event, land(85, "dive")), []);
  }
});

test("Ledge needs a pull-up and Climb needs a real upward step before the mantle", () => {
  for (const [one, other] of [[15, 72], [72, 15]]) {
    assert.deepEqual(read(ledge(one), land(one, "mantle")), ["ledge"]);
    assert.deepEqual(read(ledge(one), land(other, "mantle")), []);
    assert.deepEqual(read(ledge(one), "release", land(one, "mantle")), []);
    assert.deepEqual(read(land(one, "mantle")), []);
  }
  for (const [one, other] of [[16, 73], [73, 16]]) for (const top of ["mantle", "climb"] as const) {
    assert.deepEqual(read(climb(one), "rise", land(one, top)), ["climb"]);
    assert.deepEqual(read(climb(one), land(one, top)), []);
    assert.deepEqual(read(climb(one, false), "rise", land(one, top)), []);
    assert.deepEqual(read(climb(one), "rise", land(other, top)), []);
    assert.deepEqual(read(climb(one), "rise", climb(one), land(one, top)), []);
    for (const event of interruptions) assert.deepEqual(read(climb(one), "rise", event, land(one, top)), []);
  }
});

test("the ferry, a visit to the bell and plain landings grant nothing", () => {
  for (const id of [10, 12, 14, 73, 74, 75, 76, 77, 78, 79, 82, 84, 85, 86]) {
    assert.deepEqual(read(launch(21), land(id, "jump")), []);
  }
});
