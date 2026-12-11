import assert from "node:assert/strict";
import { test } from "node:test";
import { lessonText } from "@/game/lessons";

test("the same jump lesson gives usable instructions across devices", () => {
  assert.equal(lessonText("long-jump", "key"), "Run, hold Shift, then press Space to long jump.");
  assert.equal(lessonText("long-jump", "pad"), "Run, hold X (□), then press A (✕) to long jump.");
  assert.equal(lessonText("long-jump", "touch"), "Run, hold Crouch, then press Jump to long jump.");
  assert.equal(lessonText("move-look", "touch"), "Move with the stick. Drag the screen to look.");
});
