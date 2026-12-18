import assert from "node:assert/strict";
import test from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { buildReviewContext, m3AreaBindings } from "@/game/content/review-context";
import { validateCatalog } from "@/game/course-validation";
import { LEVELS } from "@/game/levels";
import { Input } from "@/game/input";
import { courseFixture, memoryCampaign, v2Record } from "@/game/m2-test-fixture";
import { useHud } from "@/game/store";
import { buildJournal } from "@/game/journal";
import { Sim } from "@/game/sim";
import { runLossSummary } from "@/game/hud-model";
import { revisitRing, ringApproach, ringChain, ringRetry, ringRoutes, sectionTicks } from "@/game/m3-routes";
import { playBranch, playFresh } from "@/game/tests/m3-play";

const ring = () => buildReviewContext("ring", "graybox");
const objectives = m3Campaign.objectives.filter(({ course }) => course === "clouds");

test("four independent trips from the title earn the four Ring crests, save, return and reload", async () => {
  const awarded = new Set<string>();
  for (const route of ringRoutes) {
    const reds = new Set<string>();
    const supports = new Set<number>();
    const result = await playFresh(route, (sim) => {
      if (sim.level.id !== "clouds") return;
      assert.equal(sim.player.health, 8);
      supports.add(sim.player.support);
      for (const coin of sim.coins) if (coin.red && coin.got) reds.add(coin.id);
    });
    assert.equal(result.awards.at(-1)?.id, route.target);
    awarded.add(result.awards.at(-1)!.id);
    assert.ok(supports.has(1) && supports.has(2) && supports.has(3));
    if (route.target === "clouds-reds") assert.equal(reds.size, 8);
    if (route.target === "clouds-far") {
      assert.ok(supports.has(4) && supports.has(5));
      assert.deepEqual(result.portals, ["clouds"]);
    }
  }
  assert.deepEqual(awarded, new Set(objectives.map((o) => o.id)));
});

test("the illustrated review matches the graybox through the shuttle miss, crest and return", async () => {
  const run = async (treatment: "graybox" | "illustrated") => {
    const ringTrace: ReturnType<Sim["replayState"]>[] = [];
    const result = await playFresh(ringRetry, sim => {
      if (sim.level.id === "clouds") ringTrace.push(sim.replayState());
    }, treatment);
    return { ringTrace, awards: result.awards, portals: result.portals, content: result.content };
  };
  assert.deepEqual(await run("illustrated"), await run("graybox"));
});

test("Ring journal, gate prompt and tally agree on partial saves, prerequisites and inherited access", () => {
  const ctx = ring();
  const hubs = ["keep-roof", "keep-courtyard", "keep-lookout"];
  for (const legacy of [false, true]) {
    const save = legacy ? v2Record(["ember-vault"], { legacyAccess: ["clouds"], migration: { confirmedV1Ids: ["ember-vault"], watchV1: true } })
      : v2Record(hubs);
    const sim = new Sim(memoryCampaign(save), "smart", ctx);
    sim.start();
    const input = new Input();
    try {
      Object.assign(sim.player.pos, { x: 0, z: -9.2, y: 0.6 });
      sim.step(1 / 60, true, input);
      const hud = useHud.getState();
      const journal = buildJournal(hud);
      assert.deepEqual(journal.map((c) => c.courseId), ctx.boundOrder);
      assert.equal(hud.stars, legacy ? 0 : 3);
      assert.equal(hud.promptLocked, !legacy);
      assert.match(hud.prompt!, legacy ? /Enter Ring Isles/ : /Top of the Rise/);
      assert.equal(journal[2].locked, !legacy);
      assert.deepEqual(journal[2].rows.map((r) => r.id), objectives.map((o) => o.id));
    } finally {
      input.dispose();
    }
  }
});

test("a real double crossing reveals the crest before contact and warns before losing qualification", (t) => {
  const { sim, input, tick } = courseFixture("clouds", { x: 12.6, y: 1.15, z: -33.7 }, ring());
  t.after(() => input.dispose());
  tick([], 25);
  tick(["KeyW"], 29);
  tick(["KeyW", "ShiftLeft", "Space"]);
  tick(["KeyW"], 64);
  tick(["KeyW", "ShiftLeft", "Space"]);
  tick(["KeyW"], 39);
  tick([], 30);
  assert.equal(sim.attemptState("clouds-mastery")?.qualified, true);
  assert.equal(sim.found.has("clouds-mastery"), false);
  assert.equal(sim.masteryQualified, true);
  assert.equal(useHud.getState().masteryQualified, true);
  assert.match(runLossSummary(useHud.getState()).losses.join(), /Across the Wind/);
  sim.pause();
  sim.pauseAction("restart");
  assert.equal(sim.pendingConfirm?.hasRunProgress, true);
  assert.ok(sim.confirmPending(sim.pendingConfirm!.token));
  assert.deepEqual(sim.attemptState("clouds-mastery"), { next: 0, qualified: false });
});

test("Ring binds four real crests, a moving crossing, two safe retries and a return from Last Isle", () => {
  const context = ring();
  assert.deepEqual(validateCatalog(context).findings, []);
  assert.deepEqual(context.boundOrder, ["keep", "meadow", "clouds"]);
  const level = context.levels.clouds!;
  assert.notEqual(level, LEVELS.clouds);
  assert.deepEqual(level.stars.map(({ id, name }) => ({ id, name })), objectives.map(({ id, name }) => ({ id, name })));
  assert.equal(level.arrivalLesson, "long-jump");
  assert.ok(level.solids.some((s) => s.move));
  assert.deepEqual(level.checkpoints.map(({ rank }) => rank), [1, 2]);
  assert.equal(level.returnPortal?.requiredCrest, "clouds-far");
  assert.equal(level.returnPortal?.destination, "keep");
  assert.deepEqual(context.attempts.clouds?.map((r) => r.crestId), ["clouds-mastery"]);
  assert.deepEqual(context.attempts.clouds![0].steps.map((s) => s.kind), ["launch", "land", "launch", "land"]);
  const other = ring();
  assert.notEqual(context.attempts.clouds![0].steps, other.attempts.clouds![0].steps);
  assert.notEqual(level.solids[0].min, other.levels.clouds!.solids[0].min);
});

test("a review rejects missing, duplicate, misplaced and impossible mastery rules before boot", () => {
  const make = m3AreaBindings.clouds?.graybox;
  assert.ok(make);
  for (const change of ["missing", "duplicate", "ordinary", "foreign", "outside", "wrong landing", "unlocked", "empty"]) {
    const area = make();
    const rule = area.attempts[0];
    const crest = area.level.stars.find((s) => s.id === rule.crestId)!;
    switch (change) {
      case "missing": area.attempts = []; break;
      case "duplicate": area.attempts = [rule, rule]; break;
      case "ordinary": rule.crestId = "clouds-far"; break;
      case "foreign": rule.crestId = "meadow-mastery"; break;
      case "outside": rule.steps[0].support = 99; break;
      case "wrong landing": crest.requiredSupportIndex = 0; break;
      case "unlocked": crest.requiresMastery = false; break;
      case "empty": rule.steps = []; break;
    }
    assert.throws(() => buildReviewContext("ring", "graybox", {
      ...m3AreaBindings, clouds: { graybox: () => area },
    }), /mastery|attempt/i, change);
  }
});

test("the first long jump teaches the move on uninterrupted ground before the first drop", () => {
  const { sim, input, tick } = courseFixture("clouds", undefined, ring());
  try {
    tick([], 25);
    tick(["KeyW"], 36);
    tick(["KeyW", "ShiftLeft", "Space"]);
    assert.equal(sim.player.action, "long");
    tick([], 55);
    assert.ok(sim.player.grounded);
    assert.equal(sim.player.support, 0);
    assert.equal(sim.player.health, 8);
    assert.ok(sim.player.pos.z > sim.solids[0].min[2] + 1);
    assert.ok(sim.player.pos.z < 0);
  } finally {
    input.dispose();
  }
});

const W = "KeyW", A = "KeyA", D = "KeyD", S = "KeyS", J = "Space";
const long = [1, W, "ShiftLeft", J] as const;
const wind = sectionTicks([54, D], [43, D, J], [17, D], [25], [47, "KeyQ"], [29, W]);

test("the shuttle carries Pip through both extremes and its collision stays underfoot", () => {
  let low = Infinity, high = -Infinity, offset: number | undefined;
  let riding = 0;
  playBranch("ring", [...ringApproach, ...sectionTicks([86], [39, W], long, [350])], (sim) => {
    if (sim.level.id !== "clouds" || sim.player.support !== 4) return;
    const shuttle = sim.solids[4], box = sim.colliders[4];
    assert.equal(box.minX, shuttle.min[0] + shuttle.ox);
    assert.equal(box.maxX, shuttle.max[0] + shuttle.ox);
    offset ??= sim.player.pos.x - shuttle.ox;
    assert.ok(Math.abs(sim.player.pos.x - shuttle.ox - offset) < 1e-6);
    assert.ok(sim.player.pos.z >= box.minZ && sim.player.pos.z <= box.maxZ);
    low = Math.min(low, shuttle.ox);
    high = Math.max(high, shuttle.ox);
    riding++;
  });
  assert.ok(riding >= 300 && low <= -3.899 && high >= 3.899);
});

test("a late chain jump recovers at checkpoint one, a missed shuttle at two, then the portal works", async () => {
  const { sim } = playBranch("ring", [...ringChain, ...sectionTicks([10, W], long, [50, W], [25])]);
  assert.equal(sim.checkpointRank, 1);
  assert.equal(sim.player.health, 6);
  assert.equal(sim.player.support, 1);
  assert.equal(sim.player.pos.z, sim.checkpoint.z);
  let safe = false;
  const result = await playFresh(ringRetry, (game) => {
    if (game.level.id === "clouds" && game.player.health === 6 && game.player.support === 3) {
      assert.equal(game.checkpointRank, 2);
      if (game.player.pos.z === game.checkpoint.z && game.player.vel.z === 0) safe = true;
    }
  });
  assert.ok(safe);
  assert.deepEqual(result.portals, ["clouds"]);
});

test("wrong takeoff or a dive between stripes can reach the star but cannot earn Across the Wind", () => {
  for (const trip of [
    sectionTicks([42, W, J], [46, W], long, [70, W]),
    sectionTicks(long, [64, W], long, [4, W], [1, W, "KeyF"], [60, W], [20]),
  ]) {
    const { sim } = playBranch("ring", [...ringApproach, ...wind, ...trip]);
    assert.equal(sim.player.support, 11);
    assert.equal(sim.mode, "play");
    assert.deepEqual(sim.attemptState("clouds-mastery"), { qualified: false, next: 0 });
    assert.equal(sim.found.has("clouds-mastery"), false);
    assert.match(useHud.getState().tip ?? "", /long jump.*both stripes/i);
  }
});

test("both forks have walkable exits, and Last Isle cannot open its portal with the mastery crest alone", () => {
  const beforeReturn = (id: string) => {
    const ticks = ringRoutes.find((route) => route.target === id)!.tickInputs;
    return ticks.slice(0, ticks.map((t) => t.command).lastIndexOf("return"));
  };
  const west = playBranch("ring", [...beforeReturn("clouds-secret"), ...sectionTicks(
    "continue", [28, S], [44, S, J], [12, S], [15], [15, D], [44, D, J], [20, D], [44, D, J], [45, D], [20],
  )]).sim;
  assert.equal(west.player.support, 3);
  assert.equal(west.player.health, 8);
  assert.equal(west.reds, 3);
  const east = playBranch("ring", [...beforeReturn("clouds-mastery"), ...sectionTicks(
    "continue", [18], [30, A], [1, A, "ShiftLeft", J], [50, A], [20], [1, "KeyG"],
  )]).sim;
  assert.equal(east.level.id, "clouds");
  assert.equal(east.player.support, 5);
  assert.equal(east.player.health, 8);
  assert.equal(east.found.has("clouds-far"), false);
  assert.equal(useHud.getState().prompt, null);
});

test("a revisit can repeat the wind chain without another reward or save", () => {
  const first = ringRoutes.find((route) => route.target === "clouds-mastery")!;
  const { sim, saves } = playBranch("ring", [
    ...first.tickInputs, ...revisitRing, ...wind, ...sectionTicks(long, [64, W], long, [70, W]),
  ]);
  assert.equal(sim.player.support, 11);
  assert.equal(sim.mode, "play");
  assert.equal(saves.filter((s) => s.earned?.includes("clouds-mastery")).length, 1);
});
