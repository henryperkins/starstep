import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { CROWN } from "@/game/content/crown";
import { buildReviewContext } from "@/game/content/review-context";
import { validateCrown } from "@/game/course-validation";
import { Input } from "@/game/input";
import { memoryCampaign, v2Record } from "@/game/m2-test-fixture";
import type { CampaignPersistence } from "@/game/m3-persistence";
import { createSaveSession } from "@/game/save-events";
import { loadCampaignSave, V2_KEY, type CampaignStorage, type M3Definition, type SaveChanges } from "@/game/save-v2";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";

const earned = m3Campaign.objectives.filter(o => o.kind !== "mastery" && o.kind !== "finale").map(o => o.id);
const finale = "crown-finale";
const W = "KeyW", A = "KeyA", D = "KeyD", jump = "Space", interact = "KeyG";

// Steer by current position, contact and deck direction. No recorded input,
// course injection or changes to Sim state during the climb.
function player(t: TestContext, storage: CampaignPersistence, mode: "smart" | "free" = "smart") {
  const sim = new Sim(storage, mode, buildReviewContext("crown", "graybox"));
  const input = new Input(), p = sim.player;
  t.after(() => input.dispose());
  function step(...keys: string[]) {
    input.setOverride(keys);
    input.beginFrame();
    sim.step(1 / 60, true, input);
    input.clearEdges();
  }
  function until(ready: () => boolean, ...keys: string[]) {
    for (let i = 0; !ready() && i < 420; i++) step(...keys);
    assert.ok(ready(), JSON.stringify({ keys, state: sim.snapshot() }));
  }
  const forward = (z: number) => until(() => p.pos.z <= z, W);
  const stop = () => until(() => p.grounded && Math.hypot(p.vel.x, p.vel.z) < 0.01);
  function approach() {
    assert.equal(sim.mode, "title");
    step("Enter");
    until(() => p.grounded);
    assert.equal(p.support, 0);
    forward(14.5);
    until(() => p.pos.x >= 16.03, W, D);
    until(() => sim.near?.course === "crown", ...mode === "smart" ? [W, A] : [W]);
    stop();
    assert.equal(sim.level.id, "keep");
    assert.equal(sim.near?.course, "crown");
    assert.equal(p.support, 0);
  }
  function enter() {
    const epoch = sim.effectEpoch;
    step(interact);
    assert.equal(sim.level.id, "crown");
    until(() => p.grounded, interact);
    assert.equal(sim.effectEpoch, epoch + 1);
    assert.equal(p.support, CROWN.start);
    assert.equal(sim.checkpointRank, 0);
    step();
  }
  function leap(action: string, landing: number) {
    step(W, jump);
    assert.equal(p.action, action);
    until(() => p.grounded, W, jump);
    assert.equal(p.support, landing);
    step(W); // Release before the next jump.
  }
  function ascent() {
    forward(4.1);
    leap("jump", CROWN.step);
    forward(-0.5);
    leap("double", CROWN.leap);
    forward(-5.4);
    leap("triple", CROWN.crossing);
    forward(-12.4);
    stop();
    assert.equal(sim.checkpointRank, 1);
    assert.equal(useHud.getState().subtitle, "The Crossing");
  }
  function crossing() {
    const first = sim.solids[CROWN.west];
    until(() => first.px < -1.72 && first.ox >= -1.72);
    forward(-16.05);
    leap("jump", CROWN.west);
    forward(-21.25);
    stop();
    const offset = p.pos.x - first.ox;
    until(() => first.px > 2.1 && first.ox <= 2.1);
    assert.ok(Math.abs(p.pos.x - first.ox - offset) < 1e-6, "the deck carries Pip");
    forward(-22.85);
    leap("jump", CROWN.east);
    forward(-28.1);
    stop();
    until(() => Math.abs(p.pos.x) < 0.3);
    forward(-29.25);
    leap("jump", CROWN.court);
    forward(-35.7);
    stop();
    assert.equal(sim.checkpointRank, 2);
    assert.equal(useHud.getState().subtitle, "The Crown");
  }
  function shaft() {
    forward(-43.5);
    stop();
    assert.equal(p.support, CROWN.shaft);
    step(A, jump);
    until(() => p.wallT > 0, A, jump);
    for (const wall of [CROWN.left, CROWN.right, CROWN.left]) {
      assert.equal(sim.snapshot().wall, wall);
      const direction = wall === CROWN.left ? D : A;
      step(direction);
      step(direction, jump);
      assert.equal(p.action, "wall");
      until(() => p.wallT > 0 || p.grounded, direction, jump);
    }
    assert.equal(p.support, CROWN.right);
    stop();
    forward(-48.45);
    until(() => Math.abs(p.pos.x) < 0.54, W, A);
    assert.equal(sim.checkpointRank, 3);
    assert.equal(p.support, CROWN.summit);
    assert.equal(useHud.getState().subtitle, "Summit");
    assert.match(useHud.getState().tip ?? "", /compass/);
    until(() => sim.mode === "crest", W);
  }
  function courtyard() {
    until(() => p.grounded);
    assert.equal(sim.mode, "play");
    assert.equal(sim.level.id, "keep");
    assert.equal(p.support, 0);
    assert.equal(sim.checkpointRank, 0);
    assert.equal(p.pos.x, sim.level.spawn.x);
    assert.equal(p.pos.z, sim.level.spawn.z);
  }
  return { sim, p, step, stop, forward, until, approach, enter, ascent, crossing, shaft, courtyard };
}

test("from the title, G4 refuses early input and a qualified visit can leave before jumping", t => {
  const early = player(t, memoryCampaign(v2Record(earned.filter(id => id !== "keep-roof"))), "free");
  early.approach();
  early.step(interact);
  assert.equal(early.sim.level.id, "keep");
  assert.equal(early.sim.near?.course, "crown");
  assert.ok(useHud.getState().promptLocked);
  const ready = player(t, memoryCampaign(v2Record(earned)), "free");
  ready.approach();
  ready.enter();
  ready.sim.pause();
  ready.sim.pauseAction("hub");
  ready.courtyard();
  assert.equal(ready.sim.found.size, 12);
});

test("G4 to Skykeep Restored with legal input, three kicks and one award, then return to K00", t => {
  const storage = memoryCampaign(v2Record(earned));
  const run = player(t, storage);
  run.approach();
  run.enter();
  run.ascent();
  run.crossing();
  run.shaft();
  assert.equal(run.p.health, 8);
  assert.equal(run.sim.crestId, finale);
  assert.equal(run.sim.found.size, 13);
  assert.equal(run.sim.durableFound.has(finale), false);
  assert.deepEqual(storage.saves, [{ earned: [finale] }]);
  assert.ok(run.sim.returnFromCrest());
  run.courtyard();
  assert.equal(storage.saves.length, 1);
});

test("the Crown binding has safe static stops, isolated shuttle envelopes and a separate return ring", () => {
  const context = buildReviewContext("crown", "illustrated");
  const level = context.levels.crown!;
  assert.equal(context.campaign.finale, finale);
  assert.equal(context.campaign.objectives.length, 16);
  assert.deepEqual(context.assets.crown, ["src/game/art/crown.ts", "src/game/art/assets/crown-sunwing.glb"]);
  assert.deepEqual(level.solids.filter(s => s.move).map(s => s.move?.axis), ["x", "x"]);
  assert.deepEqual(validateCrown(level), []);
  // Mutate this isolated factory result to ensure the checks are meaningful.
  level.checkpoints[1].supportIndex = CROWN.east;
  level.solids[CROWN.east].max[2] = level.solids[CROWN.west].min[2] + 1;
  level.solids[CROWN.right].climb = ["-x"];
  level.returnPortal!.anchor[2] = level.stars[0].z;
  assert.deepEqual(validateCrown(level).map(f => f.location), ["crown/crown-shaft", "crown/solid/5", "crown/shaft", "crown/portal"]);
});

test("a fall at each stage restores its own safe footing, instruction and playable controls", t => {
  for (const rank of [0, 1, 2, 3]) {
    const { sim, p, step, until } = player(t, memoryCampaign(v2Record(earned)));
    sim.start();
    sim.load("crown", false);
    const stop = sim.level.checkpoints[rank - 1];
    const point = stop ?? sim.level.spawn;
    if (stop) Object.assign(p.pos, { x: stop.x, y: stop.y, z: stop.z });
    until(() => p.grounded);
    assert.equal(sim.checkpointRank, rank);
    const home = p.support;
    until(() => !p.grounded, D);
    until(() => p.health < 8);
    until(() => p.grounded);
    assert.equal(p.support, stop?.supportIndex ?? CROWN.start);
    assert.equal(p.support, home);
    assert.equal(sim.checkpointRank, rank);
    assert.equal(sim.camYaw, point.yaw);
    assert.ok(Math.hypot(p.pos.x - point.x, p.pos.z - point.z) < 0.01);
    assert.equal(useHud.getState().tip, stop?.stage?.tip ?? sim.level.tip);
    assert.equal(sim.found.has(finale), false);
    step(W, jump);
    assert.equal(p.action, "jump");
  }
});

test("a missed kick drops onto the catch floor, ready to try from either wall", t => {
  const { sim, p, step, until, stop } = player(t, memoryCampaign(v2Record(earned)));
  sim.start();
  sim.load("crown", false);
  Object.assign(p.pos, { x: 0, y: 8.2, z: -44.2 });
  stop();
  step(D, jump);
  until(() => p.wallT > 0, D, jump);
  until(() => p.grounded);
  assert.equal(p.support, CROWN.shaft);
  assert.equal(p.health, 8);
  step(A, jump);
  until(() => p.wallT > 0 && sim.snapshot().wall === CROWN.left, A, jump);
  step(D);
  step(D, jump);
  assert.equal(p.action, "wall");
  assert.ok(p.vel.x > 0 && p.vel.y > 0);
});

test("airborne contact cannot finish Crown, and the unlocked exit ring works on a return visit", t => {
  for (const status of ["ineligible", "new", "collected"]) {
    const complete = status === "collected";
    const held = status === "ineligible" ? earned.slice(1) : complete ? [...earned, finale] : earned;
    const storage = memoryCampaign(v2Record(held, { completed: complete }));
    const { sim, p, step, until, forward, courtyard } = player(t, storage);
    sim.start();
    sim.load("crown", false);
    const crest = sim.stars[0];
    Object.assign(p.pos, { x: crest.x, y: crest.y, z: crest.z });
    step();
    assert.ok(!p.grounded && sim.mode === "play" && !storage.saves.length);
    until(() => p.grounded);
    if (status === "ineligible") {
      assert.equal(sim.mode, "play");
      assert.equal(sim.found.has(finale), false);
      assert.equal(storage.saves.length, 0);
      continue;
    }
    if (!complete) assert.ok(sim.continueFromCrest());
    forward(-57.3);
    assert.ok(sim.found.has(finale));
    step(interact);
    courtyard();
    assert.equal(storage.saves.length, complete ? 0 : 1);
  }
});

test("the final award carries a pending Vault through denial, retry and verified V2 readback", async t => {
  const campaign = m3Campaign as M3Definition;
  const seed = v2Record(earned.filter(id => id !== "ember-vault"));
  let raw = JSON.stringify(seed), stale: string | undefined, deny = true;
  const writes: string[] = [];
  const port = {
    getItem(key: string) {
      if (key !== V2_KEY) return null;
      const value = stale ?? raw;
      stale = undefined;
      return value;
    },
    setItem(key: string, next: string) {
      writes.push(key);
      if (deny) throw new Error("storage unavailable");
      stale = raw; // One uncertain readback. Only the later read may confirm the new revision.
      raw = next;
    },
  };
  const storage: CampaignStorage = { read: () => port, exclusive: async (_, update) => update(port) };
  const initial = await loadCampaignSave(storage, campaign);
  const session = createSaveSession({ storage, campaign, initial, generation: 1 });
  t.after(() => session.dispose());
  const requests: SaveChanges[] = [];
  const { sim, p, until, step } = player(t, {
    kind: "save-v2", blocked: null, initial: initial.durable,
    save(changes) { requests.push(changes); session.save(changes); },
    retry() { session.retry(); },
  });
  async function drain() {
    await new Promise<void>(resolve => setImmediate(resolve));
    const outcomes = session.drain().map(event => event.kind === "outcome" && event.outcome);
    sim.applySave(session.view());
    return outcomes;
  }
  // Isolate the hand-off to Crown. Seed the twelfth award in session only,
  // then submit it on a settings change while storage rejects writes.
  sim.start();
  sim.found.add("ember-vault");
  sim.toggleMute();
  assert.deepEqual(await drain(), ["failed"]);
  assert.equal(sim.gateFor("crown").open, true);
  assert.equal(sim.durableFound.size, 11);
  sim.load("crown", false);
  const crest = sim.stars[0];
  Object.assign(p.pos, { x: crest.x, y: crest.y, z: crest.z });
  until(() => sim.mode === "crest");
  assert.deepEqual(requests[1], { earned: ["ember-vault", finale] });
  assert.deepEqual(await drain(), ["failed"]);
  assert.equal(raw, JSON.stringify(seed));
  assert.equal(sim.found.size, 13);
  assert.equal(session.view().durable?.completed, false);
  assert.deepEqual(session.view().pending.earned, ["ember-vault", finale]);
  assert.ok(sim.returnFromCrest());
  assert.equal(sim.pendingConfirm?.kind, "save-warning-return");
  assert.ok(sim.cancelConfirm());
  deny = false;
  sim.retrySave();
  assert.deepEqual(await drain(), ["uncertain"]);
  assert.equal(sim.durableFound.has(finale), false);
  assert.deepEqual(await drain(), ["reread-confirmed"]);
  assert.equal(sim.durableFound.size, 13);
  assert.equal(sim.saveWarning, null);
  assert.deepEqual(session.view().pending, {});
  assert.equal(session.view().durable?.completed, true);
  const saved = await loadCampaignSave(storage, campaign);
  assert.deepEqual(saved.durable, session.view().durable);
  assert.equal(saved.durable?.revision, 2);
  assert.equal(saved.durable?.stars.filter(id => id === finale).length, 1);
  assert.equal(saved.durable?.settings.muted, !seed.settings.muted);
  assert.deepEqual(writes, [V2_KEY, V2_KEY, V2_KEY]);
  assert.ok(sim.returnFromCrest());
  step();
  assert.equal(sim.level.id, "keep");
});

test("retry inside the Crown return warning waits for the finale, dismisses once and keeps Pip at the crest", async t => {
  const campaign = m3Campaign as M3Definition;
  const seed = v2Record(earned.filter(id => id !== "ember-vault"));
  let raw = JSON.stringify(seed);
  let offline = true;
  const port = {
    getItem: (key: string) => key === V2_KEY ? raw : null,
    setItem(_key: string, value: string) {
      if (offline) throw new Error("offline");
      raw = value;
    },
  };
  const storage: CampaignStorage = { read: () => port, exclusive: async (_, update) => update(port) };
  const initial = await loadCampaignSave(storage, campaign);
  const session = createSaveSession({ storage, campaign, initial, generation: 2 });
  t.after(() => session.dispose());
  const { sim, p, approach, enter, until, courtyard } = player(t, {
    kind: "save-v2", initial: initial.durable, blocked: null, save: session.save, retry: () => session.retry(),
  });
  const settle = async () => {
    await new Promise<void>(resolve => setImmediate(resolve));
    session.drain();
    sim.applySave(session.view());
  };
  approach();
  assert.equal(sim.gateFor("crown").open, false);
  sim.found.add("ember-vault");
  sim.toggleMute();
  await settle();
  enter(); // The live G4 has 11 confirmed crests and a pending Vault.
  Object.assign(p.pos, { x: 0, y: 17.35, z: -54 });
  until(() => sim.mode === "crest");
  await settle();
  assert.ok(sim.returnFromCrest());
  const warning = sim.pendingConfirm!;
  assert.equal(warning.kind, "save-warning-return");
  assert.ok(sim.confirmPending(warning.token, "retry-save"));
  await settle();
  assert.equal(sim.pendingConfirm, warning, "another denial keeps the warning");
  offline = false;
  assert.ok(sim.confirmPending(warning.token, "retry-save"));
  assert.equal(sim.pendingConfirm, warning, "submission alone is not confirmation");
  await settle();
  assert.equal(sim.pendingConfirm, null);
  assert.equal(useHud.getState().pendingConfirm, null);
  assert.equal(sim.saveWarning, null);
  assert.equal(sim.confirmPending(warning.token), false, "a late click cannot leave the summit");
  assert.equal(sim.mode, "crest");
  assert.equal(sim.level.id, "crown");
  assert.equal(sim.durableFound.size, 13);
  assert.ok(sim.returnFromCrest());
  courtyard();
  const reopened = await loadCampaignSave(storage, campaign);
  assert.equal(reopened.durable?.stars.length, 13);
  assert.equal(reopened.durable?.completed, true);
});

test("landing hints follow the actual Crown deck or rim, never proximity while airborne", t => {
  for (const [index, phrase] of [
    [CROWN.west, /line up/], [CROWN.east, /front edge/],
    [CROWN.left, /rim to the compass/], [CROWN.right, /rim to the compass/],
  ] as const) {
    const { sim, p, step, until } = player(t, memoryCampaign(v2Record(earned)));
    sim.start();
    sim.load("crown", false);
    const { min, max } = sim.solids[index];
    Object.assign(p.pos, { x: (min[0] + max[0]) / 2, y: max[1] + 0.98, z: (min[2] + max[2]) / 2 });
    step();
    assert.ok(!p.grounded);
    assert.doesNotMatch(useHud.getState().tip ?? "", phrase);
    until(() => p.grounded);
    assert.equal(p.support, index);
    assert.match(useHud.getState().tip ?? "", phrase);
  }
});
