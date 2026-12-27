import assert from "node:assert/strict";

// STARSTEP Art Production Contract v0.5. Decimal bytes, independent of scene complexity.
export const artLimits = Object.freeze({
  skykeep: 3_000_000,
  startup: 5_000_000,
  course: 6_000_000,
  pip: 350_000,
});

// Provisional whole-frame targets. Never change quality or reject an otherwise
// valid capture just because a scene needs investigation.
export const sceneTargets = {
  performance: { triangles: 150_000, draws: 100 },
  balanced: { triangles: 250_000, draws: 150 },
  high: { triangles: 450_000, draws: 225 },
};

export function sceneBudget(effective, frames) {
  assert.ok(Object.hasOwn(sceneTargets, effective), "Missing or unknown effective graphics preset");
  assert.ok(Array.isArray(frames) && frames.length, "Expected visible play frames");
  const target = sceneTargets[effective];
  const peak = { triangles: 0, draws: 0 };
  for (const frame of frames) {
    for (const key of Object.keys(peak)) {
      const count = frame[key];
      assert.ok(Number.isSafeInteger(count) && count > 0, "Invalid frame " + key);
      peak[key] = Math.max(peak[key], count);
    }
  }
  const warnings = Object.keys(peak).filter(key => peak[key] > target[key])
    .map(key => `${key}: ${peak[key]} above ${target[key]} on ${effective}. Profile and document the result.`);
  return { effective, samples: frames.length, target, peak, warnings };
}
