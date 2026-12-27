import assert from "node:assert/strict";
import test from "node:test";
import { startupTransferBudget } from "./transfer-budget.mjs";

test("the compressed startup limit includes exactly five decimal megabytes", () => {
  assert.equal(startupTransferBudget(3_000_001).remaining, 1_999_999);
  assert.deepEqual(startupTransferBudget(5_000_000), { bytes: 5_000_000, limit: 5_000_000, remaining: 0 });
  assert.throws(() => startupTransferBudget(5_000_001), /above the 5000000-byte limit/);
});

test("missing or malformed counts cannot pass as a small opening", () => {
  for (const value of [undefined, NaN, -1, 0, 1.5]) {
    assert.throws(() => startupTransferBudget(value), /measured compressed startup/);
  }
});
