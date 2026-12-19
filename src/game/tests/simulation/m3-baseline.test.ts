import assert from "node:assert/strict";
import { test } from "node:test";
import { emberRoutes, otherVaultExit, ringRetry, ringRoutes, sectionRoute, type SectionRoute } from "@/game/m3-routes";
import { replayDigest } from "@/game/replay-recording";
import { playFresh } from "@/game/tests/m3-play";

const trip = (routes: SectionRoute[], id: string) => routes.find((route) => route.target === id)!;
// Measured on db63b5e, before wall climb and ledge grab: total ticks, the tick of the last
// award, and a digest of course, position and action on every tick.
const BASELINE: [string, () => SectionRoute, number, number, string][] = [
  ["clouds-far", () => trip(ringRoutes, "clouds-far"), 2104, 2025, "2ca4660f"],
  ["clouds-secret", () => trip(ringRoutes, "clouds-secret"), 2045, 1993, "c53e9f27"],
  ["clouds-reds", () => trip(ringRoutes, "clouds-reds"), 2743, 2708, "18c5219c"],
  ["clouds-mastery", () => trip(ringRoutes, "clouds-mastery"), 2048, 2013, "5c8b0763"],
  ["ring retry", () => ringRetry, 2404, 2324, "ebc4ee35"],
  ["ember-vault", () => trip(emberRoutes, "ember-vault"), 5222, 5128, "301fc28d"],
  ["ember-secret", () => trip(emberRoutes, "ember-secret"), 4976, 4928, "7fb3b91d"],
  ["ember-reds", () => trip(emberRoutes, "ember-reds"), 5142, 5107, "624f7dbf"],
  ["ember-mastery", () => trip(emberRoutes, "ember-mastery"), 5251, 5209, "befd89a1"],
  ["other vault exit", () => otherVaultExit, 5222, 5128, "6cff29d1"],
  ["ring section", () => sectionRoute("ring"), 8884, 8848, "e39ce85a"],
  ["ember section", () => sectionRoute("ember"), 13111, 13076, "dc2540a0"],
];

test("every recorded M3 route plays tick for tick as it did before the new moves", async () => {
  for (const [name, route, ticks, lastAward, digest] of BASELINE) {
    const trace: unknown[] = [];
    const result = await playFresh(route(), (sim) => {
      const p = sim.player;
      trace.push([sim.level.id, p.pos.x, p.pos.y, p.pos.z, p.action]);
    });
    assert.equal(result.ticks, ticks, name);
    assert.equal(result.awards.at(-1)?.tick, lastAward, name);
    assert.equal(replayDigest(trace), digest, name);
  }
});
