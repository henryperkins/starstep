import assert from "node:assert/strict";
import test from "node:test";
import { castleSupport } from "@/game/content/castle";
import { buildIntegratedContext } from "@/game/content/integrated";
import { recorder } from "@/game/m3-replay";
import {
  campaignTrips, chimneyApproach, emberApproach, practiceClimb, practiceCorner, ringRoutes, sectionTicks,
} from "@/game/m3-routes";

const W = "KeyW", A = "KeyA", jump = "Space";
type Run = Awaited<ReturnType<typeof recorder>>;

// All three probes start at the normal title. Reach the actual lip and stand
// under the crest using the same controls as a successful traversal.
async function catchEdge(run: Run, toward: string, next: number, id: string) {
  const { player } = run.sim;
  if (next) assert.equal(run.sim.attemptState(id)?.next, next);
  for (let step = 0; player.action !== "ledge" && step < 60; step++) await run.play([{ keys: [toward] }]);
  assert.equal(player.action, "ledge");
  if (next) assert.deepEqual(run.sim.attemptState(id), { next: 0, qualified: false });
  await run.play([{ keys: [jump] }]);
  assert.equal(player.action, "mantle");
}

function denied(run: Run, id: string, support: number, count: number) {
  const sim = run.sim, target = sim.level.stars.find(s => s.id === id)!;
  assert.equal(sim.player.support, support);
  assert.ok(Math.hypot(sim.player.pos.x - target.x, sim.player.pos.z - target.z) < .95);
  assert.equal(sim.mode, "play");
  assert.equal(sim.masteryQualified, false);
  assert.equal(sim.found.size, count);
  assert.equal(sim.found.has(id), false);
  const trace = run.finish();
  assert.equal(trace.result, "resolved");
  assert.equal(trace.end.save?.stars.includes(id) ?? false, false);
  assert.ok(!trace.events.some(e => e.award === id));
}

test("integrated climbing is confined to both practice lattices and cannot open a gate", async t => {
  const context = buildIntegratedContext();
  const faces = context.boundOrder.flatMap(course => context.levels[course]!.solids.flatMap((s, i) =>
    (s.climb ?? []).map(face => [course, i, face])));
  assert.deepEqual(faces, [["keep", 16, "+z"], ["keep", castleSupport(73), "+z"]]);
  const run = await recorder();
  t.after(run.dispose);
  const actions = new Set<string>();
  for (const [i, frame] of practiceCorner.entries()) {
    await run.play([frame]);
    const { course, support, wall } = run.sim.snapshot();
    assert.equal(course, "keep");
    assert.ok(support < 17 && wall < 17, `Castle contact on practice tick ${i + 1} (support ${support}, wall ${wall})`);
    actions.add(run.sim.player.action);
  }
  for (const action of ["ledge", "mantle", "climb", "lower"]) assert.ok(actions.has(action));
  assert.equal(run.sim.found.size, 0);
  assert.equal(run.sim.player.support, 0);
  assert.equal(run.finish().end.save, null);
  for (const id of ["clouds", "ember", "crown"] as const) assert.equal(run.sim.gateFor(id).open, false);
});

test("a normal jump and pull-up on Timber Trail lands on the mastery deck without awarding it", async t => {
  const run = await recorder();
  t.after(run.dispose);
  const leg = campaignTrips("mixed").before.find(r => r.id === "meadow-mastery")!;
  const launch = leg.frames.map(f => f.keys.includes("ShiftLeft")).lastIndexOf(true);
  assert.ok(launch > 10);
  await run.play([...sectionTicks([1, "Enter"]), ...leg.frames.slice(0, launch - 8),
    ...sectionTicks([56], [4, A], [1, A, jump], [8, jump])]);
  await catchEdge(run, A, 0, "meadow-mastery");
  await run.play(sectionTicks([23, A], [20]));
  denied(run, "meadow-mastery", 20, 0);
});

test("catching the last wind island cancels the first clean long jump", async t => {
  const run = await recorder();
  t.after(run.dispose);
  const { tickInputs } = ringRoutes.find(r => r.target === "clouds-mastery")!;
  const launch = tickInputs.map(f => f.keys.includes("ShiftLeft")).lastIndexOf(true);
  assert.ok(launch > 10);
  await run.play([...tickInputs.slice(0, launch - 10), tickInputs[launch]]);
  await catchEdge(run, W, 3, "clouds-mastery");
  await run.play(sectionTicks([52, W], [20]));
  denied(run, "clouds-mastery", 11, 3);
});

test("Twin Chimneys needs the clean long jump even with both correct kicks and the same landing", async () => {
  for (const early of [0, 15]) {
    const run = await recorder();
    try {
      await run.play([...emberApproach, ...chimneyApproach.slice(0, chimneyApproach.length - early),
        ...sectionTicks([1, W, "ShiftLeft", jump])]);
      if (early) {
        await catchEdge(run, W, 1, "ember-mastery");
        await run.play(sectionTicks([65, W], [22]));
      } else await run.play(sectionTicks([70, W], [25]));
      assert.equal(run.sim.player.support, 16);
      await run.play(practiceClimb);
      assert.equal(run.sim.player.support, 17);
      if (early) denied(run, "ember-mastery", 17, 6);
      else {
        assert.equal(run.sim.attemptState("ember-mastery")?.qualified, true);
        assert.equal(run.sim.mode, "crest");
        assert.ok(run.finish().end.save?.stars.includes("ember-mastery"));
      }
    } finally { run.dispose(); }
  }
});
