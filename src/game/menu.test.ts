import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { stepMenu, menuEdges } from "@/game/menu";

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
