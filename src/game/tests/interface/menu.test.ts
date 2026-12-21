import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { stepMenu, menuEdges, scrollStep, sliderStep } from "@/game/menu";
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

it("scrolls a card's text while there is more that way, then lets the arrows move on", () => {
  const words = { scrollTop: 0, scrollHeight: 300, clientHeight: 100 };
  assert.equal(scrollStep(words, 1), 80);
  assert.equal(scrollStep(words, -1), 0);
  assert.equal(scrollStep({ ...words, scrollTop: 200 }, 1), 0);
  assert.equal(scrollStep({ ...words, scrollTop: 199.4 }, 1), 0, "a fraction of a pixel is not more to read");
  assert.equal(scrollStep({ ...words, scrollTop: 200 }, -1), -80);
  assert.equal(scrollStep(words, 1, 40), 48, "a button resting on the text covers part of the window");
  assert.equal(scrollStep({ scrollTop: 0, scrollHeight: 100, clientHeight: 100 }, 1), 0);
});
