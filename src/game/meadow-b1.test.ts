import { V2_KEY } from "@/game/save-v2";
import assert from "node:assert/strict";
import { test } from "node:test";
import { courtyardCollection } from "@/game/restoration";
import { CHECKPOINT_FEET_TOLERANCE, projectRestoreSeals, spawnIsClear } from "@/game/course-rules";
import { setTouchMove } from "@/game/input";
import { ALL_STARS } from "@/game/levels";
import { courseFixture } from "@/game/test-fixture";
import { TUNE, type Sim } from "@/game/sim";

type Fixture = ReturnType<typeof courseFixture>;
const portal = { x: 3.5, y: 3.4 + TUNE.halfY, z: -17 };

function pose(sim: Sim, x: number, y: number, z: number) {
  Object.assign(sim.player.pos, { x, y, z });
  Object.assign(sim.player.vel, { x: 0, y: 0, z: 0 });
  Object.assign(sim.player, { grounded: false, support: -1, coyote: 0, action: "idle" });
}

function physicalTick({ input, sim }: Fixture, keys: string[]) {
  const before = sim.mode, course = sim.level.id, pending = sim.pendingConfirm;
  input.applyReplayKeys(keys);
  input.beginFrame();
  sim.step(1 / 60, true, input);
  if (sim.mode !== before || sim.level.id !== course || sim.pendingConfirm !== pending) input.cancelAll();
  input.clearEdges();
}

test("MR-05: grounded C1 and C2 activate once, and subsequent contact with C1 never downgrades", (t) => {
  const f = courseFixture("meadow");
  t.after(() => f.input.dispose());
  const { sim, tick } = f;
  tick([], 25);
  tick(["KeyW"], 100);
  assert.equal(sim.checkpointRank, 1);
  assert.equal(sim.checkpoint.id, "meadow-c1");
  assert.equal(sim.practiceCue, "Checkpoint reached");
  assert.ok(Math.abs(sim.player.pos.y - TUNE.halfY - sim.colliders[0].maxY) <= CHECKPOINT_FEET_TOLERANCE);
  tick([], 190);
  assert.equal(sim.practiceCue, null);
  pose(sim, 0, 2.15 + TUNE.halfY + 0.15, -9);
  sim.player.vel.y = 2;
  tick();
  assert.equal(sim.player.grounded, false);
  assert.equal(sim.checkpointRank, 1);
  tick([], 40);
  assert.equal(sim.player.support, 2);
  assert.ok(Math.abs(sim.player.pos.y - TUNE.halfY - sim.colliders[2].maxY) <= CHECKPOINT_FEET_TOLERANCE);
  assert.equal(sim.checkpointRank, 2);
  assert.equal(sim.practiceCue, "Checkpoint reached");
  pose(sim, 0, 0.95, 6.8);
  tick([], 190);
  assert.equal(sim.checkpointRank, 2);
  assert.equal(sim.checkpoint.id, "meadow-c2");
  assert.equal(sim.practiceCue, null);
  assert.equal(f.storage.has(V2_KEY), false);

  const blocker = sim.enemies[0];
  Object.assign(blocker, { x: 0, y: 3.1, z: -9 });
  sim.player.pos.y = sim.level.killY - 1;
  tick();
  assert.equal(sim.checkpointRank, 2);
  assert.deepEqual(sim.player.pos, { x: 0, y: 0.95, z: 6.8 });
});

test("MR-05: S, C1 and C2 stay clear over the full period of every Meadow patrol", (t) => {
  const f = courseFixture("meadow");
  t.after(() => f.input.dispose());
  const { sim, tick } = f;
  const spawns = [sim.level.spawn, ...sim.level.checkpoints];
  const ticks = Math.ceil((2 * Math.PI / Math.min(...sim.enemies.map((e) => e.speed))) * 60);
  for (let n = 0; n <= ticks; n++) {
    for (const spawn of spawns) {
      assert.ok(spawnIsClear(spawn, TUNE.halfX, TUNE.halfY, sim.colliders, sim.enemies), `${spawn.z} / ${n}`);
    }
    tick();
  }
});

test("MR-06: fall and fatal recovery preserve the run; restart resets only run state", (t) => {
  const f = courseFixture("meadow");
  t.after(() => f.input.dispose());
  const { sim, tick } = f;
  tick([], 25);
  tick(["KeyW"], 100);
  assert.equal(sim.checkpointRank, 1);
  assert.ok(sim.player.coins > 0);
  pose(sim, -8, 2.15, 14);
  tick();
  assert.equal(sim.reds, 1);
  const enemy = sim.enemies[0];
  pose(sim, enemy.x, enemy.y + 0.64, enemy.z);
  sim.player.action = "pound";
  tick();
  assert.equal(enemy.alive, false);
  pose(sim, 11.2, 1.9, -19);
  tick();
  assert.ok(sim.found.has("meadow-secret"));
  assert.equal(sim.continueFromCrest(), true);
  const coins = sim.player.coins;
  for (const health of [8, 2]) {
    sim.player.health = health;
    sim.player.invuln = 0;
    pose(sim, 0, sim.level.killY - 1, 8);
    tick();
    assert.equal(sim.player.health, health === 2 ? 8 : 6);
    assert.equal(sim.player.coins, coins);
    assert.equal(sim.reds, 1);
    assert.equal(enemy.alive, false);
    assert.equal(sim.checkpointRank, 1);
    assert.deepEqual(sim.player.pos, { x: 0, y: 0.95, z: 6.8 });
    assert.ok(sim.durableFound.has("meadow-secret"));
  }
  sim.restart();
  assert.equal(sim.player.coins, 0);
  assert.equal(sim.reds, 0);
  assert.equal(sim.enemies[0].alive, true);
  assert.equal(sim.checkpointRank, 0);
  assert.ok(sim.found.has("meadow-secret"));
});

test("MR-03: deck, ground and normal-jump shortcuts and interrupted flights cannot earn Timber Trail", (t) => {
  for (const variant of ["deck", "ground", "normal", "dive", "pound", "damage"]) {
    const f = courseFixture("meadow", { x: 15.3, y: 2.83, z: 11 });
    t.after(() => f.input.dispose());
    const { sim, tick } = f;
    if (variant === "deck" || variant === "ground") {
      pose(sim, 15.3, variant === "deck" ? 5.5 : TUNE.halfY, 6.4);
    } else {
      tick();
      tick(["KeyW"], 14);
      tick(variant === "normal" ? ["KeyW", "Space"] : ["KeyW", "ShiftLeft", "Space"]);
      tick(["KeyW", "Space"], 4);
      if (variant === "dive" || variant === "pound") {
        tick(["KeyW", "Space", variant === "dive" ? "KeyF" : "ShiftLeft"]);
        assert.equal(sim.player.action, variant);
      }
      if (variant === "damage") {
        Object.assign(sim.enemies[0], sim.player.pos);
        tick(["KeyW", "Space"]);
        assert.equal(sim.player.health, 6);
      }
    }
    tick([], 60);
    assert.equal(sim.masteryQualified, false, variant);
    assert.equal(sim.found.has("meadow-mastery"), false, variant);
  }
});

test("MR-04: a coyote launch counts; qualification survives recovery but cannot be used airborne or after restart", (t) => {
  const f = courseFixture("meadow", { x: 16.48, y: 2.83, z: 11 });
  t.after(() => f.input.dispose());
  const { sim, tick } = f;
  tick();
  setTouchMove(0, 0.9);
  try {
    tick([], 14);
    for (let n = 0; n < 14 && sim.player.grounded; n++) tick(["ShiftLeft"]);
    assert.equal(sim.player.grounded, false);
    assert.equal(sim.player.support, -1);
    assert.equal(sim.coyoteSupport, 19);
    tick(["ShiftLeft", "Space"]);
    assert.equal(sim.player.action, "long");
    for (let n = 0; n < 30 && !sim.player.grounded; n++) tick(["Space"]);
  } finally {
    setTouchMove(0, 0);
  }
  assert.equal(sim.player.support, 20);
  assert.equal(sim.masteryQualified, true);
  assert.equal(sim.found.has("meadow-mastery"), false);

  pose(sim, 15.3, 3.55, 6.4);
  tick();
  assert.equal(sim.player.grounded, false);
  assert.equal(sim.found.has("meadow-mastery"), false);
  pose(sim, 15.3, sim.level.killY - 1, 6.4);
  tick();
  assert.equal(sim.masteryQualified, true);
  sim.pause();
  assert.equal(sim.pauseAction("restart"), true);
  assert.equal(sim.pendingConfirm?.kind, "restart");
  const token = sim.pendingConfirm!.token;
  assert.equal(sim.confirmPending(token), true);
  assert.equal(sim.masteryQualified, false);
  assert.equal(sim.confirmPending(token), false);

  pose(sim, 15.3, 2.83, 6.4);
  tick();
  assert.equal(sim.found.has("meadow-mastery"), false);
  pose(sim, 15.3, 2.83, 11);
  tick();
  tick(["KeyW"], 14);
  tick(["KeyW", "ShiftLeft", "Space"]);
  tick(["KeyW", "Space"], 22);
  assert.equal(sim.found.has("meadow-mastery"), true);
});

test("MR-07: same-tick crest wins over the portal and a held interact cannot trigger a transition", (t) => {
  const f = courseFixture("meadow", portal);
  t.after(() => f.input.dispose());
  const { sim, input } = f;
  physicalTick(f, ["KeyG"]);
  assert.equal(sim.level.id, "meadow", "portal must be dormant without summit");
  physicalTick(f, []);
  sim.found.add("meadow-summit");
  const crest = sim.stars.find(({ id }) => id === "meadow-secret");
  assert.ok(crest);
  Object.assign(crest, portal);
  physicalTick(f, ["KeyG"]);
  assert.equal(sim.mode, "crest");
  assert.equal(sim.level.id, "meadow");
  assert.ok(!sim.durableFound.has("meadow-secret"));
  f.flush(sim);
  assert.ok(sim.durableFound.has("meadow-secret"));
  const time = sim.time;
  for (let n = 0; n < 180; n++) physicalTick(f, ["KeyG"]);
  assert.equal(sim.time, time);
  assert.equal(sim.mode, "crest");
  assert.equal(sim.continueFromCrest(), true);
  input.cancelAll();
  physicalTick(f, ["KeyG"]);
  assert.equal(sim.level.id, "meadow", "a release must precede another interaction");
  physicalTick(f, []);
  physicalTick(f, ["KeyG"]);
  assert.equal(sim.level.id, "keep");
  assert.deepEqual(sim.player.pos, { x: 0, y: 2.1, z: 16 });
  assert.equal(sim.camYaw, 0);
});

test("MR-07: portal rejects airborne and out-of-radius contacts; only run progress prompts on exit", (t) => {
  for (const action of ["portal", "hub", "restart"] as const) {
    for (const reds of [0, 3]) {
      const f = courseFixture("meadow", portal);
      t.after(() => f.input.dispose());
      const { sim, tick } = f;
      sim.found.add("meadow-summit");
      sim.player.coins = 7;
      sim.enemies[0].alive = false;
      sim.checkpointRank = 1;
      sim.reds = reds;
      if (action === "portal") {
        pose(sim, portal.x, portal.y + 0.36, portal.z);
        sim.player.vel.y = 1;
        tick(["KeyG"]);
        assert.equal(sim.level.id, "meadow");
        pose(sim, 5.38, portal.y, portal.z);
        tick();
        tick(["KeyG"]);
        assert.equal(sim.level.id, "meadow");
        pose(sim, portal.x, portal.y, portal.z);
        tick();
        tick(["KeyG"]);
      } else {
        sim.pause();
        assert.equal(sim.pauseAction(action), true);
      }
      if (reds) {
        const pending = sim.pendingConfirm;
        assert.ok(pending?.hasRunProgress);
        assert.equal(sim.cancelConfirm(), true);
        assert.equal(sim.reds, reds);
        assert.equal(sim.confirmPending(pending.token), false);
        assert.equal(sim.requestConfirm(action === "restart" ? "restart" : "return-hub"), true);
        const next = sim.pendingConfirm;
        assert.ok(next);
        assert.notEqual(next.token, pending.token);
        assert.equal(sim.confirmPending(next.token), true);
        assert.equal(sim.confirmPending(next.token), false);
      }
      assert.equal(sim.pendingConfirm, null);
      assert.equal(sim.level.id, action === "restart" ? "meadow" : "keep");
      assert.equal(sim.reds, 0);
      assert.ok(sim.found.has("meadow-summit"));
    }
  }
});

test("MR-07: Stay and failed Retry preserve the course; Return with warning keeps only session progress", (t) => {
  const f = courseFixture("meadow", { x: 0, y: 5.1, z: -17.2 });
  t.after(() => f.input.dispose());
  const { sim, tick } = f;
  f.denyWrites(true);
  tick();
  assert.equal(sim.mode, "crest");
  assert.ok(sim.saveWarning);
  assert.equal(sim.returnFromCrest(), true);
  assert.equal(sim.pendingConfirm?.kind, "save-warning-return");
  assert.equal(sim.cancelConfirm(), true);
  assert.equal(sim.level.id, "meadow");
  assert.equal(sim.mode, "crest");
  assert.equal(sim.returnFromCrest(), true);
  const confirm = sim.pendingConfirm;
  assert.ok(confirm);
  assert.ok(sim.confirmPending(confirm.token, "retry-save"));
  f.flush(sim);
  assert.equal(sim.pendingConfirm?.token, confirm.token);
  assert.equal(sim.confirmPending(confirm.token), true);
  assert.equal(sim.confirmPending(confirm.token), false);
  assert.deepEqual(sim.player.pos, { x: 0, y: 2.1, z: 16 });
  assert.equal(sim.level.id, "keep");
  assert.ok(sim.found.has("meadow-summit"));
  assert.equal(sim.durableFound.has("meadow-summit"), false);
  assert.ok(sim.saveWarning);
  assert.equal(f.storage.has(V2_KEY), false);
  const facade = projectRestoreSeals(courtyardCollection.ids, sim.found, sim.durableFound);
  assert.equal(facade.seals.find(({ id }) => id === "meadow-summit")?.state, "pending");
  assert.equal(facade.beacon, "pending");
});

test("every catalog crest is present once in the current levels", () => {
  assert.equal(ALL_STARS.length, 16);
  assert.deepEqual(new Set(ALL_STARS.map(({ id }) => id)), new Set<string>(courtyardCollection.ids));
});

test("retrying a successful crest save cannot reuse the old return token to discard run progress", (t) => {
  const f = courseFixture("meadow", { x: 0, y: 5.1, z: -17.2 });
  t.after(() => f.input.dispose());
  const { sim, tick } = f;
  sim.reds = 3;
  f.denyWrites(true);
  tick();
  assert.equal(sim.returnFromCrest(), true);
  const warning = sim.pendingConfirm;
  assert.ok(warning?.hasUnsavedProgress && warning.hasRunProgress);
  f.denyWrites(false);
  assert.ok(sim.confirmPending(warning.token, "retry-save"));
  f.flush(sim);
  assert.equal(sim.saveWarning, null);
  assert.ok(sim.durableFound.has("meadow-summit"));
  assert.equal(sim.confirmPending(warning.token), false);
  assert.equal(sim.level.id, "meadow");
  assert.equal(sim.reds, 3);
  const remaining = sim.pendingConfirm;
  assert.ok(remaining?.hasRunProgress && !remaining.hasUnsavedProgress);
  assert.equal(sim.confirmPending(remaining.token), true);
  assert.equal(sim.level.id, "keep");
});
