import assert from "node:assert/strict";
import { test } from "node:test";
import { LESSON_IDS, lessonText, lookoutLesson, timberLesson } from "@/game/lessons";
import { courseFixture } from "@/game/test-fixture";
import { useHud } from "@/game/store";

test("courtyard guidance follows the campaign's count and route rules", t => {
  const { sim, input } = courseFixture("keep");
  t.after(() => input.dispose());
  const goal = (...ids: string[]) => {
    sim.found = new Set(ids);
    sim.load("keep", false);
    return useHud.getState().tip ?? "";
  };
  assert.match(goal("meadow-summit"), /2 more crests for Ring Isles/);
  assert.match(goal("meadow-summit", "keep-roof", "keep-lookout"), /middle gate to Ring Isles/);
  assert.match(goal("meadow-summit", "clouds-far", "keep-roof"), /3 more crests for Ember Stair/);
  assert.match(goal("meadow-summit", "clouds-far", "keep-roof", "keep-lookout", "keep-courtyard", "meadow-reds"),
    /right gate to Ember Stair/);
});

test("the same jump lesson gives usable instructions across devices", () => {
  assert.equal(lessonText("long-jump", "key"), "Run, hold Shift, then press Space to long jump.");
  assert.equal(lessonText("long-jump", "pad"), "Run, hold X (□), then press A (✕) to long jump.");
  assert.equal(lessonText("long-jump", "touch"), "Run and slide from Dive to Jump for a long jump.");
  assert.match(lessonText("backflip", "touch"), /Stand still.*slide from Dive to Jump/);
  assert.match(lessonText("pound", "touch"), /Hold Dive in the air/);
  assert.match(lessonText("dive", "touch"), /Tap Dive.*Hold it to crouch/);
  assert.equal(lessonText("move-look", "touch"), "Move with the stick. Drag the screen to look.");
});

test("no lesson text contains an unreplaced placeholder", () => {
  assert.equal(LESSON_IDS.length, 13);
  for (const id of LESSON_IDS) for (const device of ["key", "pad", "touch"] as const) {
    const text = lessonText(id, device);
    assert.ok(text.length > 0, `${id}/${device}`);
    assert.doesNotMatch(text, /[{}]|undefined|null/, `${id}/${device}`);
  }
});

test("the current platform, camera and input select the lesson", () => {
  const approach = { x: 14, z: 16 };
  assert.match(lookoutLesson(8, approach, 0, "pad")!, /step ahead.*A \(✕\)/);
  assert.match(lookoutLesson(8, approach, -Math.PI / 2, "touch")!, /step left.*Jump/);
  assert.equal(lookoutLesson(11, approach, 0, "key"), null);
  assert.equal(timberLesson(15, false, 0, "key"), null);
  assert.match(timberLesson(19, false, -Math.PI / 2, "pad")!, /Deck left.*X \(□\).*A \(✕\)/);
  assert.match(timberLesson(19, false, 0, "touch")!, /Slide from Dive to Jump/);
  assert.doesNotMatch(timberLesson(19, true, 0, "key")!, /Shift/);
});

test("the three attached lessons name the right buttons on each device", () => {
  assert.equal(lessonText("ledge-hang", "key"), "Press Space to pull up. Press Shift to let go.");
  assert.equal(lessonText("ledge-hang", "pad"), "Press A (✕) to pull up. Press X (□) to let go.");
  assert.equal(lessonText("ledge-hang", "touch"), "Tap Jump to pull up. Tap Dive to let go.");
  for (const device of ["key", "pad", "touch"] as const) {
    assert.equal(lessonText("wall-climb", device), "Push toward the lattice to climb. Pull away to climb down.");
  }
  assert.equal(lessonText("climb-down", "key"), "Hold Shift and walk off the edge to climb down.");
  assert.equal(lessonText("climb-down", "pad"), "Hold X (□) and walk off the edge to climb down.");
  assert.equal(lessonText("climb-down", "touch"), "Hold Dive and push off the edge to climb down.");
});
