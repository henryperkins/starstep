import assert from "node:assert/strict";

// Decimal bytes on the wire. Opening artwork and uncached courses have separate limits.
export function startupTransferBudget(bytes) {
  assert.ok(Number.isSafeInteger(bytes) && bytes > 0, "Expected a measured compressed startup transfer");
  const limit = 5_000_000;
  assert.ok(bytes <= limit, `Compressed startup used ${bytes} bytes, above the ${limit}-byte limit`);
  return { bytes, limit, remaining: limit - bytes };
}
