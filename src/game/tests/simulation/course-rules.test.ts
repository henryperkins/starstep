import assert from "node:assert/strict";
import { test } from "node:test";
import { courtyardCollection } from "@/game/restoration";
import {
  beginLongJumpAttempt, cancelLongJumpAttempt, createLongJumpState, evaluateCheckpoint,
  hasRunProgress, landLongJumpAttempt, projectRestoreSeals, recordWallKick, resolveTickInteraction,
} from "@/game/course-rules";

test("checkpoint evaluation requires a safe spawn and grounded, rank-advancing contact within 0.08", () => {
  const base = {
    mode: "play", grounded: true, support: 0, pos: { x: 0, y: 0.58 + 0.08, z: 0 },
    halfX: 0.32, halfY: 0.58, currentRank: 0,
    checkpoints: [
      { id: "C1", x: 0, y: 0.95, z: 0, yaw: 0, r: 2, rank: 1, supportIndex: 0 },
      { id: "C2", x: 4, y: 3.1, z: 0, yaw: 0, r: 3.2, rank: 2, supportIndex: 1 },
    ],
    colliders: [
      { minX: -10, maxX: 10, minY: -1, maxY: 0, minZ: -5, maxZ: 5 },
      { minX: 2, maxX: 6, minY: 2, maxY: 2.15, minZ: -2, maxZ: 2 },
    ],
  };
  assert.equal(evaluateCheckpoint(base).activated?.id, "C1");
  assert.equal(evaluateCheckpoint({ ...base, currentRank: 1, support: 1, pos: { x: 4, y: 2.73, z: 0 } }).activated?.id, "C2");
  for (const patch of [
    { currentRank: 2 },
    { grounded: false },
    { mode: "crest" },
    { currentRank: 1, pos: { x: 4, y: 0.58, z: 0 } },
    { pos: { ...base.pos, y: 0.58 + 0.0801 } },
    { enemies: [{ x: 0, y: 0.95, z: 0, alive: true }] },
    { colliders: [...base.colliders, { minX: -0.2, maxX: 0.2, minY: 1, maxY: 2, minZ: -0.2, maxZ: 0.2 }] },
  ]) assert.equal(evaluateCheckpoint({ ...base, ...patch }).activated, null);
});

test("long-jump qualification uses attributed launch support and the first unchanged long landing", () => {
  const ready = createLongJumpState(19, 20, true);
  for (const support of [-1, 18]) assert.equal(beginLongJumpAttempt(ready, support, "long").status, "ready");
  assert.equal(beginLongJumpAttempt(ready, 19, "jump").status, "ready");
  const attempt = beginLongJumpAttempt(ready, 19, "long");
  assert.equal(attempt.status, "attempt");
  assert.equal(landLongJumpAttempt(attempt, "long", 18).state.status, "ready");
  for (const action of ["dive", "pound", "run"] as const) assert.equal(landLongJumpAttempt(attempt, action, 20).justQualified, false);
  assert.equal(cancelLongJumpAttempt(attempt, "damage").status, "ready");
  assert.equal(cancelLongJumpAttempt(attempt, "override").status, "ready");
  const landing = landLongJumpAttempt(attempt, "long", 20);
  assert.equal(landing.justQualified, true);
  assert.equal(landing.state.status, "qualified");
  assert.equal(cancelLongJumpAttempt(landing.state, "damage").status, "qualified");
  assert.equal(cancelLongJumpAttempt(landing.state, "respawn").status, "qualified");
  assert.equal(cancelLongJumpAttempt({ ...landing.state, retainAfterRecovery: false }, "respawn").status, "ready");
  assert.equal(cancelLongJumpAttempt(landing.state, "reset").status, "ready");
});

test("alternating practice walls count, repeated or non-practice walls do not", () => {
  const allowed = [13, 14] as const;
  const start = { lastWall: -1, distinctCount: 0 };
  const first = recordWallKick(start, 13, allowed);
  assert.equal(first.alternatingSuccess, false);
  assert.deepEqual(recordWallKick(first.state, 13, allowed), first);
  assert.deepEqual(recordWallKick(first.state, 12, allowed), first);
  assert.equal(recordWallKick(first.state, 14, allowed).alternatingSuccess, true);
});

test("only a fresh play-mode interaction can transition, and an earned crest takes priority", () => {
  const input = { crestEarnedThisTick: false, mode: "play", interactPressed: true, portalEligible: true, doorEligible: true, transitionLocked: false };
  assert.equal(resolveTickInteraction({ ...input, crestEarnedThisTick: true, mode: "crest" }), "crest");
  assert.equal(resolveTickInteraction(input), "portal");
  assert.equal(resolveTickInteraction({ ...input, portalEligible: false }), "door");
  for (const patch of [{ transitionLocked: true }, { interactPressed: false }, { mode: "pause" }]) {
    assert.equal(resolveTickInteraction({ ...input, ...patch }), "none");
  }
});

test("restoration distinguishes session progress from confirmed storage and positions both rows", () => {
  const empty = new Set<string>();
  const earned = new Set(["keep-roof", "meadow-mastery"]);
  assert.equal(projectRestoreSeals(courtyardCollection.ids, empty, empty).beacon, "inactive");
  assert.equal(projectRestoreSeals(courtyardCollection.ids, earned, empty).beacon, "pending");
  const result = projectRestoreSeals(courtyardCollection.ids, earned, new Set(["keep-roof"]));
  assert.equal(result.beacon, "lit");
  assert.deepEqual(result.seals.map(({ x, y, z }) => [x, y, z]), [
    ...[-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((x) => [x * 1.15, 5, -11.88]),
    ...[-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((x) => [x * 1.15, 3.9, -11.88]),
  ]);
  assert.equal(result.seals[0].state, "lit");
  assert.equal(result.seals[1].state, "inactive");
  assert.equal(result.seals.find(({ id }) => id === "meadow-mastery")?.state, "pending");
});

test("only unclaimed reds and mastery qualification count as discardable run progress", () => {
  const base = { reds: 0, redsCrestPending: false, masteryQualified: false, masteryCrestPending: false };
  assert.equal(hasRunProgress(base), false);
  for (const reds of [3, 8]) assert.equal(hasRunProgress({ ...base, reds, redsCrestPending: true }), true);
  assert.equal(hasRunProgress({ ...base, reds: 5 }), false);
  assert.equal(hasRunProgress({ ...base, masteryQualified: true }), false);
  assert.equal(hasRunProgress({ ...base, masteryQualified: true, masteryCrestPending: true }), true);
});
