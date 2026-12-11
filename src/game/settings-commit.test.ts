import assert from "node:assert/strict";
import { test } from "node:test";
import { createSliderCommit } from "@/game/settings-commit";

test("a slider gesture writes once on release even if it also blurs", () => {
  const writes: number[] = [];
  const slider = createSliderCommit((value) => writes.push(value));
  slider.input(0.95, true);
  slider.input(0.9, true);
  assert.deepEqual(writes, []);
  slider.finish();
  slider.finish();
  slider.input(0.85, false);
  slider.input(0.8, false);
  assert.deepEqual(writes, [0.9, 0.85, 0.8]);
});
