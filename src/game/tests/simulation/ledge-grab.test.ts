import assert from "node:assert/strict";
import { test } from "node:test";
import { fits } from "@/game/climb";
import { buildReviewContext } from "@/game/content/review-context";
import { plat, type Level, type Solid } from "@/game/levels";
import { courseFixture, memoryCampaign } from "@/game/m2-test-fixture";
import { CONTACT_TUNE, Sim, TUNE, type Action } from "@/game/sim";
import { block, BLOCK_START as START, climbFixture, hanging, near } from "@/game/tests/climb-fixture";

const HANG = { x: 0, y: 3.2 - 1.4 + 0.58, z: -4 + 0.32 + 0.001 };
const BODY = { halfX: TUNE.halfX, halfY: TUNE.halfY, gap: CONTACT_TUNE.separation, lift: CONTACT_TUNE.ledgeSeparation };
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
  const game = climbFixture([], { x: 0, y: 0.6 + 0.58, z: -3.6 }, { lava: false, solids });
  game.airborne({ x: 0, y: 0.6 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, "jump");
  game.until(["KeyW"], () => game.p.action === "ledge", 10);
  assert.equal(game.p.action, "ledge");
  assert.equal(game.grip(), 1);
  game.sim.level.lava = true;
  game.tick([]);
  assert.equal(game.p.action, "hurt");
  assert.equal(game.p.health, 6);
  assert.equal(game.grip(), -1);
  assert.equal(game.p.wallT, 0);
  game.tick([]);
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("a moving platform carries a hanging Pip, and a squeeze makes him let go", () => {
  for (const period of [6, 3]) {
    const mover: Solid = { ...block(), move: { axis: "x", amp: 2, period } };
    const pillars = [plat(1.8, 6, -3.2, 1, 1, 6, "stone"), plat(-1.8, 6, -3.2, 1, 1, 6, "stone")];
    const game = hanging([mover, ...pillars]);
    const { p, sim } = game;
    try {
      const offset = p.pos.x - sim.solids[1].ox;
      let carried = 0;
      for (let n = 0; n < 400 && p.action === "ledge"; n++) {
        game.tick([]);
        if (p.action === "ledge") { carried++; assert.ok(near(p.pos.x - sim.solids[1].ox, offset)); }
      }
      assert.ok(carried > 5);
      assert.equal(p.action, "idle");
      assert.equal(game.grip(), -1);
      assert.ok(fits(p.pos, sim.colliders, BODY), `clear on release with period ${period}`);
      assert.equal(p.wallT, 0);
      for (let n = 0; n < 90 && !p.grounded; n++) {
        game.tick([]);
        assert.ok(fits(p.pos, sim.colliders, BODY), `clear during fall with period ${period}`);
      }
      assert.equal(p.support, 0);
      const away = p.pos.x < 0 ? "KeyD" : "KeyA";
      for (let n = 0; n < 8; n++) {
        const x = p.pos.x;
        game.tick([away]);
        assert.ok(Math.abs(p.pos.x - x) <= TUNE.run / 60 + CONTACT_TUNE.separation, "no jump through the pillar");
        assert.ok(fits(p.pos, sim.colliders, BODY));
        assert.ok(Math.abs(p.pos.x) < 1.3, "Pip remains between the pillars");
      }
    } finally {
      game.input.dispose();
    }
  }
});

test("a head-on squeeze returns Pip to the checkpoint only when escape exceeds his height", () => {
  const mover: Solid = { ...block(), move: { axis: "z", amp: 2, period: 6 } };
  const safe = { ...START, x: 2.5 }; // Beside the platform, outside its path.
  const checkpoint = { ...safe, id: "safe", rank: 1, supportIndex: 0, yaw: 0, r: 3 };
  // From the centre, a side exit needs half the width plus 0.321 for Pip and the gap.
  for (const [width, top, sideExit] of [
    [1, 8, 0.821],
    [1.678, 8, 1.16], // Exactly one body height is allowed.
    [1.68, 8, null],
    [6, 8, null],
    [40, 3.4, null], // The nearest exit is over the top.
    [40, 12, null],
  ] as const) {
    const wall = plat(0, top, -1.6, width, 1, top, "stone");
    const game = hanging([mover, wall], { checkpoints: [checkpoint] });
    const { p, sim } = game;
    try {
      assert.equal(sim.checkpointRank, 1);
      p.health = 5;
      game.until([], () => p.action !== "ledge");
      assert.equal(game.grip(), -1);
      assert.equal(p.health, 5);
      assert.ok(fits(p.pos, sim.colliders, BODY));
      if (sideExit === null) assert.deepEqual(p.pos, safe, `wall width ${width}, top ${top}`);
      else assert.ok(near(Math.abs(p.pos.x), sideExit), `slip past the ${width}-wide post`);
    } finally {
      game.input.dispose();
    }
  }
});

test("a moving obstacle entering the pull-up pose leaves Pip clear on release", () => {
  const pillar: Solid = { ...plat(1.8, 6, -3.2, 1, 1, 6, "stone"), move: { axis: "x", amp: 2, period: 3, phase: 2.4 } };
  const game = hanging([block(), pillar]);
  try {
    game.tick([]);
    game.tick(["Space"]);
    assert.equal(game.p.action, "mantle");
    game.until([], () => game.p.action !== "mantle", 20);
    assert.equal(game.p.action, "idle");
    assert.equal(game.p.grounded, false);
    assert.equal(game.grip(), -1);
    assert.ok(fits(game.p.pos, game.sim.colliders, BODY));
    assert.ok(game.p.pos.x < 0 && game.p.pos.x > -0.32, "separate on the near side of the moving pillar");
    const maxStep = (TUNE.run + 2 * Math.PI * pillar.move!.amp / pillar.move!.period) / 60 + CONTACT_TUNE.separation;
    for (let n = 0; n < 30; n++) {
      const x = game.p.pos.x;
      game.tick(["KeyA"]);
      assert.ok(game.p.pos.x <= x && x - game.p.pos.x <= maxStep, "continued movement stays on the near side");
      assert.ok(fits(game.p.pos, game.sim.colliders, BODY));
    }
    assert.equal(game.p.support, 0);
  } finally {
    game.input.dispose();
  }
});

test("continued squeeze clearance also works when Pip lands on a raised floor", () => {
  const top = 1.05;
  const floor = plat(0, top, 0, 40, 40, top + 1, "stone");
  const ledge = plat(0, top + 3.2, -6, 4, 4, 3.2, "stone");
  const pillar = plat(1.8, top + 6, -3.2, 1, 1, 6, "stone", { axis: "x", amp: 2, period: 3, phase: 2.4 });
  const game = climbFixture([floor, ledge, pillar], { ...START, y: top + TUNE.halfY });
  try {
    game.tick([], 3);
    game.until(["KeyW", "Space"], () => game.p.action === "ledge", 60);
    assert.equal(game.p.action, "ledge");
    game.tick([]);
    game.tick(["Space"]);
    assert.equal(game.p.action, "mantle");
    game.until([], () => game.p.action !== "mantle", 20);
    assert.equal(game.grip(), -1);
    for (let n = 0; n < 35; n++) {
      const x = game.p.pos.x;
      game.tick([]);
      assert.ok(Math.abs(game.p.pos.x - x) <= 2 * Math.PI * 2 / 3 / 60 + CONTACT_TUNE.separation, "no snap across the raised floor");
      assert.ok(fits(game.p.pos, game.sim.colliders.filter((_, index) => index !== game.p.support), BODY));
    }
    assert.equal(game.p.support, 1);
    assert.equal(game.p.grounded, true);
  } finally {
    game.input.dispose();
  }
});

test("Jump immediately after letting go needs a new wall contact", () => {
  const game = hanging();
  try {
    game.tick([]);
    game.tick(["KeyF"]);
    const wallT = game.p.wallT;
    game.tick(["Space"]);
    assert.equal(game.p.action, "idle");
    assert.ok(game.p.vel.y < 0);
    assert.equal(wallT, 0);
    assert.equal(game.sim.snapshot().wall, -1);
  } finally {
    game.input.dispose();
  }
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
