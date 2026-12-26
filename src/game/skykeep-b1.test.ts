import { V2_KEY } from "@/game/save-v2";
import assert from "node:assert/strict";
import { test } from "node:test";
import { courtyardCollection } from "@/game/restoration";
import { projectRestoreSeals } from "@/game/course-rules";
import { courseFixture } from "@/game/test-fixture";
import { Sim, TUNE } from "@/game/sim";

test("every courtyard gate enforces its count and route requirements on contact", t => {
  const ids = ["meadow-summit", "clouds-far", "ember-vault", "keep-roof", "keep-lookout", "keep-courtyard",
    "meadow-secret", "meadow-mastery", "meadow-reds", "clouds-reds", "clouds-secret", "clouds-mastery"];
  for (const [x, z, need, course] of [[-8, -9.2, 0, "meadow"], [0, -9.2, 3, "clouds"],
    [8, -9.2, 6, "ember"], [16.2, -4.2, 12, "crown"]] as const) {
    for (const count of need > 0 ? [need - 1, need] : [0]) {
      const f = courseFixture("keep", { x, y: TUNE.halfY, z });
      t.after(() => f.input.dispose());
      f.sim.found = new Set(ids.slice(0, count));
      f.tick();
      f.tick(["KeyG"]);
      assert.equal(f.sim.level.id, count >= need ? course : "keep");
    }
  }
});

test("SK-R05: grounded and coyote long jumps reward practice, but walking, jumping and overrides do not", (t) => {
  for (const variation of ["grounded", "coyote", "walk", "normal", "dive", "pound"]) {
    const f = courseFixture("keep", { x: 19.5, y: 1.33, z: 17 });
    t.after(() => f.input.dispose());
    const { sim, tick } = f;
    tick();
    tick(["KeyW"], 14);
    if (variation === "coyote") {
      for (let i = 0; i < 12 && sim.player.grounded; i++) tick(["KeyW", "ShiftLeft"]);
      assert.equal(sim.player.support, -1);
      assert.equal(sim.coyoteSupport, 11);
      assert.ok(sim.player.coyote > 0 && sim.player.coyote <= TUNE.coyote);
    }
    if (variation === "walk") tick(["KeyW"], 30);
    else if (variation === "normal") {
      tick(["KeyW", "Space"]);
      assert.equal(sim.player.action, "jump");
    } else {
      tick(["KeyW", "ShiftLeft", "Space"]);
      assert.equal(sim.player.action, "long", variation);
      tick(["KeyW", "Space"], 4);
      if (variation === "dive" || variation === "pound") {
        tick(["KeyW", "Space", variation === "dive" ? "KeyF" : "ShiftLeft"]);
        assert.equal(sim.player.action, variation);
      }
    }
    tick([], 65);
    const success = variation === "grounded" || variation === "coyote";
    assert.equal(sim.practiceCue, success ? "Long-jump practice complete" : null, variation);
    assert.equal(f.storage.has(V2_KEY), false);
    if (success) {
      assert.equal(new Sim(f.access).practiceCue, null);
      tick([], 180);
      assert.equal(sim.practiceCue, null);
    }
  }
});

test("SK-R06: pushing jump immediately after kicking off the same wall cannot complete practice", (t) => {
  const f = courseFixture("keep", { x: 18.741, y: 1.36, z: 1.5 });
  t.after(() => f.input.dispose());
  f.tick(["KeyA"], 4);
  f.tick(["KeyD", "Space"]);
  assert.equal(f.sim.player.action, "wall");
  assert.equal(f.sim.snapshot().wall, 13);
  f.tick([]);
  f.tick(["KeyA", "Space"]);
  assert.equal(f.sim.snapshot().wall, 13);
  assert.ok(f.sim.player.vel.x > 0, "same wall retriggered the kick");
  assert.equal(f.sim.practiceCue, null);
  assert.equal(f.storage.has(V2_KEY), false);
});

test("SK-06: facade seal remains pending through denial, lights only after read-back and reload", (t) => {
  const f = courseFixture("keep", { x: -9.5, y: 1.5, z: 14.5 });
  t.after(() => f.input.dispose());
  const seal = (sim: Sim) =>
    projectRestoreSeals(courtyardCollection.ids, sim.found, sim.durableFound).seals.find(({ id }) => id === "keep-courtyard")?.state;
  assert.equal(seal(f.sim), "inactive");
  f.denyWrites(true);
  f.tick();
  assert.equal(seal(f.sim), "pending");
  assert.ok(f.sim.saveWarning);
  assert.equal(f.storage.has(V2_KEY), false);
  f.denyWrites(false);
  f.sim.retrySave();
  f.flush(f.sim);
  assert.equal(f.sim.saveWarning, null);
  assert.equal(seal(f.sim), "lit");
  assert.equal(seal(new Sim(f.access)), "lit");
});
