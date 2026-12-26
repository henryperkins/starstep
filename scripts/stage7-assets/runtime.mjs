// Preparation is a report. Explicit generation requires a complete verified register.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { assetIndex } from "../../src/game/assets.ts";
import { isHold } from "./decisions.mjs";
import { filled } from "./manifest.mjs";

export function crosswalk(report) {
  assert.ok(report.ok && report.mode === "owner_decisions", "Run the inventory gate first");
  const counts = { author: 0, shared_binding: 0, procedural: 0 };
  const active = report.entries.filter(row => !isHold(row.approval.disposition));
  for (const row of active) {
    assert.ok(row.approval.status === "approved" && Object.hasOwn(counts, row.approval.disposition), row.id);
    counts[row.approval.disposition]++;
  }
  const gaps = report.gaps.map(({ handle, targets, component, proof }) => ({ handle, targets, component, proof }));
  const outstanding = active.filter(row => !filled(row.assignee) || row.evidence.validation_status !== "passed")
    .map(row => row.id);
  return { geometry: report.geometryRevision, counts, gaps, active, outstanding };
}

export function buildRuntime(report) {
  const { geometry, active, outstanding } = crosswalk(report);
  assert.ok(active.length && !outstanding.length, "Assignments or delivery evidence outstanding: " + outstanding.join(", "));
  const assets = active.map(({ id, targets, evidence: e }) => ({
    id, path: e.runtime_path, sha256: e.runtime_sha256, bytes: e.raw_bytes,
    binding: e.actual_binding, dependencies: targets,
  }));
  const manifest = { version: 1, geometry, assets };
  assetIndex(manifest, geometry, active.map(r => r.id), Object.keys(report.external));
  return manifest;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [intent, flag, dest, ...extra] = process.argv.slice(2);
  assert.equal(intent, "--release", "Approved manifest generation is release-only. Use npm run asset:check for technical validation.");
  assert.ok(!flag || (["--out", "--check"].includes(flag) && dest && !extra.length),
    "usage: runtime.mjs --release [--out|--check assets/manifest.json]");
  const { inventoryReport } = await import("./inventory.mjs");
  const report = inventoryReport({ gate: true });
  if (flag === "--check") {
    const expected = buildRuntime(report);
    assert.deepEqual(JSON.parse(readFileSync(dest, "utf8")), expected, "Stale runtime manifest");
  } else if (flag === "--out") {
    writeFileSync(dest, JSON.stringify(buildRuntime(report), null, 2) + "\n", { flag: "wx" });
  } else {
    console.log(JSON.stringify(crosswalk(report), null, 2));
  }
}
