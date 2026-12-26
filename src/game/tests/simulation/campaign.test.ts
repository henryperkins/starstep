import assert from "node:assert/strict";
import { test } from "node:test";
import { Color, Fog, Group, PerspectiveCamera, ShaderMaterial } from "three";
import { daylight } from "@/game/art/daylight";
import { m3Campaign } from "@/game/content/campaign";
import { M3_FACADE } from "@/game/content/keep-m3";
import { integratedContext } from "@/game/levels";
import { validateBlueprint, validateBlueprintOverlays, validateCatalog } from "@/game/course-validation";
import { LEVELS, type CourseId, type Level } from "@/game/levels";
import { courseFixture, memoryCampaign, v2Record } from "@/game/test-fixture";
import { openingFocus } from "@/game/photo-camera";
import { PresentationClock, seedStream } from "@/game/presentation";
import {
  exploreCampaign, gateState, levelFor, validateCampaign,
  type CampaignContext, type CampaignDef, type Destination, type LegacyGate, type ObjectiveDef,
} from "@/game/progression";
import { originalScenery } from "@/game/scenery";
import { Sim } from "@/game/sim";

// Every declared course, including the bounded finale. This stops compiling if
// CourseId gains a member that the list omits.
const COURSES = ["keep", "meadow", "clouds", "ember", "crown"] as const satisfies readonly CourseId[];
type Unlisted = Exclude<CourseId, (typeof COURSES)[number]>;
const everyCourseListed: [Unlisted] extends [never] ? true : never = true;
void everyCourseListed;

const studyLevel = (id: CourseId): Level => LEVELS[id];

test("every declared course has a finite opening focus", () => {
  for (const id of COURSES) {
    const focus = openingFocus[id];
    assert.ok(Array.isArray(focus) && focus.length === 3 && focus.every(Number.isFinite), id);
  }
});

test("a presentation stream rejects a seed it would otherwise coerce to zero", () => {
  assert.throws(() => seedStream(Number.NaN), RangeError);
  assert.throws(() => seedStream(0.5), RangeError);
  assert.equal(seedStream(0)(), seedStream(0)());
});

test("every declared course enters a repeatable presentation stream of its own", () => {
  const clock = new PresentationClock();
  const draw = (id: CourseId) => {
    clock.enter(id);
    return [clock.random(), clock.random(), clock.random()];
  };
  const firsts = new Set<number>();
  for (const id of COURSES) {
    const stream = draw(id);
    assert.deepEqual(draw(id), stream, id);
    assert.ok(stream.every((value) => value >= 0 && value < 1), id);
    firsts.add(stream[0]);
  }
  assert.equal(firsts.size, COURSES.length, "each course needs its own stable seed");
});

test("every declared course has a finite daylight palette and haze", () => {
  for (const id of COURSES) {
    const top = new Color(), bottom = new Color();
    const sky = new ShaderMaterial({ uniforms: { top: { value: top }, bottom: { value: bottom } } });
    const fog = new Fog(0xffffff, 1, 2);
    const update = daylight(new Group(), studyLevel(id), sky, fog, "balanced");
    update({ ...originalScenery, palette: true, haze: true }, 0, true, new PerspectiveCamera(), []);
    for (const color of [top, bottom, fog.color]) {
      assert.ok([color.r, color.g, color.b].every((c) => Number.isFinite(c) && c >= 0 && c <= 1), id);
    }
    assert.ok(Number.isFinite(fog.near) && Number.isFinite(fog.far) && fog.near > 0 && fog.near < fog.far, id);
  }
});

const HUB = ["keep-roof", "keep-courtyard", "keep-lookout"];
// The fifteen M3 awards that precede the finale, in manifest order.
const PRE_FINALE = [
  ...HUB, "meadow-summit", "meadow-secret", "meadow-reds", "meadow-mastery",
  "clouds-far", "clouds-secret", "clouds-reds", "clouds-mastery",
  "ember-vault", "ember-secret", "ember-reds", "ember-mastery",
];
const gate = (campaign: CampaignDef, to: Destination, ids: readonly string[], legacy: readonly LegacyGate[] = []) =>
  gateState(campaign, to, new Set(ids), new Set(legacy));
const closed = (requiredCount: number, missingCount: number, missingIds: string[] = []) =>
  ({ open: false, requiredCount, missingCount, missingIds, legacy: false });
const open = (requiredCount: number, legacy = false) =>
  ({ open: true, requiredCount, missingCount: 0, missingIds: [], legacy });

test("the M3 definition is the 16-crest manifest, Crown last, on a facade of its own", () => {
  assert.equal(m3Campaign.id, "m3-16");
  assert.deepEqual(m3Campaign.order, ["keep", "meadow", "clouds", "ember", "crown"]);
  assert.deepEqual(m3Campaign.objectives, [
    { id: "keep-roof", name: "Over the Gate", course: "keep", kind: "hub" },
    { id: "keep-courtyard", name: "The Courtyard Trail", course: "keep", kind: "hub" },
    { id: "keep-lookout", name: "Lookout Lesson", course: "keep", kind: "hub" },
    { id: "meadow-summit", name: "Top of the Rise", course: "meadow", kind: "route" },
    { id: "meadow-secret", name: "Behind the Hedge", course: "meadow", kind: "exploration" },
    { id: "meadow-reds", name: "Meadow Reds", course: "meadow", kind: "reds" },
    { id: "meadow-mastery", name: "Timber Trail", course: "meadow", kind: "mastery" },
    { id: "clouds-far", name: "Last Isle", course: "clouds", kind: "route" },
    { id: "clouds-secret", name: "Hidden Nimbus", course: "clouds", kind: "exploration" },
    { id: "clouds-reds", name: "Isle Reds", course: "clouds", kind: "reds" },
    { id: "clouds-mastery", name: "Across the Wind", course: "clouds", kind: "mastery" },
    { id: "ember-vault", name: "The Vault", course: "ember", kind: "route" },
    { id: "ember-secret", name: "Cinder Alcove", course: "ember", kind: "exploration" },
    { id: "ember-reds", name: "Ember Reds", course: "ember", kind: "reds" },
    { id: "ember-mastery", name: "The Twin Chimneys", course: "ember", kind: "mastery" },
    { id: "crown-finale", name: "Skykeep Restored", course: "crown", kind: "finale" },
  ]);
  assert.deepEqual(m3Campaign.gates, [
    { destination: "meadow", count: 0, requires: [] },
    { destination: "clouds", count: 3, requires: ["meadow-summit"] },
    { destination: "ember", count: 6, requires: ["clouds-far"] },
    { destination: "crown", count: 12, requires: ["meadow-summit", "clouds-far", "ember-vault"] },
  ]);
  assert.equal(m3Campaign.finale, "crown-finale");
  assert.equal(m3Campaign.facade, M3_FACADE);
});

test("three hub crests still require the Summit to open Ring", () => {
  const m3Ring = gate(m3Campaign, "clouds", HUB);
  assert.deepEqual(m3Ring.missingIds, ["meadow-summit"]);
  assert.deepEqual(m3Ring, closed(3, 0, ["meadow-summit"]));
});

test("a pending summit seal alongside two hub crests opens Ring", () => {
  // The session set holds pending awards as well as durable ones.
  assert.deepEqual(gate(m3Campaign, "clouds", ["keep-roof", "keep-courtyard", "meadow-summit"]), open(3));
});

test("M3 gates stay closed one below each threshold and open at it", () => {
  assert.deepEqual(gate(m3Campaign, "meadow", []), open(0));
  assert.deepEqual(gate(m3Campaign, "clouds", ["keep-roof", "meadow-summit"]), closed(3, 1));
  const ember = [...HUB, "meadow-summit", "clouds-far"];
  assert.deepEqual(gate(m3Campaign, "ember", ember), closed(6, 1));
  assert.deepEqual(gate(m3Campaign, "ember", [...ember, "meadow-secret"]), open(6));
  const crown = [...HUB, "meadow-summit", "meadow-secret", "meadow-reds", "meadow-mastery",
    "clouds-far", "clouds-secret", "clouds-reds", "ember-vault"];
  assert.deepEqual(gate(m3Campaign, "crown", crown), closed(12, 1));
  assert.deepEqual(gate(m3Campaign, "crown", [...crown, "ember-secret"]), open(12));
});

test("each M3 prerequisite still blocks its gate at the full count", () => {
  assert.deepEqual(gate(m3Campaign, "clouds", HUB), closed(3, 0, ["meadow-summit"]));
  assert.deepEqual(gate(m3Campaign, "ember", [...HUB, "meadow-summit", "meadow-secret", "meadow-reds"]),
    closed(6, 0, ["clouds-far"]));
  for (const route of ["meadow-summit", "clouds-far", "ember-vault"]) {
    const twelve = PRE_FINALE.filter((id) => id !== route).slice(0, 12);
    assert.deepEqual(gate(m3Campaign, "crown", twelve), closed(12, 0, [route]), route);
  }
  // Missing prerequisites are reported in their declared order.
  assert.deepEqual(gate(m3Campaign, "crown", HUB), closed(12, 9, ["meadow-summit", "clouds-far", "ember-vault"]));
});

test("only distinct known session crests count, and Crown does not count the finale", () => {
  assert.deepEqual(gate(m3Campaign, "clouds", ["keep-roof", "meadow-summit", "tideglass-main"]), closed(3, 1));
  const eleven = [...HUB, "meadow-summit", "meadow-secret", "meadow-reds", "meadow-mastery",
    "clouds-far", "clouds-secret", "clouds-reds", "ember-vault"];
  assert.deepEqual(gate(m3Campaign, "crown", [...eleven, "crown-finale"]), closed(12, 1));
});

test("a validated legacy grant opens Ring or Ember only when needed and never waives the Vault at 12", () => {
  assert.deepEqual(gate(m3Campaign, "clouds", ["keep-roof"], ["clouds"]), open(3, true));
  assert.deepEqual(gate(m3Campaign, "clouds", [...HUB, "meadow-summit"], ["clouds"]), open(3));
  assert.deepEqual(gate(m3Campaign, "ember", HUB, ["clouds"]), closed(6, 3, ["clouds-far"]));
  assert.deepEqual(gate(m3Campaign, "ember", HUB, ["clouds", "ember"]), open(6, true));
  const twelve = PRE_FINALE.filter((id) => id !== "ember-vault").slice(0, 12);
  assert.deepEqual(gate(m3Campaign, "crown", twelve, ["clouds", "ember"]), closed(12, 0, ["ember-vault"]));
});

test("a destination without a gate is rejected", () => {
  assert.throws(() => gate({ ...m3Campaign, gates: [] }, "crown", PRE_FINALE), /no gate/);
});

test("levelFor returns a bound level and rejects unbound access without a fallback", () => {
  const ring: CampaignContext = {
    ...integratedContext, boundOrder: ["keep", "meadow", "clouds"],
    levels: { keep: LEVELS.keep, meadow: LEVELS.meadow, clouds: LEVELS.clouds, ember: LEVELS.ember },
    assets: {}, attempts: {},
  };
  assert.equal(levelFor(ring, "clouds"), LEVELS.clouds);
  assert.throws(() => levelFor(ring, "ember"), /not bound/, "a level outside boundOrder");
  assert.throws(() => levelFor(ring, "crown"), /not bound/, "a course with no level");
  assert.throws(() => levelFor({ ...ring, boundOrder: [...ring.boundOrder, "crown"] }, "crown"), /not bound/,
    "a bound course with no level");
});

type Draft = {
  objectives: { id: string; name: string; course: string; kind?: string }[];
  gates: { destination: string; count: number; requires: string[] }[];
  finale?: string;
};
/** A hand-edited copy: runtime data that the type checker no longer guards. */
function edited(campaign: CampaignDef, change: (draft: Draft) => void): CampaignDef {
  const draft = JSON.parse(JSON.stringify(campaign));
  change(draft);
  return draft;
}
const findings = (campaign: CampaignDef) => validateCampaign(campaign).join("\n");

test("the integrated definition passes the validator", () => {
  assert.deepEqual(validateCampaign(m3Campaign), []);
});

test("legal orders win the M3 campaign at 13 crests and collect all 16", () => {
  const { minVictory, maxCollection, reachable } = exploreCampaign(m3Campaign);
  assert.equal(minVictory, 13);
  assert.equal(maxCollection, 16);
  assert.equal(reachable.size, 16);
});

test("skipping every red objective, or every course mastery, still opens Crown at 12 and wins at 13", () => {
  for (const skipped of ["reds", "mastery"] as const) {
    const kept = (objective: ObjectiveDef) => objective.kind !== skipped;
    assert.equal(exploreCampaign(m3Campaign, (o) => kept(o) && o.kind !== "finale").maxCollection, 12, skipped);
    const { minVictory, maxCollection } = exploreCampaign(m3Campaign, kept);
    assert.equal(minVictory, 13, skipped);
    assert.equal(maxCollection, 13, skipped);
  }
});

test("the validator rejects duplicate objective IDs and duplicate gates", () => {
  assert.match(findings(edited(m3Campaign, (d) => { d.objectives[4].id = "meadow-summit"; })),
    /duplicate objective id: meadow-summit/);
  assert.match(findings(edited(m3Campaign, (d) => { d.gates.push({ destination: "clouds", count: 0, requires: [] }); })),
    /duplicate gate for clouds/);
});

test("the validator rejects missing and invalid kinds, including a finale out of place", () => {
  assert.match(findings(edited(m3Campaign, (d) => { delete d.objectives[2].kind; })), /keep-lookout has an invalid kind/);
  assert.match(findings(edited(m3Campaign, (d) => { d.objectives[2].kind = "lesson"; })), /keep-lookout has an invalid kind/);
  assert.match(findings(edited(m3Campaign, (d) => { d.objectives[15].kind = "route"; })), /campaign finale crown-finale/);
  assert.match(findings(edited(m3Campaign, (d) => { d.gates[2].count = 15; })), /ember-vault is unreachable/);
});

const movedKeep: Level = { ...LEVELS.keep, spawn: { x: 3, y: 2.1, z: 12, yaw: 0.5 } };
const relocated: CampaignContext = { ...integratedContext, levels: { ...integratedContext.levels, keep: movedKeep } };
const ringGate = { x: 0, y: 0.58, z: -7.8 };

test("a simulation spawns and loads through its own context", () => {
  const sim = new Sim(memoryCampaign(), "smart", relocated);
  assert.equal(sim.context, relocated);
  assert.equal(sim.level, movedKeep);
  assert.deepEqual([sim.player.pos.x, sim.player.pos.z, sim.player.yaw], [3, 12, 0.5]);
  assert.deepEqual(sim.snapshot().checkpoint, { x: 3, y: 2.1, z: 12, yaw: 0.5 });
  sim.load("meadow", false);
  assert.equal(sim.level, LEVELS.meadow);
  sim.load("crown", false);
  assert.equal(sim.level, LEVELS.crown);
  const fresh = new Sim(memoryCampaign());
  assert.equal(fresh.context.campaign, m3Campaign);
  assert.notEqual(fresh.level, LEVELS.keep);
  assert.throws(() => new Sim(memoryCampaign(), "smart", { ...integratedContext, boundOrder: ["meadow"] }), /not bound/);
});

test("a simulation restores base and expansion crests from Save V2", () => {
  const stars = ["keep-roof", "clouds-secret"];
  assert.deepEqual([...new Sim(memoryCampaign(v2Record(stars))).found], stars);
});

test("Sim.gateFor includes a pending summit in session crests", () => {
  const m3 = new Sim(memoryCampaign(v2Record(["keep-roof", "keep-courtyard"])), "smart", integratedContext);
  assert.deepEqual(m3.gateFor("clouds"), closed(3, 1, ["meadow-summit"]));
  m3.found.add("meadow-summit");
  assert.equal(m3.durableFound.has("meadow-summit"), false);
  assert.deepEqual(m3.gateFor("clouds"), open(3));
});

test("a Keep door admits through its campaign gate", (t) => {
  const enterRing = (context: CampaignContext, crests: readonly string[]) => {
    const f = courseFixture("keep", ringGate, context);
    t.after(() => f.input.dispose());
    for (const id of crests) f.sim.found.add(id);
    f.tick(["KeyG"]);
    return f.sim.level.id;
  };
  assert.equal(enterRing(integratedContext, HUB), "keep");
  assert.equal(enterRing(integratedContext, ["keep-roof", "keep-courtyard", "meadow-summit"]), "clouds");
});

test("course validation reads the levels its context binds", () => {
  const signed = validateCatalog();
  assert.deepEqual([signed.ok, signed.totalCrests, signed.reachable], [true, 16, COURSES]);
  const partial = validateCatalog({ ...integratedContext, boundOrder: ["keep", "meadow"] });
  assert.equal(partial.totalCrests, 7);
  assert.deepEqual(partial.findings.filter(({ message }) => message.startsWith("unknown gate destination")).map(({ message }) => message),
    ["unknown gate destination: clouds", "unknown gate destination: ember", "unknown gate destination: crown"]);
  const empty = { schema: "starstep-preproduction-blueprint/v0.3", status: "proposal_not_runtime", solids: [] };
  const keepOnly = { ...integratedContext, boundOrder: ["keep" as const] };
  assert.throws(() => validateBlueprint("meadow", empty), /invalid solid count/);
  assert.throws(() => validateBlueprint("meadow", empty, keepOnly), /not bound/);
  assert.throws(() => validateBlueprintOverlays([{ course: "meadow", value: empty }], keepOnly), /not bound/);
});
