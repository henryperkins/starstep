import assert from "node:assert/strict";
import test from "node:test";
import { inventoryReport } from "./inventory.mjs";
import { crosswalk, buildRuntime } from "./runtime.mjs";
import { assetIndex, loadAsset } from "../../src/game/assets.ts";
import { artReviewPending } from "./catalog.mjs";

const skip = artReviewPending();
const current = inventoryReport({ gate: true });
const signed = current.geometryRevision;
const sha256 = "1".repeat(64);
const required = ["prop.meadow.hedge", "prop.meadow.shrub"];
const data = () => ({
  version: 1, geometry: signed,
  assets: required.map((id, i) => ({
    id, path: "public/assets/hedge.glb", sha256, bytes: 3,
    binding: i ? required[0] : "hedge", dependencies: i ? [required[0]] : [],
  })),
});

test("order crosswalk keeps five approved gap bindings and excludes held and removed rows", { skip }, () => {
  const orders = crosswalk(current);
  assert.deepEqual(orders.counts, { author: 20, shared_binding: 16, procedural: 14 });
  assert.equal(orders.gaps.length, 5);
  assert.deepEqual(orders.active.find(r => r.id === required[1]).targets, [required[0]]);
  assert.equal(orders.active.some(r => r.id === "prop.keep.window"), false);
  assert.throws(() => crosswalk({ ...current, ok: false }));
  const missing = structuredClone(current);
  missing.entries[0].evidence.validation_status = "pending";
  assert.throws(() => buildRuntime(missing), /outstanding/);
});

test("only measured runtime fields reach the lookup, never source material or rights records", { skip }, () => {
  const sample = data();
  // Synthetic, already gated inventory. The real CLI always opens the repository itself.
  const report = { ...current, gaps: [], entries: sample.assets.map((item, i) => ({
    id: item.id, targets: item.dependencies, assignee: "fixture",
    approval: { disposition: i ? "shared_binding" : "author", status: "approved" },
    evidence: { validation_status: "passed", runtime_path: item.path,
      runtime_sha256: item.sha256, raw_bytes: item.bytes, actual_binding: item.binding,
      rights_record: { path: "private" } },
  })) };
  const manifest = buildRuntime(report);
  assert.deepEqual(manifest, sample);
  const lookup = assetIndex(manifest, signed, required);
  assert.equal(lookup(required[1]).binding, required[0]);
  assert.equal(lookup(required[0]).url, "/assets/hedge.glb");
  assert.throws(() => lookup("prop.keep.window"));
  sample.assets[0].path = "src/game/art/terrain.ts";
  sample.assets[1].path = "src/game/art/terrain.ts";
  assert.equal(assetIndex(sample, signed, required)(required[0]).url, null);
  for (const path of ["src/game/art/assets/basin.glb", "src/game/art/assets/stonework.webp",
    "src/game/audio/skykeep.mp3"]) {
    sample.assets.forEach(asset => { asset.path = path; });
    assert.equal(assetIndex(sample, signed, required)(required[0]).url, null);
  }
});

test("reject stale, missing, duplicate, unapproved, unsupported or inconsistent assets", () => {
  for (const mutate of [
    x => x.version++, x => x.geometry = "bad", x => x.assets.pop(),
    x => x.assets[0].id = "extra", x => x.assets[1].id = required[0],
    x => x.assets[0].path = "public/../private.glb", x => x.assets[0].path = "public/assets/model.exe",
    x => x.assets[0].sha256 = "stale", x => x.assets[0].sha256 = "f".repeat(64),
    x => x.assets[1].bytes++, x => x.assets[1].bytes = 0, x => x.assets[1].binding = "fallback",
    x => x.assets[1].dependencies = ["missing"], x => x.assets[0].dependencies = [required[1]],
  ]) {
    const broken = data();
    mutate(broken);
    assert.throws(() => assetIndex(broken, signed, required), String(mutate));
  }
});

test("runtime failures stay visible and only explicit fallback is playable", async () => {
  const lookup = assetIndex(data(), signed, required);
  const good = async () => ({ value: "tree", sha256 });
  assert.deepEqual(await loadAsset(lookup, required[0], good), { status: "ready", value: "tree" });
  const bad = async () => ({ value: "tree", sha256: "0".repeat(64) });
  await assert.rejects(loadAsset(lookup, required[1], bad), /digest/);
  await assert.rejects(loadAsset(lookup, "unknown", good, () => "box"), /unknown/);
  const result = await loadAsset(lookup, required[1], bad, () => "box");
  assert.equal(result.status, "fallback");
  assert.equal(result.value, "box");
  assert.match(result.error.message, /digest/);
});
