import assert from "node:assert/strict";

// Fixed keyboard runs shared by the native characterization and browser checks.
// Each entry is [number of 60 Hz ticks, ...held KeyboardEvent codes].
export const approach = camera => [
  [25], [102, "KeyA", "KeyW"], camera === "smart" ? [154, "KeyD", "KeyW"] : [154, "KeyW"],
  [1, "KeyG"], [25],
];
export const lookout = camera => {
  const up = camera === "smart" ? "KeyA" : "KeyW";
  return [[25], [126, "KeyD"], [19, "KeyD", "Space"], [18, "Space"], [4], [2, "KeyA"],
    [21, up, "Space"], [23, "Space"], [3], [20, up, "Space"], [33, "Space"], [84]];
};
export const climb = [
  [130, "KeyW"], [36, "KeyW", "Space"], [35, "KeyW"], [36, "KeyW", "Space"],
  [20, "KeyW"], [17],
];
export const summit = [
  ...climb.slice(0, 4), [34, "KeyW"], [36, "KeyW", "Space"], [10, "KeyW"], [11, "KeyW", "Space"], [96],
];
export const afterFall = [[8, "KeyW"], [36, "KeyW", "Space"], [10, "KeyW"], [14, "KeyW", "Space"], [92]];
export const sevenReds = [
  [410], [59, "KeyS"], [17], [91, "KeyS"], [39, "KeyS", "Space"], [88, "KeyS"], [39, "KeyS", "Space"],
  [24, "KeyS"], [20], ...Array.from({ length: 4 }, () => [[12, "KeyA", "KeyW"], [1]]).flat(),
  [33, "KeyA", "Space"], [28], [14, "KeyA", "KeyW", "Space"], [26, "KeyW", "Space"], [25], [4, "KeyW"],
  ...[16, 17, 17].flatMap(n => [[22, "KeyW", "KeyD", "Space"], [n, "Space"], [26]]),
  [27, "KeyW", "KeyD", "Space"], [24, "Space"], [26],
];

export const lastRed = [
  [57, "KeyS", "KeyD"], [91, "KeyS"], [22], [14, "KeyW"], [17], [6, "ShiftLeft", "Space"], [32, "Space"], [33],
];
export const altar = [[61, "KeyS", "KeyA"], [31, "KeyS"], [25, "Space"], [30]];

// The browser serializes this predicate for waitForFunction. Smart Follow
// turns toward the courtyard during the run. W may now travel almost due west.
export function retryRun(start, state = window.__controlsTest.snapshot()) {
  return state.mode === "play" && state.course === start.course && state.grounded &&
    state.action === "run" && Math.hypot(state.x - start.x, state.z - start.z) > .35;
}

export function checkRecovery(samples, reds) {
  const first = samples[0];
  assert.ok(first?.grounded && first.health === 8 && first.reds === reds, "wrong run before the fall");
  assert.deepEqual(first.checkpoint, { x: 0, y: 3.1, z: -9, yaw: 0 }, "expected meadow-c2");
  const damageIndex = samples.findIndex(s => s.health !== 8);
  assert.ok(damageIndex > 0 && samples[damageIndex].health === 6, "missing two-point damage");
  assert.ok(samples.slice(1, damageIndex).some(s => !s.grounded && s.y < 0), "missing fall");
  assert.equal(samples[damageIndex].grounded, false, "damage must precede the grounded return");
  const landingIndex = samples.findIndex((s, i) => i > damageIndex && s.grounded);
  assert.ok(landingIndex > damageIndex, "missing grounded recovery");
  const landed = samples[landingIndex];
  if (first.ms !== undefined) {
    assert.ok(landed.ms >= first.ms && landed.ms - first.ms < 10000, "timed out during recovery");
  }
  for (const s of samples.slice(0, landingIndex + 1)) {
    assert.equal(s.course, "meadow");
    assert.equal(s.mode, "play");
    assert.equal(s.checkpointRank, 2);
    assert.equal(s.reds, reds);
    for (const field of ["coins", "checkpoint", "found", "durableFound", "masteryQualified"]) {
      assert.deepEqual(s[field], first[field], field + " changed at " + s.tick);
    }
  }
  assert.equal(landed.support, 2);
  assert.equal(landed.health, 6);
  // The checkpoint is in the air above the terrace. Test the touchdown
  // against its top (2.15) plus Pip's half-height (0.58), not spawn Y.
  assert.ok(Math.hypot(landed.x - first.checkpoint.x, landed.z - first.checkpoint.z) < .15 &&
    Math.abs(landed.y - 2.73) < .001, "landed away from meadow-c2");
  return { damageIndex, landingIndex, landed };
}
