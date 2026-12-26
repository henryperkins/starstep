import { strict as assert } from "node:assert";
import { test } from "node:test";
import { buildRing } from "@/game/content/ring";
import { buildEmber } from "@/game/content/ember";
import { integratedContext } from "@/game/levels";
import { LEVELS, plat, type Level } from "@/game/levels";
import { courseFixture } from "@/game/test-fixture";

// Isolate two broad surfaces under the live movement, gravity and ledge rules.
// Test acquisitions separately, from the title, without moving the player.
type Move = "long" | "jump";
function cross(move: Move, run: number, gap: number, rise: number) {
  const solids = [plat(0, 0, 6, 12, 12, 2, "cloud"), plat(0, rise, -gap - 10, 12, 20, 2, "cloud")];
  const clouds = { ...LEVELS.clouds, solids, stars: [], coins: [], enemies: [], cues: [], checkpoints: [] };
  const { sim, tick, input } = courseFixture("clouds", { x: 0, y: 0.6, z: 5 },
    { ...integratedContext, levels: { ...integratedContext.levels, clouds } });
  try {
    const p = sim.player;
    tick([], 5);
    tick(["KeyW"], run);
    const start = p.pos.y, takeoff = p.support;
    assert.ok(p.grounded && p.pos.z > 0.15 && p.pos.z < 0.70);
    assert.equal(takeoff, 0);
    tick(move === "long" ? ["KeyW", "ShiftLeft", "Space"] : ["KeyW", "Space"]);
    assert.equal(p.action, move);
    let high = p.pos.y;
    for (let i = 1; i < 90 && !p.grounded && p.pos.y > -5; i++) {
      tick(["KeyW", "Space"]);
      // A grab can rescue a short jump. Measure direct landings separately.
      if (String(p.action) === "ledge") return { landed: false, apex: high - start };
      high = Math.max(high, p.pos.y);
    }
    return { landed: p.grounded && p.support === 1, apex: high - start };
  } finally {
    input.dispose();
  }
}

test("held jump and long jump retain their measured apex heights", () => {
  for (const [move, height] of [["jump", 1.77], ["long", 0.626]] as const) {
    const { apex, landed } = cross(move, 46, 2, 0);
    assert.ok(landed && Math.abs(apex - height) < 0.005, move + " apex " + apex);
  }
});

function checkGaps(level: Level, move: Move, route: number[], envelope: Map<number, number>) {
  const runs = [43, 44, 45, 46, 47, 48];
  for (const [rise, reach] of envelope) {
    assert.ok(runs.every((run) => cross(move, run, reach, rise).landed), "lower reach at rise " + rise);
    assert.ok(runs.some((run) => !cross(move, run, reach + 0.02, rise).landed), "upper reach at rise " + rise);
  }
  for (let i = 1; i < route.length; i++) {
    const from = level.solids[route[i - 1]], to = level.solids[route[i]];
    const gap = from.min[2] - to.max[2];
    const rise = Number((to.max[1] - from.max[1]).toFixed(3));
    const reach = envelope.get(rise);
    const label = level.name + " " + route[i - 1] + " to " + route[i];
    assert.ok(reach && gap > 0 && gap <= reach * (i === 1 ? 0.70 : 0.85), label);
  }
}

test("Ring gaps stay inside the reliable long-jump envelope when the shuttle is aligned", () => {
  checkGaps(buildRing().level, "long", [0, 1, 2, 3, 4, 5], new Map([[0, 5.51], [0.25, 5.31]]));
});

test("Ember lava steps stay inside the reliable held-jump envelope", () => {
  checkGaps(buildEmber().level, "jump", [0, 3, 4, 5], new Map([[0.5, 4.49], [0.6, 4.38]]));
});
