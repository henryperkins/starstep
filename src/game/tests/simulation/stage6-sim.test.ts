import { V2_KEY } from "@/game/save-v2";
import { v2Record } from "@/game/test-fixture";
import assert from "node:assert/strict";
import { test } from "node:test";
import { contextCue, crestCard } from "@/game/hud-model";
import { lessonText } from "@/game/lessons";
import { ALL_STARS } from "@/game/levels";
import { courseFixture } from "@/game/test-fixture";
import { useHud } from "@/game/store";

const STAGE6_FIELDS = ["uiCaptured", "systemReducedMotion", "tipLesson", "announcement", "crestId", "crestFoundBefore", "meadowBearing"];
const ROOF = { x: -12.2, y: 5.7, z: -11 };
const ringGate = { x: 0, y: 0.58, z: -7.8 };
const crestName = (id: string) => ALL_STARS.find((star) => star.id === id)?.name;

function keysDeep(value: unknown, seen = new Set<unknown>()): string[] {
  if (!value || typeof value !== "object" || seen.has(value)) return [];
  seen.add(value);
  return Object.entries(value).flatMap(([key, child]) => [key, ...keysDeep(child, seen)]);
}

test("stage 6 presentation fields never enter replayState", (t) => {
  const plain = courseFixture("keep");
  const dressed = courseFixture("keep");
  t.after(() => { plain.input.dispose(); dressed.input.dispose(); });
  // Match the gameplay mode selected by reduced motion. The OS preference
  // itself and presentation metadata must still stay out of the checksum.
  plain.sim.setCameraMode("free");
  dressed.sim.setSystemReducedMotion(true);
  dressed.sim.uiCaptured = true;
  const keys = keysDeep(dressed.sim.replayState());
  for (const field of STAGE6_FIELDS) assert.equal(keys.includes(field), false, field);
  for (const fixture of [plain, dressed]) {
    fixture.tick(["KeyW"], 30);
    Object.assign(fixture.sim.player.pos, ringGate);
    fixture.tick(["KeyG"]);
  }
  assert.ok(dressed.sim.announcement);
  assert.equal(JSON.stringify(dressed.sim.replayState()), JSON.stringify(plain.sim.replayState()));
});

test("a locked gate announces its requirement once per press, and lessons never announce", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  const heard = () => f.sim.announcement;
  assert.equal(useHud.getState().tip, lessonText("move-look", "key"));
  assert.equal(heard(), null);
  Object.assign(f.sim.player.pos, ringGate);
  f.tick(["KeyG"], 6);
  assert.equal(heard()?.text, "Ring Isles needs 3 more crests including Top of the Rise");
  const id = heard()?.id;
  f.tick([], 2);
  f.tick(["KeyG"]);
  assert.equal(heard()?.id, (id ?? 0) + 1);
  assert.equal(f.sim.level.id, "keep");
});

for (const mode of ["smart", "free"] as const) {
  test(`${mode}: a late start and a run into the fountain can recover using just the Meadow arrow`, (t) => {
    const f = courseFixture("keep");
    t.after(() => f.input.dispose());
    f.sim.setCameraMode(mode);
    const hud = () => useHud.getState();
    f.tick([], 150);
    assert.equal(hud().tip, "Meadow Rise · follow the path left of the fountain.");
    f.tick([], 330);
    assert.equal(hud().tip, null, "the first lesson has already faded");
    assert.equal(hud().meadowBearing, 315);
    f.tick(["KeyW"], 75);
    assert.ok(f.sim.player.pos.z > 11.7 && f.sim.player.pos.z < 12.1, "blocked by the basin");
    assert.equal(hud().meadowBearing, 270, "go left instead of pushing into the basin");
    f.tick(["KeyQ"], 35);
    assert.notEqual(hud().meadowBearing, 270, "looking around reorients the cue");
    const keys = [
      ["KeyW"], ["KeyW", "KeyD"], ["KeyD"], ["KeyD", "KeyS"],
      ["KeyS"], ["KeyS", "KeyA"], ["KeyA"], ["KeyA", "KeyW"],
    ];
    // Choose only from the visible compass. Release before each new gesture
    // so the next heading uses the view after a Smart Follow turn.
    for (let i = 0; i < 40 && !hud().prompt; i++) {
      const bearing = hud().meadowBearing;
      assert.ok(bearing !== null && keys[bearing / 45], "continue guiding until an open prompt");
      f.tick(keys[bearing / 45], 14);
      f.tick();
    }
    assert.equal(hud().prompt, "Enter Meadow Rise");
    assert.equal(hud().meadowBearing, null);
    f.tick(["KeyG"]);
    assert.equal(f.sim.level.id, "meadow");
    assert.equal(hud().meadowBearing, null);
    assert.equal(hud().stars, 0);
  });
}

test("the Meadow guide helps at a locked gate and stays out of practice and completed routes", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  Object.assign(f.sim.player.pos, ringGate);
  f.tick(["KeyG"]);
  assert.equal(useHud.getState().prompt, "Need 3 more crests including Top of the Rise");
  assert.equal(useHud.getState().meadowBearing, 270);
  Object.assign(f.sim.player.pos, { x: 19.5, y: 1.33, z: 17.5 });
  f.tick();
  assert.equal(useHud.getState().meadowBearing, null);
  f.sim.found.add("meadow-summit");
  f.sim.load("keep", false);
  f.tick();
  assert.equal(useHud.getState().meadowBearing, null);
  assert.match(useHud.getState().tip ?? "", /Ring Isles/);
});

test("a crest announces its pickup then the async save outcome", (t) => {
  const saved = courseFixture("keep");
  const denied = courseFixture("keep");
  t.after(() => { saved.input.dispose(); denied.input.dispose(); });
  const name = crestName("keep-roof");
  assert.ok(name);
  Object.assign(saved.sim.player.pos, ROOF);
  saved.sim.step(1 / 60, true, saved.input);
  assert.equal(saved.sim.announcement?.text, "Crest earned: " + name + ".");
  assert.equal(saved.sim.announcement?.id, 1);
  saved.flush(saved.sim);
  assert.equal(saved.sim.announcement?.text, "Progress saved.");
  assert.equal(saved.sim.announcement?.id, 2);

  denied.denyWrites(true);
  Object.assign(denied.sim.player.pos, ROOF);
  denied.tick();
  assert.ok(denied.sim.saveWarning);
  assert.equal(denied.sim.announcement?.text, denied.sim.saveWarning);
  assert.equal(denied.sim.announcement?.id, 2);
});

test("a save retry announces newly durable progress once", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  f.denyWrites(true);
  Object.assign(f.sim.player.pos, ROOF);
  f.tick();
  const failed = useHud.getState().announcement;
  assert.ok(failed);
  assert.match(failed.text, /could not be saved.*Retry save/);
  assert.equal(f.sim.continueFromCrest(), true);

  f.sim.retrySave();
  f.flush(f.sim);
  assert.deepEqual(useHud.getState().durableFound, []);
  assert.equal(useHud.getState().announcement, failed);

  f.denyWrites(false);
  f.sim.retrySave();
  f.flush(f.sim);
  const recovered = useHud.getState();
  assert.deepEqual(recovered.durableFound, ["keep-roof"]);
  assert.equal(recovered.saveWarning, null);
  assert.deepEqual(recovered.announcement, { id: failed.id + 1, text: "Progress saved." });

  f.sim.retrySave();
  f.flush(f.sim);
  assert.equal(useHud.getState().announcement, recovered.announcement);
});

test("recovering an existing durable crest does not announce newly saved progress", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  f.storage.set(V2_KEY, JSON.stringify(v2Record(["keep-roof"])));
  f.sim.retrySave();
  f.flush(f.sim);
  assert.deepEqual(useHud.getState().durableFound, ["keep-roof"]);
  assert.equal(useHud.getState().announcement, null);
});

test("the first checkpoint announces once; recovery follows the terrace lesson instead of being dropped", (t) => {
  const f = courseFixture("meadow");
  t.after(() => f.input.dispose());
  f.tick([], 25);
  f.tick(["KeyW"], 100);
  assert.equal(f.sim.checkpoint.id, "meadow-c1");
  assert.equal(f.sim.announcement?.text, "Checkpoint reached");
  const id = f.sim.announcement?.id;
  const hud = useHud.getState();
  assert.equal(hud.checkpointRank, 1);
  assert.equal(hud.practiceCue, "Checkpoint reached", "the flag still signals activation");
  assert.equal(contextCue(hud)?.text, lessonText("jump-hold", "key"), "teach the jump during the approach");
  const lane: string[] = [];
  const recovery = lessonText("recovery", "key");
  for (let i = 0; i < 60 * 12; i++) {
    f.tick();
    const text = contextCue(useHud.getState())?.text;
    if (text && text !== lane.at(-1)) lane.push(text);
  }
  const hop = lessonText("jump-hold", "key");
  assert.ok(lane.includes(hop), `terrace lesson shown: ${JSON.stringify(lane)}`);
  assert.ok(lane.indexOf(recovery) > lane.indexOf(hop), `recovery after the terrace lesson: ${JSON.stringify(lane)}`);
  assert.equal(lane.filter((text) => text === recovery).length, 1, "recovery shows once, without flicker");
  assert.equal(f.sim.announcement?.id, id, "neither the cue nor the lessons announce again");
});

test("a late fall restores the jump lesson for the actual Meadow checkpoint without repeating the alert", (t) => {
  const f = courseFixture("meadow");
  t.after(() => f.input.dispose());
  for (const point of f.sim.level.checkpoints) {
    Object.assign(f.sim.player.pos, { x: point.x, y: point.y, z: point.z });
    f.tick([], 30);
    assert.equal(f.sim.checkpointRank, point.rank);
    const heard = f.sim.announcement;
    f.tick([], 60 * 14);
    assert.equal(contextCue(useHud.getState()), null);
    f.sim.player.pos.y = f.sim.level.killY - 1;
    f.tick();
    const hud = useHud.getState();
    assert.equal(hud.announcement, heard);
    assert.equal(hud.checkpointRank, point.rank);
    assert.equal(f.sim.player.pos.z, point.z);
    assert.equal(contextCue(hud)?.text, lessonText(point.rank === 1 ? "jump-hold" : "chain", "key"));
  }
});

test("a crest card counts gates from before the acquisition when another tab's save merges in", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  f.storage.set(V2_KEY, JSON.stringify(v2Record(["meadow-summit"])));
  Object.assign(f.sim.player.pos, ROOF);
  f.tick();
  const { sim } = f;
  assert.equal(sim.crestId, "keep-roof");
  assert.equal(sim.crestFoundBefore, 0);
  assert.equal(sim.found.size, 2);
  const card = crestCard({
    review: useHud.getState().review,
    crestId: sim.crestId, crestFoundBefore: sim.crestFoundBefore, found: [...sim.found], durableFound: [...sim.durableFound],
  });
  assert.deepEqual(card.opened, []);
  assert.equal(card.saved, true);
});
