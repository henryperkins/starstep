import assert from "node:assert/strict";
import { test } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { castlePieces, castleSupport, withCastle, type CastlePiece } from "@/game/content/castle";
import { buildM3Keep } from "@/game/content/keep-m3";
import { m2Context } from "@/game/content/m2-context";
import { buildIntegratedContext, buildReviewContext } from "@/game/content/review-context";
import { validateCatalog } from "@/game/course-validation";
import { LEVELS, type Level, type Solid } from "@/game/levels";
import { levelFor } from "@/game/progression";
import { replayDigest } from "@/game/replay-recording";

const overlap = (a: Solid, b: Solid) =>
  Math.min(...([0, 1, 2] as const).map((i) => Math.min(a.max[i], b.max[i]) - Math.max(a.min[i], b.min[i])));

test("Build 1 adds the approved pieces in the design's order, then two shut doors", () => {
  const pieces = castlePieces();
  assert.equal(pieces.length, 62);
  assert.equal(replayDigest(pieces), "e54d5e45");
  for (const [i, piece] of pieces.entries()) {
    for (const axis of [0, 1, 2] as const) {
      assert.ok(piece.min[axis] < piece.max[axis], `piece ${i} is a real box on axis ${axis}`);
    }
  }
  for (const [piece, at] of [
    [17, 17], [58, 58], [66, 59], [71, 64], [79, 65], [82, 68], [87, 69], [94, 76],
    ["great-door", 77], ["roof-door", 78],
  ] as const) assert.equal(castleSupport(piece), at, `piece ${piece}`);
  for (const piece of [59, 72, 86]) assert.throws(() => castleSupport(piece), `piece ${piece} is not in this build`);
});

test("only wall 30 and the six return walk pieces changed from the original Build 1 layout", () => {
  const stone = (min: Solid["min"], max: Solid["max"]): Solid => ({ min, max, mat: "stone" });
  const changes: [piece: number, before: Solid, after: Solid][] = [
    [87, stone([24, -0.6, -30.4], [62.4, 0, -13.2]), stone([24, -0.6, -42.8], [76, 0, -13.2])],
    [88, stone([49.4, -0.6, -13.2], [62.4, 0, 30.4]), stone([49.4, -0.6, -13.2], [76, 0, 30.4])],
    [89, stone([14, -0.6, -30.4], [24, 0, -19]), stone([14, -0.6, -42.8], [24, 0, -19])],
    [92, stone([14, 0, -30.4], [62.4, 1, -30.1]), stone([14, 0, -42.8], [76, 1, -42.5])],
    [93, stone([62.1, 0, -30.1], [62.4, 1, 30.4]), stone([75.7, 0, -42.5], [76, 1, 30.4])],
    [94, stone([50, 0, 30.1], [62.1, 1, 30.4]), stone([50, 0, 30.1], [75.7, 1, 30.4])],
  ];
  const pieces = castlePieces(), original = pieces.slice();
  const wall = castleSupport(30) - 17;
  assert.deepEqual(pieces[wall], stone([5.4, 0, 27.4], [46, 3.2, 34.4]));
  original[wall] = stone([5.4, 0, 27.4], [46, 3.2, 30.4]);
  assert.equal(replayDigest(original), "7c67a999");
  for (const [piece, before, after] of changes) {
    const i = castleSupport(piece) - 17;
    assert.deepEqual(pieces[i], after, `piece ${piece}`);
    original[i] = before;
  }
  assert.equal(replayDigest(original), "b9ac8138");
});

test("each call returns its own solids", () => {
  const first = castlePieces(), second = castlePieces();
  first[0].min[0] += 5;
  assert.equal(second[0].min[0], -30);
});

test("no new piece overlaps the original 17", () => {
  const originals = buildM3Keep(LEVELS.keep, m3Campaign).solids;
  assert.equal(originals.length, 17);
  const pieces = castlePieces();
  for (let i = 0; i < originals.length; i++) {
    for (let j = 0; j < pieces.length; j++) {
      assert.ok(overlap(originals[i], pieces[j]) <= 1e-8, `original ${i} overlaps new piece ${17 + j}`);
    }
  }
});

test("the temporary doors exactly fill their openings", () => {
  const keep = buildM3Keep(LEVELS.keep, m3Campaign);
  const at = (piece: CastlePiece) => withCastle(keep).solids[castleSupport(piece)];
  const great = at("great-door"), roof = at("roof-door");
  const left = at(41), right = at(42), over = at(43);
  assert.equal(great.min[0], left.max[0]);
  assert.equal(great.max[0], right.min[0]);
  assert.equal(great.max[1], over.min[1]);
  assert.equal(great.min[1], 0);
  assert.deepEqual([great.min[2], great.max[2]], [left.min[2], left.max[2]]);
  const frontLeft = at(53), frontRight = at(54);
  assert.equal(roof.min[0], frontLeft.max[0]);
  assert.equal(roof.max[0], frontRight.min[0]);
  assert.deepEqual([roof.min[1], roof.max[1]], [frontLeft.min[1], frontLeft.max[1]]);
  assert.deepEqual([roof.min[2], roof.max[2]], [frontLeft.min[2], frontLeft.max[2]]);
});

test("withCastle leaves the level it was given alone", () => {
  const keep = buildM3Keep(LEVELS.keep, m3Campaign);
  const integrated = withCastle(keep);
  assert.equal(integrated.castle, true);
  assert.equal(integrated.solids.length, 79);
  assert.deepEqual(integrated.solids.slice(0, 17), keep.solids);
  assert.equal(keep.castle, undefined);
  assert.equal(keep.solids.length, 17);
});

test("the integrated Skykeep is the shared one with the castle added, and passes the layout check", () => {
  const context = buildIntegratedContext();
  const keep = levelFor(context, "keep"), shared = buildM3Keep(LEVELS.keep, m3Campaign);
  assert.equal(keep.castle, true);
  assert.equal(keep.solids.length, 79);
  assert.deepEqual(keep.solids.slice(17), castlePieces());
  assert.deepEqual({ ...keep, solids: keep.solids.slice(0, 17), castle: undefined }, { ...shared, castle: undefined });
  assert.deepEqual(validateCatalog(context).findings, []);
});

test("the layout check rejects any change to the castle", () => {
  const context = buildIntegratedContext();
  const changes: Record<string, (keep: Level) => void> = {
    "a missing piece": (keep) => { keep.solids.splice(castleSupport(92), 1); },
    "a missing door": (keep) => { keep.solids.splice(castleSupport("great-door"), 1); },
    "an extra piece": (keep) => { keep.solids.push({ min: [100, 0, 100], max: [101, 1, 101], mat: "stone" }); },
    "two pieces swapped": (keep) => {
      const a = castleSupport(90), b = castleSupport(91);
      [keep.solids[a], keep.solids[b]] = [keep.solids[b], keep.solids[a]];
    },
    "a piece shifted by a centimetre": (keep) => { keep.solids[castleSupport(33)].min[1] += 0.01; },
    "another material": (keep) => { keep.solids[castleSupport(24)].mat = "stone"; },
    "a piece that moves": (keep) => { keep.solids[castleSupport(39)].move = { axis: "y", amp: 1, period: 4 }; },
    "no flag": (keep) => { delete keep.castle; },
    "no castle": (keep) => { keep.solids.length = 17; delete keep.castle; },
  };
  for (const [name, change] of Object.entries(changes)) {
    const copy = structuredClone(context);
    change(levelFor(copy, "keep"));
    const found = validateCatalog(copy).findings
      .filter((f) => f.location === "keep" && f.message.includes("outside the allowed"));
    assert.equal(found.length, 1, name);
  }
});

test("only the integrated Skykeep gets the castle, even after an integrated game was built", () => {
  const signed = structuredClone(LEVELS.keep);
  const integrated = buildIntegratedContext();
  for (const id of integrated.boundOrder) {
    assert.equal(levelFor(integrated, id).castle, id === "keep" ? true : undefined, id);
  }
  const shared = buildM3Keep(LEVELS.keep, m3Campaign).solids;
  for (const stage of ["ring", "ember", "crown"] as const) {
    for (const treatment of ["graybox", "illustrated"] as const) {
      const keep = levelFor(buildReviewContext(stage, treatment), "keep");
      assert.ok(!("castle" in keep), `${stage} ${treatment}`);
      assert.deepEqual(keep.solids, shared, `${stage} ${treatment}`);
    }
  }
  assert.deepEqual(LEVELS.keep, signed);
  assert.deepEqual(levelFor(m2Context, "keep"), signed);
});

test("two integrated games share no geometry", () => {
  const first = levelFor(buildIntegratedContext(), "keep"), second = levelFor(buildIntegratedContext(), "keep");
  const pristine = structuredClone(second.solids);
  for (const solid of first.solids) {
    solid.min[0] -= 1;
    solid.max[1] += 1;
  }
  assert.deepEqual(second.solids, pristine);
  assert.deepEqual(levelFor(buildIntegratedContext(), "keep").solids, pristine);
});
