import assert from "node:assert/strict";
import test from "node:test";
import { orderFixture } from "./inventory-fixture.mjs";
import { reconcile } from "./inventory.mjs";
import { crosswalk, buildRuntime } from "./runtime.mjs";


const current = reconcile(orderFixture(), { gate: true });
const required = ["prop.meadow.hedge", "prop.meadow.shrub"];
test("order crosswalk keeps five approved gap bindings and excludes held and removed rows", () => {
  const orders = crosswalk(current);
  assert.deepEqual(orders.counts, { author: 20, shared_binding: 16, procedural: 14 });
  assert.equal(orders.gaps.length, 5);
  assert.deepEqual(orders.active.find(r => r.id === required[1]).targets, [required[0]]);
  assert.equal(orders.active.some(r => r.id === "prop.keep.window"), false);
  assert.throws(() => crosswalk({ ...current, ok: false }));
  const missing = structuredClone(current);
  missing.entries[0].evidence.validation_status = "pending";
  assert.throws(() => buildRuntime(missing), /outstanding/);
});
