import { sharedStage } from "./stage7-assets/art-sources.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { inspectGlbContract, parseCsv, validateAssetContracts } from "./asset-contract-check.mjs";
import { inventoryReport } from "./stage7-assets/inventory.mjs";
import { emptyHeroRoot } from "./stage7-assets/fixtures.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(REPO_ROOT, "scripts/asset-contract-check.mjs");

function copyPreprodFixture() {
  const dir = mkdtempSync(join(tmpdir(), "starstep-asset-contract-"));
  cpSync(join(REPO_ROOT, "docs/preproduction"), join(dir, "docs/preproduction"), {
    recursive: true,
    filter: (src) => !src.endsWith(".zip"),
  });
  return dir;
}

function makeMinimalGlb(gltfJson, paddingBytes = 0) {
  const jsonText = JSON.stringify(gltfJson);
  const rawJson = Buffer.from(jsonText, "utf8");
  const jsonPad = (4 - (rawJson.length % 4)) % 4;
  const jsonChunk = Buffer.concat([rawJson, Buffer.alloc(jsonPad, 0x20)]);

  const binPad = (4 - (paddingBytes % 4)) % 4;
  const binLen = paddingBytes + binPad;
  const hasBin = binLen > 0;
  const totalLen = 12 + 8 + jsonChunk.length + (hasBin ? 8 + binLen : 0);

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // "glTF"
  header.writeUInt32LE(2, 4); // version 2
  header.writeUInt32LE(totalLen, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // "JSON"

  if (!hasBin) return Buffer.concat([header, jsonHeader, jsonChunk]);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binLen, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // "BIN\0"
  return Buffer.concat([header, jsonHeader, jsonChunk, binHeader, Buffer.alloc(binLen)]);
}

function makeNamesOnlyGlb(overrides = {}) {
  const pipAsset = JSON.parse(
    readFileSync(join(REPO_ROOT, "docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json"), "utf8"),
  );
  const pipRig = JSON.parse(
    readFileSync(join(REPO_ROOT, "docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json"), "utf8"),
  );
  const jointNames = overrides.jointNames ?? pipRig.joints.map((j) => j.name);
  const clipNames = overrides.clipNames ?? pipAsset.required_clips;
  const triangleCount = overrides.triangleCount ?? 8000;
  const materialCount = overrides.materialCount ?? 2;
  const paddingBytes = overrides.paddingBytes ?? 0;

  const nodes = jointNames.map((name) => ({ name }));
  const gltf = {
    asset: { version: "2.0" },
    nodes,
    skins: [{ joints: nodes.map((_, i) => i) }],
    materials: Array.from({ length: materialCount }, (_, i) => ({ name: "mat_" + i })),
    accessors: [{ count: triangleCount * 3, componentType: 5123, type: "SCALAR" }],
    meshes: [{ name: "pip_mesh", primitives: [{ attributes: { POSITION: 0 }, indices: 0, material: 0, mode: 4 }] }],
    animations: clipNames.map((name) => ({ name, channels: [], samplers: [] })),
  };
  return makeMinimalGlb(gltf, paddingBytes);
}

test("parseCsv handles quoted fields containing commas and escaped quotes", () => {
  const rows = parseCsv('id,note\r\na,"one, two"\r\nb,"say ""hi"""\n');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { id: "a", note: "one, two" });
  assert.deepEqual(rows[1], { id: "b", note: 'say "hi"' });
});

test("repository packages agree on 57 shared + 6 deferred M3 IDs, budgets, rig and clips", () => {
  const report = validateAssetContracts({ rootDir: REPO_ROOT });
  assert.equal(report.ok, true, JSON.stringify(report.findings, null, 2));
  assert.equal(report.inventory.totalRows, 63);
  assert.equal(report.inventory.sharedCount, 57);
  assert.equal(report.inventory.deferredM3Count, 6);
  assert.equal(report.inventory.includesHeroPip, true);
  assert.equal(report.budgets.initialTotalKb, 3000);
  assert.equal(report.budgets.meadowUncachedTotalKb, 4000);
  assert.equal(report.budgets.heroBudgetKb, 350);
  assert.equal(report.pipAgreement.jointCount, 27);
  assert.equal(report.pipAgreement.clipCount, 18);
  assert.equal(report.crossArchiveSync.assetOrderCopyMatches, true);
  assert.equal(report.crossArchiveSync.transferBudgetsCopyMatches, true);
  assert.deepEqual(report.findings, []);
});

test("preparation accepts the absence of an undelivered hero", t => {
  const report = validateAssetContracts({ rootDir: emptyHeroRoot(t) });
  assert.equal(report.ok, true, JSON.stringify(report.findings));
  assert.equal(report.glbInspection.status, "not_authored_yet");
});

test("rejects duplicate ID, invalid budget group, and shared/Pip budget disagreement", () => {
  const dir = copyPreprodFixture();
  try {
    const csvPath = join(dir, "docs/preproduction/visual-bible-v0.3/data/asset-order.csv");
    const csv = readFileSync(csvPath, "utf8");
    writeFileSync(
      csvPath,
      csv + "\nhero.pip,Character,shared,anchor,contract,unknown.group," + sharedStage + ",proposed_not_authored\n",
    );

    const budgetPath = join(dir, "docs/preproduction/visual-bible-v0.3/data/transfer-budgets.proposed.json");
    const budgets = JSON.parse(readFileSync(budgetPath, "utf8"));
    budgets.initial_kB.hero_model_and_atlas = 400;
    writeFileSync(budgetPath, JSON.stringify(budgets, null, 2));

    const report = validateAssetContracts({ rootDir: dir, checkArchiveZips: false });
    assert.equal(report.ok, false);
    assert.ok(report.findings.some((f) => f.message.includes("duplicate asset id")));
    assert.ok(report.findings.some((f) => f.message.includes("unknown budget_group")));
    assert.ok(report.findings.some((f) => f.message.includes("hero budget mismatch")));
    assert.ok(report.findings.some((f) => f.message.includes("exceeds initial ceiling")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects Pip animation clip mismatch and rig joint count / cycle errors", () => {
  const dir = copyPreprodFixture();
  try {
    const animPath = join(dir, "docs/preproduction/pip-v0.3/data/pip-animation-contract.csv");
    const lines = readFileSync(animPath, "utf8").trim().split(/\r?\n/);
    writeFileSync(animPath, lines.slice(0, -1).join("\n") + "\n");

    const rigPath = join(dir, "docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json");
    const rig = JSON.parse(readFileSync(rigPath, "utf8"));
    rig.joints[1].parent = "spine"; // pelvis -> spine -> pelvis cycle
    rig.joints.pop(); // 26 != 27
    writeFileSync(rigPath, JSON.stringify(rig, null, 2));

    const report = validateAssetContracts({ rootDir: dir, checkArchiveZips: false });
    assert.equal(report.ok, false);
    assert.ok(report.findings.some((f) => f.message.includes("celebrate_crest")));
    assert.ok(report.findings.some((f) => f.message.includes("joint count mismatch")));
    assert.ok(report.findings.some((f) => f.message.includes("cycle")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("inspectGlbContract rejects names without skin or keyframe data and still reports all declaration overages", () => {
  const pipAsset = JSON.parse(
    readFileSync(join(REPO_ROOT, "docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json"), "utf8"),
  );
  const pipRig = JSON.parse(
    readFileSync(join(REPO_ROOT, "docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json"), "utf8"),
  );

  const okResult = inspectGlbContract(makeNamesOnlyGlb(), { pipAsset, pipRig });
  assert.equal(okResult.ok, false, "An accessor count and 18 empty clips cannot demonstrate a working GLB");
  assert.equal(okResult.measurements.triangles, 8000);
  assert.equal(okResult.measurements.materials, 2);
  assert.equal(okResult.measurements.joints, 27);
  assert.equal(okResult.measurements.clips, 18);

  const badResult = inspectGlbContract(
    makeNamesOnlyGlb({
      triangleCount: 15000,
      materialCount: 4,
      paddingBytes: 360_000,
      clipNames: pipAsset.required_clips.slice(0, 17),
      jointNames: pipRig.joints.slice(0, 26).map((j) => j.name),
    }),
    { pipAsset, pipRig },
  );
  assert.equal(badResult.ok, false);
  assert.ok(badResult.findings.some((f) => f.message.includes("GLB size")));
  assert.ok(badResult.findings.some((f) => f.message.includes("triangle count")));
  assert.ok(badResult.findings.some((f) => f.message.includes("material slots")));
  assert.ok(badResult.findings.some((f) => f.message.includes("missing required joints")));
  assert.ok(badResult.findings.some((f) => f.message.includes("missing required clips")));
});

test("CLI verifies archives and live inventory with no hero delivery", t => {
  const root = emptyHeroRoot(t);
  const inventory = inventoryReport({ root });
  const result = spawnSync(process.execPath, [SCRIPT, "--root", root], { encoding: "utf8" });
  assert.equal(result.status, inventory.ok ? 0 : 1, result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.ok, inventory.ok);
  assert.equal(parsed.inventory.sharedCount, 57);
  assert.equal(parsed.inventory.deferredM3Count, 6);
  assert.equal(parsed.stage7.ok, inventory.ok);
  assert.deepEqual(parsed.findings, inventory.findings);
  assert.equal(parsed.glbInspection.status, "not_authored_yet");
});
