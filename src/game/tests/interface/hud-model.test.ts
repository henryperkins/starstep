import { integratedContext } from "@/game/levels";
import assert from "node:assert/strict";
import { test } from "node:test";
import { contextCue, crestCard, crestTally, graphicsReloadRisk, nextArtFallback, redTracker, runLossLines, titleAction } from "@/game/hud-model";
import { useHud } from "@/game/store";
import { Sim } from "@/game/sim";
import { memoryCampaign } from "@/game/test-fixture";

const meadow = {
  ...useHud.getInitialState(), errorKind: "graphics", courseId: "meadow", redsRelevant: true,
} as const;

test("title distinguishes new, returning, and protected saves", () => {
  const empty = { ready: true, durableFound: [], saveWarning: null };
  assert.deepEqual(titleAction({ ...empty, ready: false }), { label: "Start", detail: null, disabled: true });
  assert.equal(titleAction(empty).label, "Start");
  assert.deepEqual(titleAction({ ...empty, durableFound: ["keep-roof"] }), {
    label: "Continue", detail: "1 of 16 crests saved", disabled: false,
  });
  assert.equal(titleAction({ ...empty, saveWarning: "Existing save uses another version" }).label, "Play this session");
});

test("title updates leave Start disabled until the renderer has prepared the courtyard", t => {
  const before = useHud.getState();
  t.after(() => useHud.setState(before));
  useHud.setState({ ready: true });
  const sim = new Sim(memoryCampaign(), "smart", integratedContext, "browser");
  assert.equal(sim.uiCaptured, true);
  sim.setSystemReducedMotion(true);
  assert.equal(titleAction(useHud.getState()).disabled, true);
  useHud.setState({ ready: true });
  sim.setSystemReducedMotion(false);
  assert.equal(titleAction(useHud.getState()).disabled, false);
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

test("graphics reload guards unfinished objectives independently of crest storage", () => {
  for (const reds of [1, 7, 8]) {
    const saved = { ...meadow, reds, found: ["meadow-summit"], durableFound: ["meadow-summit"] };
    assert.deepEqual(graphicsReloadRisk(saved), {
      warning: null, unsaved: 0, needsConfirmation: true,
      losses: [`You will lose ${reds} of 8 red coins collected this run.`],
    });
  }
  const qualified = { ...meadow, masteryQualified: true };
  assert.deepEqual(graphicsReloadRisk(qualified), {
    warning: null, unsaved: 0, needsConfirmation: true,
    losses: ["You will lose your Timber Trail qualification for this run."],
  });
  const mixed = { ...qualified, reds: 7, found: ["meadow-summit"], saveWarning: "Storage blocked." };
  assert.deepEqual(graphicsReloadRisk(mixed), {
    warning: mixed.saveWarning, unsaved: 1, needsConfirmation: true,
    losses: runLossLines({ ...mixed, masteryPending: true }),
  });
  assert.equal(graphicsReloadRisk({ ...mixed, saveWarning: null }).warning, "Progress not saved.");
  assert.equal(graphicsReloadRisk({ ...meadow, courseId: "clouds", reds: 1 }).needsConfirmation, true);
});

test("boot, checkpoint, ordinary coins and completed objectives do not create a run warning", () => {
  const completed = {
    ...meadow, reds: 8, redsRelevant: false, masteryQualified: true, checkpointRank: 2, coins: 15,
    found: ["meadow-mastery", "meadow-reds"], durableFound: ["meadow-mastery", "meadow-reds"],
  };
  for (const h of [meadow, { ...meadow, checkpointRank: 1 }, { ...meadow, coins: 3 }, completed,
    { ...meadow, errorKind: "boot" as const, reds: 7, saveWarning: "Storage blocked." }]) {
    assert.deepEqual(graphicsReloadRisk(h), { warning: null, unsaved: 0, needsConfirmation: false, losses: [] });
  }
  for (const warning of ["Damaged save.", "Newer save.", "Storage blocked."]) {
    assert.deepEqual(graphicsReloadRisk({ ...completed, saveWarning: warning }), {
      warning, unsaved: 0, needsConfirmation: true, losses: [],
    });
  }
  assert.deepEqual(graphicsReloadRisk({ ...completed, durableFound: [] }), {
    warning: "Progress not saved.", unsaved: 2, needsConfirmation: true, losses: [],
  });
});

test("a crest reports only gates opened by that pickup and keeps pending progress distinct", () => {
  const found = ["keep-roof", "meadow-summit", "meadow-secret"];
  const h = { crestId: "keep-roof", crestFoundBefore: 2, found, durableFound: ["meadow-summit"] };
  const review = { context: integratedContext, legacy: new Set<never>(), gates: new Map(), opened: ["Ring Isles"] };
  assert.deepEqual(crestCard({ ...h, review }), { countText: "3 of 16 crests", saved: false, opened: ["Ring Isles"] });
  assert.deepEqual(crestCard({ ...h, durableFound: found }).opened, []);
  assert.deepEqual(crestTally([...found, "keep-roof"], h.durableFound), { text: "3/16", unsaved: "Not saved yet" });
});

test("course art fallback notice surfaces only on fallback and clears on recovery or course exit", () => {
  assert.equal(useHud.getInitialState().artFallback, null);
  const emberFallback = nextArtFallback(null, "ember", "fallback");
  assert.deepEqual(emberFallback, {
    course: "ember",
    text: "Illustration unavailable. Playing the graybox.",
  });
  assert.deepEqual(nextArtFallback(emberFallback, "clouds", null), emberFallback, "unrelated course clear keeps active fallback");
  assert.equal(nextArtFallback(emberFallback, "ember", "illustrated"), null);
  assert.equal(nextArtFallback(emberFallback, "ember", null), null);
  assert.equal(nextArtFallback(null, "clouds", "loading"), null);
});
