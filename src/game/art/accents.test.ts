import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import * as T from "three";
import { accents } from "@/game/art/accents";
import { surfaceContact } from "@/game/contact";
import { buildIntegratedContext } from "@/game/content/review-context";
import type { Preset } from "@/game/graphics";
import { courseFixture } from "@/game/m2-test-fixture";
import { sceneryDefaults } from "@/game/scenery";
import { isWorldArt, type Treatment } from "@/game/production";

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
  // Keep the original brush fixtures on their pinned treatment set.
  function draw(key?: Treatment, focus?: Treatment) {
    show(camera, style, k => isWorldArt(k) ? k === focus : !key || k === key);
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
  return { sim, sync, draw, floor, hit, style, root, mesh };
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

for (const quality of ["performance", "balanced", "high"] as const) {
  test(quality + " cut tips stay inside the moving rim and keep distinct paints for eight supports", t => {
    const { sim, sync, draw, hit, style, root, mesh, floor } = setup(t, quality);
    style.terrain = true;
    const inks = new Set<string>();
    for (const mat of ["grass", "stone", "wood", "crate", "brick", "sand", "cloud", "roof"] as const) {
      sim.effectEpoch++;
      floor.mat = mat;
      sim.fx.push({ ...hit, surface: mat });
      sync();
      sync(0.108);
      const prior = draw("landing");
      const next = draw("landing", "footwork"), color = mesh.geometry.getAttribute("color");
      assert.notDeepEqual(next, prior);
      inks.add(Array.from(color.array.slice(0, next.length)).join());
      assert.deepEqual(draw("landing"), prior);
      assert.deepEqual(draw("landing", "footwork"), next);
      assert.equal(root.children.length, 1);
      floor.ox -= 0.72;
      floor.oy += 0.06;
      const drift = draw("landing", "footwork");
      let lifted = false;
      for (let i = 0; i < next.length; i += 3) {
        assert(Math.abs(drift[i] - next[i] + 0.72) < 0.00001);
        assert(Math.abs(drift[i + 1] - next[i + 1] - 0.06) < 0.00001);
        assert(drift[i] <= floor.max[0] + floor.ox + 0.00001 && drift[i] >= floor.min[0] + floor.ox - 0.00001);
        assert(drift[i + 2] <= floor.max[2] + floor.oz + 0.00001 && drift[i + 2] >= floor.min[2] + floor.oz - 0.00001);
        lifted ||= drift[i + 1] > floor.max[1] + floor.oy + 0.09;
      }
      assert(lifted);
      floor.ox += 0.72;
      floor.oy -= 0.06;
      style.terrain = false;
      assert.deepEqual(draw("landing", "footwork"), prior);
      style.terrain = true;
    }
    assert.equal(inks.size, 8);
    sim.prefs = { ...sim.prefs, reducedMotion: true };
    sync();
    assert.equal(draw("landing", "footwork").length, 0);
  });
}

test("A buffered kick strikes its recorded face once and follows that wall", t => {
  const { sim, sync, draw, floor, hit, style } = setup(t);
  const p = sim.player;
  const read = sim.snapshot.bind(sim);
  let samples = 0;
  sim.snapshot = () => { samples++; return { ...read(), wall: hit.support }; };
  p.pos.x = floor.max[0] + 1.45;
  p.pos.z = floor.min[2] + 0.11;
  p.pos.y = floor.max[1] + 0.31;
  p.action = "wall";
  p.wallX = 1;
  p.wallZ = 0;
  p.actionT = 0;
  sync();
  assert.equal(draw().length, 0);
  const contact = draw("stride", "footwork");
  assert(contact.length);
  let outward = 0;
  for (let i = 0; i < contact.length; i += 3) {
    const d = contact[i] - floor.max[0] - floor.ox - 0.034;
    assert(d >= -0.00001 && d <= 0.56);
    if (i === 0) assert(Math.abs(d) < 0.00001);
    outward = Math.max(outward, d);
    assert(contact[i + 1] <= floor.max[1] + floor.oy + 0.00001);
    assert(contact[i + 2] >= floor.min[2] + floor.oz - 0.00001);
  }
  assert(outward > 0.12);
  style.terrain = false;
  assert.equal(draw("stride", "footwork").length, 0);
  style.terrain = true;
  floor.ox += 0.31;
  assert(Math.abs(draw("stride", "footwork")[0] - contact[0] - 0.31) < 0.00001);
  for (let i = 0; i < 14; i++) { p.actionT += 1 / 60; sync(1 / 60); }
  assert.equal(samples, 1);
  assert.equal(draw("stride", "footwork").length, 0);
  p.wallX = 0;
  p.wallZ = -1;
  p.actionT = 0;
  sync(1 / 60);
  assert.equal(samples, 2);
  const opposite = draw("stride", "footwork");
  assert(Math.abs(opposite[2] - floor.min[2] - floor.oz + 0.034) < 0.00001);
  sim.effectEpoch++;
  sync();
  assert.equal(draw("stride", "footwork").length, 0);
});

test("Recovering at the safe placement never grants a second checkpoint, coin or health change", t => {
  const { sim, sync, draw, hit, root } = setup(t);
  const before = sim.snapshot();
  assert.equal(draw(undefined, "signals").length, 0);
  sim.fx.push(hit, { kind: "coin", x: 1, y: 1, z: 1 });
  sync();
  assert(draw("pickup", "signals").length > 0);
  assert.notDeepEqual(draw("pickup"), draw("pickup", "signals"));
  sim.effectEpoch++;
  sync();
  assert.equal(draw().length, 0);
  assert.equal(draw("checkpoint", "signals").length, 0);
  assert.equal(draw("pickup", "signals").length, 0);
  const contact = draw("hit", "signals");
  assert(contact.length > 0);
  sync(0.16);
  const next = draw("hit", "signals");
  assert.notDeepEqual(contact, next);
  assert.equal(root.children.length, 1);
  sync(0);
  assert.deepEqual(draw("hit", "signals"), next);
  sync(0.23);
  assert.equal(draw("hit", "signals").length, 0);
  assert.deepEqual(sim.snapshot(), before);
});

test("Hurt, stomp, red, gold and checkpoint have different silhouettes and respect the shared cap", t => {
  const { sim, sync, draw, root, mesh, style } = setup(t, "performance");
  const red = sim.coins.find(c => c.red)!;
  red.got = true;
  const { x, y, z } = red;
  sim.fx.push({ kind: "coin", x, y, z });
  sync();
  const ruby = draw("pickup", "signals");
  assert.equal(ruby.length, 6 * 24);
  sync(0.4);
  sim.fx.push({ kind: "coin", x, y: y + 0.012, z });
  sync();
  const gold = draw("pickup", "signals");
  assert.equal(gold.length, 4 * 24);
  sim.fx.push({ kind: "stomp", x, y, z });
  sync();
  assert.equal(draw("hit", "signals").length, 4 * 24);
  sync(0.29);
  sim.player.action = "hurt";
  sim.player.stun = 0.32;
  sync();
  const hurt = draw("hit", "signals");
  assert(hurt.length > 0);
  sync(0.31);
  assert.equal(draw("hit", "signals").length, 0);
  sim.checkpoint = sim.level.checkpoints[0];
  sim.checkpointRank = sim.checkpoint.rank;
  sync();
  const ring = draw("checkpoint", "signals");
  assert.equal(ring.length, 16 * 24);
  sync();
  assert.deepEqual(draw("checkpoint", "signals"), ring);
  for (let i = 0; i < 14; i++) sim.fx.push({ kind: "coin", x, y, z });
  sync();
  assert.equal(draw(undefined, "signals").length, 48 * 24);
  assert.equal(mesh.geometry.getAttribute("position").count, 48 * 8);
  assert.equal(root.children.length, 1);
  style.glints = false;
  assert.equal(draw("pickup", "signals").length, 0);
  sim.prefs = { ...sim.prefs, reducedMotion: true };
  sim.effectEpoch++;
  sync();
  assert.equal(draw(undefined, "signals").length, 0);
});

test("Folded streamers respect the held clock and leave the original choice unobstructed", t => {
  const { sim, sync, draw, root, style, mesh } = setup(t);
  sim.mode = "crest";
  const crest = { kind: "star" as const, x: 0, y: 1.2, z: -1 };
  sim.fx.push(crest);
  sync();
  const first = draw("salute", "confetti");
  assert(first.length > 0);
  assert(mesh.renderOrder > 100);
  assert((mesh.material as T.Material).transparent);
  assert((mesh.material as T.Material).forceSinglePass);
  assert((mesh.material as T.Material).depthTest);
  assert(!(mesh.material as T.Material).depthWrite);
  assert.notDeepEqual(first, draw("salute"));
  assert.equal(mesh.renderOrder, 3);
  assert(!(mesh.material as T.Material).transparent);
  sync(0);
  assert.deepEqual(draw("salute", "confetti"), first);
  style.glints = false;
  assert.equal(draw("salute", "confetti").length, 0);
  style.glints = true;
  for (let j = 1; j <= 20; j++) sync(0.05);
  assert.equal(draw("salute", "confetti").length, 0);
  assert(draw("salute").length > 0);
  assert.equal(root.children.length, 1);
  sim.fx.push(crest);
  sync();
  sim.mode = "play";
  sync();
  assert.equal(draw("salute", "confetti").length, 0);
});
