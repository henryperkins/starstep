import assert from "node:assert/strict";
import test from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { buildReviewContext } from "@/game/content/review-context";
import { validateCatalog } from "@/game/course-validation";
import { buildJournal } from "@/game/journal";
import { LEVELS } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import { useHud } from "@/game/store";
import { playSection } from "@/game/m3-route-runner";
import { RAW_RECORD_KEYS } from "@/game/save-v2";
import { chimneyApproach, emberApproach, emberRoutes, otherVaultExit, practiceClimb, revisitEmber, sectionRoute, sectionTicks } from "@/game/m3-routes";
import { playBranch, playFresh } from "@/game/tests/m3-play";

const ember = () => buildReviewContext("ember", "graybox");
const objectives = m3Campaign.objectives.filter(({ course }) => course === "ember");

test("a section tour refuses any pre-existing progress or settings before opening the save adapter", async () => {
  for (const existing of RAW_RECORD_KEYS) {
    let opened = false;
    const read = () => ({
      getItem: (key: string) => key === existing ? "{}" : null,
      setItem: () => assert.fail("must not write"),
      removeItem: () => assert.fail("must not remove"),
    });
    await assert.rejects(playSection(sectionRoute("ring"), "graybox", {
      storage: { read, exclusive: async () => assert.fail("must not acquire a write lock") },
      host: { listen: () => { opened = true; return () => {}; } }, log: () => {},
    }), /fresh origin/);
    assert.equal(opened, false, existing);
  }
});

test("section tours earn only the bound IDs in V2 and do not borrow a future finale", async () => {
  for (const stage of ["ring", "ember"] as const) {
    const route = sectionRoute(stage);
    const context = buildReviewContext(stage, "graybox");
    const result = await playFresh(route);
    assert.deepEqual(result.snapshot.found, context.campaign.objectives.map((o) => o.id).sort());
    assert.equal(result.snapshot.found.length, stage === "ring" ? 11 : 15);
    assert.deepEqual(result.portals, stage === "ring" ? ["clouds"] : ["clouds", "ember"]);
    assert.equal(result.snapshot.saveWarning, null);
  }
  for (const stage of ["crown", "integrated"] as const) {
    const full = sectionRoute(stage);
    assert.equal(full.target, "crown-finale");
    assert.equal(full.finish, "sunwing-v1");
    assert.equal(full.expected.found.length, 16);
    assert.ok(full.expected.found.includes("crown-finale"));
  }
});

test("four legal fresh trips enter Ember through its six-crest gate, return and reload", async () => {
  const awarded = new Set<string>();
  for (const route of emberRoutes) {
    const reds = new Set<string>();
    const supports = new Set<number>();
    const steps = new Set<number>();
    const result = await playFresh(route, (sim) => {
      if (sim.level.id !== "ember") return;
      if (!supports.size) {
        assert.equal(sim.found.size, 6);
        assert.ok(sim.found.has("clouds-far"));
      }
      assert.equal(sim.player.health, 8);
      supports.add(sim.player.support);
      for (const coin of sim.coins) if (coin.red && coin.got) reds.add(coin.id);
      steps.add(sim.attemptState("ember-mastery")!.next);
    }, "illustrated");
    assert.equal(result.awards.at(-1)?.id, route.target);
    awarded.add(result.awards.at(-1)!.id);
    assert.ok(supports.has(0) && supports.has(3));
    if (route.target === "ember-reds") assert.equal(reds.size, 8);
    if (route.target === "ember-vault") {
      assert.ok([4, 5, 6, 7, 9].every((i) => supports.has(i)));
      assert.deepEqual(result.portals, ["clouds", "ember"]);
    }
    if (route.target === "ember-mastery") assert.deepEqual([...steps], [0, 1, 2, 3, 4, 5, 6]);
  }
  assert.deepEqual(awarded, new Set(objectives.map((o) => o.id)));
});

test("Ember binds a real shaft, practice walls, pre-vault checkpoint and four journal objectives", (t) => {
  const context = ember();
  assert.deepEqual(validateCatalog(context).findings, []);
  const level = context.levels.ember!;
  assert.notEqual(level, LEVELS.ember);
  assert.equal(level.arrivalLesson, "wall-kick");
  assert.equal(new Set(level.wallPracticeSupports).size, 2);
  assert.deepEqual(level.checkpoints.map((point) => point.rank), [1, 2]);
  assert.ok(level.lava);
  assert.equal(level.returnPortal?.requiredCrest, "ember-vault");
  assert.equal(level.returnPortal?.destination, "keep");
  assert.deepEqual(level.stars.map(({ id, name }) => ({ id, name })), objectives.map(({ id, name }) => ({ id, name })));
  const { input, tick } = courseFixture("ember", undefined, context);
  t.after(() => input.dispose());
  tick([], 25);
  const [journal] = buildJournal(useHud.getState());
  assert.equal(journal.courseId, "ember");
  assert.deepEqual(journal.rows.map((row) => row.id), objectives.map((o) => o.id));
  const rule = context.attempts.ember![0];
  assert.equal(rule.crestId, "ember-mastery");
  assert.deepEqual(rule.steps[0], { kind: "launch", support: 15, action: "long" });
  assert.deepEqual(rule.steps.filter((e) => e.kind === "kick").map((e) => e.support), [17, 18]);
});

test("the first lava contact costs one hit and returns Pip to a safe, stationary entrance", (t) => {
  const { sim, input, tick } = courseFixture("ember", undefined, ember());
  t.after(() => input.dispose());
  tick([], 25);
  tick(["KeyW"], 122);
  tick([], 55);
  assert.equal(sim.player.health, 6);
  assert.equal(sim.checkpointRank, 0);
  assert.equal(sim.player.support, 0);
  assert.equal(sim.player.pos.z, sim.level.spawn.z);
  assert.equal(sim.player.vel.z, 0);
  assert.equal(sim.player.grounded, true);
  tick([], 150);
  assert.equal(sim.player.health, 6);
});

const W = "KeyW", A = "KeyA", D = "KeyD", S = "KeyS", J = "Space", L = "ShiftLeft";
const toHearth = sectionTicks([1, W, L, J], [70, W], [25]);
const approach = [...emberApproach, ...chimneyApproach];
const trip = (id: string) => {
  const inputs = emberRoutes.find((r) => r.target === id)!.tickInputs;
  return inputs.slice(0, inputs.map((frame) => frame.command).lastIndexOf("return"));
};

test("practice is safe and two alternating kicks can exit either side of the Vault shaft", async () => {
  const practice = playBranch("ember", [...emberApproach, ...sectionTicks([57, W], [20]), ...practiceClimb]).sim;
  assert.equal(practice.player.support, 1);
  assert.equal(practice.player.health, 8);
  assert.equal(practice.checkpointRank, 0);
  assert.match(useHud.getState().practiceCue!, /Wall-kick practice complete/);
  for (const [route, ledge] of [[emberRoutes[0], 7], [otherVaultExit, 8]] as const) {
    const walls: number[] = [];
    let climbed = false;
    const result = await playFresh(route, (sim) => {
      if (sim.level.id !== "ember") return;
      if (sim.player.support === ledge) climbed = true;
      const wall = sim.snapshot().wall;
      if (sim.player.wallT > 0 && wall >= 0 && wall !== walls.at(-1)) walls.push(wall);
      if (sim.player.support === 9) assert.equal(sim.checkpointRank, 2);
    });
    assert.ok(climbed);
    assert.deepEqual(walls.slice(0, 2), ledge === 7 ? [7, 8] : [8, 7]);
    assert.deepEqual(result.portals, ["clouds", "ember"]);
  }
});

test("an ordinary jump, an extra landing or the opposite kick order fails even on a successful climb", () => {
  const reversed = practiceClimb.map((tick) => ({
    keys: tick.keys.map((key) => key === A ? D : key === D ? A : key),
  }));
  for (const [variant, support] of [
    [[...sectionTicks([45, W, J], [52, W], [25]), ...practiceClimb], 17],
    [[...toHearth, ...sectionTicks([12, J], [61]), ...practiceClimb], 17],
    [[...toHearth, ...reversed], 18],
  ] as const) {
    const { sim } = playBranch("ember", [...approach, ...variant]);
    assert.equal(sim.mode, "play");
    assert.equal(sim.player.support, support);
    assert.equal(sim.found.has("ember-mastery"), false);
    assert.deepEqual(sim.attemptState("ember-mastery"), { next: 0, qualified: false });
    assert.match(useHud.getState().tip ?? "", /long jump.*left.*right/i);
  }
});

test("lava keeps seven reds at checkpoint one and clears a partial mastery chain at two", () => {
  const red = trip("ember-reds");
  const lastJump = red.map((t) => t.keys.includes(L)).lastIndexOf(true);
  const { sim: west } = playBranch("ember", [...red.slice(0, lastJump), ...sectionTicks([14, D], [120])]);
  assert.equal(west.player.support, 3);
  assert.equal(west.player.health, 6);
  assert.equal(west.reds, 7);
  assert.match(useHud.getState().tip!, /7\/8 red coins kept.*checkpoint 1/);
  const { sim: east } = playBranch("ember", [...approach, ...sectionTicks([1, W, L, J], [28, W], [80, S], [100])]);
  assert.equal(east.player.support, 5);
  assert.equal(east.checkpointRank, 2);
  assert.equal(east.player.health, 6);
  assert.deepEqual(east.attemptState("ember-mastery"), { next: 0, qualified: false });
  assert.equal(east.found.has("ember-mastery"), false);
});

test("both optional branches return to the main stairs on foot without damage", () => {
  const west = playBranch("ember", [...trip("ember-secret"), ...sectionTicks(
    "continue", [20], [16, D], [18], [22, S], [43, S, J], [30, S], [20],
    [19, D], [45, D, J], [23, D], [44, D, J], [18, D], [20],
  )]).sim;
  assert.equal(west.player.support, 3);
  assert.equal(west.player.health, 8);
  assert.ok(west.found.has("ember-secret"));
  const east = playBranch("ember", [...trip("ember-mastery"), ...sectionTicks(
    "continue", [18], [30, D], [60], [43, S], [1, S, L, J], [52, S], [25], [37, A], [46, A, J], [52, A], [20],
  )]).sim;
  assert.equal(east.player.support, 5);
  assert.equal(east.player.health, 8);
  assert.ok(east.found.has("ember-mastery"));
});

test("a fresh climb on a revisit cannot award the Chimneys twice", () => {
  const first = emberRoutes.find((route) => route.target === "ember-mastery")!;
  const { sim, saves } = playBranch("ember", [
    ...first.tickInputs, ...revisitEmber, ...chimneyApproach, ...toHearth, ...practiceClimb,
  ]);
  assert.equal(sim.player.support, 17);
  assert.equal(sim.mode, "play");
  assert.equal(saves.filter((s) => s.earned?.includes("ember-mastery")).length, 1);
});
