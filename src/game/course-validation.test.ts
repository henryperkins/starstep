import assert from "node:assert/strict";
import { test } from "node:test";
import { LEVELS, plat } from "@/game/levels";
import { validateCatalog, validateBlueprint, validateBlueprintOverlays } from "@/game/course-validation";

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

function blueprintFor(course: "keep" | "meadow") {
  const prefix = course === "keep" ? "K" : "M";
  const solids = LEVELS[course].solids.map((s, i) => ({
    id: prefix + i, status: "existing", sourceSolidIndex: i as number | null, candidateSolidIndex: i,
    x: (s.min[0] + s.max[0]) / 2, top: s.max[1], z: (s.min[2] + s.max[2]) / 2,
    sx: s.max[0] - s.min[0], sy: s.max[1] - s.min[1], sz: s.max[2] - s.min[2], mat: s.mat, min: [...s.min], max: [...s.max],
  }));
  return { schema: "starstep-preproduction-blueprint/v0.3", status: "proposal_not_runtime", solids };
}

test("v0.3 blueprint requires unchanged baseline and rejects new positive-volume intersections", () => {
  const value = blueprintFor("keep");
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

test("combined v0.3 overlays validate keep and meadow together without mutating LEVELS and reject duplicate courses", () => {
  const keepBp = blueprintFor("keep");
  const kp = plat(14, 0.75, 17, 3, 3, 0.75, "stone");
  keepBp.solids.push({ id: "KP01", status: "proposed", sourceSolidIndex: null, candidateSolidIndex: keepBp.solids.length, x: 14, top: 0.75, z: 17, sx: 3, sy: 0.75, sz: 3, mat: kp.mat, min: [...kp.min], max: [...kp.max] });
  const meadowBp = blueprintFor("meadow");
  const mp = plat(14.75, 0, 12.5, 5.5, 17, 4, "grass");
  meadowBp.solids.push({ id: "MP00", status: "proposed", sourceSolidIndex: null, candidateSolidIndex: meadowBp.solids.length, x: 14.75, top: 0, z: 12.5, sx: 5.5, sy: 4, sz: 17, mat: mp.mat, min: [...mp.min], max: [...mp.max] });

  const combined = validateBlueprintOverlays([
    { course: "keep", value: keepBp },
    { course: "meadow", value: meadowBp },
  ]);
  assert.equal(combined.ok, true, JSON.stringify(combined.findings));
  assert.equal(combined.overlays.length, 2);
  assert.equal(combined.overlays[0].course, "keep");
  assert.equal(combined.overlays[0].added, 1);
  assert.equal(combined.overlays[1].course, "meadow");
  assert.equal(combined.overlays[1].added, 1);
  assert.equal(combined.solidsByCourse.keep?.length, 9);
  assert.equal(combined.solidsByCourse.meadow?.length, 16);
  assert.equal(LEVELS.keep.solids.length, 8);
  assert.equal(LEVELS.meadow.solids.length, 15);
  assert.throws(
    () => validateBlueprintOverlays([{ course: "keep", value: keepBp }, { course: "keep", value: keepBp }]),
    /duplicate overlay course/,
  );
  assert.throws(() => validateBlueprintOverlays([]), /at least one overlay/);
});
