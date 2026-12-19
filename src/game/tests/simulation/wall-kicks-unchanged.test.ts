import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReviewContext } from "@/game/content/review-context";
import { Input } from "@/game/input";
import type { CourseId } from "@/game/levels";
import { m2WallPractice } from "@/game/m2-routes";
import { courseFixture, memoryCampaign } from "@/game/m2-test-fixture";
import { stepSection } from "@/game/m3-route-runner";
import { chimneyApproach, sectionTicks, type SectionTick } from "@/game/m3-routes";
import { Sim } from "@/game/sim";

const W = "KeyW", A = "KeyA", D = "KeyD", jump = "Space", crouch = "ShiftLeft";
type At = { x: number; y: number; z: number };

function play(moves: boolean, stage: "ring" | "ember", course: CourseId, at: At | undefined, ticks: SectionTick[]) {
  const context = buildReviewContext(stage, "graybox");
  const { sim, input } = courseFixture(course, at, moves ? context : { ...context, moves: undefined });
  try {
    const trace = ticks.map((frame, i) => {
      stepSection(sim, input, frame, i);
      const p = sim.player;
      return [p.pos.x, p.pos.y, p.pos.z, p.action].join();
    });
    return { trace, qualified: sim.attemptState("ember-mastery")?.qualified ?? false };
  } finally { input.dispose(); }
}
/** The same inputs with the moves on and off must match on every tick. Returns how many ticks were mid-kick. */
function same(stage: "ring" | "ember", course: CourseId, at: At | undefined, ticks: SectionTick[], label: string) {
  const on = play(true, stage, course, at, ticks), off = play(false, stage, course, at, ticks);
  assert.deepEqual(on.trace, off.trace, label);
  return on.trace.filter((row) => row.endsWith("wall")).length;
}

test("the signed wall-practice inputs finish the drill at M3 Skykeep exactly as they do without the moves", () => {
  const context = buildReviewContext("ring", "graybox");
  const run = (moves: boolean) => {
    // runReplay's loop. runReplay itself takes M2 storage, which an M3 context refuses; the signed routes predate steady steering.
    const sim = new Sim(memoryCampaign(), "legacy", moves ? context : { ...context, moves: undefined });
    const input = new Input();
    try {
      const trace = m2WallPractice.tickInputs.map(({ keys }) => {
        const mode = sim.mode, course = sim.level.id;
        input.applyReplayKeys(keys);
        input.beginFrame();
        sim.step(1 / 60, true, input);
        if (sim.mode !== mode || sim.level.id !== course) input.cancelAll();
        input.clearEdges();
        const p = sim.player;
        return [sim.level.id, p.pos.x, p.pos.y, p.pos.z, p.action].join();
      });
      return { trace, end: sim.snapshot() };
    } finally { input.dispose(); }
  };
  const on = run(true), off = run(false);
  assert.deepEqual(on.trace, off.trace);
  assert.equal(on.end.course, "keep");
  assert.equal(on.end.wall, 14);                                      // the route's signed ending
  assert.equal(on.end.action, "wall");
});

test("Skykeep's practice walls kick exactly as they do without the moves", () => {
  let kicks = 0;
  for (const hold of [2, 4, 6, 9, 14]) for (const first of [6, 10, 14, 18, 24, 30]) for (const second of [8, 14, 22]) {
    kicks += same("ring", "keep", { x: 19.8, y: 0.58, z: 1.5 },
      sectionTicks([3], [hold, A, jump], [first, A], [1, A, jump], [second, D], [1, D, jump], [40, A]), `${hold}/${first}/${second}`);
  }
  assert.ok(kicks > 0);
});

test("Ember's practice pair kicks exactly as it does without the moves", () => {
  let kicks = 0;
  for (const hold of [6, 10, 14]) for (const first of [8, 14, 20]) for (const second of [16, 24, 32]) for (const third of [16, 24, 32]) {
    kicks += same("ember", "ember", { x: 0, y: 2.58, z: 1.5 }, sectionTicks(
      [3], [hold, A, jump], [first, A], [1, A, jump], [second, D], [1, D, jump], [third, A], [1, A, jump], [40, A],
    ), `${hold}/${first}/${second}/${third}`);
  }
  assert.ok(kicks > 0);
});

test("early, on-time and late kicks at the Twin Chimneys are unchanged, and the recorded timing still qualifies", () => {
  const climb = (t1: number, t2: number) => [...sectionTicks([25]), ...chimneyApproach, ...sectionTicks(
    [1, W, crouch, jump], [70, W], [25], [7, A], [t1 - 1, A, jump], [1, A], [t2 - 1, D, jump], [1, D], [34, A, jump], [5, A], [40],
  )];
  assert.equal(play(true, "ember", "ember", undefined, climb(11, 26)).qualified, true);
  for (const t1 of [4, 8, 11, 16, 20, 24]) for (const t2 of [18, 26, 30, 38, 46, 60]) {
    same("ember", "ember", undefined, climb(t1, t2), `chimneys ${t1}/${t2}`);
  }
});
