import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { digest, signed } from "./manifest.mjs";
import { inspectEvidence } from "./decisions.mjs";

function example(t) {
  const root = mkdtempSync(join(tmpdir(), "art-coverage-"));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const create = (path, content) => {
    writeFileSync(join(root, path), content);
    return { path, sha256: digest(content) };
  };
  const source = create("input", "TEST SOURCE");
  const runtime = create("output", "TEST OUTPUT");
  const measure = create("cold.json", JSON.stringify({ ...runtime, network_transfer_bytes: 22 }));
  const shot = "ART/SK-V05";
  const capture_refs = ["nothing earned", "pending", "durable", "denied save"].map((state, i) => ({
    shot,
    state,
    geometryRevision: signed,
    runtimeSha256: runtime.sha256,
    ...create(i + ".txt", "TEST " + state),
  }));
  const row = {
    id: "prop.keep.seal.unlit",
    art_shots: [shot],
    approval: { status: "approved", disposition: "author" },
    evidence: {
      source_path: source.path,
      source_sha256: source.sha256,
      runtime_path: runtime.path,
      runtime_sha256: runtime.sha256,
      raw_bytes: 11,
      network_transfer_bytes: 22,
      transfer_record: measure,
      accepted_geometry_sha: signed,
      triangle_count: 3,
      material_slots: 1,
      validation_status: "passed",
      license: "Synthetic",
      provenance: "This test only",
      credit: "Test fixture",
      rights_record: create("rights.txt", "SYNTHETIC"),
      capture_refs,
    },
  };
  return (edit = () => {}) => {
    const issues = [];
    edit(row.evidence);
    inspectEvidence(root, row, (ok, code, id, message) => {
      if (!ok) issues.push({ code, id, message });
    });
    return issues;
  };
}

test("synthetic local evidence checks file identities and the four seal states", (t) => {
  assert.deepEqual(example(t)(), []);
});
for (const [why, edit] of [
  ["wrong byte count", (e) => e.raw_bytes++],
  ["wrong transfer record", (e) => e.network_transfer_bytes++],
  ["missing credit", (e) => (e.credit = null)],
  ["one missing state", (e) => e.capture_refs.pop()],
  [
    "same image used for all states",
    (e) => {
      for (const r of e.capture_refs)
        Object.assign(r, { path: e.capture_refs[0].path, sha256: e.capture_refs[0].sha256 });
    },
  ],
  ["wrong state", (e) => (e.capture_refs[3].state = "durable")],
  ["different geometry", (e) => (e.capture_refs[1].geometryRevision = "invalid")],
  ["capture of a different binary", (e) => (e.capture_refs[0].runtimeSha256 = "invalid")],
  ["tampered capture", (e) => (e.capture_refs[1].sha256 = "invalid")],
  ["no source digest", (e) => (e.source_sha256 = null)],
  ["no transfer measurement", (e) => (e.network_transfer_bytes = null)],
  ["proof points at a geometry shot", (e) => (e.capture_refs[2].shot = "GEOM/SK-V05")],
])
  test("evidence rejects " + why, (t) => assert.ok(example(t)(edit).length > 0));
