import assert from "node:assert/strict";
import { test } from "node:test";
import { contextCue, crestCard } from "@/game/hud-model";
import { lessonText } from "@/game/lessons";
import { ALL_STARS } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import { SAVE_KEY } from "@/game/sim";
import { useHud } from "@/game/store";

const STAGE6_FIELDS = ["uiCaptured", "systemReducedMotion", "tipLesson", "announcement", "crestId", "crestFoundBefore"];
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
  assert.equal(heard()?.text, "Ring Isles needs 1 crest");
  const id = heard()?.id;
  f.tick([], 2);
  f.tick(["KeyG"]);
  assert.equal(heard()?.id, (id ?? 0) + 1);
  assert.equal(f.sim.level.id, "keep");
});

test("a crest announces once with its real save state", (t) => {
  const saved = courseFixture("keep");
  const denied = courseFixture("keep");
  t.after(() => { saved.input.dispose(); denied.input.dispose(); });
  const name = crestName("keep-roof");
  assert.ok(name);
  Object.assign(saved.sim.player.pos, ROOF);
  saved.tick();
  assert.equal(saved.sim.announcement?.text, `Crest earned: ${name}. Saved.`);
  assert.equal(saved.sim.announcement?.id, 1);

  denied.denyWrites(true);
  Object.assign(denied.sim.player.pos, ROOF);
  denied.tick();
  assert.ok(denied.sim.saveWarning);
  assert.equal(denied.sim.announcement?.text, `Crest earned: ${name}. Not saved yet. ${denied.sim.saveWarning}`);
  assert.equal(denied.sim.announcement?.id, 1, "the save warning is folded into the crest announcement");
});

test("a save retry announces newly durable progress once", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  f.denyWrites(true);
  Object.assign(f.sim.player.pos, ROOF);
  f.tick();
  const failed = useHud.getState().announcement;
  assert.ok(failed);
  assert.match(failed.text, /Not saved yet/);
  assert.equal(f.sim.continueFromCrest(), true);

  f.sim.retrySave();
  assert.deepEqual(useHud.getState().durableFound, []);
  assert.equal(useHud.getState().announcement, failed);

  f.denyWrites(false);
  f.sim.retrySave();
  const recovered = useHud.getState();
  assert.deepEqual(recovered.durableFound, ["keep-roof"]);
  assert.equal(recovered.saveWarning, null);
  assert.deepEqual(recovered.announcement, { id: failed.id + 1, text: "Progress saved." });

  f.sim.retrySave();
  assert.equal(useHud.getState().announcement, recovered.announcement);
});

test("recovering an existing durable crest does not announce newly saved progress", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  f.storage.set(SAVE_KEY, JSON.stringify({ v: 1, stars: ["keep-roof"], muted: false }));
  f.sim.retrySave();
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
  assert.equal(contextCue(useHud.getState())?.text, "Checkpoint reached", "the success cue outranks lessons");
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

test("a crest card counts gates from before the acquisition when another tab's save merges in", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  f.storage.set(SAVE_KEY, JSON.stringify({ v: 1, stars: ["meadow-summit"], muted: false }));
  Object.assign(f.sim.player.pos, ROOF);
  f.tick();
  const { sim } = f;
  assert.equal(sim.crestId, "keep-roof");
  assert.equal(sim.crestFoundBefore, 0);
  assert.equal(sim.found.size, 2);
  const card = crestCard({
    crestId: sim.crestId, crestFoundBefore: sim.crestFoundBefore, found: [...sim.found], durableFound: [...sim.durableFound],
  });
  assert.deepEqual(card.opened, ["Ring Isles"]);
  assert.equal(card.saved, true);
});
