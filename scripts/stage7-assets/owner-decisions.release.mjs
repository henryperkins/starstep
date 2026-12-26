import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadInventoryInputs, reconcile } from "./inventory.mjs";

test("release requires final visual acceptance in the existing owner record", () => {
  const file = new URL("../../docs/preproduction/stage7/phase-acceptance.json", import.meta.url);
  const phase = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(phase.finalVisualAcceptance?.status, "approved", "Final visual acceptance outstanding");
});

test("December owner decisions keep the approved holds distinct and all five gaps bound", () => {
  const data = loadInventoryInputs();
  const { shared, gaps } = data.review;
  const gate = reconcile(data, { gate: true });
  assert.equal(gate.ok, gate.findings.length === 0);
  assert.deepEqual(gate.findings.filter(f => !["drift", "implementation"].includes(f.code)), []);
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
    shared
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
  for (const row of [...shared, ...gaps]) {
    const a = row.approval;
    assert.equal(a.status, "approved");
    assert.equal(a.by, "Project owner");
    assert.equal(a.at, "2026-12-12");
    assert.ok(a.note?.trim(), row.id ?? row.handle);
    if (row.handle) assert.equal(a.disposition, "bind");
    else if (row.proposal !== "defer_or_remove") assert.equal(a.disposition, row.proposal);
  }
});
