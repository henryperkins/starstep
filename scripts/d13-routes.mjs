#!/usr/bin/env node
// Offline D13 measurements. Each trip gets its own empty, in-memory Save V2 origin.
// Run with node --experimental-strip-types --import ./scripts/game-test-register.mjs scripts/d13-routes.mjs
import assert from "node:assert/strict";
import { buildReviewContext } from "../src/game/content/review-context.ts";
import { LEVELS } from "../src/game/levels.ts";
import { emberRoutes, ringRoutes, sectionRoute } from "../src/game/m3-routes.ts";
import { replayDigest } from "../src/game/replay-recording.ts";
import { playFresh } from "../src/game/tests/m3-play.ts";

function measure({ solids, checkpoints, stars }) {
  const range = (axis, surfaces = false) => {
    const i = "xyz".indexOf(axis);
    const extent = (s) => s.move?.axis === axis ? s.move.amp : 0;
    const min = Math.min(...solids.map((s) => (surfaces ? s.max : s.min)[i] - extent(s)));
    const max = Math.max(...solids.map((s) => s.max[i] + extent(s)));
    return [min, max].map((n) => Number(n.toFixed(3)));
  };
  return {
    solids: solids.length, sweptX: range("x"), sweptZ: range("z"), surfaceY: range("y", true),
    checkpoints: checkpoints.length, crests: stars.length,
    geometry: replayDigest(solids.map(({ min, max, move }) => ({ min, max, move }))),
  };
}

const results = [];
for (const [stage, course, trips] of [["ring", "clouds", ringRoutes], ["ember", "ember", emberRoutes]]) {
  const context = buildReviewContext(stage, "graybox");
  const independent = [];
  for (const trip of trips) {
    const { awards, ticks, inputs, portals } = await playFresh(trip);
    const { id, tick } = awards.at(-1);
    assert.equal(id, trip.target);
    independent.push({ id, earnedAt: tick, ticks, inputs, portals });
  }
  const expected = context.campaign.objectives.filter((o) => o.course === course).map((o) => o.id);
  assert.deepEqual(independent.map((r) => r.id).sort(), expected.sort());
  const { ticks, inputs, portals, content, identity, snapshot } = await playFresh(sectionRoute(stage));
  assert.deepEqual(snapshot.durableFound, [...identity.includedIds].sort());
  results.push({
    stage, course, m2: measure(LEVELS[course]), m3: measure(context.levels[course]), independent,
    section: { ticks, inputs, content, assets: identity.assetDigest, portals, durable: snapshot.durableFound.length },
  });
}
console.log(JSON.stringify(results, null, 2));
