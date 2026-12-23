import assert from "node:assert/strict";
import { test } from "node:test";
import { createStepClock, STEP } from "@/game/step-clock";

/** Steps run by each frame of a minute on a steady screen, with times rounded down as a browser reports them. */
function minute(hz: number, rounding: number) {
  const clock = createStepClock();
  const steps: number[] = [];
  let last = 0;
  for (let i = 1; i <= hz * 60; i++) {
    const now = Math.floor((i * 1000) / hz / rounding) * rounding;
    steps.push(clock.frame((now - last) / 1000).steps);
    last = now;
  }
  return steps;
}

// Chrome rounds frame times to 0.1 ms, Safari to whole milliseconds. A phone saving power draws at 30 Hz.
for (const rounding of [0.1, 1]) for (const [hz, each] of [[60, 1], [59.94, 1], [30, 2]]) {
  test(`every frame at ${hz} Hz moves the same distance with times rounded to ${rounding} ms`, () => {
    const uneven = minute(hz, rounding).filter((steps) => steps !== each).length;
    assert.equal(uneven, 0);
  });
}

// Counting a frame as a whole step must not turn a slightly slow screen into a slower game.
for (const rounding of [0.1, 1]) for (const hz of [57, 58, 59, 61, 62, 63]) {
  test(`a ${hz} Hz screen keeps real time, with times rounded to ${rounding} ms`, () => {
    const steps = minute(hz, rounding), total = steps.reduce((sum, n) => sum + n, 0);
    assert.ok(Math.abs(total - 3600) <= 18, `ran ${total} steps in a minute instead of 3600`);
    // Keeping time needs this many frames that run no step, or two. Any more would be judder.
    const uneven = steps.filter((n) => n !== 1).length;
    assert.ok(uneven <= Math.abs(3600 - steps.length), `${uneven} uneven frames`);
  });
}

test("a frame reported early or late still runs one step", () => {
  for (const early of [0.0005, 0.0011, 0.002, 0.0035]) {
    const clock = createStepClock();
    const gaps = [STEP, STEP - early, STEP + early, STEP, STEP + early, STEP - early, STEP];
    assert.deepEqual(gaps.map((gap) => clock.frame(gap).steps), [1, 1, 1, 1, 1, 1, 1], `${early * 1000} ms`);
  }
});

test("screens at other speeds still keep real time", () => {
  for (const rounding of [0.1, 1]) for (const hz of [50, 75, 90, 120, 144, 240]) {
    const total = minute(hz, rounding).reduce((sum, steps) => sum + steps, 0);
    assert.ok(Math.abs(total - 3600) <= 18, `${hz} Hz ran ${total} steps in a minute`);
  }
});

test("a stall catches up three steps and reports the rest, and an on-time frame reports nothing lost", () => {
  const clock = createStepClock();
  const stall = clock.frame(1);
  assert.equal(stall.steps, 3);
  assert.ok(Math.abs(stall.discarded - 0.95) < 1e-9);
  for (const ms of [16, 16.7, 17, 33, 34]) assert.equal(clock.frame(ms / 1000).discarded, 0);
});

test("a reset forgets the time still owed", () => {
  const clock = createStepClock();
  assert.equal(clock.frame(0.01).steps, 0);
  clock.reset();
  assert.equal(clock.frame(0.01).steps, 0);
  assert.equal(clock.frame(0.01).steps, 1);
});
