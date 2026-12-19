// src/game/tests/runtime/climb-cues.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createCues } from "@/game/cues";

test("the catch and the pull-up have cues that stay silent without an output", () => {
  const cues = createCues(() => null, () => false);
  assert.doesNotThrow(() => { cues.grab(); cues.mantle(); });
});
