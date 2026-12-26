import { sharedStage } from "./art-sources.mjs";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { validateAssetContracts } from "../asset-contract-check.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

function copyPreprodFixture() {
  const dir = mkdtempSync(join(tmpdir(), "starstep-asset-contract-"));
  const index = "docs/preproduction/index.json";
  const { packages } = JSON.parse(readFileSync(join(REPO_ROOT, index)));
  for (const file of [index, ...packages.map(pkg => pkg.unpackedDir)])
    cpSync(join(REPO_ROOT, file), join(dir, file), { recursive: true });
  return dir;
}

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
  const rootDir = copyPreprodFixture();
  t.after(() => rmSync(rootDir, { recursive: true, force: true }));
  const report = validateAssetContracts({ rootDir, checkArchiveZips: false });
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
