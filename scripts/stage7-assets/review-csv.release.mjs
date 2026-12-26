import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { existsSync } from "node:fs";
import { orderFixture } from "./inventory-fixture.mjs";
import { writeReview } from "./art-sources.mjs";
import { artReviewPending, loadInventoryInputs } from "./catalog.mjs";
import { reviewCandidate } from "./review-csv.mjs";

const labels = {
  author: "Author",
  shared_binding: "Reuse",
  procedural: "Procedural",
  defer_or_remove: "Defer / remove",
};
const inputs = orderFixture();
const csv = (rows) =>
  "\ufeff" +
  rows.map((r) => r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(",")).join("\r\n");
function sample() {
  const x = structuredClone(inputs);
  const a = x.review.shared.map((e) => [e.id, labels[e.proposal], "Pending", "", "", "", "Open"]);
  const b = x.review.gaps.map((e) => [
    e.handle,
    x.gaps.find((g) => g.handle === e.handle).name,
    "Pending",
    "",
    "",
    "",
    "Open",
  ]);
  const common = ["Decision", "Reviewer", "Date", "Decision note", "Record check"];
  for (const row of [...x.review.shared, ...x.review.gaps])
    row.approval = { status: "pending_review", disposition: null, by: null, at: null, note: null };
  const assets = () =>
    csv([["shared asset decisions"], ["Sheet notice"], ["Asset ID", "Proposal", ...common], ...a]);
  const gaps = () =>
    csv([
      ["Gap", "Need", ...common],
      ...b,
      ["M3 orders"],
      ["Scope", "Deferred ID"],
      ...x.review.m3.map((r) => ["M3", r.id, "", "", "", "", "Deferred"]),
    ]);
  const run = () => reviewCandidate(x, assets(), gaps());
  return { x, a, b, assets, gaps, run };
}

test("accepts Excel CSV by ID with reordered rows, quoted notes, M3 footer and no automatic disposition", () => {
  const { x, a, b, run } = sample();
  a[0].splice(2, 4, "Author", "Test only", "2026-12-12", 'Keep clasp, "bands"\nReview boots');
  a[1].splice(2, 4, "Revise", "", "", "Check edge");
  a.reverse();
  b[1].splice(2, 4, "Bind", "Test only", "2026-12-12", "");
  const { review, summary } = run();
  assert.equal(summary.approved, 1);
  assert.equal(summary.gapApprovals, 1);
  assert.equal(summary.approvedHolds, 0);
  assert.equal(review.shared[0].approval.note, 'Keep clasp, "bands"\nReview boots');
  assert.equal(review.shared[1].approval.status, "revise");
  assert.equal(review.shared[1].approval.disposition, null);
  assert.equal(x.review.shared[0].approval.status, "pending_review");
  assert.deepEqual(review.m3, x.review.m3);
});
for (const [why, edit] of [
  ["missing row", ({ a }) => a.pop()],
  ["duplicate ID", ({ a }) => (a[2][0] = a[1][0])],
  ["changed proposal", ({ a }) => (a[0][1] = "Reuse")],
  ["unrecognized decision", ({ a }) => (a[1][2] = "Approved")],
  ["ambiguous date", ({ a }) => a[0].splice(2, 4, "Author", "Test", "12/11/2026", "")],
  ["incomplete approval", ({ b }) => (b[0][2] = "Bind")],
  ["pending with approver", ({ a }) => (a[0][3] = "Test")],
  ["defer without reason", ({ a }) => a[12].splice(2, 4, "Defer", "Test", "2026-12-12", "")],
  [
    "scope change without reason",
    ({ b }) => b[2].splice(2, 4, "Change scope", "Test", "2026-12-12", ""),
  ],
  [
    "held source still in use",
    ({ a }) =>
      a
        .find((r) => r[0] === "terrain.wood.deck")
        .splice(2, 4, "Remove", "Test", "2026-12-12", "Synthetic"),
  ],
  [
    "overwrite previous approval",
    ({ x }) =>
      (x.review.shared[0].approval = {
        status: "approved",
        disposition: "author",
        by: "Original",
        at: "2026-12-12",
      }),
  ],
])
  test("CSV candidate rejects " + why, () => {
    const context = sample();
    edit(context);
    assert.throws(context.run);
  });

test("CLI dry run is read only. An explicit new candidate cannot overwrite existing files", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "review-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const s = sample(),
    a = join(dir, "assets.csv"),
    b = join(dir, "gaps.csv"),
    output = join(dir, "candidate.json"),
    base = join(dir, "review.json");
  writeFileSync(a, s.assets());
  writeFileSync(b, s.gaps());
    const candidate = loadInventoryInputs().review;
  for (const row of [...candidate.shared, ...candidate.gaps])
    row.approval = { status: "pending_review", disposition: null, by: null, at: null, note: null };
  const raw = writeReview(candidate);
  writeFileSync(base, JSON.stringify(raw));
  const run = (...args) =>
    spawnSync(
      process.execPath,
      [
        fileURLToPath(new URL("review-csv.mjs", import.meta.url)),
        "--assets",
        a,
        "--gaps",
        b,
        "--review",
        base,
        ...args,
      ],
      { encoding: "utf8" },
    );
  const dry = run();
  if (artReviewPending()) {
    assert.equal(dry.status, 1, "A pending review must block the live CSV import");
    assert.match(dry.stderr, /pinned reference/);
    assert.equal(run("--out", output).status, 1);
    assert.ok(!existsSync(output));
    assert.deepEqual(JSON.parse(readFileSync(base)), raw);
    return;
  }
  assert.equal(dry.status, 0, dry.stdout + dry.stderr);
  assert.equal(JSON.parse(dry.stdout).written, false);
  assert.equal(run("--out", output).status, 0);
  assert.deepEqual(JSON.parse(readFileSync(output)), raw);
  assert.equal(run("--out", output).status, 1);
  assert.deepEqual(JSON.parse(readFileSync(output)), raw);
});
