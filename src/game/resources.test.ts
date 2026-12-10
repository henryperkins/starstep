import assert from "node:assert/strict";
import { test } from "node:test";
import { disposeOwned } from "@/game/resources";

test("shared resources survive level disposal and owned resources are released once", () => {
  const calls = { own: 0, shared: 0 };
  const own = { dispose() { calls.own++; } };
  const shared = { dispose() { calls.shared++; } };
  disposeOwned([own, shared, own, shared], new Set([shared]));
  assert.deepEqual(calls, { own: 1, shared: 0 });
  disposeOwned([shared, shared]);
  assert.deepEqual(calls, { own: 1, shared: 1 });
});
