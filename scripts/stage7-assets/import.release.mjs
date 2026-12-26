import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { emptyHeroRoot, fixture, specifications, pendingRegister } from "./fixtures.mjs";
import { livePath, repo } from "./catalog.mjs";
import { inventoryReport } from "./inventory.mjs";
import { checkManifest } from "./manifest.mjs";

const script = fileURLToPath(new URL("../asset-contract-check.mjs", import.meta.url));
const signed = "61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961";
const { pipAsset } = specifications();
const cli = (...args) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  assert.ok(r.stdout, r.stderr);
  const report = JSON.parse(r.stdout);
  assert.equal(r.status, report.ok ? 0 : 1);
  return report;
};
test("absence fixture keeps decisions and isolates delivered evidence from the checkout", () => {
  const approval = { status: "approved", disposition: "author" };
  const source = { shared: [{ id: "hero.pip", approval, evidence: {
    validation_status: "passed", runtime_path: pipAsset.runtime_path,
  } }] };
  assert.deepEqual(pendingRegister(source).shared, [{ id: "hero.pip", approval, evidence: {} }]);
  assert.equal(source.shared[0].evidence.validation_status, "passed");
});
test("production preflight cannot succeed on missing Pip or with no manifest", (t) => {
  const root = emptyHeroRoot(t);
  const r = cli("--root", root, "--production");
  assert.equal(r.ok, false);
  assert.equal(r.glbInspection.status, "not_authored_yet");
  assert.ok(r.findings.some((f) => f.code === "required"));
  assert.ok(r.findings.some((f) => f.code === "manifest"));
  assert.deepEqual(r.findings.map(f => f.code).sort(), ["manifest", "required",
    ...inventoryReport({ root, gate: true }).findings.map(f => f.code)].sort());
  assert.equal(r.productionCertified, false);
});
test("an explicit missing GLB has a different status and fails even in preparation", (t) => {
  const root = emptyHeroRoot(t);
  const r = cli("--root", root, "--glb", join(root, pipAsset.runtime_path));
  assert.equal(r.glbInspection.status, "missing");
  assert.equal(r.ok, false);
});
function files(t, glb = fixture()) {
  const root = mkdtempSync(join(tmpdir(), "import-test-"));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const put = (path, content) => {
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    return {
      path,
      sha256: createHash("sha256").update(content).digest("hex"),
      bytes: Buffer.byteLength(content),
    };
  };
  const runtime = put(pipAsset.runtime_path, glb);
  const manifest = {
    schema: "starstep-hero-import/v1",
    id: "hero.pip",
    ownership: "shared",
    required: true,
    disposition: "author",
    status: "authored",
    geometryRevision: signed,
    fallbackActive: false,
    approval: { by: "Test fixture only", at: "2026-12-12" },
    rights: {
      status: "cleared",
      license: "Synthetic test only",
      provenance: "Generated in this test",
      credit: "Test",
      record: put("assets/source/hero/test-rights.txt", "Synthetic rights record"),
    },
    sources: pipAsset.source_paths.map((p) => put(p, "Synthetic source " + p)),
    runtime,
    transfer: {
      bytes: 11267,
      record: put(
        "qa/test.json",
        JSON.stringify({
          path: runtime.path,
          sha256: runtime.sha256,
          network_transfer_bytes: 11267,
        }),
      ),
    },
  };
  const path = join(root, "receipt.json");
  const check = (edit = () => {}, ownerApproval) => {
    const copy = structuredClone(manifest);
    edit(copy);
    writeFileSync(path, JSON.stringify(copy));
    return checkManifest({
      root,
      manifestPath: path,
      glbPath: join(root, runtime.path),
      pipAsset,
      ownerApproval,
    });
  };
  return { check, path, root, asset: join(root, runtime.path) };
}
test("binds sources, runtime, rights and network evidence to exact files independently", (t) => {
  const { check } = files(t),
    r = check();
  assert.equal(r.ok, true, JSON.stringify(r.findings));
  assert.equal(r.sources.length, 3);
  assert.equal(r.rawBytes, fixture().length);
  assert.equal(r.networkTransferBytes, 11267);
  assert.equal(r.productionCertified, false);
});
for (const [name, code, edit] of [
  ["wrong ID", "identity", (m) => (m.id = "pickup.crest")],
  ["wrong owner", "ownership", (m) => (m.ownership = "meadow")],
  ["unrequired hero", "required", (m) => (m.required = false)],
  ["pending status", "required", (m) => (m.status = "pending")],
  ["wrong disposition", "required", (m) => (m.disposition = "procedural")],
  ["missing approval", "approval", (m) => delete m.approval],
  ["missing date", "approval", (m) => (m.approval.at = "2026-02-31")],
  ["active fallback", "fallback", (m) => (m.fallbackActive = true)],
  ["wrong freeze", "revision", (m) => (m.geometryRevision = "a".repeat(40))],
  ["uncleared rights", "rights", (m) => (m.rights.status = "pending")],
  ["no license", "rights", (m) => (m.rights.license = "TBD")],
  ["no provenance", "rights", (m) => delete m.rights.provenance],
  ["no credit", "rights", (m) => (m.rights.credit = " ")],
  ["missing rights file", "reference", (m) => (m.rights.record.path = "unknown")],
  ["altered license file", "hash", (m) => (m.rights.record.sha256 = "0".repeat(64))],
  ["missing atlas", "reference", (m) => m.sources.splice(1, 1)],
  ["duplicate source", "reference", (m) => (m.sources[2] = m.sources[1])],
  [
    "runtime substituted for the model source",
    "reference",
    (m) => {
      m.sources[0] = { ...m.runtime, for: m.sources[0].path };
    },
  ],
  [
    "rights record substituted for the atlas",
    "reference",
    (m) => {
      m.sources[1] = { ...m.rights.record, for: m.sources[1].path };
    },
  ],
  ["escaping path", "reference", (m) => (m.sources[0].path = "../outside.blend")],
  ["URI", "reference", (m) => (m.rights.record.path = "https://example.org/path")],
  ["bad source hash", "hash", (m) => (m.sources[0].sha256 = "f".repeat(64))],
  ["bad runtime hash", "hash", (m) => (m.runtime.sha256 = "f".repeat(64))],
  ["mismatched bytes", "bytes", (m) => m.runtime.bytes--],
  ["wrong runtime path", "reference", (m) => (m.runtime.path = m.sources[0].path)],
  ["unrecorded transfer", "transfer", (m) => delete m.transfer],
  ["unmeasured zero", "transfer", (m) => (m.transfer.bytes = 0)],
  ["wrong transfer count", "transfer", (m) => m.transfer.bytes++],
  ["transfer over budget", "transfer", (m) => (m.transfer.bytes = 350001)],
])
  test("manifest rejects " + name, (t) => {
    const r = files(t).check(edit);
    assert.equal(r.ok, false);
    assert.ok(
      r.findings.some((f) => f.code === code),
      JSON.stringify(r.findings),
    );
  });
test("a diagnostic file can exercise the CLI but cannot become a production hero", (t) => {
  const f = files(t);
  f.check();
  const normal = cli("--glb", f.asset, "--review", join(repo, livePath));
  assert.equal(normal.glbInspection.ok, true);
    assert.deepEqual(normal.findings, inventoryReport().findings);
    assert.equal(normal.ok, normal.findings.length === 0);
  assert.equal(normal.glbInspection.measurements.purpose, "test-only");
  assert.equal(normal.productionCertified, false);
  assert.ok(["passed", "unavailable"].includes(normal.glbInspection.standards.status));
  const strict = cli("--production", "--glb", f.asset, "--manifest", f.path);
  assert.equal(strict.ok, false);
  assert.ok(strict.findings.some((f) => f.code === "specimen"));
  assert.ok(strict.findings.some((f) => f.code === "approval"));
});
for (const rootJoint of [false, true]) {
  const form = rootJoint ? "unweighted joint" : "ancestor";
  test("the earlier diagnostic generator blocks production with root as " + form, (t) => {
    const glb = fixture({
      rootJoint,
      edit: ({ json }) => {
        json.asset.generator = "Starstep importer test only";
        delete json.asset.extras;
      },
    });
    const f = files(t, glb);
    f.check();
    const normal = cli("--glb", f.asset, "--review", join(repo, livePath));
    assert.equal(normal.glbInspection.ok, true);
    assert.deepEqual(normal.findings, inventoryReport().findings);
    assert.equal(normal.ok, normal.findings.length === 0);
    const strict = cli("--production", "--glb", f.asset, "--manifest", f.path);
    assert.equal(strict.ok, false);
    assert.ok(strict.findings.some((f) => f.code === "specimen"), JSON.stringify(strict.findings));
    assert.equal(normal.glbInspection.measurements.purpose, "test-only");
  });
}
test("a production receipt must match the named live hero disposition", (t) => {
  const { check } = files(t);
  const a = {
    status: "approved",
    disposition: "author",
    by: "Test fixture only",
    at: "2026-12-12",
  };
  assert.equal(check(undefined, a).ok, true);
  for (const change of [
    { status: "pending_review" },
    { by: "Other" },
    { at: "2026-12-10" },
    { disposition: "procedural" },
  ]) {
    const r = check(undefined, { ...a, ...change });
    assert.ok(!r.ok && r.findings.some((f) => f.code === "approval"), JSON.stringify(change));
  }
});
test("invalid JSON and unreadable GLB targets produce structured failure", (t) => {
  const f = files(t);
  const r = cli("--manifest", f.asset, "--glb", f.root);
  assert.equal(r.ok, false);
  assert.ok(r.findings.some((f) => f.code === "manifest"));
  assert.equal(r.glbInspection.status, "unreadable");
});

test("the original CLI also makes the Stage 7 decision queue visible", () => {
  const r = cli("--review", join(repo, livePath));
  assert.equal(r.stage7.summary.pending + r.stage7.summary.approved, 57);
  assert.equal(r.stage7.summary.artGroups, 22);
  assert.ok(r.stage7.summary.approvedHolds <= r.stage7.summary.approved);
});
test("an explicitly requested missing successor register fails", () => {
  const r = cli("--review", join(tmpdir(), "missing-stage-7-review.json"));
  assert.equal(r.ok, false);
  assert.ok(r.findings.some((f) => f.code === "reference"));
});

test("CLI verifies archives and live inventory with no hero delivery", t => {
  const root = emptyHeroRoot(t);
  const inventory = inventoryReport({ root });
  const result = spawnSync(process.execPath, [script, "--root", root, "--review", join(root, livePath)], { encoding: "utf8" });
  assert.equal(result.status, inventory.ok ? 0 : 1, result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.ok, inventory.ok);
  assert.equal(parsed.inventory.sharedCount, 57);
  assert.equal(parsed.inventory.deferredM3Count, 6);
  assert.equal(parsed.stage7.ok, inventory.ok);
  assert.deepEqual(parsed.findings, inventory.findings);
  assert.equal(parsed.glbInspection.status, "not_authored_yet");
});
