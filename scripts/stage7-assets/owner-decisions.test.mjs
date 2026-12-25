import test from "node:test";
import assert from "node:assert/strict";
import { loadInventoryInputs, reconcile } from "./inventory.mjs";
import { artReviewPending } from "./catalog.mjs";

const skip = artReviewPending();

test("December owner decisions keep the approved holds distinct and all five gaps bound", { skip }, () => {
  const data = loadInventoryInputs();
  const { m2, gaps } = data.review;
  const gate = reconcile(data, { gate: true });
  assert.ok(gate.ok, JSON.stringify(gate.findings));
  assert.deepEqual(
    [
      gate.summary.approved,
      gate.summary.pending,
      gate.summary.approvedHolds,
      gate.summary.gapApprovals,
    ],
    [57, 0, 7, 5],
  );
  const ids = (choice) =>
    m2
      .filter((r) => r.approval.disposition === choice)
      .map((r) => r.id)
      .sort();
  assert.deepEqual(ids("remove"), ["prop.meadow.bridge.trim"]);
  assert.deepEqual(ids("defer"), [
    "prop.keep.crenellation",
    "prop.keep.window",
    "prop.meadow.flower.clump",
    "prop.meadow.rock",
    "prop.shared.lantern",
    "prop.shared.rail",
  ]);
  for (const row of [...m2, ...gaps]) {
    const a = row.approval;
    assert.equal(a.status, "approved");
    assert.equal(a.by, "Project owner");
    assert.equal(a.at, "2026-12-12");
    assert.ok(a.note?.trim(), row.id ?? row.handle);
    if (row.handle) assert.equal(a.disposition, "bind");
    else if (row.proposal !== "defer_or_remove") assert.equal(a.disposition, row.proposal);
  }
});
