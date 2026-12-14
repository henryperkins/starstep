import assert from "node:assert/strict";
import { test } from "node:test";
import { courtyardGoal, LESSON_IDS, lessonText } from "@/game/lessons";
import { LEVELS } from "@/game/levels";

test("courtyard guidance follows unfinished routes and distinguishes locked and open gates", () => {
  const goal = (...ids: string[]) => courtyardGoal(new Set(ids), LEVELS.keep.doors);
  assert.equal(goal(), null);
  assert.equal(goal("keep-lookout"), null, "an unrelated crest does not skip the Meadow introduction");
  assert.match(goal("meadow-summit") ?? "", /middle gate to Ring Isles/);
  assert.match(goal("meadow-summit", "clouds-far") ?? "", /one more crest to open Ember Stair/);
  assert.match(goal("meadow-summit", "clouds-far", "keep-roof") ?? "", /right gate to Ember Stair/);
  assert.equal(goal("meadow-summit", "clouds-far", "ember-vault"), "");
});

test("the same jump lesson gives usable instructions across devices", () => {
  assert.equal(lessonText("long-jump", "key"), "Run, hold Shift, then press Space to long jump.");
  assert.equal(lessonText("long-jump", "pad"), "Run, hold X (□), then press A (✕) to long jump.");
  assert.equal(lessonText("long-jump", "touch"), "Run, hold Crouch, then press Jump to long jump.");
  assert.equal(lessonText("move-look", "touch"), "Move with the stick. Drag the screen to look.");
});

test("no lesson text contains an unreplaced placeholder", () => {
  assert.equal(LESSON_IDS.length, 10);
  for (const id of LESSON_IDS) for (const device of ["key", "pad", "touch"] as const) {
    const text = lessonText(id, device);
    assert.ok(text.length > 0, `${id}/${device}`);
    assert.doesNotMatch(text, /[{}]|undefined|null/, `${id}/${device}`);
  }
});
