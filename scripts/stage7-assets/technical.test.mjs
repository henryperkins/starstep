import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { technicalImport } from "../asset-contract-check.mjs";
import { checkedProduction, checkedTechnical } from "./hero-profile.mjs";
import { checkManifest } from "./manifest.mjs";

test("technical Pip loads without a proposal, artwork register, owner signature or prior cold run", async t => {
  const repo = resolve(import.meta.dirname, "../..");
  const root = mkdtempSync(join(tmpdir(), "starstep-technical-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const manifest = "qa/pip-import.json";
  const receipt = JSON.parse(readFileSync(join(repo, manifest)));
  delete receipt.approval;
  delete receipt.geometryRevision;
  delete receipt.transfer;
  const binding = "src/game/art/production-hero.ts";
  for (const file of [manifest, binding, "docs/preproduction/pip-v0.3/data",
    receipt.runtime.path, receipt.rights.record.path, ...receipt.sources.map(r => r.path)]) {
    cpSync(join(repo, file), join(root, file), { recursive: true });
  }
  const manifestPath = join(root, manifest);
  const actor = join(root, receipt.runtime.path);
  const write = () => writeFileSync(manifestPath, JSON.stringify(receipt));
  write();
  const report = await technicalImport(root);
  assert.equal(checkedTechnical(report).sha256, receipt.runtime.sha256);
  assert.equal(report.stage7, undefined);
  assert.throws(() => checkedProduction(report));
  assert.equal((await technicalImport(root)).reused, true);

  const strict = checkManifest({ root, manifestPath, glbPath: actor,
    pipAsset: JSON.parse(readFileSync(join(root, "docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json"))) });
  assert.ok(!strict.ok && strict.findings.some(f => f.code === "approval"));
  receipt.rights.status = "unknown";
  write();
  assert.ok((await technicalImport(root)).findings.some(f => f.code === "rights"));
  receipt.rights.status = "cleared";
  write();
  const source = join(root, receipt.sources[0].path);
  const good = readFileSync(source);
  writeFileSync(source, "wrong source");
  assert.ok((await technicalImport(root)).findings.some(f => f.code === "hash"));
  writeFileSync(source, good);
  const code = readFileSync(join(root, binding), "utf8");
  writeFileSync(join(root, binding), code.replace(receipt.runtime.sha256, "0".repeat(64)));
  assert.ok((await technicalImport(root)).findings.some(f => f.code === "identity"));
  writeFileSync(join(root, binding), code);
  const corrupt = readFileSync(actor);
  corrupt[0] ^= 1;
  writeFileSync(actor, corrupt);
  const invalid = await technicalImport(root);
  assert.ok(!invalid.ok && !invalid.glbInspection.ok);
  assert.throws(() => checkedTechnical(invalid));
  rmSync(actor);
  assert.ok((await technicalImport(root)).findings.some(f => f.code === "required"));
});
