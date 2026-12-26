import assert from "node:assert/strict";
import { test } from "node:test";
import { courtyardCollection } from "@/game/restoration";
import { buildJournal } from "@/game/journal";
import { nextMeadowObjective } from "@/game/objectives";

test("Journal opens the active course and separates session, saved, and locked status", () => {
  const h = { courseId: "meadow", found: ["keep-roof", "meadow-summit"], durableFound: ["keep-roof"], reds: 3, redNeed: 8 } as const;
  const journal = buildJournal(h);
  assert.equal(journal[0].courseId, "meadow");
  assert.deepEqual(journal.flatMap(({ rows }) => rows.map(({ id }) => id)).sort(), [...courtyardCollection.ids].sort());
  assert.equal(journal.find(({ courseId }) => courseId === "clouds")?.locked, true);
  assert.equal(journal.find(({ courseId }) => courseId === "ember")?.locked, true);
  const rows = journal.flatMap((course) => course.rows);
  assert.equal(rows.find(({ id }) => id === "keep-roof")?.status, "saved");
  assert.equal(rows.find(({ id }) => id === "meadow-summit")?.status, "pending");
  assert.equal(rows.find(({ id }) => id === "meadow-secret")?.hint, "Look beyond the main route");
  assert.equal(rows.find(({ id }) => id === "meadow-reds")?.runReds, "3/8 this run");
  assert.equal(rows.find(({ id }) => id === "clouds-reds")?.runReds, null);
  assert.equal(buildJournal({ ...h, found: h.durableFound, reds: 0 })[0].rows.find(({ id }) => id === "meadow-summit")?.status, "not-earned");
});

test("the last optional goal has a scenery clue, then both hints retire even if the save is pending", () => {
  const earned = ["meadow-summit", "meadow-reds", "meadow-mastery"];
  const h = { courseId: "meadow", found: earned, durableFound: [], reds: 0, redNeed: 8 } as const;
  const next = nextMeadowObjective(new Set(earned), h)!;
  assert.match(next.text, /wildflowers/);
  assert.doesNotMatch(next.text, /hedge|sand|east|west|\d/i);
  const suggested = buildJournal(h)[0].rows.filter((row) => row.suggested);
  assert.equal(suggested.length, 1);
  assert.equal(suggested[0].id, next.id);
  assert.equal(suggested[0].hint, next.text);
  earned.push("meadow-secret");
  assert.equal(nextMeadowObjective(new Set(earned), h), null);
  assert.ok(buildJournal(h)[0].rows.every((row) => !row.suggested && !row.hint && row.status === "pending"));
});

test("at seven reds the journal follows the missing coin, independent of pickup order", () => {
  const h = { courseId: "meadow", found: ["meadow-summit"], durableFound: [], reds: 7, redNeed: 8 } as const;
  for (const [lastMeadowRed, where] of [
    ["mr8", /lone.*platform/i], ["mr3", /high wooden trail/i], ["mr1", /first wooden steps/i],
  ] as const) {
    const run = { ...h, lastMeadowRed };
    const row = buildJournal(run)[0].rows.find(({ suggested }) => suggested)!;
    assert.equal(row.id, "meadow-reds");
    assert.match(row.hint!, where);
    assert.match(nextMeadowObjective(new Set(h.found), run)!.text, where);
  }
});
