import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { buildM3Keep } from "@/game/content/keep-m3";
import {
  assertNoReviewFlags, buildReviewContext, m3AreaBindings, reviewSelection, reviewSummary, validateIntegratedContext,
  type ReviewStage,
} from "@/game/content/review-context";
import { validateCatalog } from "@/game/course-validation";
import { checkReplay } from "@/game/diagnostics";
import { freezeManifest, signedM2 } from "@/game/graybox-freeze";
import { LEVELS } from "@/game/levels";
import { memoryCampaign, memoryStorage } from "@/game/m2-test-fixture";
import { exploreCampaign, validateCampaign, type CampaignContext } from "@/game/progression";
import { contentFingerprint } from "@/game/replay-recording";
import { Sim } from "@/game/sim";
import { area, fixtureBindings, fixtureLevel, star } from "@/game/tests/m3-fixtures";

const FREEZE = new URL("../../../../docs/verification/m2-graybox-freeze.json", import.meta.url);

const fixtures = fixtureBindings;
const ids = (context: CampaignContext) => context.campaign.objectives.map(({ id }) => id);

test("buildM3Keep is an independent Keep with the M3 thresholds on the unmoved M2 gates", () => {
  const before = structuredClone(LEVELS.keep);
  const keep = buildM3Keep(LEVELS.keep, m3Campaign);
  assert.notEqual(keep, LEVELS.keep);
  assert.deepEqual(keep.doors.map(({ course, need }) => [course, need]), [["meadow", 0], ["clouds", 3], ["ember", 6], ["crown", 12]]);
  assert.deepEqual(keep.doors.slice(0, 3).map(({ x, y, z }) => [x, y, z]), LEVELS.keep.doors.map(({ x, y, z }) => [x, y, z]));
  assert.deepEqual(keep.solids.slice(0, LEVELS.keep.solids.length), LEVELS.keep.solids);
  assert.equal(keep.solids.length, LEVELS.keep.solids.length + 2);
  keep.solids[0].min[0] -= 1;
  keep.doors[1].need = 99;
  assert.deepEqual(LEVELS.keep, before);
});

test("review builds accept only the three M3 stages and the two treatments", () => {
  for (const stage of ["m2", "integrated", "", "ring "]) {
    assert.throws(() => buildReviewContext(stage as ReviewStage, "graybox", fixtures), /review stage/);
  }
  assert.throws(() => buildReviewContext("ring", "photo" as "graybox", fixtures), /review treatment/);
});

test("a Ring review binds Keep, Meadow and Ring only, without Ember's door, arch or objectives", () => {
  const ring = buildReviewContext("ring", "graybox", fixtures);
  assert.equal(ring.stage, "ring");
  assert.deepEqual(ring.boundOrder, ["keep", "meadow", "clouds"]);
  for (const map of [ring.levels, ring.assets, ring.attempts]) assert.deepEqual(Object.keys(map), ["keep", "meadow", "clouds"]);
  const keep = ring.levels.keep!;
  assert.deepEqual(keep.doors.map(({ course, need }) => [course, need]), [["meadow", 0], ["clouds", 3]]);
  assert.deepEqual(keep.props.filter((prop) => prop.k === "arch").map((arch) => "label" in arch && arch.label), ["Meadow", "Isles"]);
  assert.deepEqual(ids(ring), m3Campaign.objectives.filter(({ course }) => ["keep", "meadow", "clouds"].includes(course)).map(({ id }) => id));
  assert.equal(ids(ring).length, 11);
  assert.equal(ring.campaign.finale, undefined);
  assert.deepEqual(ring.campaign.gates, m3Campaign.gates.filter(({ destination }) => destination !== "ember" && destination !== "crown"));
  assert.deepEqual(validateCampaign(ring.campaign), []);
  assert.ok(validateCatalog(ring).ok, JSON.stringify(validateCatalog(ring).findings));
});

test("an Ember review adds Ember with its full gate and still omits Crown", () => {
  const ember = buildReviewContext("ember", "graybox", fixtures);
  assert.deepEqual(ember.boundOrder, ["keep", "meadow", "clouds", "ember"]);
  assert.deepEqual(ember.levels.keep!.doors.map(({ course }) => course), ["meadow", "clouds", "ember"]);
  assert.equal(ids(ember).length, 15);
  assert.ok(!ids(ember).includes("crown-finale"));
  assert.deepEqual(ember.campaign.gates.find(({ destination }) => destination === "ember"), { destination: "ember", count: 6, requires: ["clouds-far"] });
  assert.ok(validateCatalog(ember).ok, JSON.stringify(validateCatalog(ember).findings));
});

test("a review fails on an absent in-scope binding or a level whose crests disagree with the campaign", () => {
  const { clouds: _clouds, ...withoutRing } = fixtures;
  assert.throws(() => buildReviewContext("ring", "graybox", withoutRing), /clouds/);
  const wrong = { ...fixtures, clouds: { graybox: area(fixtureLevel("clouds", [star("clouds-far"), star("clouds-reds", 8)])) } };
  assert.throws(() => buildReviewContext("ring", "graybox", wrong), /clouds-secret/);
});

test("an illustrated review never falls back to a graybox binding", () => {
  const grayOnly = { ...fixtures, clouds: { graybox: fixtures.clouds!.graybox } };
  assert.throws(() => buildReviewContext("ring", "illustrated", grayOnly), /clouds has no illustrated binding/);
});

test("each treatment binds an explicit asset list that exists in the checkout", () => {
  const keep = m3AreaBindings.keep!;
  const meadow = m3AreaBindings.meadow!;
  assert.deepEqual(keep.graybox!().assets, ["src/game/music/skykeep.mp3"]);
  assert.deepEqual(keep.illustrated!().assets, [
    "src/game/art/assets/basin.glb", "src/game/art/assets/greensward.webp", "src/game/art/assets/stonework.webp",
    "src/game/music/skykeep.mp3",
  ]);
  assert.deepEqual(meadow.graybox!().assets, ["src/game/music/meadow.mp3"]);
  assert.deepEqual(meadow.illustrated!().assets, ["src/game/music/meadow.mp3"]);
  const graybox = buildReviewContext("ember", "graybox");
  const illustrated = buildReviewContext("ember", "illustrated");
  assert.deepEqual(illustrated.boundOrder, graybox.boundOrder);
  assert.deepEqual(illustrated.levels, graybox.levels);
  assert.deepEqual(illustrated.attempts, graybox.attempts);
  assert.deepEqual(illustrated.assets.clouds, ["src/game/art/ring.ts"]);
  assert.deepEqual(illustrated.assets.ember, ["src/game/art/ember.ts"]);
  const bindings = [keep.graybox!(), keep.illustrated!(), meadow.graybox!(),
    m3AreaBindings.clouds!.illustrated!(), m3AreaBindings.ember!.illustrated!()];
  for (const binding of bindings) {
    for (const path of binding.assets) assert.ok(existsSync(new URL(`../../../../${path}`, import.meta.url)), path);
  }
});

test("each binding call returns independent levels, so one review cannot edit another", () => {
  const first = m3AreaBindings.meadow!.graybox!().level;
  const second = m3AreaBindings.meadow!.graybox!().level;
  assert.notEqual(first, second);
  assert.notEqual(first, LEVELS.meadow);
  first.solids[0].max[1] += 1;
  assert.deepEqual(second.solids[0], LEVELS.meadow.solids[0]);
});

test("a Ring review boots, opens Ring only through its gate and rejects an unbound transition", () => {
  const sim = new Sim(memoryCampaign(), "smart", buildReviewContext("ring", "graybox", fixtures));
  assert.equal(sim.level.id, "keep");
  assert.deepEqual(sim.gateFor("clouds"), { open: false, requiredCount: 3, missingCount: 3, missingIds: ["meadow-summit"], legacy: false });
  assert.throws(() => sim.gateFor("ember"), /no gate/);
  sim.found = new Set(["keep-roof", "keep-courtyard", "meadow-summit"]);
  assert.equal(sim.gateFor("clouds").open, true);
  sim.load("clouds", false);
  assert.equal(sim.level.id, "clouds");
  assert.throws(() => sim.load("ember", false), /not bound/);
});

test("partial reviews cannot claim a campaign completion", () => {
  for (const [stage, total] of [["ring", 11], ["ember", 15]] as const) {
    const reach = exploreCampaign(buildReviewContext(stage, "graybox", fixtures).campaign);
    assert.equal(reach.minVictory, null, stage);
    assert.equal(reach.maxCollection, total, stage);
  }
});

test("the integrated validator rejects both partial builds and accepts a complete one", () => {
  for (const stage of ["ring", "ember"] as const) {
    const findings = validateIntegratedContext(buildReviewContext(stage, "graybox", fixtures));
    assert.ok(findings.some((f) => f.includes("integrated")), stage);
    assert.ok(findings.some((f) => f.includes("boundOrder")), stage);
  }
  const crown = buildReviewContext("crown", "graybox", fixtures);
  const complete: CampaignContext = { ...crown, stage: "integrated", campaign: m3Campaign };
  assert.deepEqual(validateIntegratedContext(complete), []);
  assert.ok(validateIntegratedContext({ ...complete, assets: { ...complete.assets, crown: undefined } }).some((f) => f.includes("asset")));
});

test("review build inputs select one stage and treatment, and an integrated candidate rejects either", () => {
  assert.equal(reviewSelection({}), null);
  assert.equal(reviewSelection({ VITE_STARSTEP_REVIEW_STAGE: "", VITE_STARSTEP_REVIEW_ART: "" }), null);
  assert.deepEqual(reviewSelection({ VITE_STARSTEP_REVIEW_STAGE: "ring", VITE_STARSTEP_REVIEW_ART: "graybox" }), { stage: "ring", treatment: "graybox" });
  assert.throws(() => reviewSelection({ VITE_STARSTEP_REVIEW_STAGE: "ring" }), /both/);
  assert.throws(() => reviewSelection({ VITE_STARSTEP_REVIEW_ART: "illustrated" }), /both/);
  assert.throws(() => reviewSelection({ VITE_STARSTEP_REVIEW_STAGE: "integrated", VITE_STARSTEP_REVIEW_ART: "graybox" }), /review stage/);
  assert.doesNotThrow(() => assertNoReviewFlags({}));
  assert.throws(() => assertNoReviewFlags({ VITE_STARSTEP_REVIEW_STAGE: "ring" }), /integrated/);
  assert.throws(() => assertNoReviewFlags({ VITE_STARSTEP_REVIEW_ART: "graybox" }), /integrated/);
});

test("the review summary names the stage, treatment, included crests and an asset digest", () => {
  const ring = buildReviewContext("ring", "graybox", fixtures);
  const summary = reviewSummary(ring, "graybox");
  assert.equal(summary.stage, "ring");
  assert.equal(summary.treatment, "graybox");
  assert.deepEqual(summary.includedIds, ids(ring));
  assert.match(summary.assetDigest, /^[0-9a-f]{8}$/);
  const moved = { ...ring, assets: { ...ring.assets, meadow: ["src/game/music/skykeep.mp3"] } };
  assert.notEqual(reviewSummary(moved, "graybox").assetDigest, summary.assetDigest);
});

test("the M3 fingerprint distinguishes eligibility and ordered mastery, while leaving M2 untouched", () => {
  const ring = buildReviewContext("ring", "graybox");
  const fingerprint = contentFingerprint(false, ring);
  const rule = ring.attempts.clouds![0];
  const altered = { ...rule, retainAfterRecovery: !rule.retainAfterRecovery };
  assert.notEqual(contentFingerprint(false, { ...ring, attempts: { ...ring.attempts, clouds: [altered] } }), fingerprint);
  const gates = ring.campaign.gates.map((gate) => ({ ...gate, requires: [] }));
  assert.notEqual(contentFingerprint(false, { ...ring, campaign: { ...ring.campaign, gates } }), fingerprint);
});

test("a Keep solid edited inside an assembled M3 context changes its projection, never the signed M2 game", (t) => {
  const m3 = buildReviewContext("crown", "graybox", fixtures);
  const solid = m3.levels.keep!.solids[0];
  const original = solid.min[0];
  const before = contentFingerprint(false, m3);
  t.after(() => { solid.min[0] = original; });
  solid.min[0] = original - 0.5;
  assert.notEqual(contentFingerprint(false, m3), before);
  assert.equal(LEVELS.keep.solids[0].min[0], original);
  const committed = readFileSync(FREEZE, "utf8").replace(/\r\n/g, "\n");
  assert.equal(JSON.stringify(freezeManifest(signedM2), null, 2) + "\n", committed);
  for (const [name, route] of signedM2.routes) {
    const result = checkReplay(route, signedM2.context, memoryStorage);
    assert.ok(result.ok, `${name}: ${result.ok ? "" : result.reason}`);
  }
});
