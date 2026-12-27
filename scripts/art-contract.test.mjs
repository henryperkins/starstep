import assert from "node:assert/strict";
import test from "node:test";
import { artLimits, sceneBudget } from "./art-contract.mjs";

test("v0.5 distinguishes exported art from compressed transfer and retains Pip", () => {
  assert.deepEqual(artLimits, { skykeep: 3_000_000, startup: 5_000_000, course: 6_000_000, pip: 350_000 });
});

for (const [preset, triangles, draws] of [
  ["performance", 150_000, 100], ["balanced", 250_000, 150], ["high", 450_000, 225],
]) {
  test(preset + " reports whole-frame peaks and warns without failing above target", () => {
    const frame = { triangles, draws };
    assert.deepEqual(sceneBudget(preset, [frame, frame]).warnings, []);
    const over = sceneBudget(preset, [{ ...frame, triangles: triangles + 1 }, { ...frame, draws: draws + 1 }]);
    assert.deepEqual(over.peak, { triangles: triangles + 1, draws: draws + 1 });
    assert.equal(over.warnings.length, 2);
  });
}

test("scene diagnostics reject missing measurements and never guess the preset", () => {
  for (const preset of [undefined, "unknown", "constructor"]) {
    assert.throws(() => sceneBudget(preset, [{ triangles: 1, draws: 1 }]), /preset/);
  }
  for (const frames of [[], [{}], [{ triangles: NaN, draws: 1 }], [{ triangles: 1, draws: 0 }]]) {
    assert.throws(() => sceneBudget("balanced", frames), /frame/);
  }
});
