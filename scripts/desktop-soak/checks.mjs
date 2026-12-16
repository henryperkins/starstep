import assert from "node:assert/strict";

// Independent of the chosen candidate's replay and save writer.
export const m2Ids = Object.freeze([
  "clouds-far", "clouds-reds", "ember-reds", "ember-vault", "keep-courtyard", "keep-lookout",
  "keep-roof", "meadow-mastery", "meadow-reds", "meadow-secret", "meadow-summit",
]);

export function assertCampaign(fixture) {
  assert.equal(fixture.startSave, null);
  assert.equal(fixture.verified, true, fixture.reason);
  const { result, expected, persisted } = fixture;
  assert.deepEqual(expected.found, m2Ids);
  assert.deepEqual(result.found, expected.found);
  assert.deepEqual(result.durableFound, expected.found);
  assert.equal(result.mode, "play");
  assert.equal(result.course, "keep");
  assert.equal(result.saveWarning, null);
  assert.equal(persisted.v, 1);
  assert.equal(persisted.muted, false);
  assert.equal(persisted.stars.length, 11);
  assert.equal(new Set(persisted.stars).size, 11);
  assert.deepEqual(persisted.stars.slice().sort(), expected.found);
}

export function groundedView(record, hero = { model: "craft" }) {
  const { state, camera, assets, renderer, canvas, viewport } = record;
  const { x, y, z, support, grounded, vx, vy, vz } = state;
  assert.ok(grounded && support >= 0 && vx === 0 && vy === 0 && vz === 0 && state.mode === "play",
    "expected a stationary, grounded arrival: " + JSON.stringify(state));
  const expected = { pipModel: hero.model, skykeep: state.course === "keep" ? "illustrated" : null };
  if (hero.model === "production") {
    assert.match(hero.sha256, /^[a-f0-9]{64}$/);
    expected.pipSha256 = hero.sha256;
  } else assert.equal(hero.model, "craft");
  assert.deepEqual(assets, expected);
  assert.ok([x, y, z, camera.fov, camera.aspect, camera.eye.x, camera.eye.y, camera.eye.z,
    camera.look.x, camera.look.y, camera.look.z].every(Number.isFinite), "missing player or camera coordinates");
  return { spawn: { x, y, z, grounded, support }, camera, assets, renderer, canvas, viewport };
}

// The 46-pixel control isolated the roof. A larger upward turn also uploaded
// the pennant. Match the measured camera, then require identical later views.
export function assertTurretView(record, first, hero) {
  const view = groundedView(record, hero);
  const { eye, look, fov, aspect } = view.camera;
  assert.equal(record.state.course, "keep");
  assert.deepEqual(look, { x: 0, y: 1, z: 16 });
  assert.ok(fov === 52 && aspect === 1.6 &&
    Math.hypot(eye.x, eye.y - 2.031682338211315, eye.z - 21.605856897301503) < 1e-6,
    "expected the narrow turret view: " + JSON.stringify(view.camera));
  assert.deepEqual(view, groundedView(first, hero), "turret view changed across renderer lifetimes");
}

const exceeds = (current, prior) =>
  current.geometries > prior.geometries || current.textures > prior.textures;

// A lower initial count on a new renderer must not hide growth on that
// renderer. Conversely, never reset the session baseline on remount.
export function createResourceCheck(hero) {
  const baselines = {};
  const perRenderer = {};
  const views = {};
  function compare(ready, repeated, generation) {
    const key = ready.state.course + "/" + ready.state.mode;
    const view = groundedView(ready, hero);
    assert.equal(repeated.state.course, ready.state.course);
    assert.deepEqual(groundedView(repeated, hero), view, key + " warmed pair must have identical views");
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
