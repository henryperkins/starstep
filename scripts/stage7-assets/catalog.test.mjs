import test from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { livePath, loadInventoryInputs, pins, repo, verifyGame } from "./catalog.mjs";
import { inventoryReport } from "./inventory.mjs";

const path = "package-lock.json";
const reviewed = "da419e2c2a4c28d0f0e0d34d933d3565349bef4bb15e29c7a8c1a4fc2eb3f803";

test("the reviewed lock supports today's inventory but cannot attest the signed game", () => {
  const result = inventoryReport({ gate: true });
  assert.ok(result.ok, JSON.stringify(result.findings));
  const lock = result.provenance.find((p) => p.path === path);
  assert.equal(lock.source, "reviewed_successor");
  assert.equal(lock.expectedSha256, reviewed);
  assert.equal(lock.signedSha256, pins.gameFiles[path]);
  assert.equal(lock.lucide.version, "0.510.0");
  const mismatches = verifyGame(repo).filter((p) => !p.verified);
  assert.deepEqual(
    mismatches.map((p) => p.path),
    [path],
  );
  assert.equal(mismatches[0].expectedSha256, pins.gameFiles[path]);
});

test("the inventory tolerates checkout line endings but rejects unreviewed locks and Lucide drift", (t) => {
  const root = mkdtempSync(join(tmpdir(), "starstep-lock-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const opts = { root, reviewPath: join(repo, livePath), gate: true, checkArchives: false };
  for (const file of loadInventoryInputs({ checkArchives: false }).provenance) {
    if (file.path === path || file.availability !== "local") continue;
    const target = join(root, file.path);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(repo, file.path), target);
  }
  const inspect = (text) => {
    writeFileSync(join(root, path), text);
    return inventoryReport(opts);
  };
  const lf = readFileSync(join(repo, path), "utf8").replaceAll("\r\n", "\n");
  for (const text of [lf, lf.replaceAll("\n", "\r\n")]) {
    const result = inspect(text);
    assert.ok(result.ok, JSON.stringify(result.findings));
  }

  const rejected = (text) => {
    const { ok, findings } = inspect(text);
    assert.equal(ok, false);
    assert.ok(findings.some((f) => f.code === "drift" && f.location === path));
    assert.ok(findings.some((f) => f.code === "implementation" && f.location === "library.lucide"));
    return findings.some((f) => f.code === "binding" && f.location === "library.lucide");
  };
  assert.equal(rejected(lf + "\n"), false);
  for (const change of [{ version: "0.510.1" }, { integrity: "sha512-changed" }]) {
    const lock = JSON.parse(lf);
    Object.assign(lock.packages["node_modules/lucide-react"], change);
    assert.equal(rejected(JSON.stringify(lock, null, 2) + "\n"), true);
  }
});
