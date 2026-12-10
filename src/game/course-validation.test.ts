import assert from "node:assert/strict";
import { test } from "node:test";
import { LEVELS, plat } from "@/game/levels";
import { validateCatalog, validateBlueprint } from "@/game/course-validation";

test("current catalog passes static spawn, IDs, red and count graph checks", () => {
  const report = validateCatalog();
  assert.equal(report.ok, true, JSON.stringify(report.findings));
  assert.equal(report.totalCrests, 8);
  assert.equal(report.reachable.length, 4);
});

test("static catalog detects duplicate global crest IDs and impossible threshold", () => {
  const catalog = structuredClone(LEVELS);
  catalog.meadow.stars[0].id = catalog.keep.stars[0].id;
  catalog.keep.doors[0].need = 999;
  const report = validateCatalog(catalog);
  assert.equal(report.ok, false);
  assert.ok(report.findings.some((f) => f.message.includes("duplicate global crest")));
  assert.ok(report.findings.some((f) => f.message.includes("invalid gate threshold")));
});

function blueprint() {
  const solids = LEVELS.keep.solids.map((s, i) => ({
    id: "K" + i, status: "existing", sourceSolidIndex: i as number | null, candidateSolidIndex: i,
    x: (s.min[0] + s.max[0]) / 2, top: s.max[1], z: (s.min[2] + s.max[2]) / 2,
    sx: s.max[0] - s.min[0], sy: s.max[1] - s.min[1], sz: s.max[2] - s.min[2], mat: s.mat, min: [...s.min], max: [...s.max],
  }));
  return { schema: "starstep-preproduction-blueprint/v0.3", status: "proposal_not_runtime", solids };
}

test("v0.3 blueprint requires unchanged baseline and rejects new positive-volume intersections", () => {
  const value = blueprint();
  const s = plat(14, .75, 17, 3, 3, .75, "stone");
  value.solids.push({ id: "KP01", status: "proposed", sourceSolidIndex: null, candidateSolidIndex: value.solids.length, x: 14, top: .75, z: 17, sx: 3, sy: .75, sz: 3, mat: s.mat, min: [...s.min], max: [...s.max] });
  const valid = validateBlueprint("keep", value);
  assert.equal(valid.ok, true, JSON.stringify(valid.findings));
  assert.equal(valid.added, 1);
  assert.equal(LEVELS.keep.solids.length, 8, "validator mutated runtime catalog");
  const changed = structuredClone(value);
  changed.solids[0].mat = "wood";
  assert.throws(() => validateBlueprint("keep", changed), /existing collision solid changed/);
  const duplicate = structuredClone(value);
  duplicate.solids.push({ ...duplicate.solids.at(-1)!, id: "KP02", candidateSolidIndex: duplicate.solids.length });
  assert.equal(validateBlueprint("keep", duplicate).ok, false);
});
