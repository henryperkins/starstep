import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import * as T from "three";
import { accents } from "@/game/art/accents";
import { surfaceContact } from "@/game/contact";
import { buildIntegratedContext } from "@/game/content/review-context";
import type { Preset } from "@/game/graphics";
import { courseFixture } from "@/game/m2-test-fixture";
import { sceneryDefaults } from "@/game/scenery";
import type { Treatment } from "@/game/production";

function setup(t: TestContext, quality: Preset = "balanced") {
  const { sim, input } = courseFixture("clouds", undefined, buildIntegratedContext());
  t.after(() => input.dispose());
  const root = new T.Group(), camera = new T.PerspectiveCamera();
  const { observe, show } = accents(root, quality);
  const mesh = root.children[0] as T.Mesh;
  const style = sceneryDefaults(quality);
  const sync = (step = 0) => {
    observe(sim, sim.mode === "play" ? step : 0, step, 0);
    sim.fx.length = 0;
  };
  function draw(key?: Treatment) {
    show(camera, style, k => !key || k === key);
    const { drawRange, attributes } = mesh.geometry;
    const n = drawRange.count / 1.5;
    assert.equal(mesh.visible, n > 0);
    assert.ok(n % 8 === 0 && n <= attributes.position.count);
    const coords = Array.from(attributes.position.array.slice(0, n * 3));
    assert.ok(coords.every(Number.isFinite));
    return coords;
  }
  const index = sim.solids.findIndex(s => s.move);
  const floor = sim.solids[index];
  const x = floor.max[0] - 0.02, z = (floor.min[2] + floor.max[2]) / 2;
  const hit = surfaceContact("impact", "clouds", index, floor, x + floor.ox, z + floor.oz, 0,
    { x: 0, y: -12.1, z: -6 }, 1 / 60);
  sync();
  return { sim, sync, draw, floor, hit, style };
}

for (const quality of ["performance", "balanced", "high"] as const) {
  test(quality + " landing strokes keep to the moving rim, survive comparison and clear at recovery", t => {
    const { sim, sync, draw, floor, hit } = setup(t, quality);
    sim.fx.push(hit);
    sync();
    const first = draw("landing");
    assert.ok(first.length);
    assert.equal(draw("stride").length, 0);
    assert.deepEqual(draw("landing"), first);
    floor.ox += 0.36;
    floor.oz -= 0.017;
    sync();
    const next = draw();
    assert.equal(first.length, next.length);
    for (let i = 0; i < next.length; i += 3) {
      assert.ok(next[i] <= floor.max[0] + floor.ox + 0.00001 && next[i] >= floor.min[0] + floor.ox - 0.00001);
      assert.ok(next[i + 2] <= floor.max[2] + floor.oz + 0.00001 && next[i + 2] >= floor.min[2] + floor.oz - 0.00001);
      assert.ok(Math.abs(next[i] - first[i] - 0.36) < 1e-5);
      assert.ok(Math.abs(next[i + 2] - first[i + 2] + 0.017) < 1e-5);
      assert.ok(Math.abs(next[i + 1] - floor.max[1] - floor.oy - 0.049) < 1e-5);
    }
    sim.effectEpoch++;
    sync();
    assert.equal(draw().length, 0);
  });
}

test("The new checkpoint, damage, stride and coin cues read events once and preserve the simulation", t => {
  const { sim, sync, draw, hit, style } = setup(t);
  sim.checkpoint = sim.level.checkpoints[0];
  sim.checkpointRank = sim.checkpoint.rank;
  sim.player.stun = 0.3;
  sim.player.action = "hurt";
  sim.fx.push({ ...hit, kind: "departure" }, { kind: "coin", x: 1, y: 2, z: 3 });
  const prior = JSON.stringify([sim.player, sim.coins, sim.checkpoint, sim.solids, ...sim.durableFound]);
  sync();
  for (const k of ["stride", "pickup", "hit", "checkpoint"] as const) assert.ok(draw(k).length);
  for (const k of ["landing", "salute"] as const) assert.equal(draw(k).length, 0);
  style.glints = false;
  assert.equal(draw("pickup").length, 0);
  assert.equal(prior, JSON.stringify([sim.player, sim.coins, sim.checkpoint, sim.solids, ...sim.durableFound]));
  for (let i = 0; i < 13; i++) sync(0.05);
  assert.equal(draw().length, 0);
  sim.fx.push({ ...hit, kind: "footstep" });
  sync();
  assert.ok(draw("stride").length);
  style.terrain = false;
  assert.equal(draw("stride").length, 0);
});

test("Streamers use the held reward clock, stop on interruption, and clear on reduced motion", t => {
  const { sim, sync, draw, hit } = setup(t);
  sim.mode = "crest";
  const crest = { kind: "star" as const, x: 0, y: 1.2, z: -1 };
  sim.fx.push(crest);
  sync();
  const pose = draw("salute");
  assert.ok(pose.length);
  sync();
  assert.deepEqual(draw("salute"), pose);
  sync(1 / 60);
  assert.notDeepEqual(draw("salute"), pose);
  sim.mode = "play";
  sync();
  assert.equal(draw().length, 0);
  sim.mode = "crest";
  sim.fx.push(crest);
  sync();
  for (let i = 0; i < 22; i++) sync(0.05);
  assert.equal(draw().length, 0);
  sim.fx.push(hit, crest);
  sync();
  assert.ok(draw().length);
  sim.prefs = { ...sim.prefs, reducedMotion: true };
  sim.fx.push(hit, crest, { kind: "stomp", x: 0, y: 1, z: -1 });
  sync(0.04);
  assert.equal(draw().length, 0);
  sim.prefs = { ...sim.prefs, reducedMotion: false };
  sync();
  assert.equal(draw().length, 0);
});
