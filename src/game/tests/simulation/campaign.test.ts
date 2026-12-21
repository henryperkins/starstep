import assert from "node:assert/strict";
import { test } from "node:test";
import { Color, Fog, Group, PerspectiveCamera, ShaderMaterial } from "three";
import { daylight } from "@/game/art/daylight";
import { cameraCampaign } from "@/game/camera-campaign";
import { M2_CREST_MANIFEST, RESTORE_FACADE } from "@/game/catalog";
import { m2Campaign, m3Campaign } from "@/game/content/campaign";
import { M3_FACADE } from "@/game/content/keep-m3";
import { m2Context } from "@/game/content/m2-context";
import { validateBlueprint, validateBlueprintOverlays, validateCatalog } from "@/game/course-validation";
import { checkReplay, runReplay, type ReplayV2 } from "@/game/diagnostics";
import { Input } from "@/game/input";
import { COURSE_ORDER, LEVELS, type CourseId, type Level } from "@/game/levels";
import { courseFixture, memoryCampaign, v2Record } from "@/game/m2-test-fixture";
import { openingFocus } from "@/game/photo-camera";
import { PresentationClock, seedStream } from "@/game/presentation";
import {
  exploreCampaign, gateState, levelFor, validateCampaign,
  type CampaignContext, type CampaignDef, type Destination, type LegacyGate, type ObjectiveDef,
} from "@/game/progression";
import {
  applyRecordedCommand, captureTick, checkRecording, contentFingerprint, createRecorder, validateRecording,
} from "@/game/replay-recording";
import { SAVE_KEY, type StorageAccess } from "@/game/save";
import { originalScenery } from "@/game/scenery";
import { Sim } from "@/game/sim";

// Every declared course, including the bounded finale. This stops compiling if
// CourseId gains a member that the list omits.
const COURSES = ["keep", "meadow", "clouds", "ember", "crown"] as const satisfies readonly CourseId[];
type Unlisted = Exclude<CourseId, (typeof COURSES)[number]>;
const everyCourseListed: [Unlisted] extends [never] ? true : never = true;
void everyCourseListed;

// Test-only input. Crown has no geometry until D15; presentation reads its id.
const studyLevel = (id: CourseId): Level => id === "crown" ? { ...LEVELS.keep, id } : LEVELS[id];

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

test("the M2 definition is the signed manifest, named by its executable stars, behind 0/1/3 doors", () => {
  assert.equal(m2Campaign.id, "m2");
  assert.deepEqual(m2Campaign.order, ["keep", "meadow", "clouds", "ember"]);
  assert.deepEqual(m2Campaign.objectives.map(({ id, course, kind }) => [id, course, kind]), [
    ["keep-roof", "keep", "hub"], ["keep-courtyard", "keep", "hub"], ["keep-lookout", "keep", "hub"],
    ["meadow-summit", "meadow", "route"], ["meadow-secret", "meadow", "exploration"],
    ["meadow-reds", "meadow", "reds"], ["meadow-mastery", "meadow", "mastery"],
    ["clouds-far", "clouds", "route"], ["clouds-reds", "clouds", "reds"],
    ["ember-vault", "ember", "route"], ["ember-reds", "ember", "reds"],
  ]);
  assert.deepEqual(m2Campaign.objectives.map(({ id }) => id), [...M2_CREST_MANIFEST]);
  // Each objective resolves to exactly one executable star, in its own course.
  const stars = Object.values(LEVELS).flatMap((level) => level.stars.map(({ id, name }) => ({ id, name, course: level.id })));
  for (const { id, name, course } of m2Campaign.objectives) {
    assert.deepEqual(stars.filter((star) => star.id === id), [{ id, name, course }], id);
  }
  assert.deepEqual(m2Campaign.gates, [
    { destination: "meadow", count: 0, requires: [] },
    { destination: "clouds", count: 1, requires: [] },
    { destination: "ember", count: 3, requires: [] },
  ]);
  assert.ok(!("finale" in m2Campaign));
  assert.equal(m2Campaign.facade, RESTORE_FACADE);
  assert.match(m2Campaign.revision, /61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961/);
});

test("the M3 definition is the 16-crest manifest, Crown last, on a facade of its own", () => {
  assert.equal(m3Campaign.id, "m3-16");
  assert.notEqual(m3Campaign.revision, m2Campaign.revision);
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
  // D16 refines the M3 layout. It starts from the signed values but shares no object with them.
  assert.equal(m3Campaign.facade, M3_FACADE);
  assert.deepEqual(M3_FACADE, RESTORE_FACADE);
  assert.notEqual(M3_FACADE, RESTORE_FACADE);
  for (const key of ["beacon", "rowY", "tileSize"] as const) assert.notEqual(M3_FACADE[key], RESTORE_FACADE[key], key);
});

test("M2 doors open at exactly 0, 1 and 3 known crests with no prerequisites", () => {
  assert.deepEqual(gate(m2Campaign, "meadow", []), open(0));
  assert.deepEqual(gate(m2Campaign, "clouds", []), closed(1, 1));
  assert.deepEqual(gate(m2Campaign, "clouds", ["keep-roof"]), open(1));
  assert.deepEqual(gate(m2Campaign, "ember", ["keep-roof", "keep-courtyard"]), closed(3, 1));
  assert.deepEqual(gate(m2Campaign, "ember", HUB), open(3));
  // M2 knows no M3-only crest.
  assert.deepEqual(gate(m2Campaign, "clouds", ["clouds-secret"]), closed(1, 1));
});

test("with three hub crests M2's Ember opens while M3's Ring still needs the summit", () => {
  const m2Ember = gate(m2Campaign, "ember", HUB);
  const m3Ring = gate(m3Campaign, "clouds", HUB);
  assert.equal(m2Ember.open, true);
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
  assert.throws(() => gate(m2Campaign, "crown", PRE_FINALE), /no gate/);
});

test("levelFor returns a bound level and rejects unbound access without a fallback", () => {
  const ring: CampaignContext = {
    campaign: m3Campaign, stage: "ring", boundOrder: ["keep", "meadow", "clouds"],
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

test("both campaign definitions pass the validator", () => {
  assert.deepEqual(validateCampaign(m2Campaign), []);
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

test("the M2 graph has no finale and collects all 11 crests", () => {
  assert.deepEqual(exploreCampaign(m2Campaign), { minVictory: null, maxCollection: 11, reachable: new Set(M2_CREST_MANIFEST) });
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
  assert.match(findings(edited(m2Campaign, (d) => { d.objectives[0].kind = "finale"; })), /\[keep-roof\] do not match the campaign finale/);
});

test("the validator rejects unknown prerequisites", () => {
  assert.match(findings(edited(m3Campaign, (d) => { d.gates[1].requires = ["tideglass-main"]; })),
    /clouds requires unknown objective tideglass-main/);
});

test("the validator rejects direct and transitive blocking cycles", () => {
  assert.match(findings(edited(m3Campaign, (d) => { d.gates[1].requires = ["clouds-far"]; })),
    /clouds requires clouds-far, which is only reachable through clouds/);
  const transitive = findings(edited(m3Campaign, (d) => { d.gates[1].requires = ["ember-vault"]; }));
  assert.match(transitive, /clouds requires ember-vault, which is only reachable through clouds/);
  assert.match(transitive, /ember requires clouds-far, which is only reachable through ember/);
});

test("the validator rejects unreachable rewards", () => {
  assert.match(findings(edited(m3Campaign, (d) => { d.gates[3].count = 16; })), /crown-finale is unreachable/);
  assert.match(findings(edited(m3Campaign, (d) => { d.gates.pop(); })), /crown-finale is unreachable/);
  assert.match(findings(edited(m2Campaign, (d) => { d.gates[2].count = 12; })), /ember-vault is unreachable/);
});

function memoryStorage(entries: Record<string, string> = {}): StorageAccess {
  const memory = new Map(Object.entries(entries));
  return () => ({ getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); } });
}
const savedCrests = (stars: string[]) => memoryStorage({ [SAVE_KEY]: JSON.stringify({ v: 1, stars, muted: false }) });
// Test-only contexts. The M3 definition over the signed levels stands in for a
// bound M3 build; the relocated Keep proves the simulation reads its own context.
const m3OnSignedLevels: CampaignContext = {
  campaign: m3Campaign, stage: "ember", boundOrder: COURSE_ORDER, levels: LEVELS, assets: {}, attempts: {},
};
const movedKeep: Level = { ...LEVELS.keep, spawn: { x: 3, y: 2.1, z: 12, yaw: 0.5 } };
const relocated: CampaignContext = { ...m2Context, levels: { ...m2Context.levels, keep: movedKeep } };
const ringGate = { x: 0, y: 0.58, z: -7.8 };

test("m2Context binds the executable signed levels, in M2 order, under the M2 definition", () => {
  assert.equal(m2Context.campaign, m2Campaign);
  assert.equal(m2Context.stage, "m2");
  assert.deepEqual(m2Context.boundOrder, ["keep", "meadow", "clouds", "ember"]);
  // The same objects, so tooling that edits LEVELS in place still reaches the simulation.
  for (const id of COURSE_ORDER) assert.equal(m2Context.levels[id], LEVELS[id], id);
  assert.equal(m2Context.levels.crown, undefined);
  assert.deepEqual([m2Context.assets, m2Context.attempts], [{}, {}]);
  assert.ok(Object.isFrozen(m2Context), "a simulation default, not a selector to reassign");
});

test("a simulation spawns and loads through its own context", () => {
  const sim = new Sim(memoryStorage(), "smart", relocated);
  assert.equal(sim.context, relocated);
  assert.equal(sim.level, movedKeep);
  assert.deepEqual([sim.player.pos.x, sim.player.pos.z, sim.player.yaw], [3, 12, 0.5]);
  assert.deepEqual(sim.snapshot().checkpoint, { x: 3, y: 2.1, z: 12, yaw: 0.5 });
  sim.load("meadow", false);
  assert.equal(sim.level, LEVELS.meadow);
  assert.throws(() => sim.load("crown", false), /not bound/);
  const signed = new Sim(memoryStorage());
  assert.equal(signed.context, m2Context);
  assert.equal(signed.level, LEVELS.keep);
  assert.throws(() => new Sim(memoryStorage(), "smart", { ...m2Context, boundOrder: ["meadow"] }), /not bound/);
});

test("a simulation restores only the saved crests its campaign knows", () => {
  const stars = ["keep-roof", "clouds-secret"];
  assert.deepEqual([...new Sim(savedCrests(stars)).found], ["keep-roof"]);
  assert.throws(() => new Sim(savedCrests(stars), "smart", m3OnSignedLevels), /Save V2/, "an M3 campaign never reads V1");
  assert.deepEqual([...new Sim(memoryCampaign(v2Record(stars)), "smart", m3OnSignedLevels).found], stars);
});

test("Sim.gateFor applies its campaign to the session crests, a pending summit included", () => {
  const m2 = new Sim(savedCrests(["keep-roof", "keep-courtyard"]));
  assert.deepEqual(m2.gateFor("clouds"), open(1));
  assert.deepEqual(m2.gateFor("ember"), closed(3, 1));
  const m3 = new Sim(memoryCampaign(v2Record(["keep-roof", "keep-courtyard"])), "smart", m3OnSignedLevels);
  assert.deepEqual(m3.gateFor("clouds"), closed(3, 1, ["meadow-summit"]));
  m3.found.add("meadow-summit");
  assert.equal(m3.durableFound.has("meadow-summit"), false);
  assert.deepEqual(m3.gateFor("clouds"), open(3));
});

test("a Keep door admits through its campaign gate, not the M2 crest count", (t) => {
  const enterRing = (context: CampaignContext, crests: readonly string[]) => {
    const f = courseFixture("keep", ringGate, context);
    t.after(() => f.input.dispose());
    for (const id of crests) f.sim.found.add(id);
    f.tick(["KeyG"]);
    return f.sim.level.id;
  };
  assert.equal(enterRing(m2Context, HUB), "clouds");
  assert.equal(enterRing(m3OnSignedLevels, HUB), "keep");
  assert.equal(enterRing(m3OnSignedLevels, ["keep-roof", "keep-courtyard", "meadow-summit"]), "clouds");
});

// runReplay prepares its starting save in the page's storage.
const page = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => page.get(key) ?? null,
    setItem: (key: string, value: string) => { page.set(key, value); },
    removeItem: (key: string) => { page.delete(key); },
  },
});

test("replays run and check on the context they are given", () => {
  const settle: ReplayV2 = {
    manifestVersion: 2, startSave: null, tickInputs: [{ keys: ["Enter"] }, { keys: [] }], expected: { course: "keep", x: 3, z: 12 },
  };
  const moved = runReplay(settle, undefined, relocated);
  assert.deepEqual([moved.course, moved.x, moved.z], ["keep", 3, 12]);
  assert.equal(checkReplay(settle, relocated).ok, true);
  assert.equal(checkReplay(settle).ok, false, "the signed Keep spawns elsewhere");
});

test("a camera campaign plays on the context it is given", () => {
  assert.throws(() => cameraCampaign("smart", undefined, undefined, { ...m2Context, boundOrder: ["meadow"] }), /not bound/);
});

test("recordings fingerprint, validate, replay and reload the context they were made on", (t) => {
  // The signed campaign over a relocated Keep: its geometry differs from the signed game's.
  assert.notEqual(contentFingerprint(false, relocated), contentFingerprint(false));
  assert.notEqual(contentFingerprint(true, relocated), contentFingerprint(true));
  const storage = savedCrests(["keep-roof"]);
  const sim = new Sim(storage, "smart", relocated);
  const input = new Input();
  t.after(() => input.dispose());
  const recorder = createRecorder(sim, storage);
  const step = () => {
    input.beginFrame();
    const captured = captureTick(input, true);
    sim.step(1 / 60, true, input);
    recorder.tick(captured);
    input.clearEdges();
  };
  step();
  assert.equal(applyRecordedCommand(sim, "start"), true);
  recorder.command("start");
  for (let n = 0; n < 30; n++) step();
  const recording = recorder.finish();
  assert.equal(recording.invalidReason, null);
  assert.deepEqual(recording.startSave?.stars, ["keep-roof"]);
  assert.equal(recording.content, contentFingerprint(false, relocated));
    assert.deepEqual(validateRecording(recording, relocated), recording);
  const replayed = checkRecording(recording, undefined, relocated);
  assert.equal(replayed.ok, true, JSON.stringify(replayed));
  if (replayed.ok) assert.deepEqual(replayed.snapshot.found, ["keep-roof"]);
  const signed = checkRecording(recording);
  assert.equal(signed.ok, false);
  if (!signed.ok) assert.match(signed.reason, /fingerprint changed/);
});

test("an M3 session is never recorded in the V1 format and never reads V1", () => {
  const sim = new Sim(memoryCampaign(v2Record(["keep-roof"])), "smart", m3OnSignedLevels);
  const reads: string[] = [];
  const v1 = savedCrests(["keep-roof"]);
  const spy: StorageAccess = () => ({
    getItem: (key) => { reads.push(key); return v1()!.getItem(key); },
    setItem: () => { throw new Error("an M3 recorder never writes V1"); },
  });
  const recorder = createRecorder(sim, spy);
  assert.match(recorder.finish().invalidReason ?? "", /Save V2/);
  assert.deepEqual(reads, [], "neither the start nor the finish reads V1 storage");
});

test("course validation reads the levels its context binds", () => {
  const signed = validateCatalog();
  assert.deepEqual([signed.ok, signed.totalCrests, signed.reachable], [true, 11, ["keep", "meadow", "clouds", "ember"]]);
  const partial = validateCatalog({ ...m2Context, boundOrder: ["keep", "meadow"] });
  assert.equal(partial.totalCrests, 7);
  assert.deepEqual(partial.findings.filter(({ message }) => message.startsWith("unknown gate destination")).map(({ message }) => message),
    ["unknown gate destination: clouds", "unknown gate destination: ember"]);
  const empty = { schema: "starstep-preproduction-blueprint/v0.3", status: "proposal_not_runtime", solids: [] };
  const keepOnly = { ...m2Context, boundOrder: ["keep" as const] };
  assert.throws(() => validateBlueprint("meadow", empty), /invalid solid count/);
  assert.throws(() => validateBlueprint("meadow", empty, keepOnly), /not bound/);
  assert.throws(() => validateBlueprintOverlays([{ course: "meadow", value: empty }], keepOnly), /not bound/);
});
