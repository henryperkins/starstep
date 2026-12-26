import { V2_KEY } from "@/game/save-v2";
import assert from "node:assert/strict";
import { test } from "node:test";
import { gateCopy } from "@/game/progression";
import { campaignTrips } from "@/game/m3-routes";
import { playBranch } from "@/game/tests/m3-play";
import { courtyardCollection } from "@/game/restoration";
import { projectRestoreSeals } from "@/game/course-rules";
import { contextCue, crestCard, crestTally, graphicsReloadRisk, runLossLines, titleAction } from "@/game/hud-model";
import { buildJournal } from "@/game/journal";
import { courseFixture } from "@/game/test-fixture";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";

const hud = useHud.getState;
const reloadRisk = () => graphicsReloadRisk({ ...hud(), errorKind: "graphics" });
const cue = () => contextCue(hud())?.text ?? "";
const active = (id: string) => buildJournal(hud()).flatMap(course => course.rows).find((row) => row.id === id)!;

// Fixed keyboard gestures from a new title. No poses, seeded saves or changes
// to enemies. Releasing between short diagonals keeps the camera facing uphill.
function journey(mode: "smart" | "free") {
  const f = courseFixture("keep");
  const { sim, input } = f;
  sim.setCameraMode(mode);
  function play(...runs: [number, ...string[]][]) {
    for (const [count, ...keys] of runs) {
      for (let i = 0; i < count; i++) {
        const before = sim.mode, course = sim.level.id;
        input.applyReplayKeys(keys);
        input.beginFrame();
        sim.step(1 / 60, true, input);
        if (sim.mode !== before || sim.level.id !== course) input.cancelAll();
        input.clearEdges();
        f.flush(sim);
      }
    }
  }
  function enter() {
    play([25], [102, "KeyA", "KeyW"], mode === "smart" ? [154, "KeyD", "KeyW"] : [154, "KeyW"], [1, "KeyG"], [25]);
    assert.equal(sim.level.id, "meadow");
  }
  function reachSummit() {
    enter();
    assert.match(cue(), /terraces/);
    play([130, "KeyW"], [36, "KeyW", "Space"], [35, "KeyW"], [36, "KeyW", "Space"],
      [34, "KeyW"], [36, "KeyW", "Space"], [10, "KeyW"], [11, "KeyW", "Space"], [25]);
    assert.equal(sim.crestId, "meadow-summit");
  }
  function summit() {
    reachSummit();
    assert.equal(sim.continueFromCrest(), true);
    input.cancelAll();
    play([30]);
    assert.match(cue(), /ring under the gem/);
  }
  return { ...f, play, summit, reachSummit, enter };
}

for (const mode of ["smart", "free"] as const) {
  test(`${mode}: interrupting the summit reward keeps the ring explanation and next objective on resume`, (t) => {
    const { input, sim, play, reachSummit } = journey(mode);
    t.after(() => input.dispose());
    reachSummit();
    const reward = hud().announcement;
    sim.pause();
    assert.equal(sim.mode, "pause");
    play([360]);
    assert.ok(sim.pauseAction("resume"));
    play([30]);
    assert.match(cue(), /ring under the gem/);
    play([290]);
    assert.match(cue(), /Meadow Reds/);
    assert.ok(active("keep-roof").suggested);
    assert.equal(hud().announcement, reward, "resuming must not award or announce the crest twice");
    assert.deepEqual([...sim.durableFound], ["meadow-summit"]);
  });

  test(`${mode}: the next stone step follows the view, including after a miss`, (t) => {
    const { input, sim, play } = journey(mode);
    t.after(() => input.dispose());
    const smart = mode === "smart";
    const up = smart ? "KeyA" : "KeyW";
    const back = smart ? "KeyS" : "KeyA";
    play([25], [126, "KeyD"], [19, "KeyD", "Space"], [18, "Space"], [4]);
    assert.equal(sim.player.support, 8);
    const next = smart ? /stone step left.*Space/i : /stone step ahead.*Space/i;
    assert.match(cue(), next);
    play([32, smart ? "KeyW" : "KeyD"], [28]);
    assert.equal(sim.player.support, 0);
    assert.match(cue(), smart ? /stone step behind/i : /stone step left/i);
    play([16, back], [27], [19, back, "Space"], [20, "Space"], [25]);
    assert.equal(sim.player.support, 8);
    assert.match(cue(), next);
    play([2, "KeyA"], [21, up, "Space"], [23, "Space"], [3]);
    assert.equal(sim.player.support, 9);
    assert.match(cue(), next);
    play([20, up, "Space"], [33, "Space"], [4]);
    assert.equal(sim.crestId, "keep-lookout");
    assert.equal(buildJournal(hud()).find((course) => course.courseId === "clouds")?.locked, true);
    assert.ok(sim.continueFromCrest());
    play([35]);
    assert.match(cue(), /Meadow Rise/);
    assert.equal(active("keep-lookout").hint, null);
  });

  test(`${mode}: follow the side path and rejoin the grass from below or above`, (t) => {
    for (const fromSummit of [false, true]) {
      const { input, sim, play, enter, summit } = journey(mode);
      t.after(() => input.dispose());
      if (fromSummit) {
        summit();
        play([60], [40, "KeyD"], [30, "KeyD", "Space"], [28, "KeyD"], [20], [10, "Space"]);
      } else {
        enter();
        const along = mode === "smart" ? "KeyA" : "KeyW";
        play([102, "KeyD"], [120, along]);
        assert.equal(cue(), "", "let the flowers lead before reaching the raised path");
        play([214, along], [18], [8, "Space"]);
      }
      assert.equal(sim.crestId, "meadow-secret");
      assert.ok(sim.continueFromCrest());
      assert.equal(active("meadow-secret").hint, null);
      assert.doesNotMatch(cue(), /Hedge|wildflowers/);
      if (fromSummit && mode === "smart") {
        // Turn down the path, center the camera behind Pip, then follow the bend.
        play([55], [40, "KeyD", "KeyS"], [20], [1, "KeyR"], [12], [130, "KeyW"],
          [32, "KeyD", "KeyW"], [105, "KeyW"], [20]);
      } else play([38], [300, "KeyS"], [20]);
      assert.equal(sim.player.health, 8);
      assert.equal(sim.player.support, 0);
    }
  });

  test(`${mode}: retry Timber Trail from the deck and grass, brake, recover and collect`, (t) => {
    const { input, sim, play, enter } = journey(mode);
    t.after(() => input.dispose());
    const steps = (forward: string) => {
      play([19, "KeyD", "Space"], [18, "Space"], [4], [21, forward, "Space"], [23, "Space"], [3]);
      assert.match(cue(), /stripe.*hold Space/i, "the second step should point to the stripe");
      play([20, forward, "Space"], [33, "Space"], [4]);
      assert.equal(sim.player.support, 19);
    };
    const fromEntrance = () => {
      play([142, "KeyD"]);
      steps(mode === "smart" ? "KeyA" : "KeyW");
      play([1, "KeyR"], [18]);
    };
    const fromGrass = (back: number) => {
      assert.equal(sim.player.support, 15);
      assert.match(cue(), /around.*steps/i);
      assert.equal(sim.masteryQualified, false);
      play([12, "KeyA"], [1], [6, "KeyA"], [16], [back, "KeyS"], [20], [17, "KeyD"], [10]);
      steps("KeyW");
      assert.match(cue(), /hold Shift, then press Space/);
    };
    enter();
    fromEntrance();
    play([300]);
    assert.match(cue(), /stripe.*hold Shift, then press Space.*brake/i);
    play([8, "KeyW"], [36, "KeyW", "Space"], [32], [275]);
    assert.equal(sim.player.support, 20);
    assert.equal(sim.masteryQualified, false);
    assert.match(cue(), /long jump.*back.*stripe/i);
    play([29, "KeyS", "Space"], [20, "Space"], [28], [8, "KeyS"], [18]);
    assert.equal(sim.player.support, 19);
    play([8, "KeyW"], [1, "KeyW", "ShiftLeft", "Space"], [9, "KeyW", "Space"]);
    assert.equal(sim.player.action, "long");
    assert.doesNotMatch(cue(), /stripe/i);
    play([1, "ShiftLeft"], [50]);
    fromGrass(83);
    play([15, "KeyW"], [55]);
    fromGrass(86);
    play([9, "KeyD"], [18], [8, "KeyW"], [1, "KeyW", "ShiftLeft", "Space"], [22, "KeyW", "Space"], [30]);
    assert.ok(sim.masteryQualified);
    assert.equal(sim.player.support, 20);
    assert.ok(Math.hypot(sim.player.vel.x, sim.player.vel.z) < 0.01);
    assert.match(cue(), /qualified.*crest/i);
    assert.match(hud().announcement?.text ?? "", /qualified/i);
    assert.equal(sim.found.size, 0);
    assert.equal(reloadRisk().needsConfirmation, true);
    assert.match(reloadRisk().losses.join(" "), /Timber Trail qualification/);
    play([48, "KeyD"], [66]);
    assert.ok(sim.masteryQualified);
    assert.match(cue(), /qualified/i);
    assert.match(active("meadow-mastery").hint!, /qualified.*deck/i);
    fromEntrance();
    assert.doesNotMatch(cue(), /hold Shift/);
    play([8, "KeyW"], [36, "KeyW", "Space"]);
    assert.equal(sim.crestId, null, "must actually land");
    play([32]);
    assert.equal(sim.crestId, "meadow-mastery");
    assert.ok(sim.player.grounded);
    assert.equal(sim.player.support, 20);
    assert.equal(sim.continueFromCrest(), true);
    play([50]);
    assert.doesNotMatch(cue(), /qualified|stripe/);
    assert.equal(sim.found.size, 1);
    assert.equal(reloadRisk().needsConfirmation, false);
  });

  test(`${mode}: summit to Meadow Reds, a fall at seven, altar and reload`, (t) => {
    const { sim, play, input, access, storage, summit } = journey(mode);
    t.after(() => input.dispose());
    if (mode === "free") sim.toggleMute();
    summit();
    play([380]);
    assert.match(cue(), /Meadow Reds.*downhill.*left of the entrance/);
    play([59, "KeyS"], [17], [91, "KeyS"], [39, "KeyS", "Space"], [88, "KeyS"], [39, "KeyS", "Space"], [24, "KeyS"], [20]);
    assert.equal(sim.checkpointRank, 2);
    assert.equal(sim.reds, 0);
    assert.equal(reloadRisk().needsConfirmation, false);
    assert.match(cue(), /altar/i);
    assert.ok(active("keep-roof").suggested);
    assert.match(active("meadow-reds").hint!, /left of the entrance.*altar/);
    for (let n = 0; n < 4; n++) play([12, "KeyA", "KeyW"], [1]);
    assert.match(cue(), /hold Space/i);
    assert.doesNotMatch(cue(), /long jump/i);
    play([33, "KeyA", "Space"], [28], [14, "KeyA", "KeyW", "Space"], [26, "KeyW", "Space"], [25], [4, "KeyW"]);
    for (const hold of [16, 17, 17]) play([22, "KeyW", "KeyD", "Space"], [hold, "Space"], [26]);
    play([27, "KeyW", "KeyD", "Space"], [24, "Space"], [26]);
    assert.equal(hud().reds, 7);
    assert.equal(reloadRisk().needsConfirmation, true);
    assert.equal(reloadRisk().warning, null);
    assert.match(reloadRisk().losses.join(" "), /7 of 8 red coins.*checkpoint 2/);
    const coins = hud().coins;
    assert.equal(active("meadow-reds").runReds, "7/8 this run");
    assert.match(cue(), /lone.*platform/i);
    assert.match(active("meadow-reds").hint!, /lone.*platform/i);
    assert.match(hud().announcement?.text ?? "", /7 of 8 red coins/i);
    play([117, "KeyA", "KeyW"], [90]);
    assert.equal(hud().checkpointRank, 2);
    assert.equal(sim.player.support, 2);
    assert.equal(hud().health, 6);
    assert.equal(hud().coins, coins);
    assert.equal(hud().reds, 7);
    assert.equal(reloadRisk().needsConfirmation, true);
    assert.match(cue(), /7\/8/);
    assert.equal(active("meadow-reds").runReds, "7/8 this run");
    assert.match(active("meadow-reds").hint!, /lone.*platform/i);
    assert.match(hud().announcement?.text ?? "", /7\/8.*checkpoint 2/i);
    if (mode === "free") {
      for (const expected of [4, 2, 8]) {
        play([75, "KeyA"], [90]);
        assert.equal(hud().health, expected);
        assert.equal(sim.player.support, 2);
        assert.equal(hud().checkpointRank, 2);
        assert.equal(hud().coins, coins);
        assert.equal(hud().reds, 7);
        assert.match(cue(), /7\/8.*checkpoint 2/i);
      }
    }
    play([57, "KeyS", "KeyD"], [91, "KeyS"], [22], [14, "KeyW"], [17], [6, "ShiftLeft", "Space"], [32, "Space"], [33]);
    assert.equal(hud().reds, 8);
    assert.match(reloadRisk().losses.join(" "), /8 of 8 red coins/);
    assert.match(cue(), /altar.*entrance/i);
    const announced = hud().announcement;
    assert.match(announced?.text ?? "", /8 red coins.*altar.*entrance/i);
    assert.equal(active("meadow-reds").runReds, "8/8 this run");
    assert.match(active("meadow-reds").hint!, /Jump.*altar.*entrance/);
    assert.deepEqual(hud().found, ["meadow-summit"]);
    play([61, "KeyS", "KeyA"], [31, "KeyS"]);
    assert.equal(hud().announcement, announced);
    assert.match(cue(), /altar/i);
    play([25, "Space"], [30]);
    assert.equal(sim.crestId, "meadow-reds");
    assert.equal(active("meadow-reds").status, "saved");
    assert.equal(active("meadow-reds").hint, null);
    assert.equal(hud().redsRelevant, false);
    assert.equal(reloadRisk().needsConfirmation, false);
    assert.ok(active("keep-roof").suggested);
    assert.equal(sim.continueFromCrest(), true);
    input.cancelAll();
    play([45]);
    assert.match(cue(), /Timber Trail/);
    assert.equal(sim.found.size, 2);
    assert.equal(sim.pauseAction("hub"), false);
    sim.pause();
    assert.ok(sim.pauseAction("hub"));
    assert.equal(sim.pendingConfirm, null);
    const saved = JSON.parse(storage.get(V2_KEY)!);
    assert.equal(saved.v, 2);
    assert.deepEqual(saved.stars, ["meadow-summit", "meadow-reds"]);
    assert.equal(saved.settings.muted, mode === "free");
    const restored = new Sim(access);
    assert.deepEqual([...restored.durableFound], saved.stars);
    assert.equal(restored.checkpointRank, 0);
    assert.equal(restored.reds, 0);
    assert.equal(restored.masteryQualified, false);
  });
}

test("a fast crossing above the terraces cannot mask the last red or the altar cue", () => {
  for (const mode of ["smart", "free"] as const) {
    const seen = new Set<number>();
    const trip = campaignTrips("mixed").before.find(trip => trip.id === "meadow-reds")!;
    // Free Camera needs a straight approach after the diagonal and a manual
    // left pan at the first timber platform. Both tracks start at the title.
    const frames = mode === "smart" ? trip.frames : trip.frames.map((frame, i) => {
      if (i >= 131 && i < 291) return { keys: ["KeyW"] };
      if (i >= 436 && i < 461) return { keys: [...frame.keys, "KeyQ"] };
      return frame;
    });
    playBranch([{ keys: ["Enter"] }, ...frames], (sim) => {
      if (sim.level.id !== "meadow" || sim.mode !== "play" || !sim.player.grounded || !sim.redsCrestPending) return;
      if (sim.reds === 7 && sim.player.support === 13) {
        assert.match(cue(), /7\/8.*lone platform/);
        seen.add(7);
      }
      if (sim.reds === 8 && sim.player.support === 14) {
        assert.match(cue(), /8\/8.*altar.*entrance/);
        assert.match(hud().announcement?.text ?? "", /8 red coins.*altar.*entrance/);
        seen.add(8);
      }
    }, undefined, mode);
    assert.deepEqual([...seen], [7, 8], mode);
  }
});

test("the portal takes priority, departure and re-entry restore a journal suggestion", (t) => {
  const { input, sim, play, summit, enter } = journey("smart");
  t.after(() => input.dispose());
  summit();
  play([30], [35, "KeyS", "KeyD"], [20]);
  assert.equal(cue(), "Return to Skykeep");
  play([28, "KeyS"], [12]);
  assert.match(cue(), /Meadow Reds/);
  play([390]);
  assert.equal(cue(), "");
  assert.ok(active("keep-roof").suggested);
  sim.pause();
  sim.pauseAction("hub");
  input.cancelAll();
  enter();
  assert.match(cue(), /Meadow Reds/);
  assert.doesNotMatch(cue(), /downhill/);
  play([105, "KeyW"]);
  assert.match(cue(), /Hold Space/);
});

test("Stay preserves both unfinished objectives, confirmation clears only run progress", (t) => {
  for (const action of ["restart", "hub"] as const) {
    const { sim, play, input, enter } = journey("smart");
    t.after(() => input.dispose());
    play([25], [126, "KeyD"], [19, "KeyD", "Space"], [18, "Space"], [4], [2, "KeyA"],
      [21, "KeyA", "Space"], [23, "Space"], [3], [20, "KeyA", "Space"], [37]);
    assert.equal(sim.crestId, "keep-lookout");
    sim.returnFromCrest();
    enter();
    play([142, "KeyD"], [19, "KeyD", "Space"], [18, "Space"], [4], [21, "KeyA", "Space"], [23, "Space"],
      [3], [20, "KeyA", "Space"], [33, "Space"], [4], [1, "KeyR"], [18], [9, "KeyD"], [18],
      [8, "KeyW"], [1, "KeyW", "ShiftLeft", "Space"], [22, "KeyW", "Space"], [30], [48, "KeyD"], [66]);
    for (let n = 0; n < 4; n++) play([12, "KeyA", "KeyW"], [1]);
    play([33, "KeyA", "Space"], [28]);
    assert.equal(sim.reds, 1);
    assert.ok(sim.masteryQualified);
    sim.pause();
    const before = sim.snapshot();
    assert.ok(sim.pauseAction(action));
    const oldToken = sim.pendingConfirm!.token;
    const losses = runLossLines({ ...hud(), masteryPending: true }).join(" ");
    assert.match(losses, /1 of 8 red coins/);
    assert.match(losses, /Timber Trail qualification/);
    assert.equal(reloadRisk().losses.join(" "), losses);
    assert.ok(sim.cancelConfirm());
    assert.deepEqual(sim.snapshot(), before);
    assert.ok(sim.pauseAction(action));
    assert.equal(sim.confirmPending(oldToken), false);
    assert.ok(sim.confirmPending(sim.pendingConfirm!.token));
    assert.equal(sim.level.id, action === "hub" ? "keep" : "meadow");
    assert.equal(sim.reds, 0);
    assert.equal(sim.masteryQualified, false);
    assert.equal(sim.player.coins, 0);
    assert.deepEqual([...sim.durableFound], ["keep-lookout"]);
    assert.match(cue(), action === "hub" ? /WASD/ : /terraces/);
  }
});

for (const retry of [false, true]) {
  test(`zero through three crests: denied Ember unlock, reload ${retry ? "after" : "before"} retry`, (t) => {
    const { sim, input, play, enter, summit, denyWrites, access, storage, flush } = journey("smart");
    t.after(() => input.dispose());
    function checkGates(count: number) {
      assert.equal(sim.level.id, "keep");
      assert.equal(crestTally(hud().found, hud().durableFound).text, `${count}/16`);
      for (const [course, threshold, right, label] of [
        ["meadow", 0, 0, "Meadow Rise"], ["clouds", 3, 69, "Ring Isles"], ["ember", 6, 143, "Ember Stair"],
      ] as const) {
        const open = count >= threshold;
        const row = buildJournal(hud()).find((entry) => entry.courseId === course)!;
        assert.equal(row.locked, !open);
        play([25], [102, "KeyA", "KeyW"], [154, "KeyD", "KeyW"], [16]);
        if (right) play([right, "KeyD"], [17]);
        const copy = gateCopy(sim.context.campaign, sim.gateFor(course));
        assert.equal(copy.open, open);
        assert.equal(cue(), open ? "Enter " + label : "Need " + copy.need);
        assert.equal(hud().gateDetail, open ? copy.detail : label);
        play([1, "KeyG"], [20]);
        assert.equal(sim.level.id, open ? course : "keep");
        if (open) assert.equal(hud().gateDetail, null);
        sim.pause();
        sim.pauseAction(open ? "hub" : "restart");
        if (sim.pendingConfirm) assert.ok(sim.confirmPending(sim.pendingConfirm.token));
        input.cancelAll();
      }
    }
    checkGates(0);
    summit();
    sim.pause();
    sim.pauseAction("hub");
    checkGates(1);
    enter();
    play([102, "KeyD"], [334, "KeyA"], [24]);
    assert.equal(sim.crestId, "meadow-secret");
    assert.deepEqual(crestCard(hud()).opened, []);
    sim.returnFromCrest();
    checkGates(2);
    const prior = storage.get(V2_KEY);
    denyWrites(true);
    play([25], [126, "KeyD"], [19, "KeyD", "Space"], [18, "Space"], [4], [2, "KeyA"],
      [21, "KeyA", "Space"], [23, "Space"], [3], [20, "KeyA", "Space"], [37]);
    assert.deepEqual(crestCard(hud()), { countText: "3 of 16 crests", saved: false, opened: ["Ring Isles"] });
    const seal = (state: Sim) => projectRestoreSeals(courtyardCollection.ids, state.found, state.durableFound)
      .seals.find(({ id }) => id === "keep-lookout")?.state;
    assert.equal(seal(sim), "pending");
    assert.equal(active("keep-lookout").status, "pending");
    assert.equal(crestTally(hud().found, hud().durableFound).unsaved, "Not saved yet");
    sim.returnFromCrest();
    const token = sim.pendingConfirm!.token;
    assert.ok(sim.confirmPending(token, "retry-save"));
    flush(sim);
    assert.ok(sim.saveWarning);
    assert.equal(storage.get(V2_KEY), prior);
    assert.ok(sim.confirmPending(token));
    checkGates(3);
    assert.equal(storage.get(V2_KEY), prior);
    if (retry) {
      denyWrites(false);
      sim.retrySave();
      flush(sim);
      assert.equal(sim.saveWarning, null);
      assert.equal(active("keep-lookout").status, "saved");
      assert.equal(crestTally(hud().found, hud().durableFound).unsaved, null);
      assert.equal(seal(sim), "lit");
      assert.equal(sim.found.size, 3);
    }
    const restored = new Sim(access);
    const saved = retry ? 3 : 2;
    assert.equal(restored.found.size, saved);
    assert.equal(titleAction(hud()).detail, `${saved} of 16 crests saved`);
    assert.equal(active("keep-lookout").status, retry ? "saved" : "not-earned");
    assert.equal(seal(restored), retry ? "lit" : "inactive");
    assert.equal(buildJournal(hud()).find(({ courseId }) => courseId === "clouds")?.locked, !retry);
    assert.equal(restored.masteryQualified, false);
    assert.equal(restored.checkpointRank, 0);
    assert.equal(restored.reds, 0);
  });
}
