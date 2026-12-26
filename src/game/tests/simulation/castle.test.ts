import assert from "node:assert/strict";
import { test } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { castlePieces, castleSupport, withCastle, type CastlePiece } from "@/game/content/castle";
import { buildIntegratedContext } from "@/game/content/integrated";
import { buildM3Keep } from "@/game/content/keep-m3";
import { validateCatalog } from "@/game/course-validation";
import { courtyard, LEVELS, type Level, type Solid } from "@/game/levels";
import { levelFor } from "@/game/progression";
import { replayDigest } from "@/game/replay-recording";

const overlap = (a: Solid, b: Solid) =>
  Math.min(...([0, 1, 2] as const).map((i) => Math.min(a.max[i], b.max[i]) - Math.max(a.min[i], b.min[i])));

// Keep the original Build 1 order and pins meaningful when new rows are inserted.
const school = [72, 73, 74, 75, 76, 77, 78, 83, 84, 85, 86];
const retained = () => {
  const added = new Set(school.map(castleSupport));
  return castlePieces().filter((_, i) => !added.has(i + 17));
};

test("Build 2 adds eleven school pieces in appendix order and retains both shut doors", () => {
  const pieces = castlePieces();
  assert.equal(pieces.length, 73);
  const build1 = retained();
  // Undo just the approved extra stopping distance for the accepted Build 1 pin.
  build1[castleSupport(30) - 17].max[2] = 34.4;
  assert.equal(replayDigest(build1), "e54d5e45");
  for (const [i, piece] of pieces.entries()) {
    for (const axis of [0, 1, 2] as const) {
      assert.ok(piece.min[axis] < piece.max[axis], `piece ${i} is a real box on axis ${axis}`);
    }
  }
  for (const [piece, at] of [
    [17, 17], [58, 58], [66, 59], [71, 64], [72, 65], [78, 71], [79, 72], [82, 75], [83, 76],
    [86, 79], [87, 80], [94, 87], ["great-door", 88], ["roof-door", 89],
  ] as const) assert.equal(castleSupport(piece), at, `piece ${piece}`);
  for (let n = 59; n <= 65; n++) assert.throws(() => castleSupport(n));
});

test("school footprints, deck gaps, lattice exposure and full ferry travel match the drawing", () => {
  const pieces = school.map(id => LEVELS.keep.solids[castleSupport(id)]);
  assert.deepEqual(pieces.map(p => [...p.min, ...p.max]), [
    [24.6, 0, -8.4, 27, 3.2, -6], [28, 0, -8.4, 31, 6.4, -7.2], [32, 0, -8.4, 35.2, 3.9, -5.6],
    [32.2, 0, -5.2, 35, 0.25, -2.4], [36.8, 0, -8.4, 40.4, 5, -4.8], [41.6, 0, -8.4, 42.4, 8.5, -4.4],
    [45.6, 0, -8.4, 46.4, 8.5, -4.4], [27, 0, 21.8, 30.2, 0.75, 25], [27, 0, 13, 30.2, 0.75, 18],
    [27, 0, 3.2, 30.2, 0.75, 6.6], [17, 6.7, -15.3, 19.8, 7.2, -12.5],
  ]);
  const all = LEVELS.keep.solids;
  assert.deepEqual(all.filter(s => s.climb), [all[16], pieces[1]]);
  assert.deepEqual(pieces[1].climb, ["+z"]);
  assert.deepEqual(all.filter(s => s.move), [pieces[10]]);
  const deck = pieces[10];
  assert.deepEqual(deck.move, { axis: "x", amp: 3.2, period: 9 });
  const swept = structuredClone(deck);
  swept.min[0] -= 3.2;
  swept.max[0] += 3.2;
  for (const [i, s] of all.entries()) if (s !== deck) assert.ok(overlap(swept, s) <= 1e-8, "sweep hits " + i);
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
  const pieces = castlePieces(), original = retained();
  const wall = castleSupport(30) - 17;
  assert.deepEqual(pieces[wall], stone([5.4, 0, 27.4], [46, 3.2, 40.4]));
  original[wall] = stone([5.4, 0, 27.4], [46, 3.2, 30.4]);
  assert.equal(replayDigest(original), "7c67a999");
  for (const [piece, before, after] of changes) {
    const i = castleSupport(piece) - 17;
    assert.deepEqual(pieces[i], after, `piece ${piece}`);
    original[i - school.length] = before;
  }
  assert.equal(replayDigest(original), "b9ac8138");
});

test("each call returns its own solids", () => {
  const first = castlePieces(), second = castlePieces();
  first[0].min[0] += 5;
  first[castleSupport(86) - 17].move!.amp = 100;
  assert.equal(second[castleSupport(86) - 17].move!.amp, 3.2);
  assert.notEqual(first[castleSupport(73) - 17].climb, second[castleSupport(73) - 17].climb);
  assert.equal(second[0].min[0], -30);
});

test("no new piece overlaps the original 17", () => {
  const originals = buildM3Keep(courtyard, m3Campaign).solids;
  assert.equal(originals.length, 17);
  const pieces = castlePieces();
  for (let i = 0; i < originals.length; i++) {
    for (let j = 0; j < pieces.length; j++) {
      assert.ok(overlap(originals[i], pieces[j]) <= 1e-8, `original ${i} overlaps new piece ${17 + j}`);
    }
  }
});

test("geometry validation reports overlaps with the original courtyard independently of its ordered layout pin", () => {
  const ctx = buildIntegratedContext();
  const keep = levelFor(ctx, "keep");
  const ledge = castleSupport(72);
  keep.solids[ledge].min[0] = 23.8;
  keep.solids[ledge].min[1] = -0.25;
  const findings = validateCatalog(ctx).findings;
  assert.ok(findings.some(f => f.location === "keep/solid/" + ledge && f.message.includes("courtyard solid 0")));
});

test("the temporary doors exactly fill their openings", () => {
  const at = (piece: CastlePiece) => LEVELS.keep.solids[castleSupport(piece)];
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
  const keep = buildM3Keep(courtyard, m3Campaign);
  const integrated = withCastle(keep);
  assert.equal(integrated.castle, true);
  assert.equal(integrated.solids.length, 90);
  assert.deepEqual(integrated.solids.slice(0, 17), keep.solids);
  assert.equal(keep.castle, undefined);
  assert.equal(keep.solids.length, 17);
});

test("the integrated Skykeep adds the castle after the 17 courtyard solids and passes the layout check", () => {
  const context = buildIntegratedContext();
  const keep = levelFor(context, "keep"), shared = buildM3Keep(courtyard, m3Campaign);
  assert.equal(keep.castle, true);
  assert.equal(keep.solids.length, 90);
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
    "wrong deck period": (keep) => { keep.solids[castleSupport(86)].move!.period = 10; },
    "missing south climb": (keep) => { delete keep.solids[castleSupport(73)].climb; },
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

test("only Skykeep gets the castle and every session keeps all 16 crest identities", () => {
  const original = structuredClone(courtyard);
  const integrated = buildIntegratedContext();
  assert.deepEqual(integrated.boundOrder, m3Campaign.order);
  for (const id of integrated.boundOrder) {
    const level = levelFor(integrated, id);
    assert.equal(level.castle, id === "keep" ? true : undefined, id);
    assert.deepEqual(level, LEVELS[id]);
    assert.notEqual(level.solids, LEVELS[id].solids);
  }
  const ids = integrated.boundOrder.flatMap(id => levelFor(integrated, id).stars.map(star => star.id));
  assert.equal(ids.length, 16);
  assert.deepEqual(ids.sort(), m3Campaign.objectives.map(o => o.id).sort());
  assert.deepEqual(courtyard, original);
  assert.equal(courtyard.castle, undefined);
});

test("two integrated games share no geometry", () => {
  const first = levelFor(buildIntegratedContext(), "keep"), second = levelFor(buildIntegratedContext(), "keep");
  const pristine = structuredClone(second.solids);
  for (const solid of first.solids) {
    solid.min[0] -= 1;
    solid.max[1] += 1;
  }
  assert.deepEqual(second.solids, pristine);
  assert.deepEqual(LEVELS.keep.solids, pristine);
  assert.deepEqual(levelFor(buildIntegratedContext(), "keep").solids, pristine);
});
