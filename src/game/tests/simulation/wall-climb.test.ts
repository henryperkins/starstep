import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIMB_TUNE } from "@/game/climb";
import { releaseTouch, setTouchMove } from "@/game/input";
import { plat, type Solid } from "@/game/levels";
import { TUNE } from "@/game/sim";
import { climbFixture } from "@/game/tests/climb-fixture";

// 3 wide, 1.2 thick, 6 tall; the south face at z -5.4 is climbable.
const wall = (patch: Partial<Solid> = {}): Solid => ({ ...plat(0, 6, -6, 3, 1.2, 6, "wood"), climb: ["+z"], ...patch });
const FACE_Z = -5.4 + 0.32 + 0.001, TOP_Y = 6 - 1.4 + 0.58, BEFORE = { x: 0, y: 0.58, z: -4 };
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
function onWall(solids: Solid[] = [wall()], up = 40) {
  const game = climbFixture(solids, BEFORE);
  game.tick([], 3);
  game.until(["KeyW"], () => game.p.action === "climb", 30);
  assert.equal(game.p.action, "climb");
  game.tick(["KeyW"], up);
  return game;
}

test("running into a marked face climbs it at 3.0 a second, tops out and stands on it", () => {
  const game = onWall([wall()], 0);
  const { p } = game;
  assert.ok(near(p.pos.z, FACE_Z) && near(p.pos.y, 0.58));
  assert.equal(p.yaw, 0);
  assert.equal(game.grip(), 1);
  game.tick(["KeyW"], 60);
  assert.ok(near(p.pos.y, 0.58 + CLIMB_TUNE.climbUp));
  game.until(["KeyW"], () => p.action === "mantle", 60);
  assert.ok(near(p.pos.y, TOP_Y));
  game.until(["KeyW"], () => p.grounded, 20);
  assert.equal(p.support, 1);
  assert.ok(near(p.pos.z, -5.4 - 0.37));
  game.input.dispose();
});

test("a climb from a raised floor clears the floor and can return to it", () => {
  for (const top of [1.05, 3.9, 7.8]) {
    const floor = plat(0, top, 0, 12, 20, top + 1, "stone");
    const raisedWall: Solid = { ...plat(0, top + 6, -6, 3, 1.2, 6, "wood"), climb: ["+z"] };
    const game = climbFixture([floor, raisedWall], { ...BEFORE, y: top + TUNE.halfY });
    try {
      game.tick([], 5);
      assert.equal(game.p.support, 1, `standing at ${top}`);
      game.until(["KeyW"], () => game.p.action === "climb", 60);
      assert.equal(game.p.action, "climb", `attach at ${top}`);
      assert.equal(game.grip(), 2);
      const startY = game.p.pos.y;
      assert.ok(startY - TUNE.halfY >= top, `clearance at ${top}`);
      game.tick([], 5);
      assert.equal(game.p.action, "climb", `rest at ${top}`);
      game.tick(["KeyW"], 30);
      assert.ok(near(game.p.pos.y - startY, CLIMB_TUNE.climbUp / 2), `climb at ${top}`);
      game.until(["KeyS"], () => game.p.grounded, 60);
      assert.equal(game.p.support, 1, `descent to ${top}`);
      assert.equal(game.grip(), -1);
    } finally {
      game.input.dispose();
    }
  }
});

test("touching the face in the air takes hold; near the top the step-up wins", () => {
  const jump = climbFixture([wall()], BEFORE);
  jump.tick([], 3);
  jump.until(["KeyW", "Space"], () => jump.p.action === "climb", 30);
  assert.equal(jump.p.action, "climb");
  assert.ok(jump.p.pos.y > 0.58 + 0.2, "caught on the way up");
  jump.input.dispose();
  for (const [below, climbs] of [[1.3, true], [1.0, false]] as const) {
    const game = climbFixture([wall()], BEFORE);
    game.tick([], 3);
    game.airborne({ x: 0, y: 6 - below + 0.58, z: -5 }, { x: 0, y: -1, z: -3 }, "jump");
    game.until(["KeyW"], () => game.p.action === "climb" || game.p.grounded, 10);
    assert.equal(game.p.action === "climb", climbs, String(below));
    if (climbs) assert.ok(near(game.p.pos.y, TOP_Y), "set down to the top of the face");
    else assert.equal(game.p.support, 1);
    game.input.dispose();
  }
});

test("a Jump buffered before a marked face contact follows the ordinary wall-kick trace", () => {
  function kickTrace(solid: Solid, press: number) {
    const game = climbFixture([solid], BEFORE);
    try {
      game.tick([], 3);
      game.airborne({ x: 0, y: 3, z: -4.6 }, { x: 0, y: 2, z: -4 }, "jump");
      const trace = [];
      // The first wall contact is on tick 5. Compare through the kick itself.
      for (let tick = 0; tick < 12; tick++) {
        game.tick(tick === press ? ["KeyW", "Space"] : ["KeyW"]);
        const { action, pos, vel } = game.p;
        trace.push({ action, pos: { ...pos }, vel: { ...vel }, grip: game.grip() });
        if (action === "wall") break;
      }
      return trace;
    } finally {
      game.input.dispose();
    }
  }

  for (const press of [0, 1, 2, 3, 4, 5]) {
    const plain = kickTrace(wall({ climb: undefined }), press);
    assert.equal(plain.at(-1)?.action, "wall", `plain wall, press ${press}`);
    assert.deepEqual(kickTrace(wall(), press), plain, `marked wall, press ${press}`);
  }
});

test("a Jump whose buffer expires before contact still allows the climb", () => {
  const game = climbFixture([wall()], BEFORE);
  try {
    game.tick([], 3);
    game.airborne({ x: 0, y: 3, z: -3.8 }, { x: 0, y: 2, z: -4 }, "jump");
    game.tick(["KeyW", "Space"]);
    game.until(["KeyW"], () => game.p.action === "climb", 30);
    assert.equal(game.p.action, "climb");
    assert.equal(game.grip(), 1);
  } finally {
    game.input.dispose();
  }
});

test("an ordinary wall kick blocks a nearby marked face until the regrip window ends", () => {
  const plain = wall({ climb: undefined });
  const opposite: Solid = { ...plat(0, 6, -3.8, 3, 1.2, 6, "wood"), climb: ["-z"] };
  const game = climbFixture([plain, opposite], { x: 0, y: 0.58, z: -4.9 });
  try {
    game.tick([], 3);
    game.airborne({ x: 0, y: 3, z: -4.9 }, { x: 0, y: 0, z: -4 }, "jump");
    game.until(["KeyW"], () => game.p.wallT > 0, 10);
    assert.equal(game.sim.snapshot().wall, 1);
    game.tick(["Space"]);
    assert.equal(game.p.action, "wall");
    assert.equal(game.grip(), -1);
    const start = game.sim.time;
    const cooldown = game.sim.replayState().regrip;
    let reached = false;
    for (let n = 1; n <= Math.floor(CLIMB_TUNE.regripSeconds * 60); n++) {
      game.tick(["KeyS"]);
      reached ||= game.sim.snapshot().wall === 2;
      assert.equal(game.grip(), -1, `still cooling down on tick ${n}`);
    }
    assert.ok(reached, "the marked wall was contacted during the cooldown");
    assert.equal(cooldown, CLIMB_TUNE.regripSeconds);
    game.until(["KeyS"], () => game.p.action === "climb", 20);
    assert.equal(game.p.action, "climb");
    assert.equal(game.grip(), 2);
    assert.ok(game.sim.time - start >= CLIMB_TUNE.regripSeconds);
  } finally {
    game.input.dispose();
  }
});

test("standing after a climb clears the wall kick window, both above and below the face", () => {
  for (const [direction, support] of [["KeyW", 1], ["KeyS", 0]] as const) {
    const game = onWall();
    try {
      game.until([direction], () => game.p.grounded, 200);
      assert.equal(game.p.support, support);
      assert.equal(game.grip(), -1);
      const wallT = game.p.wallT;
      const wall = game.sim.snapshot().wall;
      game.tick([]);
      game.tick(["Space"]);
      assert.equal(game.p.action, "jump");
      game.tick([]);
      game.tick(["Space"]);
      assert.equal(game.p.action, "jump", `no phantom kick on support ${support}`);
      assert.equal(wallT, 0);
      assert.equal(wall, -1);
    } finally {
      game.input.dispose();
    }
  }
});

test("the sides stop Pip, a released stick rests, and the floor stands him up", () => {
  const game = onWall();
  const { p } = game;
  game.tick(["KeyD"], 60);
  assert.ok(near(p.pos.x, 1.5 - 0.32));
  game.tick(["KeyA"], 120);
  assert.ok(near(p.pos.x, -1.5 + 0.32));
  const y = p.pos.y;
  game.tick([], 30);
  assert.ok(near(p.pos.y, y));
  assert.equal(p.action, "climb");
  game.until(["KeyS"], () => p.grounded, 60);
  assert.equal(p.support, 0);
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("on the ground only a push within about 50 degrees of straight in takes hold", (t) => {
  t.after(() => releaseTouch());
  for (const [degrees, holds] of [[45, true], [60, false]] as const) {
    const game = climbFixture([wall()], { x: 0, y: 0.58, z: -4.8 });
    game.tick([], 3);
    setTouchMove(Math.sin(degrees * Math.PI / 180), Math.cos(degrees * Math.PI / 180));
    let held = false;
    for (let n = 0; n < 25; n++) { game.tick([]); held ||= game.p.action === "climb"; }
    assert.equal(held, holds, String(degrees));
    setTouchMove(0, 0);
    game.input.dispose();
  }
});

test("Jump kicks away; Dive lets go and the face cannot be taken again for 0.22 s", () => {
  const kick = onWall();
  kick.tick(["Space"]);
  assert.equal(kick.p.action, "wall");
  assert.deepEqual([kick.p.vel.x, kick.p.vel.z], [0, TUNE.wallSpeed]);
  assert.equal(kick.grip(), -1);
  kick.input.dispose();
  const quick = onWall([wall()], 0);                       // Jump on the tick after taking hold from the ground
  quick.tick(["KeyW", "Space"]);
  assert.equal(quick.p.action, "wall");
  quick.input.dispose();
  const drop = onWall();
  drop.tick(["KeyW", "KeyF"]);
  assert.equal(drop.p.action, "idle");
  drop.tick(["KeyW"], 12);
  assert.notEqual(drop.p.action, "climb");
  drop.until(["KeyW"], () => drop.p.action === "climb" || drop.p.grounded, 10);
  assert.equal(drop.p.action, "climb");
  drop.input.dispose();
});

test("past the bottom of a floating face Pip drops; under a blocked top he stops", () => {
  const floating = climbFixture([wall({ min: [-1.5, 2, -6.6] })], BEFORE);
  floating.tick([], 3);
  floating.until(["KeyW", "Space"], () => floating.p.action === "climb", 40);
  floating.until(["KeyS"], () => floating.p.action !== "climb", 60);
  assert.equal(floating.p.action, "idle");
  assert.equal(floating.p.grounded, false);
  assert.ok(floating.p.pos.y - 0.58 < 2 - 1.4);
  floating.input.dispose();
  const blocked = onWall([wall(), plat(0, 7, -6, 3, 1.2, 1, "stone")], 0);
  blocked.until(["KeyW"], () => near(blocked.p.pos.y, TOP_Y), 200);
  blocked.tick(["KeyW"], 30);
  assert.equal(blocked.p.action, "climb");
  assert.ok(near(blocked.p.pos.y, TOP_Y));
  blocked.input.dispose();
});

test("a held climb keeps its meaning while the camera turns", () => {
  const game = onWall([wall()], 0);
  const y = game.p.pos.y;
  game.tick(["KeyW", "KeyE"], 45);
  assert.ok(Math.abs(game.sim.camYaw) > 0.5, "the camera did turn");
  assert.ok(near(game.p.pos.y, y + 45 * CLIMB_TUNE.climbUp / 60));
  assert.ok(near(game.p.pos.x, 0));
  game.input.dispose();
});

test("holding Crouch and pushing over the edge lowers Pip onto the face; without Crouch he falls", () => {
  const ON_TOP = { x: 0, y: 6.58, z: -6 };
  const game = climbFixture([wall()], ON_TOP);
  const { p } = game;
  game.tick([], 3);
  assert.equal(p.support, 1);
  game.until(["ShiftLeft", "KeyS"], () => p.action === "lower", 30);
  assert.equal(p.action, "lower");
  assert.equal(game.grip(), 1);
  assert.equal(p.yaw, 0);
  assert.equal(game.until(["ShiftLeft", "KeyS"], () => p.action === "climb", 30), 15);
  assert.ok(near(p.pos.y, TOP_Y) && near(p.pos.z, FACE_Z));
  game.tick(["KeyS"], 5);                                   // releasing Crouch does not drop him
  assert.equal(p.action, "climb");
  game.until(["KeyS"], () => p.grounded, 120);
  assert.equal(p.support, 0);
  game.input.dispose();
  for (const keys of [["KeyS"], ["ShiftLeft", "KeyA"]]) {   // no Crouch; an edge that is not climbable
    const fall = climbFixture([wall()], ON_TOP);
    fall.tick([], 3);
    const seen = new Set<string>();
    fall.until(keys, () => { seen.add(fall.p.action); return fall.p.grounded && fall.p.support === 0; }, 120);
    assert.equal(fall.p.support, 0, keys.join());
    assert.equal(seen.has("lower") || seen.has("climb"), false, keys.join());
    fall.input.dispose();
  }
});

test("an explicit Jump at a climbable top keeps the existing crouched jump", () => {
  const game = climbFixture([wall()], { x: 0, y: 6.58, z: -5.84 });
  game.tick([], 3);
  game.tick(["ShiftLeft", "KeyS", "Space"]);
  assert.equal(game.p.action, "back");
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("a protruding solid stops a sideways-overlapping descent without trapping Pip inside it", () => {
  const shelf = plat(0.58, 1.8, -5, 0.7, 0.35, 0.3, "stone");
  const game = climbFixture([wall(), shelf], BEFORE);
  game.tick([], 3);
  game.airborne({ x: 0, y: 3.58, z: -4.99 }, { x: 0, y: 0, z: -3 }, "jump");
  game.until(["KeyW"], () => game.p.action === "climb", 20);
  assert.equal(game.p.action, "climb");
  game.tick(["KeyS"], 90);
  assert.equal(game.p.action, "climb");
  assert.ok(game.p.pos.y - 0.58 >= 1.8 - 1e-9);
  assert.equal(game.grip(), 1);
  game.input.dispose();
});
