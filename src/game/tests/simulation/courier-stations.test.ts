import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { A, C, D, F, J, S, W, kicks, longJump, runway, station, support } from "@/game/tests/simulation/courier-inputs";

function start(t: TestContext, ...args: Parameters<typeof station>) {
  const q = station(...args);
  t.after(() => q.input.dispose());
  return q;
}

test("held jump from the middle step and both long jumps reach the intended supports", t => {
  const high = start(t, 9, 14, 14.5);
  high.tick([W], 8);
  high.tick([W, J], 22);
  high.until(() => high.p.grounded, [W]);
  high.on(10);
  assert.deepEqual(high.awards, ["high"]);
  const pads = start(t, 11, 19.5, 17), lane = start(t, 83, 28.6, 24.5), shortcut = start(t, 83, 28.6, 24.5);
  longJump(pads, false);
  longJump(lane, true);
  longJump(shortcut, true, false);
  assert.deepEqual(pads.awards, ["long"]);
  assert.deepEqual(lane.awards, ["long"]);
  assert.deepEqual(shortcut.awards, []);
});

test("the dive gap accepts a window of launch positions and midair delays", t => {
  for (const run of [35, 37, 39]) for (const delay of [6, 8, 12, 20, 30, 36]) {
    const q = station(84, 28.6, 17);
    q.tick([W], run);
    q.tick([W, J], delay);
    q.tick([W, F]);
    assert.equal(q.p.action, "dive");
    q.until(() => q.p.grounded, [W]);
    // At z 13.56 an immediate dive is short. Two ticks later it reaches 85.
    q.on(run === 35 && delay === 6 ? 21 : 85);
    assert.equal(q.p.action, "slide");
    assert.deepEqual(q.awards, q.p.support === support(85) ? ["dive"] : []);
    q.input.dispose();
  }
  for (const move of [[W, J], [W, C, J], [W, F]]) {
    const q = start(t, 84, 28.6, 17);
    q.tick([W], 38);
    q.tick(move);
    q.until(() => q.p.grounded, move.includes(J) ? [W, J] : [W]);
    q.on(21);
    assert.deepEqual(q.awards, []);
  }
});

test("the marked runway teaches three separate jumps and a pull-up, including off-centre", t => {
  for (const [x, z] of [[38.6, 9.7], [37.6, 10.6], [39.5, 9.2]]) {
    const q = start(t, 21, x, z);
    const marks = runway(q, 3);
    if (x === 38.6) for (const [i, line] of [7.7, 3.4, -2].entries())
      assert.ok(Math.abs(marks[i] - line) < 0.24, String(marks));
    q.on(76);
    assert.deepEqual(q.awards, ["triple"]);
    assert.deepEqual(q.actions.filter(a => !["run", "idle"].includes(a)), ["jump", "double", "triple", "ledge", "mantle"]);
  }
  for (const count of [1, 2]) {
    const q = start(t, 21, 38.6, count === 1 ? -1.3 : 3.4);
    runway(q, count);
    q.on(21);
  }
});

test("wax seal takes a pound and a standing backflip reaches the balcony", t => {
  const q = start(t, 75, 33.6, -3.8);
  q.tick([J], 12);
  q.tick([C]);
  assert.equal(q.p.action, "pound");
  q.until(() => q.p.grounded);
  q.on(75);
  q.tick([], 32);
  q.tick([S], 10);
  q.tick([], 10);
  q.on(75);
  q.tick([C, J]);
  assert.equal(q.p.action, "back");
  q.until(() => q.p.grounded, [W, J]);
  q.on(74);
  assert.deepEqual(q.awards, ["pound", "back"]);
  const plain = start(t, 75, 33.6, -3.8);
  plain.tick([J, W], 26);
  plain.until(() => plain.p.grounded, [W]);
  assert.notEqual(plain.p.support, support(74));
});

test("both ledges require an actual hang and both ladders support an ascent and descent", t => {
  for (const [from, x, z, target] of [[0, -20.2, 22.7, 15], [21, 25.7, -2.4, 72]]) {
    const q = start(t, from, x, z);
    if (target === 72) q.tick([W], 15);
    q.tick([W, J], 32);
    q.until(() => q.p.grounded, [W]);
    q.on(target);
    assert.deepEqual(q.awards, ["ledge"]);
    assert.ok(q.actions.includes("ledge") && q.actions.includes("mantle"));
  }
  for (const [from, x, z, target] of [[0, -21, 7.4, 16], [21, 29.5, -5, 73]]) {
    const q = start(t, from, x, z);
    q.until(() => q.p.action === "climb", [W]);
    q.until(() => q.p.grounded, [W]);
    q.on(target);
    q.tick([]);
    q.until(() => q.p.action === "lower", [S, C]);
    q.until(() => q.p.action === "climb", [S]);
    q.until(() => q.p.grounded, [S]);
    q.on(from);
    assert.deepEqual(q.awards, ["climb"]);
    assert.equal(q.sim.found.size, 0);
    for (const id of ["clouds", "ember", "crown"] as const) assert.equal(q.sim.gateFor(id).open, false);
  }
});

test("low walls alternate, shaft kicks clear both rims and a second jump reaches the belfry roof", t => {
  for (const key of [A, D]) {
    const low = start(t, 0, 19.8, 1.5);
    const sides = key === A ? [13, 14] : [14, 13];
    assert.deepEqual(kicks(low, false, key), sides);
    assert.deepEqual(low.awards, ["wall"]);
    const q = start(t, 21, 44, -6);
    const pair = (key === A ? [77, 78] : [78, 77]).map(support);
    assert.deepEqual(kicks(q, true, key), [...pair, ...pair]);
    assert.ok(q.awards.length >= 1 && q.awards.every(id => id === "wall"));
    q.until(() => q.p.grounded, [key]);
    q.tick([], 25);
    q.on(key === A ? 77 : 78);
    assert.ok(!q.actions.includes("ledge"));
    q.tick([J]);
    q.until(() => q.p.grounded);
    q.tick([]);
    q.tick([W, J], 34);
    q.until(() => q.p.grounded, [W]);
    q.on(82);
  }
});

test("the ferry carries a stationary rider between both stops with early and late boarding", t => {
  for (const fromWall of [true, false]) for (const delay of [-0.25, 0, 0.25]) {
    const q = start(t, fromWall ? 33 : 1, fromWall ? 21.2 : 11, fromWall ? -9.6 : -14, "free", (fromWall ? 1.55 : 6.2) + delay);
    const { p, sim, tick, until } = q;
    const board = fromWall ? W : D, off = fromWall ? A : S;
    tick([board], 11);
    tick([board, J], 13);
    until(() => p.grounded, [board]);
    q.on(86);
    tick([], 20);
    const deck = sim.colliders[support(86)], offset = p.pos.x - deck.minX;
    let distance = 0;
    while (sim.time < (fromWall ? 6.48 : 10.92) + delay) {
      const x = p.pos.x;
      tick();
      q.on(86);
      assert.ok(Math.abs(p.pos.x - deck.minX - offset) < 1e-8);
      distance += Math.abs(p.pos.x - x);
    }
    assert.ok(distance > 5.6, "rode " + distance);
    tick([off], 6);
    tick([off, J], 13);
    until(() => p.grounded, [off]);
    tick([], 90);
    q.on(fromWall ? 1 : 33);
    assert.deepEqual(q.awards, []);
    assert.ok(Math.hypot(p.vel.x, p.vel.z) < 0.01);
  }
});

test("six rising ticks qualify all three launches from 9, five or a change to Dive do not", () => {
  for (const hops of [0, 1, 2]) for (const hold of [5, 6]) {
    const q = station(9, 14, 14.5);
    for (let i = 0; i < hops; i++) {
      q.tick([J]);
      q.until(() => q.p.grounded);
      q.tick();
      q.on(9);
    }
    q.tick([W], 8);
    q.tick([W, J], hold);
    assert.equal(q.p.action, ["jump", "double", "triple"][hops]);
    q.until(() => q.p.grounded, [W]);
    q.on(10);
    assert.deepEqual(q.awards, hold === 6 ? ["high"] : []);
    q.input.dispose();
  }
  const q = station(9, 14, 15.2);
  q.tick([W], 5);
  q.tick([W, J], 6);
  q.tick([W, F]);
  q.until(() => q.p.grounded, [W]);
  q.on(10);
  assert.equal(q.p.action, "slide");
  assert.deepEqual(q.awards, []);
  q.input.dispose();
});

test("a backflip onto 10 and a double jump onto 74 reach the right destination by the wrong move", t => {
  const q = start(t, 9, 14.6, 14);
  q.tick([S], 9);
  q.tick([], 10);
  q.tick([J, C]);
  assert.equal(q.p.action, "back");
  q.until(() => q.p.grounded, [W, J]);
  q.on(10);
  assert.deepEqual(q.awards, []);
  for (const z of [-3.8, -2.9]) {
    const b = start(t, 75, 33.6, z);
    b.tick([J]);
    b.until(() => b.p.grounded);
    b.tick();
    b.tick([W, J], 26);
    b.until(() => b.p.grounded, [W]);
    b.on(74);
    assert.ok(b.actions.includes("double"));
    assert.equal(b.actions.includes("mantle"), z === -2.9);
    assert.deepEqual(b.awards, []);
  }
});

test("a pound which starts and ends in one fixed step still leaves a wax impact", t => {
  const q = start(t, 75, 33.6, -3.8);
  q.tick([J], 6);
  q.until(() => q.p.vel.y < 0 && q.p.pos.y < 1.24);
  assert.ok(!q.p.grounded && q.p.action === "jump");
  q.tick([C]);
  q.on(75);
  assert.deepEqual(q.facts.at(-1), { kind: "land", support: support(75), preLandAction: "pound" });
  assert.deepEqual(q.awards, ["pound"]);
});

test("lowering over either lattice and immediately pulling back up cannot substitute for an ascent", t => {
  for (const [piece, x, z] of [[16, -21, 4.5], [73, 29.5, -7.7]]) {
    const q = start(t, piece, x, z);
    q.until(() => q.p.action === "lower", [S, C]);
    q.until(() => q.p.action === "climb", [S]);
    q.until(() => q.p.grounded, [W]);
    q.on(piece);
    assert.ok(q.actions.includes("mantle"));
    assert.deepEqual(q.awards, []);
  }
});
