import assert from "node:assert/strict";
import { test } from "node:test";
import { castleSupport } from "@/game/content/castle";
import { integratedContext } from "@/game/levels";
import { LEVELS, plat, type Level, type Solid } from "@/game/levels";
import { buildIntegratedContext } from "@/game/content/integrated";
import type { CampaignContext } from "@/game/progression";
import { validateCatalog, validateBlueprint, validateBlueprintOverlays } from "@/game/course-validation";

test("current catalog passes static spawn, IDs, red and count graph checks", () => {
  const report = validateCatalog();
  assert.equal(report.ok, true, JSON.stringify(report.findings));
  assert.equal(report.totalCrests, 16);
  assert.equal(report.reachable.length, 5);
});

test("static catalog detects duplicate global crest IDs and impossible threshold", () => {
  const catalog = structuredClone(LEVELS);
  catalog.meadow.stars[0].id = catalog.keep.stars[0].id;
  catalog.keep.doors[0].need = 999;
  const report = validateCatalog({ ...integratedContext, levels: catalog });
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
  assert.equal(valid.added, 9 + 73);
  assert.equal(LEVELS.keep.solids.length, 90, "validator mutated runtime catalog");
  const changed = structuredClone(value);
  changed.solids[0].mat = "wood";
  assert.throws(() => validateBlueprint("keep", changed), /existing collision solid changed/);
  changed.solids[8].mat = "grass";
  changed.solids[0].mat = value.solids[0].mat;
  assert.throws(() => validateBlueprint("keep", changed), /existing collision solid changed/);
  const duplicate = structuredClone(value);
  duplicate.solids.push({ ...duplicate.solids.at(-1)!, id: "KC-new", candidateSolidIndex: duplicate.solids.length });
  const rejected = validateBlueprint("keep", duplicate);
  assert.equal(rejected.ok, false);
  assert.deepEqual(rejected.findings, [`KC-new intersects candidate solid ${castleSupport("roof-door")}`]);
});

test("static drawings retain the authored ferry and reject obstructions even at the extremes", () => {
  const drawing = blueprintFor("keep");
  const deck = castleSupport(86);
  const report = validateBlueprint("keep", drawing);
  assert.deepEqual(report.solids[deck].move, { axis: "x", amp: 3.2, period: 9 });
  assert.deepEqual(report.solids[castleSupport(73)].climb, ["+z"]);
  for (const x of [13.86, 22.94]) {
    const probe = plat(x, 7, -14, 0.1, 0.1, 0.1, "wood");
    const extra = structuredClone(drawing);
    extra.solids.push({
      id: "obstacle", x, z: -14, sx: 0.1, sy: 0.1, sz: 0.1, top: 7, mat: "wood",
      candidateSolidIndex: extra.solids.length, sourceSolidIndex: null, status: "proposed", min: probe.min, max: probe.max,
    });
    const hit = validateBlueprint("keep", extra);
    assert.deepEqual(hit.findings, [`obstacle intersects candidate solid ${deck}`]);
    assert.ok(hit.staticChecks.findings.some(f => f.message.includes("ferry sweep")));
  }
  const changed = buildIntegratedContext();
  changed.levels.keep!.solids[deck].move!.amp = 3.1;
  assert.throws(() => validateBlueprint("keep", drawing, changed), /moving-platform metadata/);
  const fake = structuredClone(drawing);
  Object.assign(fake.solids[deck], { move: { axis: "y", amp: 5, period: 1 } });
  assert.throws(() => validateBlueprint("keep", fake), /moving-platform metadata/);
});

test("a changed tower loses its authored joints even if the supplied context matches the change", () => {
  const value = blueprintFor("keep"), tower = castleSupport(56);
  value.solids[tower].mat = "wood";
  assert.throws(() => validateBlueprint("keep", value), /existing collision solid changed/);
  const context = buildIntegratedContext();
  context.levels.keep!.solids[tower].mat = "wood";
  const rejected = validateBlueprint("keep", value, context);
  assert.equal(rejected.ok, false);
  assert.deepEqual(rejected.findings, [51, 55].map(piece => `K${tower} intersects candidate solid ${castleSupport(piece)}`));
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
  assert.equal(combined.overlays[0].added, 9 + 73);
  assert.equal(combined.overlays[1].course, "meadow");
  assert.equal(combined.overlays[1].added, 6);
  assert.equal(combined.solidsByCourse.keep?.length, 90);
  assert.equal(combined.solidsByCourse.meadow?.length, 21);
  assert.equal(LEVELS.keep.solids.length, 90);
  assert.equal(LEVELS.meadow.solids.length, 21);
  assert.throws(
    () => validateBlueprintOverlays([{ course: "keep", value: keepBp }, { course: "keep", value: keepBp }]),
    /duplicate overlay course/,
  );
  assert.throws(() => validateBlueprintOverlays([]), /at least one overlay/);
});

const withKeep = (extra: Solid[], patch: Partial<Level> = {}): CampaignContext => ({
  ...integratedContext, moves: { ledgeGrab: true, climb: true },
  levels: { ...integratedContext.levels, keep: { ...LEVELS.keep, solids: [...LEVELS.keep.solids, ...extra], ...patch } },
});
const climbError = (context: CampaignContext, pattern: RegExp) =>
  validateCatalog(context).findings.some((f) => f.severity === "error" && pattern.test(f.message));

test("a climbable face must be named, static, thick, tall and never a wall that is kicked", () => {
  const wall = (patch: Partial<Solid> = {}): Solid => ({ ...plat(-21, 6.4, 3.8, 3, 2.4, 6.4, "wood"), climb: ["+z"], ...patch });
  assert.equal(climbError(withKeep([wall()]), /climb/), false);
  assert.ok(climbError(withKeep([wall({ climb: ["up"] as unknown as Solid["climb"] })]), /unknown climb face: up/));
  assert.ok(climbError(withKeep([wall({ climb: ["+z", "+z"] })]), /duplicate climb face: \+z/));
  assert.ok(climbError(withKeep([wall({ move: { axis: "x", amp: 1, period: 4 } })]), /climbable solid cannot move/));
  assert.ok(climbError(withKeep([{ ...plat(-21, 6.4, 3.8, 3, 0.6, 6.4, "wood"), climb: ["+z"] }]), /climb face \+z is thinner than 0\.7/));
  assert.ok(climbError(withKeep([{ ...plat(-21, 2.3, 3.8, 3, 2.4, 2.3, "wood"), climb: ["+z"] }]), /climb face \+z is exposed for less than 2\.4/));
  // A terrace against the face hides its lower 4.2. A slab that starts above the top hides nothing.
  assert.ok(climbError(withKeep([wall(), plat(-21, 4.2, 6.1, 3, 2.2, 4.2, "stone")]), /exposed for less than 2\.4/));
  assert.equal(climbError(withKeep([wall(), plat(-21, 8, 6.1, 3, 2.2, 1, "stone")]), /climb/), false);
  const practice = LEVELS.keep.solids.map((s, i) => i === 13 ? { ...s, climb: ["+x" as const] } : s);
  assert.ok(climbError(withKeep([], { solids: practice }), /practice wall/));
  const ember = buildIntegratedContext();
  ember.levels.ember!.solids[17].climb = ["+x"];
  assert.ok(climbError(ember, /kicked by an attempt rule/));
});

test("climb faces accept exact minimum dimensions at decimal coordinates", () => {
  const floor = plat(-31, 0.248, 4.5, 3, 1.4, 0.248, "stone");
  const wall: Solid = {
    min: [-32.5, 0.248, 3.1], max: [-29.5, 0.248 + 2.4, 3.8], mat: "wood", climb: ["+z"],
  };
  assert.equal(climbError(withKeep([wall, floor]), /thinner than|exposed for less than/), false);
  const thin: Solid = { ...wall, max: [wall.max[0], wall.max[1], wall.max[2] - 0.001] };
  assert.ok(climbError(withKeep([thin, floor]), /thinner than/));
  const short: Solid = { ...wall, max: [wall.max[0], wall.max[1] - 0.001, wall.max[2]] };
  assert.ok(climbError(withKeep([short, floor]), /exposed for less than/));
});

test("a marked face cannot share a long-jump launch support", () => {
  const context = buildIntegratedContext();
  const launch = /climb face on a long-jump launch/;
  context.levels.ember!.solids[16].climb = ["+z"]; // The hearth launches an ordinary jump.
  assert.equal(climbError(context, launch), false);
  context.levels.clouds!.solids[9].climb = ["-z"]; // Ring mastery runway.
  assert.ok(climbError(context, launch));
  const practice = buildIntegratedContext();
  const keep = practice.levels.keep!;
  keep.solids[keep.longJump!.fromSupport].climb = ["+z"];
  assert.ok(climbError(practice, launch));
});

test("side-by-side climb faces on one plane must be a single solid", () => {
  const panel = (x: number, z: number): Solid => ({ ...plat(x, 6, z, 3, 3, 6, "wood"), climb: ["+z"] });
  const left = panel(-22, 4), right = panel(-19, 4);
  const seam = /climb faces meet at a seam/;
  assert.ok(climbError(withKeep([left, right]), seam));
  assert.equal(climbError(withKeep([left, panel(-19, 4.1)]), seam), false);
  assert.equal(climbError(withKeep([left, panel(-18.9, 4)]), seam), false);
  assert.equal(climbError(withKeep([left, { ...right, climb: undefined }]), seam), false);
  assert.equal(climbError(withKeep([left, { ...right, climb: ["-z"] }]), seam), false);
  const upper: Solid = { ...plat(-19, 12, 4, 3, 3, 6, "wood"), climb: ["+z"] };
  assert.equal(climbError(withKeep([left, upper]), seam), false);
  const west: Solid = { ...panel(-21, 7), climb: ["-x"] };
  assert.ok(climbError(withKeep([west, { ...panel(-21, 4), climb: ["-x"] }]), seam));
});
