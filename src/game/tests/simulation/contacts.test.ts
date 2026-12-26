import assert from "node:assert/strict";
import { test } from "node:test";
import { overWater, SPRING, surfaceContact, type Contact } from "@/game/contact";
import { courseFixture } from "@/game/test-fixture";
import { breath, density, PresentationClock, seedStream } from "@/game/presentation";
import { TUNE, type Sim } from "@/game/sim";

function contacts(sim: Sim) {
  return sim.fx.filter((fx): fx is Contact => "relative" in fx);
}

test("standing still is silent, a jump departs once and lands with the original incoming speed", () => {
  const { sim, tick, input } = courseFixture("keep", { x: 0, y: 1 + TUNE.halfY, z: 10 });
  tick([], 5);
  assert.equal(sim.player.support, SPRING.support);
  sim.fx.length = 0;
  tick([], 100);
  assert.deepEqual(contacts(sim), []);
  tick(["Space"], 28);
  assert.ok(!sim.player.grounded);
  tick([], 90);
  const events = contacts(sim);
  assert.deepEqual(events.map(e => e.kind), ["departure", "impact"]);
  assert.ok(events[0].relative.y > 0);
  assert.ok(events[1].relative.y < -5);
  assert.equal(sim.player.vel.y, 0);
  for (const e of events) {
    assert.ok(overWater(e, SPRING.illustrated));
    assert.equal(e.y, 1);
    assert.equal(e.surface, sim.solids[3].mat);
    assert.deepEqual(e.relative, e.velocity);
  }
  sim.fx.length = 0;
  tick(["Space"]);
  tick([], 90);
  const short = contacts(sim);
  assert.deepEqual(short.map(e => e.kind), ["departure", "impact"]);
  assert.ok(short[1].relative.y < 0 && short[1].relative.y > events[1].relative.y);
  input.dispose();
});

test("a running stride emits steps, and no queued effect survives a restart or course exit", () => {
  const { sim, tick, input } = courseFixture("meadow");
  tick([], 45);
  sim.fx.length = 0;
  tick(["KeyW"], 36);
  const steps = contacts(sim).filter(e => e.kind === "footstep");
  assert.ok(steps.length >= 2);
  assert.ok(steps.every(e => e.surface === "grass" && e.course === "meadow"));
  tick(["Space"]);
  assert.equal(contacts(sim).at(-1)?.kind, "departure");
  const epoch = sim.effectEpoch;
  sim.restart();
  assert.ok(sim.effectEpoch > epoch);
  assert.deepEqual(sim.fx, []);
  tick([], 40);
  assert.ok(contacts(sim).length);
  sim.hub();
  assert.deepEqual(sim.fx, []);
  input.dispose();
});

test("a moving rim carries a runner and coyote input does not repeat the walk-off", () => {
  const { sim, tick, input } = courseFixture("clouds", { x: 0, y: 0.5 + TUNE.halfY, z: -44.35 });
  tick([], 3);
  assert.equal(sim.player.support, 4);
  sim.fx.length = 0;
  for (let i = 0; i < 45 && sim.player.grounded; i++) tick(["KeyD"]);
  assert.ok(!sim.player.grounded);
  const [departure] = contacts(sim).filter(e => e.kind === "departure");
  assert.equal(departure.support, 4);
  const solid = sim.solids[4];
  const dx = (solid.ox - solid.px) * 60;
  assert.ok(Math.abs(departure.velocity.x - departure.relative.x - dx) < 1e-8);
  assert.ok(Math.abs(dx) > 0.1);
  tick(["Space"]);
  assert.equal(contacts(sim).filter(e => e.kind === "departure").length, 1);
  assert.ok(sim.player.vel.y > 0);
  const impact = surfaceContact("impact", "clouds", 4, solid, 0, -44.35, 0, { x: 0, y: -7, z: 0 }, 1 / 60);
  assert.equal(impact.relative.x, -(solid.ox - solid.px) * 60);
  input.dispose();
});

test("water follows the illustrated disk or the smaller fallback inside K03", () => {
  const wet = (x: number, z: number, radius: number, support = 3) =>
    overWater({ course: "keep", support, x, z: 10 + z }, radius);
  for (const r of [SPRING.illustrated, SPRING.fallback]) {
    assert.ok(wet(0, 0, r));
    assert.ok(!wet(0, 0, r, 0));
    for (const direction of [-1, 1]) {
      for (const axis of [0, 1]) {
        const probe = (distance: number) => wet(axis ? 0 : direction * distance, axis ? direction * distance : 0, r);
        assert.ok(probe(r - 0.0001));
        assert.ok(!probe(r + 0.0001));
      }
      for (const other of [-1, 1]) assert.ok(!wet(1.6 * direction, 1.6 * other, r));
    }
  }
  assert.ok(wet(1.15, 0, SPRING.illustrated));
  assert.ok(!wet(1.15, 0, SPRING.fallback));
  assert.ok(!wet(0, 0, 0));
  assert.ok(!overWater({ course: "clouds", support: 3, x: 0, z: 10 }, 1.2));
});

test("the wind holds its place while it is off, separately on the title and the course", () => {
  const clock = new PresentationClock();
  const state = { mode: "play", pendingConfirm: null } as Pick<Sim, "mode" | "pendingConfirm">;
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
  clock.enter("keep");
  for (let i = 0; i < 40; i++) clock.step(state, 0.05);
  near(clock.air, 2);
  // Three seconds with the wind off move play on and leave the air alone.
  for (let i = 0; i < 60; i++) clock.step(state, 0.05, false);
  near(clock.time, 5);
  near(clock.air, 2);
  clock.step(state, 0.05);
  near(clock.air, 2.05);
  state.mode = "title";
  clock.step(state, 0.02);
  near(clock.air, 0.02);
  state.mode = "pause";
  clock.step(state, 0.05);
  near(clock.air, 2.05);
  clock.enter("meadow");
  assert.equal(clock.air, 0);
  clock.step(state, 0.05);
  assert.equal(clock.air, 0);
});

test("the air opens from rest over its first second and never fades again", () => {
  assert.equal(breath(0), 0);
  assert.equal(breath(0.5), 0.5);
  assert.equal(breath(1), 1);
  assert.equal(breath(1800), 1);
  assert.ok(breath(0.02) < 0.002);
});

test("presentation separates title and course time, pauses, bounds work and resets on entry", () => {
  const clock = new PresentationClock();
  const state = { mode: "title", pendingConfirm: null } as Pick<Sim, "mode" | "pendingConfirm">;
  clock.enter("meadow");
  for (let i = 0; i < 100; i++) clock.step(state, 0.01);
  state.mode = "play";
  clock.step(state, 0.01);
  assert.equal(clock.time, 0.01);
  for (const mode of ["pause", "crest", "play"] as const) {
    state.mode = mode;
    if (mode === "play") state.pendingConfirm = { token: 7, kind: "return-hub" } as Sim["pendingConfirm"];
    for (let i = 0; i < 70; i++) clock.step(state, 20);
    assert.equal(clock.time, 0.01);
    assert.equal(clock.dt, 0);
  }
  state.pendingConfirm = null;
  clock.step(state, 300);
  assert.equal(clock.dt, 0.05);
  const first = clock.random();
  const camera = seedStream(21), reference = seedStream(21);
  for (const count of [0, density.performance.particles, density.balanced.particles, density.high.particles]) {
    for (let i = 0; i < count; i++) clock.random();
    assert.equal(camera(), reference());
  }
  clock.enter("meadow");
  assert.equal(clock.time, 0);
  assert.equal(clock.random(), first);
});
