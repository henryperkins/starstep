import assert from "node:assert/strict";
import { test } from "node:test";
import "./game-test-register.mjs";
import { approach, climb, lookout, afterFall, summit, sevenReds, lastRed, altar, checkRecovery, retryRun } from "./m2-journey.mjs";

const { courseFixture } = await import("../src/game/m2-test-fixture.ts");
const { projectRestoreSeals } = await import("../src/game/course-rules.ts");
const { M2_CREST_MANIFEST } = await import("../src/game/catalog.ts");
const { LEVELS } = await import("../src/game/levels.ts");
const { buildJournal } = await import("../src/game/journal.ts");
const { Sim } = await import("../src/game/sim.ts");
const { useHud } = await import("../src/game/store.ts");
const { contextCue } = await import("../src/game/hud-model.ts");

test("Retry returns keyboard control even when Smart Follow faces west", () => {
  const start = { course: "keep", mode: "play", grounded: true, x: -9.61, z: 14.375, action: "idle" };
  const west = { ...start, x: -10.02, z: 14.343, action: "run" };
  assert.equal(retryRun(start, west), true);
  assert.equal(retryRun(start, { ...start, action: "run", z: 13.9 }), true);
  for (const state of [start, { ...west, x: start.x }, { ...west, action: "idle" },
    { ...west, grounded: false }, { ...west, mode: "pause" }, { ...west, course: "meadow" }]) {
    assert.equal(retryRun(start, state), false);
  }
});

function player(t, camera) {
  const f = courseFixture("keep");
  const { input, sim } = f;
  t.after(() => input.dispose());
  sim.setCameraMode(camera);
  const frames = [];
  function play(runs) {
    for (const [n, ...keys] of runs) {
      for (let i = 0; i < n; i++) {
        const before = sim.mode, course = sim.level.id;
        input.applyReplayKeys(keys);
        input.beginFrame();
        sim.step(1 / 60, true, input);
        if (sim.mode !== before || sim.level.id !== course) input.cancelAll();
        input.clearEdges();
        frames.push(sim.snapshot());
      }
    }
  }
  return { ...f, frames, play };
}

function checkSummit(sim, status) {
  const journal = buildJournal(useHud.getState());
  const seals = projectRestoreSeals(M2_CREST_MANIFEST, sim.found, sim.durableFound).seals;
  assert.equal(journal.flatMap(c => c.rows).find(r => r.id === "meadow-summit").status, status);
  assert.equal(seals.find(s => s.id === "meadow-summit").state,
    { saved: "lit", pending: "pending", "not-earned": "inactive" }[status]);
  assert.deepEqual(journal.filter(c => c.locked).map(c => c.courseId),
    sim.found.size ? ["ember"] : ["clouds", "ember"]);
}

for (const camera of ["smart", "free"]) {
  for (const branch of ["return", "continue", "denied", "lookout-first"]) {
    test(camera + " fresh west path, C2 recovery, summit and reload / " + branch, t => {
      const { play, frames, sim, access, denyWrites } = player(t, camera);
      if (branch === "lookout-first") {
        play(lookout(camera));
        assert.equal(sim.crestId, "keep-lookout");
        sim.returnFromCrest();
      }
      play(approach(camera));
      assert.ok(frames.some(s => s.course === "keep" && s.x < -2 && s.z > 8.3 && s.z < 11.7));
      assert.equal(sim.level.id, "meadow");
      assert.equal(sim.found.size, Number(branch === "lookout-first"));
      assert.match(contextCue(useHud.getState()).text, /terraces/);
      play(climb);
      assert.deepEqual([...new Set(frames.map(s => s.checkpointRank))], [0, 1, 2]);
      const start = frames.length - 1;
      play([[98, "KeyA"], [90]]);
      checkRecovery(frames.slice(start), 0);
      denyWrites(branch === "denied");
      play(afterFall);
      assert.equal(sim.crestId, "meadow-summit");
      checkSummit(sim, branch === "denied" ? "pending" : "saved");
      if (branch === "continue") {
        assert.ok(sim.continueFromCrest());
        play([[35]]);
        assert.match(contextCue(useHud.getState()).text, /ring/);
        sim.pause();
        sim.pauseAction("hub");
      } else {
        sim.returnFromCrest();
        if (branch === "denied") assert.ok(sim.confirmPending(sim.pendingConfirm.token));
      }
      assert.equal(sim.level.id, "keep");
      checkSummit(sim, branch === "denied" ? "pending" : "saved");
      const restored = new Sim(access);
      restored.start();
      assert.deepEqual([...restored.found], [...sim.durableFound]);
      checkSummit(restored, branch === "denied" ? "not-earned" : "saved");
    });
  }
  test(camera + " recovery must follow an actual fall and preserve the run", t => {
    const { sim, frames, play } = player(t, camera);
    play(approach(camera));
    play(summit);
    assert.ok(sim.continueFromCrest());
    play(sevenReds);
    const before = frames.length - 1;
    play([[117, "KeyA", "KeyW"], [90]]);
    const trace = frames.slice(before);
    const result = checkRecovery(trace, 7);
    const c2 = LEVELS.meadow.checkpoints.find(c => c.id === "meadow-c2");
    assert.equal(result.landed.support, c2.supportIndex);
    assert.deepEqual(trace[0].checkpoint, { x: c2.x, y: c2.y, z: c2.z, yaw: c2.yaw });
    assert.throws(() => checkRecovery(trace.map(s => ({ ...s, health: 8 })), 7), /damage/);
    assert.throws(() => checkRecovery(trace.slice(0, result.damageIndex + 1), 7), /grounded/);
    assert.throws(() => checkRecovery([...trace.slice(0, result.damageIndex), result.landed], 7));
    assert.throws(() => checkRecovery(trace.map((s, i) => ({ ...s, ms: i === result.landingIndex ? 13000 : i })), 7));
    for (const patch of [{ x: 2 }, { support: 0 }, { reds: 0 }, { found: [] }, { checkpointRank: 1 }]) {
      assert.throws(() => checkRecovery(trace.map(s => s.health === 6 ? { ...s, ...patch } : s), 7));
    }
    play(lastRed);
    assert.equal(sim.reds, 8);
    assert.equal(sim.found.size, 1);
    play(altar);
    assert.equal(sim.crestId, "meadow-reds");
    assert.deepEqual(sim.snapshot().durableFound, ["meadow-reds", "meadow-summit"]);
  });
}
