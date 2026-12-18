import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { resolveHero } from "../stage7-assets/hero-profile.mjs";

// This child process uses the candidate's alias resolver, even when the QA
// runner lives in another checkout. The page must independently match it.
export async function candidateSection(stage, treatment) {
  const { sectionRoute } = await import("@/game/m3-routes");
  const { buildReviewContext, reviewSummary } = await import("@/game/content/review-context");
  const { replayDigest } = await import("@/game/replay-recording");
  const { DEFAULT_SETTINGS_V2 } = await import("@/game/save-v2");
  const route = sectionRoute(stage);
  const context = buildReviewContext(stage, treatment);
  const identity = reviewSummary(context, treatment);
  assert.equal(identity.campaign, "m3-16");
  assert.equal(identity.stage, stage);
  assert.equal(identity.treatment, treatment);
  sectionIds(identity);
  assert.equal(route.stage, stage);
  assert.equal(route.startSave, null);
  assert.deepEqual(route.expected.found, [...identity.includedIds].sort());
  const { keep } = context.levels;
  const gates = Object.fromEntries(keep.doors.map(({ course, x, z }) => [
    course, { x, z, lane: x === 0 ? 4 : x }, // pass to the right of the fountain
  ]));
  assert.deepEqual(Object.keys(gates), context.boundOrder.slice(1));
  const bounds = {};
  for (const course of context.boundOrder) {
    const { spawn, solids } = context.levels[course];
    // Use the clear part of the starting platform. Ember's practice walls
    // begin just north of the court. A traversal must stay south of them.
    const floor = solids[0];
    const span = { keep: 3, meadow: 3.8, clouds: 3.2, ember: 3 }[course];
    const depth = { keep: 3, meadow: 12.5, clouds: 9.5, ember: 1.8 }[course];
    const x = Math.min(span, floor.max[0] - 1.5, -floor.min[0] - 1.5);
    const front = Math.max(spawn.z - depth, floor.min[2] + 1.5);
    const back = Math.min(spawn.z + (course === "keep" ? 2 : 0), floor.max[2] - 1.5);
    assert.ok(x > 1 && back > front, "Missing safe traversal for " + course);
    bounds[course] = { x, front, back };
  }
  const skykeep = context.assets.keep.some((file) => file.endsWith("basin.glb")) ? "illustrated" : null;
  assert.equal(skykeep, treatment === "illustrated" ? "illustrated" : null);
  return { identity, gates, bounds, skykeep, assets: context.assets, settings: DEFAULT_SETTINGS_V2,
    inputs: replayDigest(route.tickInputs), ticks: route.tickInputs.length };
}

export function soakBinding({ profile, hero: mode, art }, checkout = resolve(import.meta.dirname, "../.."), ambient = process.env) {
  const m2 = profile === "m2-study" || profile === "m2-production";
  assert.ok(m2 || ["ring", "ember", "crown", "integrated"].includes(profile), "Unknown soak profile");
  if (m2) assert.ok(mode === undefined && art === undefined, "M2 profiles already name their hero and treatment");
  else {
    assert.ok(["study", "production"].includes(mode), "Choose --hero study or production for M3");
    assert.ok(["graybox", "illustrated"].includes(art), "Choose --art graybox or illustrated for M3");
    if (profile === "integrated") assert.equal(art, "illustrated", "Integrated requires illustrated areas");
  }
  const review = !m2 && profile !== "integrated";
  const env = { VITE_STARSTEP_REVIEW_STAGE: review ? profile : "", VITE_STARSTEP_REVIEW_ART: review ? art : "" };
  for (const [key, value] of Object.entries(env)) {
    assert.ok(!ambient[key] || ambient[key] === value, key + " conflicts with the requested profile");
  }
  let section = null;
  if (!m2) {
    const probe = spawnSync(process.execPath, [
      "--experimental-strip-types", "--import", "./scripts/game-test-register.mjs", "--input-type=module", "--eval",
      `import { candidateSection } from ${JSON.stringify(import.meta.url)};
       console.log(JSON.stringify(await candidateSection(process.argv[1], process.argv[2])));`, profile, art,
    ], { cwd: checkout, encoding: "utf8", windowsHide: true });
    assert.equal(probe.status, 0, probe.stderr || probe.error?.message);
    section = JSON.parse(probe.stdout);
    section.music = Object.fromEntries(section.identity.courses.map((course) => [
      course, section.assets[course].filter((file) => file.endsWith(".mp3"))
        .map((file) => createHash("sha256").update(readFileSync(join(checkout, file))).digest("hex")).sort(),
    ]));
  }
  let hero = resolveHero(m2 ? profile : "m2-" + mode, checkout);
  if (!m2 && mode === "study") {
    const path = "docs/preproduction/specimens/pip-craft/pip-craft.glb";
    const sha256 = createHash("sha256").update(readFileSync(join(checkout, path))).digest("hex");
    assert.equal(sha256, "86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81", "Study Pip revision changed");
    hero = { model: "craft", url: "/" + path, sha256 };
  }
  const order = section?.identity.courses.slice(1) ?? ["meadow", "clouds", "ember"];
  const scope = review ? "Partial M3 course evidence only" : m2 ? "M2" : "Integrated M3";
  return { hero, section, env, order, warmup: 2 * order.length, scope };
}

// Independent of the chosen candidate's replay and save writer.
export const m2Ids = Object.freeze([
  "clouds-far", "clouds-reds", "ember-reds", "ember-vault", "keep-courtyard", "keep-lookout",
  "keep-roof", "meadow-mastery", "meadow-reds", "meadow-secret", "meadow-summit",
]);

// The section and its own replay can agree on an incomplete campaign. Check
// both against the independent course and crest lists before measuring either.
function sectionIds({ stage, campaign, courses, includedIds }) {
  const order = ["keep", "meadow", "clouds", "ember", "crown"];
  const size = { ring: 3, ember: 4, crown: 5, integrated: 5 }[stage];
  assert.ok(Number.isInteger(size), "Unknown M3 stage");
  assert.equal(campaign, "m3-16");
  assert.deepEqual(courses, order.slice(0, size));
  const ids = [...m2Ids, "clouds-secret", "clouds-mastery", "ember-secret", "ember-mastery", "crown-finale"]
    .filter((id) => courses.includes(id.split("-")[0])).sort();
  assert.deepEqual([...includedIds].sort(), ids, "Wrong M3 objectives for " + stage);
  return ids;
}

export function assertCampaign(fixture, section = null) {
  assert.equal(fixture.startSave, null);
  assert.equal(fixture.verified, true, fixture.reason);
  const { result, expected, persisted } = fixture;
  const ids = section ? sectionIds(section.identity) : m2Ids;
  assert.deepEqual(expected.found, ids);
  assert.deepEqual(result.found, expected.found);
  assert.deepEqual(result.durableFound, expected.found);
  assert.equal(result.mode, "play");
  assert.equal(result.course, "keep");
  assert.equal(result.saveWarning, null);
  if (section) {
    assert.deepEqual(fixture.identity, section.identity);
    assert.equal(result.health, 8);
    assert.equal(result.pendingConfirm, null);
    assert.deepEqual(fixture.portals, section.identity.courses.filter((id) => id === "clouds" || id === "ember"));
    assert.equal(fixture.content, section.identity.content);
    assert.equal(fixture.inputs, section.inputs);
    assert.equal(fixture.ticks, section.ticks);
    assert.deepEqual(fixture.pending, {});
    assert.deepEqual(fixture.awards.map(({ id }) => id).sort(), ids);
    assert.equal(persisted.v, 2);
    assert.equal(persisted.campaign, "m3-16");
    assert.ok(Number.isSafeInteger(persisted.revision) && persisted.revision > 0);
    assert.deepEqual(persisted.legacyAccess, []);
    assert.deepEqual(persisted.migration, { confirmedV1Ids: [], watchV1: true });
    assert.deepEqual(persisted.settings, section.settings);
    assert.equal(persisted.completed, ids.includes("crown-finale"));
  } else {
    assert.equal(persisted.v, 1);
    assert.equal(persisted.muted, false);
  }
  assert.equal(persisted.stars.length, ids.length);
  assert.equal(new Set(persisted.stars).size, ids.length);
  assert.deepEqual(persisted.stars.slice().sort(), expected.found);
}

export function assertIdentity(record, hero, section) {
  const { state, assets, review } = record;
  assert.deepEqual(review ?? null, section?.identity ?? null, "Running build differs from the selected bindings");
  if (section) assert.ok(section.identity.courses.includes(state.course), "Unbound course");
  const skykeep = section ? section.skykeep : "illustrated";
  const expected = { pipModel: hero.model, skykeep: state.course === "keep" ? skykeep : null };
  if (section) {
    const illustrated = section.identity.treatment === "illustrated";
    expected.ringArt = illustrated && state.course === "clouds" ? "illustrated" : null;
    expected.emberArt = illustrated && state.course === "ember" ? "illustrated" : null;
    expected.musicSha256 = state.mode === "title" ? [] : section.music[state.course];
  }
  assert.ok(hero.model === "production" || hero.model === "craft");
  if (section || hero.model === "production") {
    assert.match(hero.sha256, /^[a-f0-9]{64}$/);
    expected.pipSha256 = hero.sha256;
  }
  assert.deepEqual(assets, expected);
}

export function groundedView(record, hero = { model: "craft" }, section = null) {
  const { state, camera, assets, renderer, canvas, viewport } = record;
  const { x, y, z, support, grounded, vx, vy, vz } = state;
  assert.ok(grounded && support >= 0 && vx === 0 && vy === 0 && vz === 0 && state.mode === "play",
    "expected a stationary, grounded arrival: " + JSON.stringify(state));
  assertIdentity(record, hero, section);
  assert.ok([x, y, z, camera.fov, camera.aspect, camera.eye.x, camera.eye.y, camera.eye.z,
    camera.look.x, camera.look.y, camera.look.z].every(Number.isFinite), "missing player or camera coordinates");
  return { spawn: { x, y, z, grounded, support }, camera, assets, renderer, canvas, viewport };
}

// The 46-pixel control isolated the roof. A larger upward turn also uploaded
// the pennant. Match the measured camera, then require identical later views.
export function assertTurretView(record, first, hero, section) {
  const view = groundedView(record, hero, section);
  const { eye, look, fov, aspect } = view.camera;
  assert.equal(record.state.course, "keep");
  assert.deepEqual(look, { x: 0, y: 1, z: 16 });
  assert.ok(fov === 52 && aspect === 1.6 &&
    Math.hypot(eye.x, eye.y - 2.031682338211315, eye.z - 21.605856897301503) < 1e-6,
    "expected the narrow turret view: " + JSON.stringify(view.camera));
  assert.deepEqual(view, groundedView(first, hero, section), "turret view changed across renderer lifetimes");
}

const exceeds = (current, prior) =>
  current.geometries > prior.geometries || current.textures > prior.textures;

// A lower initial count on a new renderer must not hide growth on that
// renderer. Conversely, never reset the session baseline on remount.
export function createResourceCheck(hero, section) {
  const baselines = {};
  const perRenderer = {};
  const views = {};
  function compare(ready, repeated, generation) {
    const key = ready.state.course + "/" + ready.state.mode;
    const view = groundedView(ready, hero, section);
    assert.equal(repeated.state.course, ready.state.course);
    assert.deepEqual(groundedView(repeated, hero, section), view, key + " warmed pair must have identical views");
    if (views[key]) assert.deepEqual(view, views[key], key + " warmed samples must have identical views");
    const first = ready.metrics;
    const second = repeated.metrics;
    const rising = exceeds(second, first);
    if (!rising) {
      assert.ok(!exceeds(first, second), key + " unsettled resource pair: " + JSON.stringify([first, second]));
      // Commit a reference only after two matching geometry and texture counts.
      views[key] ??= view;
      baselines[key] ??= first;
      (perRenderer[generation] ??= {})[key] ??= first;
    }
    const baseline = baselines[key] ?? first;
    const generationBaseline = perRenderer[generation]?.[key] ?? first;
    return [first, second].map((counts, index) => ({
      growth: (index === 1 && rising) || exceeds(counts, baseline) || exceeds(counts, generationBaseline),
      baseline, generationBaseline, view,
    }));
  }
  return { baselines, perRenderer, compare };
}
