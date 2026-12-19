import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReviewContext } from "@/game/content/review-context";
import { plat, type Level, type Solid } from "@/game/levels";
import { courseFixture, memoryCampaign } from "@/game/m2-test-fixture";
import { Sim, TUNE, type Action } from "@/game/sim";
import { block, BLOCK_START as START, climbFixture, hanging, near } from "@/game/tests/climb-fixture";

const HANG = { x: 0, y: 3.2 - 1.4 + 0.58, z: -4 + 0.32 + 0.001 };
/** Drop Pip against the block in a given action and report whether he ever hangs. */
function falling(action: Action, top: number, feet: number, solids: Solid[] = [block(top)], patch: Partial<Level> = {}) {
  const game = climbFixture(solids, START, patch);
  game.tick([], 3);
  game.airborne({ x: 0, y: feet + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, action);
  let caught = false;
  for (let n = 0; n < 30 && !game.p.grounded; n++) { game.tick(["KeyW"]); caught ||= game.p.action === "ledge"; }
  game.input.dispose();
  return caught;
}

test("a jump that falls short catches the edge at the top of its arc, never while rising", () => {
  const game = climbFixture([block()], START);
  game.tick([], 3);
  const { p } = game;
  let rising = false, speedBefore = 0;
  for (let n = 0; n < 60 && p.action !== "ledge"; n++) {
    speedBefore = p.vel.y;
    game.tick(["KeyW", "Space"]);
    rising ||= p.vel.y > 0;
  }
  assert.ok(rising, "he was pressed against the block on the way up");
  assert.equal(p.action, "ledge");
  assert.ok(speedBefore <= TUNE.gRise / 60, "caught on the tick his rise ended, not earlier");
  assert.ok(near(p.pos.x, HANG.x) && near(p.pos.y, HANG.y) && near(p.pos.z, HANG.z));
  assert.deepEqual(p.vel, { x: 0, y: 0, z: 0 });
  assert.equal(p.yaw, 0);
  assert.equal(p.grounded, false);
  assert.equal(game.grip(), 1);
  game.tick([], 120);
  assert.equal(p.action, "ledge");
  assert.ok(near(p.pos.y, HANG.y));
  game.input.dispose();
});

test("only a plain jump catches, and only where Pip can hang and stand", () => {
  for (const action of ["jump", "double", "triple", "long", "back"] as const) assert.equal(falling(action, 3.2, 1.8), true, action);
  for (const action of ["idle", "run", "wall", "dive", "pound", "hurt", "bonk"] as const) assert.equal(falling(action, 3.2, 1.8), false, action);
  assert.equal(falling("jump", 1.9, 0.5), false, "boots just above the ground");
  assert.equal(falling("jump", 3.2, 1.8, [block(), plat(0, 4.2, -4.5, 4, 1, 1, "crate")]), false, "top blocked");
  assert.equal(falling("jump", 3.2, 1.8, [block(), plat(12, 3.2, -6, 4, 4, 3.2, "stone")], { wallPracticeSupports: [1, 2] }), false, "practice wall");
});

test("a buffered Jump press is today's wall kick, not a catch", () => {
  const game = climbFixture([block()], START);
  game.tick([], 3);
  game.airborne({ x: 0, y: 1.8 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, "jump");
  game.tick(["KeyW"]);
  const seen = new Set<string>();
  for (let n = 0; n < 4; n++) { game.tick(["KeyW", "Space"]); seen.add(game.p.action); }
  assert.equal(seen.has("ledge"), false);
  assert.equal(seen.has("wall"), true);
  game.input.dispose();
});

test("the 1.15 step-up still wins", () => {
  const game = climbFixture([block(2.85)], START);
  game.tick([], 3);
  let hung = false;
  for (let n = 0; n < 60 && game.p.support !== 1; n++) { game.tick(["KeyW", "Space"]); hung ||= game.p.action === "ledge"; }
  assert.equal(hung, false);
  assert.equal(game.p.support, 1);
  game.input.dispose();
});

test("Dive or Crouch lets go without a pound or a dive, and no edge is caught again before landing", () => {
  for (const key of ["KeyF", "KeyK", "ShiftLeft", "KeyC"]) {
    const game = hanging();
    game.tick([]);
    game.tick([key]);
    assert.equal(game.p.action, "idle", key);
    assert.equal(game.grip(), -1);
    const seen = new Set<string>();
    game.until(["KeyW"], () => { seen.add(game.p.action); return game.p.grounded; }, 90);
    assert.equal(game.p.support, 0, key);
    for (const never of ["ledge", "pound", "dive"]) assert.equal(seen.has(never), false, `${key} ${never}`);
    game.input.dispose();
  }
});

test("Jump or Crouch still held from the jump does nothing at the catch", () => {
  const jump = hanging();                              // caught with Space held
  jump.tick(["Space"], 20);
  jump.tick([], 20);                                   // the release is not a press
  assert.equal(jump.p.action, "ledge");
  jump.input.dispose();
  const long = climbFixture([block()], START);         // a long jump holds Crouch through the air
  long.tick(["ShiftLeft"], 3);
  long.airborne({ x: 0, y: 1.8 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, "long");
  long.until(["KeyW", "ShiftLeft"], () => long.p.action === "ledge", 10);
  long.tick(["ShiftLeft"], 30);
  assert.equal(long.p.action, "ledge");
  long.tick([]);
  long.tick(["ShiftLeft"]);                            // a new press lets go
  assert.equal(long.p.action, "idle");
  long.input.dispose();
});

test("getting hurt lets go", () => {
  // Lava reaches feet below 0.42. This edge hangs Pip's feet at 0.4.
  const solids = [plat(0, -2, 0, 40, 40, 2, "cloud"), plat(0, 1.8, -6, 4, 4, 3.8, "stone")];
  const game = climbFixture([], { x: 0, y: 0.6 + 0.58, z: -3.6 }, { lava: true, solids });
  game.airborne({ x: 0, y: 0.6 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, "jump");
  game.until(["KeyW"], () => game.p.action === "hurt", 10);
  assert.equal(game.p.action, "hurt");
  assert.equal(game.p.health, 6);
  assert.equal(game.grip(), -1);
  game.tick([]);
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("a moving platform carries a hanging Pip, and a squeeze makes him let go", () => {
  const mover: Solid = { ...block(), move: { axis: "x", amp: 2, period: 6 } };
  const pillars = [plat(1.8, 6, -3.2, 1, 1, 6, "stone"), plat(-1.8, 6, -3.2, 1, 1, 6, "stone")];
  const game = hanging([mover, ...pillars]);
  const { p, sim } = game;
  const offset = p.pos.x - sim.solids[1].ox;
  let carried = 0;
  for (let n = 0; n < 400 && p.action === "ledge"; n++) {
    game.tick([]);
    if (p.action === "ledge") { carried++; assert.ok(near(p.pos.x - sim.solids[1].ox, offset)); }
  }
  assert.ok(carried > 5);
  assert.equal(p.action, "idle");
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("a pause keeps the hang and a course reload drops it", () => {
  const game = hanging();
  game.sim.pause();
  game.sim.resume();
  game.tick([], 5);
  assert.equal(game.p.action, "ledge");
  game.sim.load("clouds", false);
  assert.equal(game.grip(), -1);
  assert.equal(game.p.action, "idle");
  game.input.dispose();
});

test("grip state is hashed only where the moves exist", () => {
  const m2 = courseFixture("keep");
  assert.equal("grip" in m2.sim.replayState(), false);
  assert.equal("regrip" in m2.sim.replayState(), false);
  m2.input.dispose();
  const m3 = new Sim(memoryCampaign(), "smart", buildReviewContext("ring", "graybox"));
  assert.equal(m3.replayState().grip, -1);
  assert.equal(m3.replayState().regrip, 0);
});
