import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, InstancedMesh } from "three";
import { beds, courtyardBlooms } from "@/game/art/courtyard-blooms";
import { courtTrim } from "@/game/art/court-trim";
import { courtyardCollection } from "@/game/restoration";
import { courseFixture } from "@/game/test-fixture";
import { restoredCourt, restorationChange } from "@/game/restoration";
import { Sim } from "@/game/sim";

test("each local Skykeep pickup can open the first bed in place", () => {
  for (const id of ["keep-courtyard", "keep-roof", "keep-lookout"]) {
    const { sim, input, tick } = courseFixture("keep");
    const crest = sim.stars.find(s => s.id === id)!;
    Object.assign(sim.player.pos, { x: crest.x, y: crest.y, z: crest.z });
    const before = restoredCourt(sim.durableFound);
    tick();
    assert.equal(sim.mode, "crest");
    assert.equal(sim.level.id, "keep");
    const court = restoredCourt(sim.durableFound);
    assert.deepEqual(court.ids, [id]);
    assert.equal(restorationChange(before, court).newBeds, 1);
    assert.equal(restorationChange(undefined, court).newBeds, 0);
    input.dispose();
  }
});

test("denial and multiple pending seals collapse to one visual change after verified retry", () => {
  const { sim, input, tick, denyWrites, access, flush } = courseFixture("keep");
  const initial = restoredCourt(sim.durableFound);
  denyWrites(true);
  for (const crest of sim.stars) {
    Object.assign(sim.player.pos, { x: crest.x, y: crest.y, z: crest.z });
    tick();
    assert.equal(sim.mode, "crest");
    assert.deepEqual(restoredCourt(sim.durableFound), initial);
    sim.continueFromCrest();
  }
  assert.equal(sim.found.size, 3);
  sim.retrySave();
  flush(sim);
  assert.equal(sim.durableFound.size, 0);
  denyWrites(false);
  sim.retrySave();
  flush(sim);
  const first = restoredCourt(sim.durableFound);
  assert.equal(first.count, 3);
  assert.equal(restorationChange(initial, first).newBeds, first.beds);
  sim.retrySave();
  flush(sim);
  assert.equal(restorationChange(first, restoredCourt(sim.durableFound)).newBeds, 0);
  const loaded = restoredCourt(new Sim(access).durableFound);
  assert.deepEqual(first, loaded);
  assert.equal(restorationChange(undefined, loaded).newBeds, 0);
  input.dispose();
});

test("same collection yields identical geometry across acquisition orders and reduced motion", () => {
  const a = restoredCourt(new Set(courtyardCollection.ids));
  const b = restoredCourt(new Set(["out-of-scope", ...courtyardCollection.ids.slice().reverse()]));
  assert.deepEqual(a, b);
  assert.equal(a.beds, beds.length);
  assert.equal(a.complete, true);
  assert.equal(a.finale, true);
  function scene(still: boolean) {
    const root = new Group();
    const draw = courtyardBlooms(root);
    draw(restoredCourt(new Set()), 0, true);
    draw(still ? b : a, 2, still);
    const flowers = root.getObjectByName("courtyard-blooms") as InstancedMesh;
    const initial = flowers.instanceMatrix.array.slice();
    draw(still ? b : a, 4, still);
    const end = flowers.instanceMatrix.array.slice();
    if (still) assert.deepEqual(initial, end);
    else assert.notDeepEqual(initial, end);
    assert.equal(root.children.length, 1);
    assert.equal(flowers.count, beds.length * 9);
    flowers.dispose();
    flowers.geometry.dispose();
    return end;
  }
  assert.deepEqual(scene(false), scene(true));
});

test("a campaign finale and full collection acknowledge independently with either one last", () => {
  const collection = { ids: ["first", "optional", "last"], finale: "last" };
  const state = (...ids: string[]) => restoredCourt(new Set(ids), collection);
  const before = state("first");
  const finale = state("first", "last");
  const full = state("last", "optional", "first");
  assert.equal(before.finale, false);
  assert.equal(finale.finale, true);
  assert.equal(finale.complete, false);
  assert.equal(restorationChange(before, finale).finale, true);
  assert.equal(restorationChange(finale, full).finale, false);
  assert.equal(restorationChange(finale, full).complete, true);
  const both = restorationChange(state("first", "optional"), full);
  assert.ok(both.finale && both.complete);
  const reload = restorationChange(undefined, full);
  assert.ok(!reload.finale && !reload.complete);
  assert.ok(full.finale && full.complete);
  const site = new Group(), facade = new Group();
  site.add(facade);
  const show = courtTrim(site, facade);
  show(before, 1, false);
  assert.equal(site.getObjectByName("collection-frame")?.visible, false);
  assert.equal(site.getObjectByName("finale-crown"), undefined);
  show(finale, 2, false);
  const crown = site.getObjectByName("finale-crown");
  assert.ok(crown?.visible);
  assert.ok(site.getObjectByName("finale-constellations")?.visible);
  assert.equal(site.getObjectByName("collection-frame")?.visible, false);
  show(full, 3, true);
  assert.equal(site.getObjectByName("finale-crown"), crown);
  assert.ok(site.getObjectByName("collection-frame")?.visible);
  const banners = site.getObjectByName("courtyard-pennants") as InstancedMesh;
  assert.equal(banners.count, 3);
  show(restoredCourt(new Set(courtyardCollection.ids.slice(0, -1))), 4, true);
  assert.equal(crown.visible, false);
  assert.equal(site.getObjectByName("finale-constellations")?.visible, false);
  assert.equal(site.getObjectByName("collection-frame")?.visible, false);
  show(restoredCourt(new Set()), 5, true);
  assert.equal(banners.count, 0);
  assert.equal(site.getObjectByName("collection-frame")?.visible, false);
});
