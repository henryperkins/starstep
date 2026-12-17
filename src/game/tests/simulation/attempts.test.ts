import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advanceAttempt, beginLongJumpAttempt, cancelLongJumpAttempt, createLongJumpState, landLongJumpAttempt,
  type AttemptEvent, type AttemptRule, type AttemptState, type LongJumpState,
} from "@/game/course-rules";
import { m2Context } from "@/game/content/m2-context";
import { runReplay } from "@/game/diagnostics";
import { setTouchMove } from "@/game/input";
import { LEVELS } from "@/game/levels";
import { m2WallPractice } from "@/game/m2-routes";
import { courseFixture, memoryStorage } from "@/game/m2-test-fixture";
import type { Sim } from "@/game/sim";
import type { CampaignContext } from "@/game/progression";

const START: AttemptState = { next: 0, qualified: false };
// Timber Trail: a long launch from support 19 and a long landing on support 20, kept across recovery.
const timber: AttemptRule = {
  crestId: "meadow-mastery", retainAfterRecovery: true,
  steps: [{ kind: "launch", support: 19, action: "long" }, { kind: "land", support: 20, preLandAction: "long" }],
};
const launch = (support: number, action: "long" | "jump" = "long"): AttemptEvent => ({ kind: "launch", support, action });
const land = (support: number, preLandAction: "long" | "jump" = "long"): AttemptEvent => ({ kind: "land", support, preLandAction });
const kick = (support: number): AttemptEvent => ({ kind: "kick", support });

function run(rule: AttemptRule, events: readonly AttemptEvent[], from: AttemptState = START) {
  let state = from;
  const qualifiedAt: number[] = [];
  events.forEach((event, index) => {
    const step = advanceAttempt(rule, state, event);
    state = step.state;
    if (step.justQualified) qualifiedAt.push(index);
  });
  return { state, qualifiedAt };
}

test("Timber's rule names the supports M2 configures for the Meadow", () => {
  assert.deepEqual(LEVELS.meadow.longJump, { fromSupport: 19, toSupport: 20, retainAfterRecovery: true });
});

test("an attempt begins at the first step and advances only on matching steps", () => {
  assert.deepEqual(run(timber, [land(20), launch(19, "jump"), launch(18), kick(19)]).state, START);
  assert.deepEqual(run(timber, [launch(19)]).state, { next: 1, qualified: false });
  assert.deepEqual(run(timber, [launch(19), land(20)]), { state: { next: 2, qualified: true }, qualifiedAt: [1] });
});

test("justQualified fires once, on the final step", () => {
  assert.deepEqual(run(timber, [launch(19), land(20), launch(19), land(20), land(20)]).qualifiedAt, [1]);
});

test("a fresh valid first step restarts an incomplete sequence", () => {
  const chain: AttemptRule = {
    crestId: "clouds-mastery", retainAfterRecovery: false,
    steps: [launch(1), land(2), launch(2), land(3)] as AttemptRule["steps"],
  };
  assert.deepEqual(run(chain, [launch(1), land(2), launch(1)]).state, { next: 1, qualified: false });
  assert.deepEqual(run(chain, [launch(1), land(2), launch(2), land(3)]).qualifiedAt, [3]);
});

test("wrong contacts, overrides, damage, respawn and reset end an incomplete attempt", () => {
  for (const event of [land(21), land(20, "jump"), kick(5), launch(18), ...(["override", "damage", "respawn", "reset"] as const).map((kind) => ({ kind }))]) {
    assert.deepEqual(run(timber, [launch(19), event]).state, START, JSON.stringify(event));
  }
});

test("a repeated kick on the same wall is rejected, never counted as a fresh start", () => {
  const shaft: AttemptRule = { crestId: "ember-mastery", retainAfterRecovery: false, steps: [kick(5), kick(6), kick(5), land(9)] as AttemptRule["steps"] };
  assert.deepEqual(run(shaft, [kick(5), kick(5)]).state, START);
  assert.deepEqual(run(shaft, [kick(5), kick(6), kick(6)]).state, START);
  assert.deepEqual(run(shaft, [kick(5), kick(6), kick(5), land(9)]).qualifiedAt, [3]);
});

test("a completed qualification survives damage and respawn only when the rule retains it, and never a reset", () => {
  const qualified = run(timber, [launch(19), land(20)]).state;
  const afterRespawn = run(timber, [{ kind: "damage" }, { kind: "respawn" }], qualified).state;
  assert.equal(afterRespawn.qualified, true);
  assert.equal(run(timber, [{ kind: "override" }, land(3), kick(4), launch(7, "jump")], qualified).state.qualified, true);
  const afterReset = run(timber, [{ kind: "reset" }], afterRespawn).state;
  assert.equal(afterReset.qualified, false);
  const practice: AttemptRule = { ...timber, retainAfterRecovery: false };
  const practiced = run(practice, [launch(19), land(20)]).state;
  for (const kind of ["damage", "respawn"] as const) assert.deepEqual(run(practice, [{ kind }], practiced).state, START, kind);
});

test("interrupted or off-support arrivals never qualify", () => {
  const interruptions: AttemptEvent[][] = [
    [launch(19), { kind: "override" }, land(20)],
    [launch(19), kick(7), land(20)],
    [launch(19), { kind: "damage" }, land(20)],
    [launch(19), land(20, "jump")],
    [launch(19), land(21)],
    [launch(19, "jump"), land(20)],
  ];
  for (const events of interruptions) assert.equal(run(timber, events).state.qualified, false, JSON.stringify(events));
});

/** M2's original helper, fed the same events the simulation sends it. */
function m2(state: LongJumpState, event: AttemptEvent): { state: LongJumpState; justQualified: boolean } {
  switch (event.kind) {
    case "launch": return { state: beginLongJumpAttempt(state, event.support, event.action), justQualified: false };
    case "land": return landLongJumpAttempt(state, event.preLandAction!, event.support);
    case "kick": return { state: cancelLongJumpAttempt(state, "override"), justQualified: false };
    default: return { state: cancelLongJumpAttempt(state, event.kind), justQualified: false };
  }
}

test("Timber's rule and M2's original helper agree on every event sequence up to four long", () => {
  const alphabet: AttemptEvent[] = [
    launch(19), launch(19, "jump"), launch(20), land(20), land(20, "jump"), land(19), kick(19),
    ...(["override", "damage", "respawn", "reset"] as const).map((kind) => ({ kind })),
  ];
  let sequences: AttemptEvent[][] = [[]];
  let compared = 0;
  for (let length = 1; length <= 4; length++) {
    sequences = sequences.flatMap((prefix) => alphabet.map((event) => [...prefix, event]));
    for (const events of sequences) {
      let rule = START;
      let helper = createLongJumpState(19, 20, true);
      for (const event of events) {
        const a = advanceAttempt(timber, rule, event);
        const b = m2(helper, event);
        rule = a.state;
        helper = b.state;
        const label = JSON.stringify(events);
        assert.equal(rule.qualified, helper.status === "qualified", label);
        assert.equal(!rule.qualified && rule.next === 1, helper.status === "attempt", label);
        assert.equal(a.justQualified, b.justQualified, label);
      }
      compared++;
    }
  }
  assert.equal(compared, 11 + 11 ** 2 + 11 ** 3 + 11 ** 4);
});

const bound = (course: "keep" | "meadow", rules: AttemptRule[]): CampaignContext => ({ ...m2Context, attempts: { [course]: rules } });

function pose(sim: Sim, x: number, y: number, z: number) {
  Object.assign(sim.player.pos, { x, y, z });
  Object.assign(sim.player.vel, { x: 0, y: 0, z: 0 });
  Object.assign(sim.player, { grounded: false, support: -1, coyote: 0, action: "idle" });
}

/** MR-04's coyote run onto Timber's landing, checking the bound rule against M2's helper after every tick. */
function coyoteTimber(context: CampaignContext) {
  const f = courseFixture("meadow", { x: 16.48, y: 2.83, z: 11 }, context);
  const { sim } = f;
  const agree = () => assert.equal(sim.attemptState("meadow-mastery")?.qualified, sim.masteryQualified, `tick ${sim.time}`);
  const tick = (keys: string[] = [], count = 1) => { for (let i = 0; i < count; i++) { f.tick(keys); agree(); } };
  tick();
  setTouchMove(0, 0.9);
  try {
    tick([], 14);
    for (let n = 0; n < 14 && sim.player.grounded; n++) tick(["ShiftLeft"]);
    assert.equal(sim.coyoteSupport, 19);
    tick(["ShiftLeft", "Space"]);
    for (let n = 0; n < 30 && !sim.player.grounded; n++) tick(["Space"]);
  } finally {
    setTouchMove(0, 0);
  }
  return { ...f, tick };
}

test("the simulation's own coyote launch and landing drive a bound rule exactly as they drive M2's helper", (t) => {
  const f = coyoteTimber(bound("meadow", [timber]));
  t.after(() => f.input.dispose());
  const { sim, tick } = f;
  assert.equal(sim.player.support, 20);
  assert.deepEqual(sim.attemptState("meadow-mastery"), { next: 2, qualified: true });
  pose(sim, 15.3, sim.level.killY - 1, 6.4);
  tick();
  assert.equal(sim.attemptState("meadow-mastery")?.qualified, true, "Timber keeps its qualification across recovery");
  sim.pause();
  assert.equal(sim.pauseAction("restart"), true);
  assert.equal(sim.confirmPending(sim.pendingConfirm!.token), true);
  assert.deepEqual(sim.attemptState("meadow-mastery"), START, "restart resets the attempt");
});

test("shortcuts and interrupted flights leave a bound rule unqualified, as they leave M2's helper", (t) => {
  for (const variant of ["deck", "normal", "dive", "pound", "damage"]) {
    const f = courseFixture("meadow", { x: 15.3, y: 2.83, z: 11 }, bound("meadow", [timber]));
    t.after(() => f.input.dispose());
    const { sim, tick } = f;
    if (variant === "deck") pose(sim, 15.3, 5.5, 6.4);
    else {
      tick();
      tick(["KeyW"], 14);
      tick(variant === "normal" ? ["KeyW", "Space"] : ["KeyW", "ShiftLeft", "Space"]);
      tick(["KeyW", "Space"], 4);
      if (variant === "dive" || variant === "pound") tick(["KeyW", "Space", variant === "dive" ? "KeyF" : "ShiftLeft"]);
      if (variant === "damage") {
        Object.assign(sim.enemies[0], sim.player.pos);
        tick(["KeyW", "Space"]);
      }
    }
    tick([], 60);
    assert.equal(sim.attemptState("meadow-mastery")?.qualified, false, variant);
    assert.equal(sim.masteryQualified, false, variant);
    assert.equal(sim.found.has("meadow-mastery"), false, variant);
  }
});

test("a bound rule, not M2's helper, decides its mastery crest on actual eligible contact", (t) => {
  for (const [rule, earns] of [[timber, true], [{ ...timber, steps: [launch(18), land(20)] }, false]] as const) {
    const f = courseFixture("meadow", { x: 15.3, y: 2.83, z: 11 }, bound("meadow", [rule as AttemptRule]));
    t.after(() => f.input.dispose());
    const { sim, tick } = f;
    tick();
    tick(["KeyW"], 14);
    tick(["KeyW", "ShiftLeft", "Space"]);
    tick(["KeyW", "Space"], 22);
    assert.equal(sim.masteryQualified, true, "M2's helper saw Timber's long jump either way");
    assert.equal(sim.found.has("meadow-mastery"), earns);
  }
});

test("an accepted wall kick reports the wall it kicked", () => {
  const rule = (first: number, second: number): AttemptRule => ({ crestId: "keep-courtyard", retainAfterRecovery: false, steps: [kick(first), kick(second)] as AttemptRule["steps"] });
  let qualified: boolean | undefined;
  runReplay(m2WallPractice, (_snapshot, _tick, sim) => { qualified = sim.attemptState("keep-courtyard")?.qualified; }, bound("keep", [rule(13, 14)]), memoryStorage());
  assert.equal(qualified, true, "the practice route kicks wall 13, then wall 14");
  runReplay(m2WallPractice, (_snapshot, _tick, sim) => { qualified = sim.attemptState("keep-courtyard")?.qualified; }, bound("keep", [rule(14, 13)]), memoryStorage());
  assert.equal(qualified, false);
});

test("attempt state joins the replay state only where a course binds rules", (t) => {
  const plain = courseFixture("meadow", undefined, m2Context);
  const ruled = courseFixture("meadow", undefined, bound("meadow", [timber]));
  t.after(() => { plain.input.dispose(); ruled.input.dispose(); });
  assert.equal("attempts" in plain.sim.replayState(), false, "M2's hashed state keeps its exact shape");
  assert.deepEqual((ruled.sim.replayState() as { attempts?: unknown }).attempts, [["meadow-mastery", START]]);
  assert.equal(plain.sim.attemptState("meadow-mastery"), null);
});
