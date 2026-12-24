import assert from "node:assert/strict";
import { test } from "node:test";
import { buildIntegratedContext } from "./review-context.ts";
import { letters, parcelSlips } from "./story-words.ts";

test("every crest in the first two lands comes with a note or a letter, never both, and no other crest does", () => {
  const { objectives } = buildIntegratedContext().campaign;
  const opening = objectives.filter(({ course }) => course === "keep" || course === "meadow").map(({ id }) => id);
  assert.deepEqual([...Object.keys(parcelSlips), ...Object.keys(letters)].sort(), opening.sort());
});
