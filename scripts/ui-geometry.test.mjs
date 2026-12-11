import assert from "node:assert/strict";
import { test } from "node:test";
import { overlapping, undersized, unionArea } from "./ui-geometry.mjs";

test("HUD union area merges layered surfaces and handles disjoint regions", () => {
  assert.equal(unionArea([
    { x: 0, y: 0, width: 10, height: 10 },
    { x: 5, y: 0, width: 10, height: 10 },
    { x: 5, y: 20, width: 5, height: 5 },
  ]), 175);
});

test("touch targets may meet at edges but must not overlap or be undersized", () => {
  const targets = [
    { x: 0, y: 0, width: 44, height: 44 },
    { x: 44, y: 0, width: 43, height: 44 },
    { x: 42, y: 1, width: 2, height: 44 },
  ];
  assert.deepEqual(overlapping(targets), [[0, 2]]);
  assert.deepEqual(undersized(targets), [1, 2]);
});
