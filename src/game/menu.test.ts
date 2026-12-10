import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { stepMenu } from "@/game/menu";

describe("pause menu", () => {
  it("wraps the highlight", () => {
    assert.equal(stepMenu(0, 4, -1), 3);
    assert.equal(stepMenu(3, 4, 1), 0);
    assert.equal(stepMenu(1, 4, 1), 2);
    assert.equal(stepMenu(0, 0, 1), 0);
  });
});
