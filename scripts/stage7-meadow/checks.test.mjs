import assert from "node:assert/strict";
import { test } from "node:test";
import { compareTraces } from "./compare.mjs";
import { checkPatch, endpoint, markerSeries, rays, variant } from "./checks.mjs";
import { filmFrame, group, paths, shots, variants } from "./routes.mjs";

test("every retained shot has a variant and an unambiguous art group", () => {
  let count = 0,
    poses = 0;
  for (const [route, frames] of Object.entries(shots)) {
    poses += Object.keys(frames).length;
    count += Object.keys(frames).length * variants[route].length;
    for (const t in frames) assert.ok(Number.isInteger(+t) && +t > 0);
  }
  assert.deepEqual([poses, count], [47, 82]);
  assert.equal(group("hedge", "portrait"), "ART-MR-V04");
  assert.equal(group("west", "desktop"), "ART-MR-V04");
  assert.equal(group("miss", "desktop"), "ART-MR-V08");
  assert.equal(group("timber", "landscape"), "ART-MR-V08");
  assert.equal(group("coins", "portrait"), "ART-MR-V07");
  assert.equal(group("coins", "desktop"), "ART-MR-V01");
});
test("the Timber branches share 585 ticks and diverge on the jump chord", () => {
  const route = (n) => ({ tickInputs: Array.from({ length: n }, (_, i) => ({ keys: ["W" + i] })) });
  const { timber, miss, coins, hedge, west } = paths({
    m2Entry: route(259),
    m2LegacyCampaign: route(1500),
    m2TimberTrail: route(608),
  });
  assert.deepEqual(timber.tickInputs.slice(0, 585), miss.tickInputs.slice(0, 585));
  assert.notDeepEqual(timber.tickInputs[585], miss.tickInputs[585]);
  assert.deepEqual(miss.tickInputs[585].keys, ["KeyW", "Space"]);
  assert.deepEqual(hedge.tickInputs.slice(0, 1254), west.tickInputs.slice(0, 1254));
  assert.equal(hedge.tickInputs[1463].command, "continue");
  assert.deepEqual(coins.tickInputs[304].keys, []);
  assert.deepEqual(coins.tickInputs[305].keys, ["KeyW"]);
});
test("motion samples have no invented ticks or mismatched profile", () => {
  assert.deepEqual(filmFrame("coins", "portrait", 305), { scene: "pickup", index: 15 });
  assert.equal(filmFrame("coins", "portrait", 306), null);
  assert.equal(filmFrame("coins", "landscape", 305), null);
  assert.deepEqual(filmFrame("miss", "landscape", 585), { scene: "tap", index: 0 });
  assert.equal(filmFrame("miss", "landscape", 584), null);
});
const trace = (yaw = 1, x = 3, enemy = 0) => [
  JSON.stringify({ player: { yaw, x }, enemies: [["e", true, 0, enemy, 0, 0]] }),
];
test("report cross-engine roundoff for patrol and yaw only", () => {
  const r = compareTraces(trace(), trace(1 + Number.EPSILON, 3, 1e-15));
  assert.deepEqual([r.compared, r.ticks, r.max], [1, 1, 1e-15]);
  assert.throws(() => compareTraces(trace(), trace(1, 3 + 1e-15)), /divergence/);
  assert.throws(() => compareTraces(trace(), trace(1.00000001)), /divergence/);
  assert.throws(() => compareTraces(trace(), []), /game ticks/);
  assert.throws(() => compareTraces(trace(), trace(1, 3, "0")), /divergence/);
});
test("post height, coin material and tree switches cannot contaminate one another", () => {
  const item = {
    calls: 12,
    triangles: 23000,
    delta: { postHeight: 0.58, rim: false, addedTrees: 0 },
  };
  variant("short", item);
  for (const key of ["original", "trees", "held", "rim"]) assert.throws(() => variant(key, item));
  item.delta.rim = true;
  variant("rim", item);
  item.delta.addedTrees = 2;
  assert.throws(() => variant("rim", item));
});
test("coin and landing samples reconcile to the projected grids", () => {
  const coin = { side: 25, hits: 486, clear: 352, pom: 19, body: 0, post: 115, hud: 0, ring: 0 };
  rays(coin);
  assert.throws(() => rays({ ...coin, clear: 467 }));
  const patch = {
    grid: Array(7).fill("........PH-"),
    samples: 77,
    visible: 56,
    hud: 7,
    inFrame: 70,
    beforeHud: 57,
    blocked: { Pip: 7 },
  };
  checkPatch(patch);
  assert.throws(() => checkPatch({ ...patch, visible: 77 }));
  assert.throws(() => checkPatch({ ...patch, beforeHud: 70 }));
});
test("a protected position or a lost save fails the return replay", () => {
  const crests = ["meadow-secret", "meadow-summit"];
  const summary = {
    ticks: 1835,
    digest: "5352966f",
    save: JSON.stringify({ stars: crests }),
    reloaded: crests,
    end: {
      course: "meadow",
      support: 0,
      mode: "play",
      health: 8,
      grounded: true,
      vz: 0,
      found: crests,
      durableFound: crests,
      saveWarning: null,
      masteryQualified: false,
    },
  };
  endpoint("hedge", summary);
  assert.throws(() => endpoint("hedge", { ...summary, reloaded: [] }));
  assert.throws(() => endpoint("hedge", { ...summary, end: { ...summary.end, support: 5 } }));
});
test("record a native occlusion, reject a new loss of the marker or an incomplete interval", () => {
  const disk = (n) => ({ pixels: n, outsideHud: n });
  const run = {
    route: "miss",
    frames: [],
    contactSeries: Array.from({ length: 30 }, (_, i) => ({
      tick: i + 585,
      pose: { support: 15, grounded: i === 29, health: 8 },
      native: disk(i === 20 ? 0 : 8),
      held: disk(i === 20 ? 0 : 7),
    })),
  };
  markerSeries(run);
  run.contactSeries[0].held = disk(0);
  assert.throws(() => markerSeries(run), /New loss/);
  run.contactSeries.shift();
  assert.throws(() => markerSeries(run));
});
