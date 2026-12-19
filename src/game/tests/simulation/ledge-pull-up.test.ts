import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReviewContext } from "@/game/content/review-context";
import type { AttemptRule } from "@/game/course-rules";
import { releaseTouch, setTouchMove } from "@/game/input";
import { plat } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import { MOVEMENT_RULES, TUNE } from "@/game/sim";
import { block, climbFixture, hanging, near } from "@/game/tests/climb-fixture";

test("pushing in for 0.18 s pulls Pip up in 0.24 s to stand 0.05 inside the edge", () => {
  const game = hanging();
  const { p } = game;
  assert.equal(game.until(["KeyW"], () => p.action === "mantle", 30), 11);
  let last = p.pos.y, rose = 0;
  while (!p.grounded && rose < 30) { game.tick(["KeyW"]); rose++; assert.ok(p.pos.y >= last); last = p.pos.y; }
  assert.equal(rose, 15);
  assert.equal(p.support, 1);
  assert.equal(p.action, "idle");
  assert.ok(near(p.pos.y, 3.2 + 0.58 + 0.002) && near(p.pos.z, -4 - 0.37));
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("Jump pulls up at once, also with the stick sideways, and nothing cancels a pull-up", () => {
  for (const keys of [["Space"], ["KeyD", "Space"]]) {
    const game = hanging();
    game.tick([]);
    game.tick(keys);
    assert.equal(game.p.action, "mantle", keys.join());
    game.tick([]);
    for (const cancel of [["KeyF"], ["ShiftLeft"], ["KeyS", "Space"]]) { game.tick(cancel); game.tick([]); }
    assert.equal(game.p.action, "mantle");
    game.until([], () => game.p.grounded, 20);
    assert.equal(game.p.support, 1);
    game.input.dispose();
  }
});

test("pulling up clears the kick window before the next jump from the top", () => {
  const game = hanging();
  try {
    game.tick([]);
    game.tick(["Space"]);
    game.until([], () => game.p.grounded, 20);
    assert.equal(game.p.support, 1);
    const wallT = game.p.wallT;
    const wall = game.sim.snapshot().wall;
    game.tick([]);
    game.tick(["Space"]);
    assert.equal(game.p.action, "jump");
    game.tick([]);
    game.tick(["Space"]);
    assert.equal(game.p.action, "jump", "a second midair press needs a real wall contact");
    assert.equal(wallT, 0);
    assert.equal(wall, -1);
  } finally {
    game.input.dispose();
  }
});

test("a pull-up at a shared corner uses the actual support, even if it moves out of reach", () => {
  for (const moving of [false, true]) {
    const adjacent = plat(4, 3.2, -6, 4, 4, 3.2, "stone", moving ? { axis: "x", amp: 0.5, period: 2 } : undefined);
    const game = climbFixture([block(), adjacent], { x: 2.2, y: 0.58, z: -3 });
    try {
      game.tick([], 3);
      game.airborne({ x: 2.2, y: 1.8 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, "jump");
      game.until(["KeyW"], () => game.p.action === "ledge", 10);
      assert.equal(game.p.action, "ledge");
      assert.equal(game.grip(), 1);
      game.tick([]);
      game.tick(["Space"]);
      assert.equal(game.p.action, "mantle");
      game.until([], () => game.p.action !== "mantle", 20);
      assert.equal(game.grip(), -1);
      assert.equal(game.p.grounded, !moving);
      assert.equal(game.p.support, moving ? -1 : 2, "the completion tick identifies the actual support");
    } finally {
      game.input.dispose();
    }
  }
});

test("away and Jump is today's wall kick", () => {
  for (const keys of [["KeyS", "Space"], ["KeyS", "KeyD", "Space"]]) {
    const game = hanging();
    game.tick([]);
    game.tick(keys);
    const { p, sim } = game;
    assert.equal(p.action, "wall", keys.join());
    assert.deepEqual([p.vel.x, p.vel.y, p.vel.z], [0, TUNE.wallV, TUNE.wallSpeed]);
    assert.equal(game.grip(), -1);
    assert.equal(sim.replayState().wallLatch, 1);
    assert.equal(sim.replayState().wallReady, false);
    game.input.dispose();
  }
});

test("a Jump tap released in the same tick cuts the kick from a hang", () => {
  const game = hanging();
  try {
    game.tick([]);
    game.input.note("jump", true);
    game.input.note("jump", false);
    game.tick(["KeyS"]);
    assert.equal(game.p.action, "wall");
    assert.equal(game.grip(), -1);
    assert.equal(game.p.vel.y, TUNE.wallV * MOVEMENT_RULES.jumpReleaseVelocityScale);
    assert.equal(game.p.vel.z, TUNE.wallSpeed);
  } finally {
    game.input.dispose();
  }
});
test("45 degrees into the wall counts as pushing in; 60 degrees does not", (t) => {
  t.after(() => releaseTouch());
  for (const [degrees, pulls] of [[45, true], [60, false]] as const) {
    const game = hanging();
    game.tick([]);
    setTouchMove(Math.sin(degrees * Math.PI / 180), Math.cos(degrees * Math.PI / 180));
    game.tick([], 20);
    assert.equal(game.p.action !== "ledge", pulls, String(degrees));
    setTouchMove(0, 0);
    game.input.dispose();
  }
});

test("a grab cancels a mastery attempt and a pull-up never completes one", () => {
  const runway = plat(0, 2, 8, 4, 6, 2, "stone");                     // solid 1, top 2
  const deck = plat(0, 3.2, -6, 4, 4, 3.2, "stone");                  // solid 2, south face z -4
  const rule: AttemptRule = { crestId: "test-mastery", retainAfterRecovery: false, steps: [
    { kind: "launch", support: 1, action: "long" }, { kind: "land", support: 2, preLandAction: "long" },
  ] };
  const star = { id: "test-mastery", name: "Test", x: 0, y: 4.2, z: -6.5, requiresMastery: true, requiredSupportIndex: 2 };
  const launch = () => {
    const game = climbFixture([runway, deck], { x: 0, y: 2.58, z: 10 }, { stars: [star] }, [rule]);
    game.tick([], 3);
    game.tick(["KeyW"], 8);
    game.tick(["KeyW", "ShiftLeft", "Space"]);
    assert.equal(game.p.action, "long");
    assert.equal(game.sim.attemptState("test-mastery")!.next, 1);
    return game;
  };
  const clean = launch();                                             // control: a long jump that lands on the deck earns the crest
  clean.airborne({ x: 0, y: 3.2 + 0.58 + 0.4, z: -5 }, { x: 0, y: -1, z: 0 });
  clean.until([], () => clean.p.grounded, 20);
  assert.equal(clean.sim.attemptState("test-mastery")!.qualified, true);
  clean.tick(["KeyW"], 28);
  assert.equal(clean.sim.stars[0].got, true);
  assert.equal(clean.sim.mode, "crest");
  clean.input.dispose();
  const short = launch();
  short.airborne({ x: 0, y: 1.8 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 });
  short.until([], () => short.p.action === "ledge", 10);
  assert.equal(short.p.action, "ledge");
  assert.equal(short.sim.attemptState("test-mastery")!.next, 0);
  short.tick(["Space"]);
  short.until([], () => short.p.grounded, 20);
  assert.equal(short.p.support, 2);
  short.tick(["KeyW"], 28);                                           // walk through the crest
  assert.equal(short.p.support, 2);
  assert.equal(short.sim.attemptState("test-mastery")!.qualified, false);
  assert.equal(short.sim.stars[0].got, false);
  assert.equal(short.sim.mode, "play");
  short.input.dispose();
});

test("the Timber Trail deck and the Ring mastery landing stay locked after a grab", () => {
  const context = buildReviewContext("ring", "graybox");
  /** Tick with no keys until `done()`, at most `limit` times. A callback also keeps TypeScript from narrowing the action. */
  const tickUntil = (game: ReturnType<typeof courseFixture>, done: () => boolean, limit: number) => {
    for (let n = 0; n < limit && !done(); n++) game.tick([]);
  };
  // Meadow: runway 19, deck 20 (x 13.8..16.8, top 2.25, south face z 7.9). The crest is at (15.3, 3.55, 6.4).
  const timber = courseFixture("meadow", { x: 15.3, y: 2.25 + 0.58, z: 12 }, context);
  const m = timber.sim.player;
  timber.tick([], 3);
  timber.tick(["KeyW"], 6);
  timber.tick(["KeyW", "ShiftLeft", "Space"]);
  assert.equal(m.action, "long");
  Object.assign(m.pos, { x: 15.3, y: 2.25 - 1.4 + 0.58, z: 8.3 });
  Object.assign(m.vel, { x: 0, y: -1, z: -3 });
  tickUntil(timber, () => m.action === "ledge", 10);
  assert.equal(m.action, "ledge");
  timber.tick(["Space"]);
  tickUntil(timber, () => m.grounded, 20);
  assert.equal(m.support, 20);
  assert.equal(timber.sim.masteryQualified, false);
  Object.assign(m.pos, { x: 15.3, z: 6.4 });                          // stand under the crest
  timber.tick([], 3);
  assert.equal(m.support, 20);
  assert.equal(timber.sim.found.has("meadow-mastery"), false);
  timber.input.dispose();
  // Ring: launch 9, land 10, launch 10, land 11, each by long jump. Islands 10 and 11 have their tops at 0.5.
  // The crest is at (12.6, 1.8, -56.4).
  const ring = courseFixture("clouds", { x: 12.6, y: 0.5 + 0.58, z: -33 }, context);
  const r = ring.sim.player;
  const state = () => ring.sim.attemptState("clouds-mastery")!;
  const long = () => { ring.tick([], 3); ring.tick(["KeyW"], 8); ring.tick(["KeyW", "ShiftLeft", "Space"]); };
  long();
  assert.equal(state().next, 1);
  Object.assign(r.pos, { x: 12.6, y: 0.5 + 0.58 + 0.4, z: -44 });     // land the first jump cleanly
  Object.assign(r.vel, { x: 0, y: -1, z: 0 });
  tickUntil(ring, () => r.grounded, 20);
  assert.equal(state().next, 2);
  long();
  assert.equal(state().next, 3);
  Object.assign(r.pos, { x: 12.6, y: 0.5 - 1.4 + 0.58, z: -51.35 + 0.4 });
  Object.assign(r.vel, { x: 0, y: -1, z: -3 });
  tickUntil(ring, () => r.action === "ledge", 10);
  assert.equal(r.action, "ledge");
  assert.equal(state().next, 0);
  ring.tick(["Space"]);
  tickUntil(ring, () => r.grounded, 20);
  assert.equal(r.support, 11);
  assert.equal(state().qualified, false);
  Object.assign(r.pos, { x: 12.6, z: -56.4 });                        // stand under the crest
  ring.tick([], 3);
  assert.equal(r.support, 11);
  assert.equal(ring.sim.found.has("clouds-mastery"), false);
  ring.input.dispose();
});
