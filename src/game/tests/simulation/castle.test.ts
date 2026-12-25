import assert from "node:assert/strict";
import { test } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { castlePieces, castleSupport, withCastle, type CastlePiece } from "@/game/content/castle";
import { buildM3Keep } from "@/game/content/keep-m3";
import { LEVELS, type Solid } from "@/game/levels";
import { replayDigest } from "@/game/replay-recording";

const overlap = (a: Solid, b: Solid) =>
  Math.min(...([0, 1, 2] as const).map((i) => Math.min(a.max[i], b.max[i]) - Math.max(a.min[i], b.min[i])));

test("Build 1 adds the approved pieces in the design's order, then two shut doors", () => {
  const pieces = castlePieces();
  assert.equal(pieces.length, 62);
  assert.equal(replayDigest(pieces), "b9ac8138");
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
