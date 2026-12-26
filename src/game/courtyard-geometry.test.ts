import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { castleSupport } from "@/game/content/castle";
import { setTouchMove } from "@/game/input";
import { LEVELS, type Solid } from "@/game/levels";
import { courseFixture } from "@/game/test-fixture";
import { buildIntegratedContext } from "@/game/content/integrated";
import { contentFingerprint } from "@/game/replay-recording";
import { TUNE } from "@/game/sim";

type Box = Pick<Solid, "min" | "max">;

function overlap(a: Box, b: Box) {
  return a.min.every((min, i) => Math.min(a.max[i], b.max[i]) - Math.max(min, b.min[i]) > 1e-8);
}

for (const [course, drawing, pinned, appended] of [
  ["keep", "skykeep", 8, 7],
  ["meadow", "meadow", 15, 6],
] as const) {
  test(`${course} matches the blueprint in order without introducing intersections`, () => {
    const { solids } = LEVELS[course];
    assert.equal(solids.length, pinned + appended + (course === "keep" ? 2 + 62 : 0));
    const file = new URL(`../../docs/preproduction/blueprints-v0.3/data/${drawing}-blueprint.json`, import.meta.url);
    const blueprint: { solids: (Box & { id: string; mat: string; candidateSolidIndex: number })[] } =
      JSON.parse(readFileSync(file, "utf8"));
    assert.equal(blueprint.solids.length, pinned + appended);
    for (const [i, solid] of solids.slice(0, blueprint.solids.length).entries()) {
      const expected = blueprint.solids[i];
      assert.equal(i, expected.candidateSolidIndex);
      assert.equal(solid.mat, expected.mat, expected.id);
      for (const bound of ["min", "max"] as const) {
        assert.ok(solid[bound].every((value, axis) => Math.abs(value - expected[bound][axis]) < 1e-8), expected.id);
      }
      if (i >= pinned) {
        for (let j = 0; j < i; j++) assert.equal(overlap(solid, solids[j]), false, `${expected.id} / ${j}`);
      }
    }
  });
}

test("the castle clears all 17 original pieces and overlaps only at its ten authored joints", () => {
  const { solids } = LEVELS.keep;
  const joints: number[][] = [];
  for (let i = 17; i < solids.length; i++) {
    for (let j = 0; j < i; j++) if (overlap(solids[i], solids[j])) joints.push([i, j]);
  }
  assert.deepEqual(joints, [
    [40, 26], [46, 44], [56, 51], [56, 55], [57, 48], [57, 51], [57, 55], [58, 51], [58, 52], [58, 55],
  ].map(([a, b]) => [castleSupport(a), castleSupport(b)]));
});

test("Pip cannot walk onto either Y=0.75 Skykeep practice pad", (t) => {
  for (const z of [20.6, 15.1]) {
    const { sim, input, tick } = courseFixture("keep", { x: 19.5, y: TUNE.halfY, z });
    t.after(() => input.dispose());
    tick();
    tick(["KeyW"], 35);
    assert.equal(sim.player.support, 0);
    assert.equal(sim.player.grounded, true);
    assert.ok(Math.abs(sim.player.pos.y - TUNE.halfY) < 0.01);
    assert.ok(sim.player.pos.z < z - 0.3);
  }
});

test("M00, MP00 and MP00B can be crossed in both directions without a fall", (t) => {
  const crossings = [
    { x: 11, z: 12, from: 0, to: 15, go: ["KeyD"], back: ["KeyA"], ticks: 30 },
    { x: 15, z: 5.5, from: 15, to: 16, go: ["KeyW"], back: ["KeyS"], ticks: 26 },
    { x: 11, z: 6.6, from: 0, to: 16, go: ["KeyW", "KeyD"], back: ["KeyS", "KeyA"], ticks: 40 },
  ];
  for (const mode of ["smart", "free"] as const) for (const { x, z, from, to, go, back, ticks } of crossings) {
    const { sim, input, tick } = courseFixture("meadow", { x, y: TUNE.halfY, z });
    sim.setCameraMode(mode);
    t.after(() => input.dispose());
    tick();
    assert.equal(sim.player.support, from);
    for (const [keys, target] of [[go, to], [back, from]] as const) {
      // Keep the original cardinal key pairs in Free. After following the
      // outward leg, aim the stick back along the bridge from the new view.
      const stick = mode === "smart" && keys === back;
      if (stick) {
        const angle = Math.atan2(-Number(back.includes("KeyA")), -Number(back.includes("KeyS"))) + sim.camYaw;
        setTouchMove(Math.sin(angle), Math.cos(angle));
      }
      for (let i = 0; i < ticks + (keys === back ? 11 : 0); i++) {
        tick(stick ? [] : keys);
        assert.equal(sim.player.grounded, true);
        assert.ok(Math.abs(sim.player.pos.y - TUNE.halfY) < 0.01);
      }
      setTouchMove(0, 0);
      assert.equal(sim.player.support, target);
    }
  }
});

test("both long-jump exercises reach the marked deck and allow neutral braking", (t) => {
  for (const [course, x, y, z, from, to] of [
    ["keep", 19.5, 1.33, 17, 11, 12],
    ["meadow", 15.3, 2.83, 11, 19, 20],
  ] as const) {
    const { sim, input, tick } = courseFixture(course, { x, y, z });
    t.after(() => input.dispose());
    tick();
    assert.equal(sim.player.support, from);
    tick(["KeyW"], 14);
    tick(["KeyW", "ShiftLeft", "Space"]);
    for (let i = 0; i < 35 && !sim.player.grounded; i++) {
      assert.equal(sim.player.action, "long");
      tick(["KeyW", "Space"]);
    }
    assert.equal(sim.player.support, to);
    if (course === "meadow") {
      tick([], 6);
      assert.equal(sim.mode, "crest");
      assert.equal(sim.continueFromCrest(), true);
    }
    tick([], 60);
    assert.equal(sim.mode, "play");
    assert.equal(Math.hypot(sim.player.vel.x, sim.player.vel.z), 0);
    assert.equal(sim.player.health, 8);
    assert.ok(sim.player.support >= 0);
    if (course === "meadow") {
      assert.equal(sim.player.support, 20);
      assert.ok(sim.player.pos.z > 2.9 + TUNE.halfX);
    }
  }

  const missed = courseFixture("meadow", { x: 15.3, y: 2.83, z: 11 });
  t.after(() => missed.input.dispose());
  missed.tick();
  missed.tick(["KeyW"], 29);
  missed.tick([], 60);
  assert.equal(missed.sim.player.health, 8);
  assert.ok([15, 16].includes(missed.sim.player.support));
  assert.equal(missed.sim.masteryQualified, false);
  missed.tick(["KeyA"], 45);
  missed.tick([], 30);
  assert.equal(missed.sim.player.support, 0);
  assert.equal(missed.sim.player.health, 8);
});

test("the annex cannot be auto-stepped from underneath and Meadow spawns clear solids and patrols", (t) => {
  for (const z of [18, 14.7, 11.4, 5.4]) {
    const { sim, input, tick } = courseFixture("meadow", { x: 13.2, y: TUNE.halfY, z });
    t.after(() => input.dispose());
    for (let i = 0; i < 25; i++) {
      tick(["KeyD"]);
      assert.equal(sim.player.support, 15, `under deck at Z=${z}, tick ${i}`);
    }
  }
  const { spawn, solids, enemies } = LEVELS.meadow;
  for (const { x, y, z } of [spawn, { x: 0, y: 0.95, z: 6.8 }, { x: 0, y: 3.1, z: -9 }]) {
    const body: Box = {
      min: [x - TUNE.halfX, y - TUNE.halfY, z - TUNE.halfX],
      max: [x + TUNE.halfX, y + TUNE.halfY, z + TUNE.halfX],
    };
    assert.ok(!solids.some((solid) => overlap(body, solid)));
    for (const enemy of enemies) {
      const dx = enemy.axis === "x" ? enemy.range : 0;
      const dz = enemy.axis === "z" ? enemy.range : 0;
      assert.ok(Math.hypot(Math.max(0, Math.abs(x - enemy.x) - dx), Math.max(0, Math.abs(z - enemy.z) - dz)) > 0.85, enemy.id);
    }
  }
});

test("pre-existing positioned props stay out of the appended geometry", () => {
  assert.ok(LEVELS.keep.props.some((prop) =>
    prop.k === "tree" && prop.x === 22.5 && prop.y === 0 && prop.z === 8 && prop.s === 1.15));
  assert.ok(!LEVELS.keep.props.some((prop) => "x" in prop && prop.x === 20 && prop.y === 0 && prop.z === 12));
  for (const [level, pinned] of [[LEVELS.keep, 8], [LEVELS.meadow, 15]] as const) {
    for (const prop of level.props) {
      if (!("x" in prop) || prop.k === "marker") continue;
      assert.ok(!level.solids.slice(pinned).some(({ min, max }) =>
        prop.x > min[0] && prop.x < max[0] && prop.z > min[2] && prop.z < max[2]), `${level.id} / ${prop.k}`);
    }
  }
});

test("a Keep solid edited inside an assembled M3 context changes only that session's fingerprint", () => {
  const trial = buildIntegratedContext();
  const before = contentFingerprint(trial);
  const solid = trial.levels.keep!.solids[0];
  const original = solid.min[0];
  solid.min[0] -= 0.5;
  assert.notEqual(contentFingerprint(trial), before);
  assert.equal(LEVELS.keep.solids[0].min[0], original);
  assert.equal(contentFingerprint(buildIntegratedContext()), before);
});
