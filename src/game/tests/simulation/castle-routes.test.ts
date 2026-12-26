import assert from "node:assert/strict";
import { test } from "node:test";
import type { CameraMode } from "@/game/camera-control";
import { castleSupport, type CastlePiece } from "@/game/content/castle";
import { buildIntegratedContext } from "@/game/content/integrated";
import { levelFor } from "@/game/progression";
import { courseFixture } from "@/game/test-fixture";

const context = buildIntegratedContext(), { solids } = levelFor(context, "keep");
const W = "KeyW", A = "KeyA", S = "KeyS", D = "KeyD", jump = "Space", crouch = "ShiftLeft", dive = "KeyF";
const ways = [[W], [W, D], [D], [D, S], [S], [S, A], [A], [A, W]];
const modes: CameraMode[] = ["smart", "free"];
type Spot = readonly [x: number, z: number];

const start: Spot = [0, 16];
const fromWest: Spot[] = [[-17, -1], [-17, 7], [-7, 7], [-5, 13], start], fromYard: Spot[] = [[34, 19.9], [25, 19.9], [24, 22], [15, 22], [6, 21], start];
const fromWall: Spot[] = [[-6, -9], [-6, 0], [-5, 13], start], fromSouth: Spot[] = [[-12, 23.5], start];
const underArch: Spot[] = [[21.1, -14], [21.1, -5.6], [19.6, -3], [8, -2], [5, 13], start];
const fromPath: Spot[] = [[56, -20], [30, -21.5], [21.1, -21.5], ...underArch], pastSteps: Spot[] = [[19.6, 6.5], [5, 6.5], start];
/** The castle's walls, roofs and paths: where to stand on each, then the way home. Every leg is a walk or a step off an edge. */
const standing: [CastlePiece, ...Spot[]][] = [
  [19, [-24.5, -6], ...fromWest], [20, [-10, 25], ...fromSouth], [21, [36, 10], ...fromYard], [24, [0, 35], [0, 23], start],
  [25, [-26.5, 16], [-23.5, 15.4], ...fromWest.slice(1)], [26, [-23, -11.8], [-21, -8], ...fromWest],
  [27, [-26.5, -4], [-23, -4], ...fromWest], [28, [-23.6, 3.8], [-23.8, 7], ...fromWest.slice(1)],
  [29, [-15, 28.9], [-15, 24], ...fromSouth], [30, [20, 28.9], [20, 24], [6, 22], start], [31, [47.6, 8], [44, 8], ...fromYard],
  [32, [19.2, -9.9], [19.7, -5], ...underArch.slice(2)], [33, [21.1, -9.9], ...underArch.slice(1)], [34, [32, -9.9], [33.6, -9.75], [33.6, -1], ...fromYard],
  [35, [-27, 28.4], [-22.5, 24], ...fromSouth], [36, [48, 28.4], [42, 24], ...fromYard],
  [37, [-3.7, 28.6], [-3.7, 24], start], [38, [3.7, 28.6], [3.7, 24], start], [39, [0, 28.6], [0, 24], start],
  [40, [-27.4, -15.4], [-26.6, -11.8], [-22, -8], ...fromWest], [41, [-23, -13.5], [-22, -9], ...fromWest],
  [42, [-15.4, -13.5], [-17.6, -9], ...fromWest], [43, [-19.6, -13.5], [-19.6, -9], ...fromWest],
  [44, [-24.2, -22], [-19, -16], [-18, -9], ...fromWest], [45, [-19, -26.5], [-18, -16], [-18, -9], ...fromWest],
  [46, [-19, -20], [-18, -9], ...fromWest], [47, [-13.5, -17], [-17, -15], [-18, -9], ...fromWest],
  [55, [0, -28], [-3, -16], ...fromWall], [56, [0, -36], [0, -28], [-3, -16], ...fromWall],
  [57, [-14, -37.5], [-9, -30], [-6, -16], ...fromWall], [58, [14, -37.5], [9, -30], [-3, -16], ...fromWall],
  [66, [-11, -12.4], [-9, -14], ...fromWall], [67, [-6.6, -12.4], ...fromWall], [68, [-2.2, -12.4], [-3, -14], ...fromWall],
  [69, [2.2, -12.4], [0, -14], ...fromWall], [70, [6.6, -12.4], [4, -14], ...fromWall], [71, [11, -12.4], [9, -14], ...fromWall],
  [72, [25.8, -7.1], [25, -3], [25, 20], ...fromYard.slice(2)],
  [73, [29.5, -7.8], [29.5, -2], [25, 0], [25, 20], ...fromYard.slice(2)],
  [74, [33.6, -7], [33.6, -2], ...fromYard], [75, [33.6, -3.8], ...fromYard],
  [76, [38.6, -6.6], [38.6, 0], ...fromYard],
  [77, [42, -6], [42, 0], ...fromYard], [78, [46, -6], [44, 0], ...fromYard],
  [79, [43.6, -10.4], [44, -3], ...fromYard], [82, [44, -10.8], [44, -3], ...fromYard],
  [83, [28.6, 23.4], [25, 22], ...fromYard.slice(2)],
  [84, [28.6, 15.5], [25, 16], [25, 20], ...fromYard.slice(2)],
  [85, [28.6, 5], [25, 5], [25, 20], ...fromYard.slice(2)],
  [86, [18.4, -13.9], [21.1, -13.9], ...underArch.slice(1)],
  [87, [40, -24], ...fromPath.slice(1)], [88, [56, 20], ...fromPath], [89, [18, -25], ...underArch],
  // The former outer walls now lie on the walk itself.
  [87, [40, -30.25], ...fromPath.slice(1)], [88, [62.25, 8], ...fromPath],
  [90, [49.25, 8], [44, 8], ...fromYard], [91, [32, -11.25], [33.6, -9.75], [33.6, -1], ...fromYard],
  [92, [40, -42.65], [40, -24], ...fromPath.slice(1)], [93, [75.85, 8], [58, 6], ...fromPath], [94, [56, 30.25], [56, 26], ...fromPath],
];

/** The way home on foot from wherever he stops. */
function wayHome(support: number | null, { x, z }: { x: number; z: number }): readonly Spot[] {
  assert.ok(support !== null);
  // Today's court, and the strip of hall floor beside the gate wall.
  if (support === 0 && x > 13 && x < 19 && z < -10.7) return [[x, -14], ...underArch];
  if (support === castleSupport(32) && x < 19.2) return [[21.1, -10], ...underArch.slice(1)];
  if (support === castleSupport(20) && x > 30.2) return fromYard;
  if (support === castleSupport(20) && z > 25 && x > 25) return [[25, 26], ...fromYard.slice(2)];
  if (support === castleSupport(20) && x > 5.4) return [[x, 22], ...fromYard.slice(4)];
  if (support < 17 || support === castleSupport(22)) return z < -11 ? underArch : z < 3 ? underArch.slice(2) : pastSteps;
  // The yard's floor runs on under its walls, out to the path.
  if (support === castleSupport(21) && x > 46.4) return fromPath;
  if (support === castleSupport(21) && z < -11) return fromPath.slice(1);
  if (support === castleSupport(21)) {
    if (z < -5 && x >= 27 && x < 31.5) return [[x, -2], [25, -2], [25, 20], ...fromYard.slice(2)];
    if (x < 26.8) return [[25, 20], ...fromYard.slice(2)];
    if (z > 25 && x < 31) return [[25, 26], [25, 20], ...fromYard.slice(2)];
    if (x < 30.6 && z < 13) return [[25, z], [25, 20], ...fromYard.slice(2)];
    if (x > 42.4 && z < -4) return [[44, -2], ...fromYard];
  }
  const found = standing.find(([piece]) => castleSupport(piece) === support);
  assert.ok(found, `no way home listed from ${support}`);
  const [, , ...way] = found;
  return way;
}

/** Pip on a piece of the castle, or on the lawn. Keys only, steered by the nearest of a keyboard's eight directions. */
function pilot(mode: CameraMode, [x, z]: Spot, piece?: CastlePiece, yaw = 0, time = 0, reduced = false) {
  const y = (piece === undefined ? 0 : solids[castleSupport(piece)].max[1]) + 0.581;
  const { sim, input, tick: advance } = courseFixture("keep", { x, y, z }, context), { player } = sim, { pos } = player;
  // Test on a return visit with the court's crests already collected.
  for (const star of sim.stars) star.got = true;
  sim.time = time;
  sim.setSystemReducedMotion(reduced);
  const epoch = sim.effectEpoch;
  let frame = 0;
  const tick = (keys: string[] = [], count = 1) => {
    for (let i = 0; i < count; i++) {
      advance(keys);
      frame++;
      if (sim.effectEpoch !== epoch || player.health !== 8 || sim.mode !== "play" || sim.pendingConfirm || pos.y < 0.3)
        assert.fail(`unsafe on tick ${frame}, ${keys}, ${at()}`);
    }
  };
  sim.setCameraMode(mode);
  sim.camYaw = sim.moveYaw = yaw;
  let held = -1;
  const rest = (ticks: number) => { held = -1; tick([], ticks); };
  const at = () => `${[pos.x, pos.y, pos.z].map((n) => n.toFixed(2)).join()} on ${player.support}, from ${piece ?? "the lawn"} at ${x},${z} (${mode})`;
  const on = (piece: CastlePiece) => assert.equal(player.support, castleSupport(piece), at());
  const step = ([toX, toZ]: Spot, ...also: string[]) => {
    const heading = Math.atan2(pos.x - toX, pos.z - toZ);
    // A key that's already down keeps its line while the camera turns.
    const miss = (i: number) => i === held ? 0.98 - Math.cos(sim.moveYaw - i * Math.PI / 4 - heading) : 1 - Math.cos(sim.camYaw - i * Math.PI / 4 - heading);
    held = ways.reduce((best, _, i) => miss(i) < miss(best) ? i : best, 0);
    tick([...ways[held], ...also]);
  };
  const walk = (...spots: Spot[]) => {
    for (const to of spots) for (let i = 0; Math.hypot(pos.x - to[0], pos.z - to[1]) > 0.6; i++) {
      assert.ok(i < 900, `stuck on the way to ${to}: ${at()}`);
      step(to);
      assert.ok(player.health === 8 && pos.y > 0.3, `fell on the way to ${to}: ${at()}`);
    }
  };
  /** Runs at a spot and takes off once for each hold, first at the line. Pulls up if he catches an edge. */
  const leap = (to: Spot, line: () => boolean, holds: number[], diveAt = 0) => {
    let done = 0, air = 0;
    for (let i = 0; i < 600; i++) {
      if (player.action === "ledge" || player.action === "mantle") {
        rest(1);
        tick(player.action === "ledge" ? [jump] : []);
      } else if (player.grounded) {
        if (done === holds.length) return;
        step(to);
        if (!done && !line()) continue;
        step(to, jump);
        done++;
        air = 0;
      } else {
        air++;
        const rising = player.vel.y > 0.2 && player.action !== "dive" && air < holds[done - 1];
        step(to, ...(done === holds.length && air === diveAt ? [dive] : rising ? [jump] : []));
      }
    }
    assert.fail(`never landed: ${at()}`);
  };
  /** Runs straight on, takes off up to so many times from the piece he's on, then lets go and slides to a stop. */
  const leave = (jumps: number, diveAt = 0, ...also: string[]) => {
    const { support } = player;
    let done = 0, air = 0;
    tick([W], 12);
    for (let i = 0; i < 60 || !player.grounded; i++) {
      assert.ok(i < 400, `never landed: ${at()}`);
      const rising = player.vel.y > 0.2 && player.action !== "dive" && !also.length;
      if (player.action === "ledge") tick(i % 2 ? [jump] : []);
      else if (!player.grounded) tick(++air === diveAt ? [W, dive] : rising ? [W, jump] : [W]);
      else if (done < jumps && player.support === support) {
        tick([W]);
        tick([W, jump, ...also]);
        done++;
        air = 0;
      } else if (done) break;
      else tick([W]);
    }
    stop();
  };
  const stop = () => {
    for (let i = 0; i < 240; i++) {
      if (player.grounded && player.action !== "slide" && Math.hypot(player.vel.x, player.vel.z) < 0.02) return;
      tick(player.action === "ledge" && i % 2 ? [jump] : player.action === "climb" ? [crouch] : []);
    }
    assert.fail("no full stop " + at());
  };
  /** Walks home from wherever he is. */
  const home = () => {
    walk(...wayHome(player.support, pos));
    rest(30);
    assert.ok(player.grounded && player.support === 0 && player.health === 8, at());
    input.dispose();
  };
  rest(20);
  return { player, tick, step, walk, leap, leave, on, stop, at, home, input };
}

test("Pip can walk home from every wall, roof and path with every heart, on direction keys alone", () => {
  for (const mode of modes) for (const yaw of [0, Math.PI]) for (const [piece, spot] of standing) {
    const pip = pilot(mode, spot, piece, yaw);
    pip.on(piece);
    pip.home();
  }
});

test("Pip can walk home from behind turret 58 by turning east before heading south", () => {
  for (const mode of modes) for (const yaw of [0, Math.PI]) {
    const pip = pilot(mode, [15, -41], 89, yaw);
    pip.on(89);
    pip.walk([18, -41], [21.1, -21.5]);
    pip.on(89);
    pip.home();
  }
});

test("with the hall shut, a player can still climb from the lawn to the roofs", () => {
  for (const mode of modes) {
    const pip = pilot(mode, start), { player } = pip;
    pip.walk([-5, 13], [-12, 9], [-21, 8.5]);
    for (let i = 0; !(player.grounded && player.pos.y > 6.5); i++) {
      assert.ok(i < 400, `never topped the lattice: ${pip.at()}`);
      pip.step([-21, 3.8]);
    }
    pip.walk([-23.6, 3.8], [-26.5, 2]);
    pip.on(27);
    pip.leap([-26.9, -15], () => player.pos.z < -2, [99, 99, 99]);
    pip.on(40);
    pip.walk([-26.6, -11.8], [-22.6, -13.5], [-19, -16], [-14, -17]);
    pip.leap([-11, -17], () => player.pos.x > -14.6, [99]);
    assert.equal(player.support, 1, pip.at());
    pip.walk([-8, -14]);
    pip.leap([-8, -23], () => player.pos.z < -15, [99, 99]);
    pip.on(55);
    pip.walk([-13.4, -30]);
    pip.leap([-13.6, -37.2], () => player.pos.z < -33, [99]);
    pip.on(57);
    pip.home();
  }
});

test("two taps on a hall turret, then a full jump into a dive, reach the great tower", () => {
  for (const mode of modes) for (const [side, turret] of [[-1, 57], [1, 58]] as const) {
    const pip = pilot(mode, [side * 15.64, -37.4], turret);
    pip.leap([0, -36.6], () => Math.abs(pip.player.pos.x) < 15.6, [1, 1, 99], 28);
    pip.on(56);
    pip.home();
  }
});

test("the gatehouse roof is three jumps from the south wall, on either side", () => {
  for (const mode of modes) for (const [side, wall, roof] of [[-1, 29, 37], [1, 30, 38]] as const) {
    const pip = pilot(mode, [side * 20, 28.9], wall);
    pip.leap([side * 3.7, 28.7], () => Math.abs(pip.player.pos.x) < 16, [99, 99, 99]);
    pip.on(roof);
    pip.walk([0, 28.6]);
    pip.on(39);
    pip.home();
  }
});

for (const mode of modes) for (const [wall, x, toward] of [[29, -7, D], [30, 7, A]] as const) {
  test(`turning into the court beside the gatehouse never sends Pip across wall ${wall} (${mode})`, (t) => {
    const { sim, input, tick } = courseFixture("keep", { x, y: 3.781, z: 28 }, context);
    t.after(() => input.dispose());
    const { player } = sim;
    sim.setCameraMode(mode);
    sim.camYaw = sim.moveYaw = 0;
    tick([], 3);
    assert.ok(player.grounded);
    assert.equal(player.support, castleSupport(wall));

    const run = 12, turn = 45, coast = 60;
    for (let frame = 1; frame <= run + turn + coast; frame++) {
      const { x, z } = player.pos;
      tick(frame <= run ? [toward] : frame <= run + turn ? [toward, W] : []);
      const distance = Math.hypot(player.pos.x - x, player.pos.z - z);
      // At a full run Pip travels 6.5 / 60 units per tick, plus contact separation.
      assert.ok(distance < 0.12, `moved ${distance} units on tick ${frame}`);
    }
    assert.ok(player.grounded && Math.abs(player.pos.x) < 6 && player.pos.z < 26.8);
    assert.equal(player.support, castleSupport(20));
    assert.equal(player.health, 8);
  });
}

test("walking off the original crate landing toward the porch drops Pip onto the lawn beside it", (t) => {
  const { sim, input, tick } = courseFixture("keep", { x: -13.75, y: 4.731, z: -12.38 }, context);
  t.after(() => input.dispose());
  const { player } = sim;
  sim.setCameraMode("free");
  sim.camYaw = sim.moveYaw = 0;
  tick([], 3);
  assert.ok(player.grounded);
  assert.equal(player.support, 7);
  for (let frame = 1; frame <= 72; frame++) {
    const { x, z } = player.pos;
    tick(frame <= 12 ? [W] : []);
    const distance = Math.hypot(player.pos.x - x, player.pos.z - z);
    assert.ok(distance < 0.12, `moved ${distance} units on tick ${frame}`);
  }
  assert.ok(player.grounded && player.pos.z >= -12.68 && player.pos.z < -12.5);
  assert.equal(player.support, 0);
  assert.equal(player.health, 8);
});

test("a parapet stops a run off the outside of either school wall", () => {
  for (const mode of modes) for (const [wall, out, ...spots] of [
    [34, 0, [31, -9.6], [39, -9.6]], [31, 270, [47.6, 0], [47.6, 18]],
  ] as const) for (const spot of spots) for (const turn of [-45, 0, 45]) for (const run of [4, 8, 16, 60]) {
    const pip = pilot(mode, spot, wall, (out + turn) * Math.PI / 180);
    pip.tick([W], run);
    pip.tick([], 90);
    pip.on(wall);
    pip.input.dispose();
  }
});

test("Pip keeps every heart and can walk home after sampled departures from the school walls and belfry", () => {
  const departures: [jumps: number, diveAt?: number, ...also: string[]][] = [[0], [1, 14], [3, 14], [1, 14, crouch], [1, 30, crouch]];
  for (const [piece, spot] of [[31, [47.6, 5]], [33, [21.1, -9.6]], [34, [32, -9.6]], [79, [44, -10]], [82, [44, -10.8]]] as const) {
    for (let turn = 0; turn < 8; turn++) for (const departure of departures) {
      const pip = pilot(modes[turn % 2], spot, piece, turn * Math.PI / 4);
      pip.leave(...departure);
      pip.home();
    }
  }
});

for (const mode of modes) {
  test(`a southbound triple jump and late dive from 83 stop on wall 30 with a walk home (${mode})`, () => {
    const pip = pilot(mode, [28.6, 23.4], 83, Math.PI), { player, tick } = pip;
    for (let hop = 0; hop < 2; hop++) {
      tick([jump]);
      for (let i = 0; i < 100 && !player.grounded; i++) tick();
      tick();
      pip.on(83);
    }
    tick([W], 12);
    tick([W, jump], 38);
    assert.equal(player.action, "triple", pip.at());
    tick([W, dive]);
    assert.equal(player.action, "dive", pip.at());
    for (let i = 0; i < 120 && !player.grounded; i++) tick([W]);
    pip.on(30);
    assert.equal(player.action, "slide", pip.at());
    pip.stop();
    pip.on(30);
    assert.ok(player.pos.z > 34.4 && player.pos.z < solids[castleSupport(30)].max[2], pip.at());
    pip.home();
  });

  test(`both new southern corners lead back to the court on foot (${mode})`, () => {
    for (const x of [5.9, 45.5]) {
      const pip = pilot(mode, [x, 39.9], 30);
      pip.on(30);
      pip.walk([20, 31]);
      pip.on(30);
      pip.home();
    }
  });
}

for (const mode of modes) for (const [z, heading, run, diveAt] of [
  [18, 157.5, 15, 28], [25.6, 135, 3, 36],
] as const) {
  test(`a dive from the east wall slides to a stop on south wall 30 when Pip lets go on landing (${mode}, ${heading}°)`, () => {
    const pip = pilot(mode, [47.6, z], 31, heading * Math.PI / 180), { player, tick } = pip;
    pip.on(31);
    tick([W], run);
    tick([W, jump]);
    for (let air = 1; air < diveAt; air++) tick(player.vel.y > 0.2 ? [W, jump] : [W]);
    tick([W, dive]);
    assert.equal(player.action, "dive", pip.at());
    for (let i = 0; i < 120 && !player.grounded; i++) tick([W]);
    pip.on(30);
    assert.equal(player.action, "slide", pip.at());
    tick([], 180);
    assert.equal(player.health, 8, pip.at());
    assert.ok(player.grounded && Math.hypot(player.vel.x, player.vel.z) < 0.01, pip.at());
    pip.on(30);
    pip.home();
  });
}

for (const mode of modes) for (const [direction, yaw, walk, nearEdge] of [
  ["north", 0, 87, [44, -12.75316667]],
  ["east", -Math.PI / 2, 88, [45.95316667, -10.8]],
] as const) for (const launch of ["long", "triple"] as const) {
  test(`a late dive from a ${launch} jump off the belfry lands on the ${direction} walk (${mode})`, () => {
    const long = launch === "long";
    const pip = pilot(mode, long ? [44, -10.8] : nearEdge, 82, yaw), { player, tick } = pip;
    pip.on(82);
    if (long) {
      tick([W], 27);
      tick([W, crouch, jump]);
    } else {
      // Two standing hops, then dive at the lip and jump while the third jump is still available.
      for (let hop = 0; hop < 2; hop++) {
        tick([jump]);
        for (let i = 0; i < 130 && !player.grounded; i++) tick([]);
        tick([]);
        pip.on(82);
      }
      tick([W], 12);
      tick([dive]);
      tick([], 5);
      tick([jump]);
    }
    assert.equal(player.action, launch, pip.at());
    const held = long ? W : jump;
    tick([held], long ? 39 : 74);
    tick([held, dive]);
    assert.equal(player.action, "dive", pip.at());
    for (let i = 0; i < 180 && !player.grounded && player.health === 8; i++) tick([held]);
    tick([], 180);
    assert.equal(player.health, 8, pip.at());
    assert.ok(player.grounded && Math.hypot(player.vel.x, player.vel.z) < 0.01, pip.at());
    pip.on(walk);
    pip.home();
  });
}

/** Each attempt is followed beyond first contact. On the way home only
 * direction keys are allowed. Pausing or respawning fails on that tick. */
type Departure = "short" | "long" | "side" | "late" | "run" | "past";
function returnTrip(piece: number, spot: Spot, yaw: number, kind: Departure, mode: CameraMode, reduced: boolean, time = 0) {
  const q = pilot(mode, spot, piece, yaw, time, reduced);
  const { player: p, tick, at } = q;
  try {
    q.on(piece);
    if (kind === "run") tick([W], 40);
    else {
      const speed = kind === "long" || kind === "past";
      tick([W], speed ? 7 : 4);
      tick(speed ? [W, crouch, jump] : [W, jump]);
      for (let i = 1; i < 85 && !p.grounded; i++) {
        if (p.action === "ledge" || p.action === "mantle" || p.action === "climb") break;
        const diveNow = (kind === "late" && i === 28) || (kind === "past" && i === 16);
        tick(diveNow ? [W, dive] : kind === "short" || speed || (kind === "late" && i > 28) ? [W] : [W, jump]);
      }
    }
    q.stop();
    assert.ok(p.grounded && Math.hypot(p.vel.x, p.vel.z) < 0.02 && p.action !== "slide", at());
    q.home();
  } catch (e) {
    q.input.dispose();
    throw new Error(`${kind}, yaw ${yaw}, time ${time}, reduced ${reduced}: ${(e as Error).message}`);
  }
}

for (const [id, spot] of [
  [72, [25.8, -7.1]], [73, [29.5, -7.8]], [74, [33.6, -7]], [75, [33.6, -3.8]],
  [76, [38.6, -6.6]], [77, [42, -4.9]], [77, [42, -7.9]], [78, [46, -4.9]], [78, [46, -7.9]],
  [79, [43.6, -10.4]], [82, [44, -10.8]], [83, [28.6, 23.4]], [84, [28.6, 15.5]], [85, [28.6, 5]],
] as const) {
  test(`School recovery from ${id} at ${spot} follows short, long, sideways and late departures through rest`, () => {
    const outward = id < 83 ? Math.PI : 0;
    for (const [kind, yaw, mode, reduced] of [
      ["short", outward, "smart", false], ["long", outward, "free", false],
      ["side", Math.PI / 2, "smart", false], ["side", -Math.PI / 2, "smart", true],
      ["late", outward + Math.PI, "free", false], ["past", outward + Math.PI, "smart", false],
    ] as const) returnTrip(id, spot, yaw, kind, mode, reduced);
  });
}

for (const [label, phase] of [["east", 2.25], ["west", 6.75], ["eastbound", 9], ["westbound", 4.5]] as const) {
  test(`School recovery at the ${label} ferry includes a run-off, a jump past the deck and a full coast`, () => {
    const start = phase - 20 / 60;
    const x = 18.4 + 3.2 * Math.sin((start + 1 / 60) * 2 * Math.PI / 9);
    for (const [kind, yaw, mode, reduced] of [
      ["run", 0, "smart", false], ["run", Math.PI, "free", false], ["side", -Math.PI / 2, "smart", true],
      ["short", Math.PI / 2, "free", false], ["late", 0, "smart", false], ["past", -Math.PI / 4, "free", false],
    ] as const) returnTrip(86, [x, -13.9], yaw, kind, mode, reduced, start);
    returnTrip(33, [21.1, -9.7], 0, "past", "smart", false, start);
  });
}

test("School recovery after climbing the lattice stops at parapet 91 and returns over 33", () => {
  for (const mode of modes) {
    const q = pilot(mode, [29.5, -5], 21);
    for (let i = 0; i < 220 && q.player.pos.z > -10.67; i++) q.tick([W]);
    q.stop();
    q.on(34);
    assert.ok(q.player.pos.z < -10.65);
    q.walk([21.1, -9.8]);
    q.on(33);
    q.home();
  }
});
