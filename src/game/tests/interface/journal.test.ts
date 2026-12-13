import assert from "node:assert/strict";
import { test } from "node:test";
import { M2_CREST_MANIFEST } from "@/game/catalog";
import { buildJournal } from "@/game/journal";

test("Journal opens the active course and separates session, saved, and locked status", () => {
  const h = { courseId: "meadow", found: ["keep-roof", "meadow-summit"], durableFound: ["keep-roof"], reds: 3, redNeed: 8 } as const;
  const journal = buildJournal(h);
  assert.equal(journal[0].courseId, "meadow");
  assert.deepEqual(journal.flatMap(({ rows }) => rows.map(({ id }) => id)).sort(), [...M2_CREST_MANIFEST].sort());
  assert.equal(journal.find(({ courseId }) => courseId === "clouds")?.locked, false);
  assert.equal(journal.find(({ courseId }) => courseId === "ember")?.locked, true);
  const rows = journal.flatMap((course) => course.rows);
  assert.equal(rows.find(({ id }) => id === "keep-roof")?.status, "saved");
  assert.equal(rows.find(({ id }) => id === "meadow-summit")?.status, "pending");
  assert.equal(rows.find(({ id }) => id === "meadow-secret")?.hint, "Look beyond the main route");
  assert.equal(rows.find(({ id }) => id === "meadow-reds")?.runReds, "3/8 this run");
  assert.equal(rows.find(({ id }) => id === "clouds-reds")?.runReds, null);
  assert.equal(buildJournal({ ...h, found: h.durableFound, reds: 0 })[0].rows.find(({ id }) => id === "meadow-summit")?.status, "not-earned");
});
