import assert from "node:assert/strict";
import { test } from "node:test";
import { m2Context } from "@/game/content/m2-context";
import { LEVELS } from "@/game/levels";
import { validateCatalog, validateBlueprint, validateBlueprintOverlays } from "@/game/course-validation";

test("current catalog passes static spawn, IDs, red and count graph checks", () => {
  const report = validateCatalog();
  assert.equal(report.ok, true, JSON.stringify(report.findings));
  assert.equal(report.totalCrests, 11);
  assert.equal(report.reachable.length, 4);
});

test("static catalog detects duplicate global crest IDs and impossible threshold", () => {
  const catalog = structuredClone(LEVELS);
  catalog.meadow.stars[0].id = catalog.keep.stars[0].id;
  catalog.keep.doors[0].need = 999;
  const report = validateCatalog({ ...m2Context, levels: catalog });
  assert.equal(report.ok, false);
  assert.ok(report.findings.some((f) => f.message.includes("duplicate global crest")));
  assert.ok(report.findings.some((f) => f.message.includes("invalid gate threshold")));
});

function blueprintFor(course: "keep" | "meadow") {
  const prefix = course === "keep" ? "K" : "M";
  const pinned = course === "keep" ? 8 : 15;
  const solids = LEVELS[course].solids.map((s, i) => ({
    id: prefix + i, status: i < pinned ? "existing" : "proposed", sourceSolidIndex: i < pinned ? i : null, candidateSolidIndex: i,
    x: (s.min[0] + s.max[0]) / 2, top: s.max[1], z: (s.min[2] + s.max[2]) / 2,
    sx: s.max[0] - s.min[0], sy: s.max[1] - s.min[1], sz: s.max[2] - s.min[2], mat: s.mat, min: [...s.min], max: [...s.max],
  }));
  return { schema: "starstep-preproduction-blueprint/v0.3", status: "proposal_not_runtime", solids };
}

test("v0.3 blueprint requires unchanged baseline and rejects new positive-volume intersections", () => {
  const value = blueprintFor("keep");
  const valid = validateBlueprint("keep", value);
  assert.equal(valid.ok, true, JSON.stringify(valid.findings));
  assert.equal(valid.added, 7);
  assert.equal(LEVELS.keep.solids.length, 15, "validator mutated runtime catalog");
  const changed = structuredClone(value);
  changed.solids[0].mat = "wood";
  assert.throws(() => validateBlueprint("keep", changed), /existing collision solid changed/);
  changed.solids[8].mat = "grass";
  changed.solids[0].mat = value.solids[0].mat;
  assert.throws(() => validateBlueprint("keep", changed), /existing collision solid changed/);
  const duplicate = structuredClone(value);
  duplicate.solids.push({ ...duplicate.solids.at(-1)!, id: "KC-new", candidateSolidIndex: duplicate.solids.length });
  assert.equal(validateBlueprint("keep", duplicate).ok, false);
});

test("combined v0.3 overlays validate keep and meadow together without mutating LEVELS and reject duplicate courses", () => {
  const keepBp = blueprintFor("keep");
  const meadowBp = blueprintFor("meadow");

  const combined = validateBlueprintOverlays([
    { course: "keep", value: keepBp },
    { course: "meadow", value: meadowBp },
  ]);
  assert.equal(combined.ok, true, JSON.stringify(combined.findings));
  assert.equal(combined.overlays.length, 2);
  assert.equal(combined.overlays[0].course, "keep");
  assert.equal(combined.overlays[0].added, 7);
  assert.equal(combined.overlays[1].course, "meadow");
  assert.equal(combined.overlays[1].added, 6);
  assert.equal(combined.solidsByCourse.keep?.length, 15);
  assert.equal(combined.solidsByCourse.meadow?.length, 21);
  assert.equal(LEVELS.keep.solids.length, 15);
  assert.equal(LEVELS.meadow.solids.length, 21);
  assert.throws(
    () => validateBlueprintOverlays([{ course: "keep", value: keepBp }, { course: "keep", value: keepBp }]),
    /duplicate overlay course/,
  );
  assert.throws(() => validateBlueprintOverlays([]), /at least one overlay/);
});
