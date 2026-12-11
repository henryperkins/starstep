import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { stepMenu, menuEdges, sliderStep } from "@/game/menu";
import { PREF_RANGES } from "@/game/prefs";

describe("pause menu", () => {
  it("wraps the highlight", () => {
    assert.equal(stepMenu(0, 4, -1), 3);
    assert.equal(stepMenu(3, 4, 1), 0);
    assert.equal(stepMenu(1, 4, 1), 2);
    assert.equal(stepMenu(0, 0, 1), 0);
  });
});

it("does not activate on the first held controller sample or after reconnect", () => {
  const held = { up: false, down: false, use: true };
  assert.deepEqual(menuEdges(null, held), { up: false, down: false, use: false });
  assert.deepEqual(menuEdges(held, held), { up: false, down: false, use: false });
  const neutral = { up: false, down: false, use: false };
  assert.deepEqual(menuEdges(held, neutral), neutral);
  assert.deepEqual(menuEdges(neutral, held), held);
});

it("suppresses held back and horizontal commands but accepts a fresh slider step", () => {
  const held = { back: true, right: true };
  const neutral = { back: false, right: false };
  assert.deepEqual(menuEdges(null, held), neutral);
  assert.deepEqual(menuEdges(neutral, held), held);
  assert.equal(sliderStep(0.98, 1, PREF_RANGES.volume), 1);
  assert.equal(sliderStep(1, 1, PREF_RANGES.sensitivity), 1.1);
});
