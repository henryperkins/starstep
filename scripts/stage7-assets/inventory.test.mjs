import test from "node:test";
import assert from "node:assert/strict";
import { loadInventoryInputs, reconcile } from "./inventory.mjs";
import { artReviewPending } from "./catalog.mjs";

const skip = artReviewPending();
const inputs = loadInventoryInputs();
// Exercise a completely pending queue even after real reviewers start entering decisions.
for (const item of [...inputs.review.m2, ...inputs.review.gaps]) {
  item.approval = { status: "pending_review", disposition: null, by: null, at: null, note: null };
  if (item.id) item.evidence = {};
}
const row = (x, id) => x.review.m2.find((r) => r.id === id);
const mutate = (fn) => {
  const data = structuredClone(inputs);
  fn(data);
  return reconcile(data);
};
const report = reconcile(inputs);
// A pending art review already fills the report with findings, so a rejected change must add one.
const known = new Set(report.findings.map((f) => JSON.stringify(f)));

test("every order has one home and the six sound IDs remain visible", { skip }, () => {
  assert.equal(report.ok, true, JSON.stringify(report.findings));
  const { summary: s } = report;
  assert.deepEqual(
    [s.order, s.m2, s.m3, s.gaps, s.audio, s.approved, s.productionVerified],
    [63, 57, 6, 5, 6, 0, 0],
  );
  assert.deepEqual(s.proposed, {
    author: 20,
    shared_binding: 16,
    procedural: 14,
    defer_or_remove: 7,
  });
  assert.equal(
    report.entries.filter(
      (e) =>
        e.approval.status === "pending_review" &&
        !e.approval.by &&
        !e.evidence.runtime_sha256 &&
        e.evidence.raw_bytes === null &&
        e.evidence.network_transfer_bytes === null,
    ).length,
    57,
  );
  assert.equal(report.m3.filter((e) => e.proposed_disposition === "deferred_M3").length, 6);
  assert.equal(report.gaps.filter((e) => e.approval.status === "pending_review").length, 5);
  assert.equal(report.summary.readyForProduction, false);
  assert.equal(
    report.entries.filter(
      (e) => e.proposed_disposition === "shared_binding" && e.targets.length && e.component,
    ).length,
    16,
  );
  assert.equal(
    report.entries.filter((e) => e.proposed_disposition === "procedural" && e.implementation.length)
      .length,
    14,
  );
  assert.equal(
    report.entries.filter(
      (e) =>
        e.proposed_disposition === "author" && e.proposed_runtime_path && e.proposed_source_path,
    ).length,
    20,
  );
});
test("no historical changes, retains the one supplemental stairs sentence, exact archive and checkout hashes stay distinct", { skip }, () => {
  assert.equal(report.variances.length, 1);
  const [v] = report.variances;
  assert.equal(v.id, "prop.keep.stairs");
  assert.equal(v.field, "acceptance");
  assert.ok(v.json.startsWith(v.csv) && v.json.includes("ART/SK-V07b"));
  assert.equal(report.entries.find((e) => e.id === v.id).art_shots.includes("ART/SK-V07b"), false);
  const source = report.provenance.find((r) => r.path.endsWith("source-order-v0.3.csv"));
  assert.equal(
    source.packageSha256,
    "14be4a23dedcc2ac1f143c42c5f6f950d5ed444d83b22eeea44d02ec0b24ca92",
  );
  assert.ok(source.verified);
  assert.ok(report.provenance.every((x) => x.verified || x.availability === "reference_only"));
});
test("blueprint top centers and all 36 boxes match the signed freeze", () => {
  assert.equal(report.surfaces.length, 36);
  const m = report.surfaces.find((s) => s.id === "M07");
  assert.deepEqual(m.topCenter, [-8, 1.5, 14]);
  assert.deepEqual(m.size, [2.4, 0.4, 2.4]);
  assert.equal(report.surfaces.find((s) => s.id === "MP00B").index, 16);
  assert.equal(report.surfaces.find((s) => s.id === "M06").material, "sand");
  assert.deepEqual(report.summary.unsafeTreeOffsets, [1.5, 1.3]);
});
test("22 ART groups require 23 entries including separate a/b shots, zero GEOM replacements", () => {
  assert.equal(report.summary.artGroups, 22);
  assert.equal(report.proof.length, 23);
  for (const p of report.proof) {
    assert.ok(p.id.startsWith("ART/") && p.ids.length && p.required.length > 20);
    assert.equal(p.captures.length, 0);
  }
  const forId = (id) => report.proof.find((p) => p.id === id);
  assert.ok(forId("ART/SK-V07a").ids.includes("terrain.stone.face"));
  assert.ok(forId("ART/SK-V07b").ids.includes("terrain.wood.deck"));
  assert.equal(forId("ART/SK-V05").states.length, 4);
});
test("budgets reconcile by group once, with first-load exceptions and no speculative block of actual bytes", () => {
  const sum = (k) =>
    report.allocations.filter((r) => r.phase === k).reduce((n, r) => n + r.decimalKB, 0);
  assert.equal(sum("initial_kB"), 3000);
  assert.equal(sum("meadow_uncached_kB"), 4000);
  const keep = report.entries.find((e) => e.id === "audio.keep.ambience");
  assert.equal(keep.budget_group, "area.audio");
  assert.equal(keep.charge, "startup_review");
  assert.equal(report.summary.measuredTransfers, 0);
  assert.equal(report.gaps[1].sky.encodedScenarioBytes - 750000, 600182);
});
for (const [why, code, fn] of [
  ["skipped M2 ID", "coverage", (r) => r.review.m2.pop()],
  ["repeated ID masking a missing row", "coverage", (r) => (r.review.m2[0] = r.review.m2[1])],
  ["overridden owner", "drift", (r) => (r.entries[1].ownership = "area")],
  ["review tries to hide a proof", "drift", (r) => (r.review.m2[1].art_shots = [])],
  ["review overrides budget group", "drift", (r) => (r.review.m2[0].budget_group = "future")],
  ["unannounced craft text drift", "drift", (r) => (r.csv[0].form = "different")],
  ["another change to stairs", "drift", (r) => (r.entries[11].acceptance += " Change.")],
  ["original ID stolen by a new gap", "coverage", (r) => (r.review.gaps[0].handle = "hero.pip")],
  ["unreviewed gap", "coverage", (r) => r.review.gaps.pop()],
  [
    "M3 pulled into M2",
    "coverage",
    (r) => r.review.m2.push({ ...r.review.m2[0], id: r.entries.at(-1).id }),
  ],
  ["M3 status changed", "scope", (r) => (r.review.m3[1].disposition = "author")],
  ["unknown shared source", "binding", (r) => (row(r, "ui.font").targets = ["font.unknown"])],
  [
    "reuse of an optional deferral",
    "binding",
    (r) => (row(r, "ui.icons").targets = ["prop.shared.rail"]),
  ],
  [
    "cycle across multiple entries",
    "cycle",
    (r) => (row(r, "prop.meadow.tree.01").targets = ["prop.meadow.tree.02"]),
  ],
  ["unbound reuse", "binding", (r) => (row(r, "prop.keep.wall").targets = [])],
  ["unrecognized anchor", "placement", (r) => (row(r, "prop.keep.wall").supports = ["K99"])],
  ["moved signed support", "placement", (r) => (r.freeze.courses[0].solids[0].max[1] += 0.1)],
  ["missing procedure", "implementation", (r) => (row(r, "fx.hurt").implementation = [])],
  [
    "bad owner date",
    "approval",
    (r) =>
      (row(r, "hero.pip").approval = {
        status: "approved",
        disposition: "author",
        by: "Test",
        at: "2026-02-31",
      }),
  ],
  [
    "unsupported fallback as hero",
    "approval",
    (r) =>
      (row(r, "hero.pip").approval = {
        status: "approved",
        disposition: "procedural",
        by: "Test",
        at: "2026-12-12",
      }),
  ],
  ["unrecorded approval", "approval", (r) => (row(r, "hero.pip").approval.status = "approved")],
  [
    "false production certification",
    "evidence",
    (r) => (row(r, "hero.pip").evidence.validation_status = "passed"),
  ],
  [
    "malformed source digest",
    "evidence",
    (r) => (row(r, "hero.pip").evidence.source_sha256 = "Test"),
  ],
  [
    "zero as unknown transfer",
    "evidence",
    (r) => (row(r, "hero.pip").evidence.network_transfer_bytes = 0),
  ],
  ["GEOM substituted for ART", "proof", (r) => (r.entries[1].art_shots = ["GEOM/SK-V01"])],
  [
    "unnamed physical evidence",
    "proof",
    (r) => (row(r, "hero.pip").evidence.capture_refs = ["screenshot"]),
  ],
  ["inflated ceiling", "budget", (r) => (r.budgets.initial_kB.hero_model_and_atlas = 400)],
])
  // A pending review already rejects that row for its unreviewed file, word for word.
  test("inventory rejects " + why, { skip: code === "implementation" && skip }, () => {
    const r = mutate(fn);
    assert.equal(r.ok, false);
    assert.ok(
      r.findings.some((f) => f.code === code && !known.has(JSON.stringify(f))),
      JSON.stringify(r.findings.slice(0, 4)),
    );
  });
test("an explicit individual disposition never certifies production or other proposed deferrals", { skip }, () => {
  const r = mutate((x) => {
    row(x, "prop.shared.rail").approval = {
      status: "approved",
      disposition: "defer",
      by: "Test",
      at: "2026-12-12",
      note: "No signed anchor",
    };
  });
  assert.equal(r.ok, true, JSON.stringify(r.findings));
  assert.equal(r.summary.approved, 1);
  assert.equal(r.summary.productionVerified, 0);
});
test("an owner gate is stricter than preparation", () => {
  const r = reconcile(inputs, { gate: true });
  assert.equal(r.ok, false);
  assert.equal(r.findings.filter((f) => f.code === "unapproved").length, 57);
  assert.equal(r.findings.filter((f) => f.code === "unresolved-gap").length, 5);
});
test("complete synthetic disposition coverage clears only the owner decision check", { skip }, () => {
  const data = structuredClone(inputs);
  for (const item of [...data.review.m2, ...data.review.gaps]) {
    const disposition = item.handle
      ? "bind"
      : item.proposal === "defer_or_remove"
        ? "defer"
        : item.proposal;
    item.approval = {
      status: "approved",
      disposition,
      by: "Synthetic test",
      at: "2026-12-12",
      note: "Synthetic entry for test only",
    };
  }
  const r = reconcile(data, { gate: true });
  assert.ok(r.ok, JSON.stringify(r.findings));
  assert.equal(r.summary.approved, 57);
  assert.equal(r.summary.approvedHolds, 7);
  assert.equal(r.summary.gapApprovals, 5);
  assert.equal(r.summary.productionVerified, 0);
  assert.equal(r.summary.readyForProduction, false);
});
test("incomplete approvals are errors and never count as recorded", () => {
  const r = mutate((x) => {
    x.review.m2[0].approval.status = "approved";
    x.review.gaps[1].approval.status = "approved";
  });
  assert.equal(r.ok, false);
  assert.equal(r.summary.approved, 0);
  assert.equal(r.summary.gapApprovals, 0);
  assert.equal(r.summary.pending, 57);
});
