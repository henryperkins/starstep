import assert from "node:assert/strict";
import { test } from "node:test";
import { LESSON_IDS, lessonText } from "@/game/lessons";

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
