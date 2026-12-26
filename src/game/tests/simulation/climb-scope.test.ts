import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIMB_TUNE } from "@/game/climb";
import { m3Campaign } from "@/game/content/campaign";
import { buildIntegratedContext, validateIntegratedContext } from "@/game/content/integrated";
import { contentFingerprint } from "@/game/replay-recording";

const both = { ledgeGrab: true, climb: true };

test("the integrated campaign enables both climbing moves", () => {
  assert.deepEqual(buildIntegratedContext().moves, both);
});

test("the fingerprint binds moves, tuning, practice walls and climbable faces", t => {
  const ring = buildIntegratedContext();
  const base = contentFingerprint(ring);
  assert.notEqual(contentFingerprint({ ...ring, moves: { ledgeGrab: true, climb: false } }), base);
  const was = CLIMB_TUNE.grabMaxRise;
  t.after(() => { CLIMB_TUNE.grabMaxRise = was; });
  CLIMB_TUNE.grabMaxRise = was + 0.01;
  assert.notEqual(contentFingerprint(ring), base);
  CLIMB_TUNE.grabMaxRise = was;
  const keep = ring.levels.keep!;
  const walls = { ...ring, levels: { ...ring.levels, keep: { ...keep, wallPracticeSupports: [12, 14] as const } } };
  assert.notEqual(contentFingerprint(walls), base);
  const solids = keep.solids.map((s, i) => i === 1 ? { ...s, climb: ["+z" as const] } : s);
  assert.notEqual(contentFingerprint({ ...ring, levels: { ...ring.levels, keep: { ...keep, solids } } }), base);
});

test("an integrated candidate must switch the moves on", () => {
  const crown = buildIntegratedContext();
  const complete = { ...crown, stage: "integrated" as const, campaign: m3Campaign };
  assert.deepEqual(validateIntegratedContext(complete), []);
  assert.ok(validateIntegratedContext({ ...complete, moves: undefined }).some((f) => f.includes("moves")));
});
