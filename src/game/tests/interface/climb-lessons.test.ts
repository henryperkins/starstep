import assert from "node:assert/strict";
import { test } from "node:test";
import { contextCue, cueVisible } from "@/game/hud-model";
import { lessonText } from "@/game/lessons";
import { plat, type Solid } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import { useHud } from "@/game/store";
import { climbFixture } from "@/game/tests/climb-fixture";

const tip = () => useHud.getState().tip;
const hang = lessonText("ledge-hang", "key"), climb = lessonText("wall-climb", "key"), down = lessonText("climb-down", "key");

test("the hang lesson shows while Pip hangs, for his first three catches", () => {
  const game = climbFixture([plat(0, 3.2, -6, 4, 4, 3.2, "stone")], { x: 0, y: 0.58, z: -3 });
  for (let round = 1; round <= 4; round++) {
    game.tick([], 3);
    game.until(["KeyW", "Space"], () => game.p.action === "ledge", 60);
    assert.equal(tip() === hang, round <= 3, `round ${round}`);
    assert.equal(cueVisible(useHud.getState()), round <= 3);
    if (round <= 3) assert.equal(contextCue({ ...useHud.getState(), practiceCue: "Practice complete" })?.text, hang);
    game.tick([]);
    game.tick(["KeyF"]);
    game.until([], () => game.p.grounded, 60);
    assert.notEqual(tip(), hang);
  }
  game.input.dispose();
});

test("the climb lessons follow the lattice: beside it, on it and on top of it", () => {
  const wall: Solid = { ...plat(0, 6, -6, 3, 1.2, 6, "wood"), climb: ["+z"] };
  const game = climbFixture([wall], { x: 0, y: 0.58, z: -4.4 });
  game.tick([], 3);
  assert.equal(tip(), climb, "within 1.6 of the face");
  game.until(["KeyW"], () => game.p.action === "climb", 30);
  game.tick(["KeyW"], 10);
  assert.equal(tip(), climb);
  assert.equal(cueVisible(useHud.getState()), true);
  game.until(["KeyW"], () => game.p.grounded, 200);
  game.tick([], 2);
  assert.equal(tip(), down);
  game.input.dispose();
  const far = climbFixture([wall], { x: 0, y: 0.58, z: 4 });
  far.tick([], 3);
  assert.notEqual(tip(), climb);
  far.input.dispose();
  const signed = courseFixture("keep");
  signed.tick([], 3);
  for (const lesson of [hang, climb, down]) assert.notEqual(tip(), lesson);
  signed.input.dispose();
});

test("ordinary airborne lessons stay hidden and interaction prompts remain visible", () => {
  const hud = { grounded: false, prompt: null, action: "jump" as const, tip: "Hold Space" };
  assert.equal(cueVisible(hud), false);
  assert.equal(cueVisible({ ...hud, prompt: "Enter Meadow" }), true);
  assert.equal(cueVisible({ ...hud, grounded: true }), true);
});
