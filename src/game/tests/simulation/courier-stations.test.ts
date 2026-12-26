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
  longJump(start(t, 11, 19.5, 17), false);
  longJump(start(t, 83, 28.6, 24.5), true);
  // A running jump also clears the first gap. Only the launch distinguishes it.
  longJump(start(t, 83, 28.6, 24.5), true, false);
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
    q.input.dispose();
  }
  for (const move of [[W, J], [W, C, J], [W, F]]) {
    const q = start(t, 84, 28.6, 17);
    q.tick([W], 38);
    q.tick(move);
    q.until(() => q.p.grounded, move.includes(J) ? [W, J] : [W]);
    q.on(21);
  }
});

test("the marked runway teaches three separate jumps and a pull-up, including off-centre", t => {
  for (const [x, z] of [[38.6, 9.7], [37.6, 10.6], [39.5, 9.2]]) {
    const q = start(t, 21, x, z);
    const marks = runway(q, 3);
    if (x === 38.6) for (const [i, line] of [7.7, 3.4, -2].entries())
      assert.ok(Math.abs(marks[i] - line) < 0.24, String(marks));
    q.on(76);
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
  }
});

test("low walls alternate, shaft kicks clear both rims and a second jump reaches the belfry roof", t => {
  for (const key of [A, D]) {
    const low = start(t, 0, 19.8, 1.5);
    const sides = key === A ? [13, 14] : [14, 13];
    assert.deepEqual(kicks(low, false, key), sides);
    const q = start(t, 21, 44, -6);
    const pair = (key === A ? [77, 78] : [78, 77]).map(support);
    assert.deepEqual(kicks(q, true, key), [...pair, ...pair]);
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
    assert.ok(Math.hypot(p.vel.x, p.vel.z) < 0.01);
  }
});
