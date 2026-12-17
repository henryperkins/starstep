import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isDeepStrictEqual } from "node:util";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { checkReplay } from "@/game/diagnostics";
import { m2Context } from "@/game/content/m2-context";
import { freezeManifest, signedM2 } from "@/game/graybox-freeze";
import { LEVELS } from "@/game/levels";
import * as m2Routes from "@/game/m2-routes";
import { m2Courtyard, m2TimberTrail } from "@/game/m2-routes";
import { replayDigest } from "@/game/replay-recording";
import { courseFixture } from "@/game/m2-test-fixture";
import { CONTACT_TUNE, HAZARD_TUNE, MOVEMENT_RULES, TUNE } from "@/game/sim";

const FREEZE = new URL("../../docs/verification/m2-graybox-freeze.json", import.meta.url);
const storage = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { storage.set(key, value); },
    removeItem: (key: string) => { storage.delete(key); },
  },
});

// A failure here means graybox geometry, camera or a legal route changed. Do not
// edit the JSON to pass: reopen the affected row in m2-graybox-freeze.md, rerun its
// fixtures and human rows, then regenerate with `npm run freeze:graybox -- --write`.
// Byte comparison after line-ending normalization: key order and formatting are signed too.
test("the committed freeze matches the live graybox", () => {
  const committed = readFileSync(FREEZE, "utf8").replace(/\r\n/g, "\n");
  assert.equal(JSON.stringify(freezeManifest(signedM2), null, 2) + "\n", committed);
});

test("signedM2 binds the M2 context to the 14 signed routes in their established order", () => {
  assert.equal(signedM2.context, m2Context);
  assert.deepEqual(signedM2.routes.map(([name]) => name), [
    "alphaRoute", "roofRoute", "meadowRoute", "ringRoute", "emberRoute", ...Object.keys(m2Routes),
  ]);
  const signed = JSON.parse(readFileSync(FREEZE, "utf8")).legalReplays;
  const live = signedM2.routes.map(([name, route]) => ({
    name, ticks: route.tickInputs.length, digest: replayDigest(route.tickInputs), manifestVersion: route.manifestVersion,
    seed: route.seed ?? null, startSave: route.startSave, expected: route.expected,
  }));
  assert.deepEqual(live, signed);
});

test("a mutated copy of an M2 support fails the freeze while the signed binding stays intact", () => {
  const committed = JSON.parse(readFileSync(FREEZE, "utf8"));
  const levels = structuredClone(LEVELS);
  levels.keep.solids[3].max[1] += 0.25;
  const copy = { ...signedM2, context: { ...m2Context, levels } };
  assert.notDeepEqual(freezeManifest(copy), committed);
  assert.deepEqual(freezeManifest(signedM2), committed);
  assert.equal(LEVELS.keep.solids[3].max[1], 1);
});

test("rest pitch is the Sim's spawn pitch", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  assert.equal(f.sim.camPitch, CHASE_CAMERA.restPitch);
  f.sim.load("meadow", false);
  assert.equal(f.sim.camPitch, CHASE_CAMERA.restPitch);
});

test("the freeze covers every course, crest and legal route", () => {
  const freeze = freezeManifest(signedM2);
  assert.deepEqual(freeze.courses.map(({ id }) => id), ["keep", "meadow", "clouds", "ember"]);
  assert.equal(freeze.courses.flatMap(({ stars }) => stars).length, 11);
  assert.equal(freeze.crestManifest.length, 11);
  assert.equal(freeze.legalReplays.length, 14);
  assert.ok(freeze.courses.every(({ solids }) => solids.every((solid, index) => solid.index === index)));
  const names = freeze.legalReplays.map(({ name }) => name);
  for (const name of ["alphaRoute", "emberRoute", "m2Campaign", "m2LegacyCampaign"]) assert.ok(names.includes(name), name);
  assert.equal(freeze.legalReplays.find(({ name }) => name === "emberRoute")?.ticks, 5460);
});

function assertMutation<T, K extends keyof T>(subject: T, key: K, value: T[K], protectedField = true) {
  const baseline = freezeManifest(signedM2);
  const original = subject[key];
  try {
    subject[key] = value;
    assert.equal(isDeepStrictEqual(freezeManifest(signedM2), baseline), !protectedField, String(key));
  } finally {
    subject[key] = original;
  }
}

test("the freeze detects a moved ordinary coin", () => {
  const coin = LEVELS.meadow.coins[0];
  assertMutation(coin, "x", coin.x + 0.25);
});

test("the freeze detects a moved red coin", () => {
  const coin = LEVELS.ember.coins.find(({ red }) => red)!;
  assertMutation(coin, "y", coin.y + 0.25);
});

test("the freeze detects an enemy patrol range change", () => {
  const enemy = LEVELS.meadow.enemies[0];
  assertMutation(enemy, "range", enemy.range + 0.25);
});

test("the freeze detects removal of the Timber Trail mastery requirement", () => {
  const crest = LEVELS.meadow.stars.find(({ id }) => id === "meadow-mastery")!;
  assertMutation(crest, "requiresMastery", false);
});

test("the freeze detects a changed mastery landing support", () => {
  const mastery = LEVELS.meadow.longJump!;
  assertMutation(mastery, "toSupport", mastery.toSupport - 1);
});

test("the freeze detects disabled Ember lava", () => {
  assertMutation(LEVELS.ember, "lava", false);
});

test("the freeze detects a change to lava damage height", () => {
  assertMutation(HAZARD_TUNE.lava, "feetHeight", HAZARD_TUNE.lava.feetHeight + 0.25);
});

test("the freeze detects movement tuning changes", () => {
  assertMutation(TUNE, "longSpeed", TUNE.longSpeed + 0.25);
});

test("the freeze detects a speed threshold that prevents Timber Trail qualification", () => {
  const baseline = freezeManifest(signedM2);
  const original = MOVEMENT_RULES.longJumpMinSpeed;
  assert.equal(checkReplay(m2TimberTrail).ok, true);
  try {
    MOVEMENT_RULES.longJumpMinSpeed = 100;
    assert.equal(checkReplay(m2TimberTrail).snapshot?.found.includes("meadow-mastery"), false);
    assert.equal(isDeepStrictEqual(freezeManifest(signedM2), baseline), false, "long jump eligibility");
  } finally {
    MOVEMENT_RULES.longJumpMinSpeed = original;
  }
});

test("the freeze detects jump release and wall rearm tuning changes", () => {
  assertMutation(MOVEMENT_RULES, "jumpReleaseVelocityScale", 0.75);
  assertMutation(MOVEMENT_RULES, "jumpReleaseGravityScale", 2);
  assertMutation(MOVEMENT_RULES, "wallRearmSeconds", 0.25);
});

test("the freeze detects changed ground contact reach", () => {
  assertMutation(CONTACT_TUNE, "snapGroundReach", 0.35);
});

test("the freeze detects a change to the camera lens", () => {
  const lens: { fov: number } = CAMERA_LENS;
  assertMutation(lens, "fov", lens.fov + 1);
});

test("the freeze detects a different chase distance", () => {
  assertMutation(CHASE_CAMERA, "distance", CHASE_CAMERA.distance + 0.25);
});

test("the freeze detects a shifted camera target", () => {
  assertMutation(CHASE_CAMERA, "targetOffsetY", CHASE_CAMERA.targetOffsetY + 0.25);
});

test("the freeze detects moved platform edges", () => {
  const platform = LEVELS.meadow.solids[0];
  assertMutation(platform.max, 1, platform.max[1] + 0.25);
});

test("the freeze detects a moved practice marker", () => {
  const stripe = LEVELS.meadow.props.find((prop) => prop.k === "marker")!;
  assertMutation(stripe, "z", stripe.z + 0.25);
});

test("the freeze detects a moved route landmark", () => {
  const fountain = LEVELS.keep.props.find((prop) => prop.k === "fountain")!;
  assertMutation(fountain, "x", fountain.x + 0.25);
});

test("the freeze detects a changed replay expectation", () => {
  assertMutation(m2Courtyard.expected, "found", ["keep-roof"]);
});

test("the freeze detects a changed replay input", () => {
  assertMutation(m2Courtyard.tickInputs[0], "keys", ["KeyG"]);
});

test("the freeze detects a changed replay starting save", () => {
  assertMutation(m2Courtyard, "startSave", { v: 1, stars: ["keep-roof"], muted: false });
});

test("the freeze permits material and decorative geometry changes", () => {
  const arch = LEVELS.keep.props.find((prop) => prop.k === "arch")!;
  const tree = LEVELS.keep.props.find((prop) => prop.k === "tree")!;
  assertMutation(LEVELS.keep.solids[0], "mat", "wood", false);
  assertMutation(arch, "tint", "#f6cd6f", false);
  assertMutation(tree, "x", tree.x + 2, false);
});
