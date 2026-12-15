import assert from "node:assert/strict";
import { test } from "node:test";
import { contextCue, crestCard, crestTally, redTracker, runLossLines, titleAction } from "@/game/hud-model";

test("title distinguishes new, returning, and protected saves", () => {
  const empty = { ready: true, durableFound: [], saveWarning: null };
  assert.deepEqual(titleAction({ ...empty, ready: false }), { label: "Start", detail: null, disabled: true });
  assert.equal(titleAction(empty).label, "Start");
  assert.deepEqual(titleAction({ ...empty, durableFound: ["keep-roof"] }), {
    label: "Continue", detail: "1 of 11 crests saved", disabled: false,
  });
  assert.equal(titleAction({ ...empty, saveWarning: "Existing save uses another version" }).label, "Play this session");
});

test("gate requirements take the cue lane without suggesting an unavailable action", () => {
  const cue = { prompt: "Enter Ring Isles", promptLocked: false, promptDevice: "pad", practiceCue: "Landed", tip: "Jump" } as const;
  assert.deepEqual(contextCue(cue), { text: "Enter Ring Isles", glyph: "Y (△)" });
  assert.deepEqual(contextCue({ ...cue, prompt: "Need 1 crest", promptLocked: true }), { text: "Need 1 crest", glyph: null });
  assert.deepEqual(contextCue({ ...cue, prompt: null }), { text: "Landed", glyph: null });
  assert.equal(contextCue({ ...cue, prompt: null, practiceCue: null })?.text, "Jump");
});

test("a red objective starts at zero, and confirmations name only unfinished objectives", () => {
  const run = { redsRelevant: true, reds: 0, redNeed: 8, masteryQualified: true, masteryPending: false };
  assert.equal(redTracker(run), "0/8");
  assert.equal(redTracker({ ...run, redsRelevant: false }), null);
  assert.deepEqual(runLossLines(run), []);
  assert.deepEqual(runLossLines({ ...run, reds: 3, masteryPending: true }), [
    "You will lose 3 of 8 red coins collected this run.",
    "You will lose your Timber Trail qualification for this run.",
  ]);
  assert.deepEqual(runLossLines({ ...run, reds: 7, coins: 13, checkpointRank: 2 }), [
    "You will lose 7 of 8 red coins collected this run.",
    "Your coin total and checkpoint 2 will reset.",
  ]);
});

test("crest acquisition can cross two thresholds without claiming an unsuccessful save", () => {
  const found = ["keep-roof", "meadow-summit", "meadow-secret"];
  const h = { crestId: "keep-roof", crestFoundBefore: 0, found, durableFound: ["meadow-summit"] };
  assert.deepEqual(crestCard(h), { countText: "3 of 11 crests", saved: false, opened: ["Ring Isles", "Ember Stair"] });
  assert.deepEqual(crestCard({ ...h, crestFoundBefore: 1, durableFound: found }).opened, ["Ember Stair"]);
  assert.deepEqual(crestTally([...found, "keep-roof"], h.durableFound), { text: "3/11", unsaved: "Not saved yet" });
});
