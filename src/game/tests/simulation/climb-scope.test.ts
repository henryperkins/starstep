import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIMB_TUNE } from "@/game/climb";
import { m3Campaign } from "@/game/content/campaign";
import { m2Context } from "@/game/content/m2-context";
import { buildReviewContext, validateIntegratedContext } from "@/game/content/review-context";
import { contentFingerprint } from "@/game/replay-recording";
import { fixtureBindings } from "@/game/tests/m3-fixtures";

const both = { ledgeGrab: true, climb: true };

test("the signed game has no moves and every review build has both", () => {
  assert.equal(m2Context.moves, undefined);
  for (const stage of ["ring", "ember"] as const) for (const art of ["graybox", "illustrated"] as const) {
    assert.deepEqual(buildReviewContext(stage, art).moves, both);
  }
  assert.deepEqual(buildReviewContext("crown", "graybox", fixtureBindings).moves, both);
});

test("M2 fingerprints hold; an M3 fingerprint binds the moves, their tuning, practice walls and climbable faces", (t) => {
  assert.equal(contentFingerprint(true, m2Context), "2d720900");
  assert.equal(contentFingerprint(false, m2Context), "8b36028d");
  const ring = buildReviewContext("ring", "graybox");
  const base = contentFingerprint(false, ring);
  assert.notEqual(base, "0811c974", "the ring fingerprint before the moves were bound");
  assert.notEqual(contentFingerprint(false, { ...ring, moves: { ledgeGrab: true, climb: false } }), base);
  const was = CLIMB_TUNE.grabMaxRise;
  t.after(() => { CLIMB_TUNE.grabMaxRise = was; });
  CLIMB_TUNE.grabMaxRise = was + 0.01;
  assert.notEqual(contentFingerprint(false, ring), base);
  CLIMB_TUNE.grabMaxRise = was;
  const keep = ring.levels.keep!;
  const walls = { ...ring, levels: { ...ring.levels, keep: { ...keep, wallPracticeSupports: [12, 14] as const } } };
  assert.notEqual(contentFingerprint(false, walls), base);
  const solids = keep.solids.map((s, i) => i === 1 ? { ...s, climb: ["+z" as const] } : s);
  assert.notEqual(contentFingerprint(false, { ...ring, levels: { ...ring.levels, keep: { ...keep, solids } } }), base);
});

test("an integrated candidate must switch the moves on", () => {
  const crown = buildReviewContext("crown", "graybox", fixtureBindings);
  const complete = { ...crown, stage: "integrated" as const, campaign: m3Campaign };
  assert.deepEqual(validateIntegratedContext(complete), []);
  assert.ok(validateIntegratedContext({ ...complete, moves: undefined }).some((f) => f.includes("moves")));
});
