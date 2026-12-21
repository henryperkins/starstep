import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { setImmediate } from "node:timers/promises";
import { gameEntry } from "../../../../scripts/game-entry.mjs";
import { tablet } from "@/game/art/skykeep-paint";
import { m2Context } from "@/game/content/m2-context";
import { buildIntegratedContext, m3AreaBindings, type AreaBinding } from "@/game/content/review-context";
import { projectRestoreSeals } from "@/game/course-rules";
import { validateCatalog } from "@/game/course-validation";
import { crestCard, postgame, titleAction } from "@/game/hud-model";
import { Input } from "@/game/input";
import { buildJournal } from "@/game/journal";
import { courseFixture, memoryCampaign, memoryStorage, v2Record } from "@/game/m2-test-fixture";
import { gateCopy, levelFor, type Destination } from "@/game/progression";
import { bootIntegrated, type ReviewDeps } from "@/game/review-boot";
import { SAVE_KEY } from "@/game/save";
import { V2_KEY, type CampaignStorage } from "@/game/save-v2";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";

const integrated = buildIntegratedContext();
const campaign = integrated.campaign;
const ids = campaign.objectives.map(o => o.id);
const noVault = ids.filter(id => !["ember-vault", "clouds-mastery", "meadow-mastery", "crown-finale"].includes(id));
const withVault = noVault.filter(id => id !== "keep-courtyard").concat("ember-vault");
const g4 = { x: 16.2, y: .65, z: -4.2 };

test("D17 local defaults, explicit legacy and review selections stay disjoint", () => {
  const serve = { command: "serve", mode: "development" };
  const build = { command: "build", mode: "production" };
  const flags = { VITE_STARSTEP_REVIEW_STAGE: "ember", VITE_STARSTEP_REVIEW_ART: "illustrated" };
  assert.equal(gameEntry({}, serve), "integrated");
  assert.equal(gameEntry({}, { ...serve, mode: "starstep-m3" }), "integrated");
  assert.equal(gameEntry({}, { ...serve, mode: "starstep-m2" }), "m2");
  assert.equal(gameEntry({}, build), "m2");
  assert.equal(gameEntry({ ...flags, STARSTEP_M3_BUILD: "1" }, build), "review");
  assert.throws(() => gameEntry({ STARSTEP_GAME_ENTRY: "integrated" }, build), /local development/);
  assert.throws(() => gameEntry({ STARSTEP_GAME_ENTRY: "integrated", ...flags }, serve), /review/);
  assert.throws(() => gameEntry({ VITE_STARSTEP_REVIEW_ART: "illustrated" }, serve), /together/);
  assert.throws(() => gameEntry({ STARSTEP_GAME_ENTRY: "integrtaed" }, serve), /Unknown/);
  assert.equal(integrated.stage, "integrated");
  assert.equal(integrated.treatment, "illustrated");
  assert.equal(integrated.campaign.revision.includes("review"), false);
  assert.deepEqual(integrated.boundOrder, ["keep", "meadow", "clouds", "ember", "crown"]);
  assert.equal(ids.length, 16);
  assert.notEqual(levelFor(integrated, "keep").solids, levelFor(m2Context, "keep").solids);
  assert.equal(levelFor(m2Context, "keep").doors.some(d => d.course === "crown"), false);
  assert.equal(levelFor(m2Context, "keep").props.some(p => p.k === "marker" && p.kind === "crown"), false);
});

test("D17 a malformed campaign fails before any save access, with no legacy fallback", async () => {
  let touches = 0;
  const deps: ReviewDeps = {
    storage: { read: () => { touches++; return undefined; }, exclusive: async () => { touches++; throw Error("unexpected write"); } },
    host: { listen: () => { touches++; return () => {}; } }, log: () => {},
  };
  await assert.rejects(bootIntegrated({ VITE_STARSTEP_REVIEW_STAGE: "crown" }, deps), /must not set/);
  await assert.rejects(bootIntegrated({}, { ...deps, bindings: { ...m3AreaBindings, crown: undefined } }), /crown binding/);
  const broken = (change: (area: AreaBinding) => void) =>
    ({ ...m3AreaBindings, crown: { illustrated: () => {
      const area = m3AreaBindings.crown!.illustrated!();
      change(area);
      return area;
    } } });
  await assert.rejects(bootIntegrated({}, { ...deps, bindings: broken(a => a.assets = []) }), /assets/);
  await assert.rejects(bootIntegrated({}, { ...deps, bindings: broken(a => a.level.returnPortal!.requiredCrest = "keep-roof") }), /return/);
  assert.equal(touches, 0);
});

test("D17 static validation rejects a missing altar, obstructed approach and wrong return support", () => {
  const copy = structuredClone(integrated);
  const meadow = levelFor(copy, "meadow");
  meadow.coins = meadow.coins.filter(c => !c.red);
  meadow.stars = meadow.stars.filter(s => s.id !== "meadow-reds");
  levelFor(copy, "keep").solids[16].min[0] = -23;
  levelFor(copy, "keep").solids[16].max[0] = 17;
  levelFor(copy, "ember").returnPortal!.supportIndex = 0;
  const report = validateCatalog(copy);
  assert.equal(report.ok, false);
  for (const message of ["eight reds", "blocked east tower", "unsafe return ring", "outside the allowed"]) {
    assert.ok(report.findings.some(f => f.message.includes(message)), message);
  }
});

// Capture what the actual canvas painter writes. No WebGL, screenshot or replay.
function painted(sim: Sim, destination: Destination) {
  const door = sim.level.doors.find(d => d.course === destination)!;
  const words: string[] = [];
  const brush = new Proxy({
    fillText: (word: string) => words.push(word),
    createLinearGradient: () => ({ addColorStop() {} }),
  }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) }) as unknown as CanvasRenderingContext2D;
  const copy = gateCopy(campaign, sim.gateFor(destination));
  tablet(brush, door, copy.open, copy);
  return words;
}

function checkGate(sim: Sim, destination: Destination, expected: boolean, missing?: string) {
  const hud = useHud.getState(), gate = sim.gateFor(destination);
  const page = buildJournal(hud).find(c => c.courseId === destination)!;
  const words = painted(sim, destination);
  assert.equal(hud.review!.gates.get(destination), gate);
  assert.equal(gate.open, expected);
  assert.equal(page.locked, !expected);
  assert.equal(hud.promptLocked, !expected);
  assert.equal(words.includes("Open"), expected);
  if (missing) {
    assert.ok(words.some(line => line.includes(missing)));
    assert.ok(page.requirement?.includes(missing));
    assert.ok(hud.prompt?.includes(missing));
  }
}

test("D17 same total, different routes change the live G4 sign, HUD, journal and one entry", t => {
  const oldPath = globalThis.Path2D;
  Object.assign(globalThis, { Path2D: class {} });
  t.after(() => { Object.assign(globalThis, { Path2D: oldPath }); });
  const { sim, tick, input } = courseFixture("keep", g4, integrated);
  t.after(() => input.dispose());
  const inherited = v2Record(noVault, { legacyAccess: ["clouds", "ember"],
    migration: { confirmedV1Ids: ids.slice(0, 3), watchV1: true } });
  sim.applySave({ durable: inherited, pending: {}, warnings: [] });
  tick([], 4);
  tick(["KeyG"]);
  const first = useHud.getState();
  assert.equal(first.stars, 12);
  assert.deepEqual(sim.gateFor("crown").missingIds, ["ember-vault"]);
  assert.equal(sim.gateFor("crown").missingCount, 0);
  assert.equal(sim.level.id, "keep");
  checkGate(sim, "crown", false, "The Vault");
  // Synthetic set replacement exercises the cache without rewriting a real save.
  sim.found.delete("keep-courtyard");
  sim.durableFound.delete("keep-courtyard");
  sim.found.add("ember-vault");
  tick();
  assert.notEqual(first.review!.gates, useHud.getState().review!.gates);
  assert.equal(useHud.getState().stars, 12);
  checkGate(sim, "crown", true);
  assert.equal(useHud.getState().prompt, "Enter Crown of Skykeep");
  const { seals } = projectRestoreSeals(ids, sim.found, sim.durableFound, campaign.facade);
  assert.equal(seals.length, 16);
  assert.equal(seals.find(s => s.id === "ember-vault")!.state, "pending");
  assert.equal(seals.find(s => s.id === "keep-courtyard")!.state, "inactive");
  const load = t.mock.method(sim, "load");
  tick(["KeyG"], 4);
  assert.equal(sim.level.id, "crown");
  assert.equal(load.mock.callCount(), 1);
});

function activeSim(t: TestContext, sim: Sim) {
  const input = new Input();
  t.after(() => input.dispose());
  sim.start();
  return (keys: string[] = [], ticks = 1) => {
    for (let i = 0; i < ticks; i++) {
      input.setOverride(keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
  };
}

test("D17 all gate thresholds agree on fresh integrated loads, including inherited access", t => {
  const oldPath = globalThis.Path2D;
  Object.assign(globalThis, { Path2D: class {} });
  t.after(() => { Object.assign(globalThis, { Path2D: oldPath }); });
  const order = ["meadow-summit", "keep-courtyard", "keep-roof", "clouds-far", "clouds-secret",
    "meadow-reds", "ember-vault", "keep-lookout", "ember-secret", "ember-reds", "meadow-secret", "clouds-reds"];
  for (const { destination, count } of campaign.gates) {
    for (const n of count === 0 ? [0] : [count - 1, count]) {
      const sim = new Sim(memoryCampaign(v2Record(order.slice(0, n))), "smart", integrated);
      const tick = activeSim(t, sim);
      const door = sim.level.doors.find(d => d.course === destination)!;
      Object.assign(sim.player.pos, { x: door.x, y: .65, z: door.z + 1.2 });
      tick([], 4);
      checkGate(sim, destination, n === count);
      if (n < count) {
        assert.ok(painted(sim, destination).includes("1 more"));
        assert.ok(useHud.getState().prompt?.includes("1 more"));
      }
      tick(["KeyG"]);
      assert.equal(sim.level.id, n === count ? destination : "keep");
    }
  }
  const three = ids.slice(0, 3);
  const sim = new Sim(memoryCampaign(v2Record(three)), "smart", integrated);
  const tick = activeSim(t, sim);
  Object.assign(sim.player.pos, { x: 8, y: .65, z: -8 });
  tick([], 4);
  checkGate(sim, "ember", false, "Last Isle");
  sim.applySave({ durable: v2Record(three, { legacyAccess: ["clouds", "ember"],
    migration: { confirmedV1Ids: three, watchV1: true } }), pending: {}, warnings: [] });
  checkGate(sim, "ember", true);
  assert.equal(useHud.getState().gateDetail, "Previously unlocked");
  assert.ok(painted(sim, "ember").includes("Previously unlocked"));
  assert.ok(buildJournal(useHud.getState()).find(c => c.courseId === "clouds")!.legacy);
  assert.equal(sim.gateFor("crown").open, false);
  assert.equal(sim.gateFor("crown").legacy, false);
});

test("D17 the Vault opens G4 while pending, survives V2 retry and reopens with its settings", async t => {
  const port = memoryStorage()()!;
  const initial = v2Record(withVault.filter(id => id !== "ember-vault"));
  initial.settings.volume = .4;
  port.setItem(V2_KEY, JSON.stringify(initial));
  let deny = false, listeners = 0;
  const writes: string[] = [];
  const storage: CampaignStorage = {
    read: () => port,
    exclusive: async (key, update) => {
      assert.equal(key, V2_KEY);
      return update({ getItem: k => port.getItem(k), setItem(k, raw) {
        writes.push(k);
        if (deny) throw new Error("D17 simulated quota");
        port.setItem(k, raw);
      } });
    },
  };
  const deps: ReviewDeps = { storage, host: { listen() { listeners++; return () => { listeners--; }; } }, log() {} };
  const open = async () => {
    const boot = (await bootIntegrated({}, deps))!;
    const sim = new Sim(boot.campaign.port, "smart", boot.context);
    const settle = async () => { await setImmediate(); boot.campaign.drain(sim); };
    await settle();
    return { boot, sim, settle };
  };
  const { boot, sim, settle } = await open();
  assert.equal(listeners, 1);
  const tick = activeSim(t, sim);
  assert.equal(sim.gateFor("crown").open, false);
  sim.load("ember");
  const vault = sim.stars.find(s => s.id === "ember-vault")!;
  deny = true;
  Object.assign(sim.player.pos, { x: vault.x, y: vault.y, z: vault.z });
  tick();
  await settle();
  assert.equal(sim.crestId, "ember-vault");
  assert.deepEqual(crestCard(useHud.getState()).opened, ["Crown of Skykeep"]);
  assert.ok(sim.saveWarning);
  assert.deepEqual(boot.campaign.session.view().pending.earned, ["ember-vault"]);
  assert.equal(sim.gateFor("crown").open, true);
  assert.equal(sim.durableFound.has("ember-vault"), false);
  assert.equal(buildJournal(useHud.getState()).flatMap(c => c.rows).find(r => r.id === "ember-vault")!.status, "pending");
  assert.equal(JSON.parse(port.getItem(V2_KEY)!).stars.length, 11);
  deny = false;
  sim.retrySave();
  await settle();
  assert.equal(sim.saveWarning, null);
  assert.ok(sim.durableFound.has("ember-vault"));
  assert.deepEqual(boot.campaign.session.view().pending, {});
  assert.ok(boot.campaign.session.view().verified);
  boot.campaign.dispose();
  assert.equal(listeners, 0);
  const reload = await open();
  t.after(() => reload.boot.campaign.dispose());
  assert.deepEqual(reload.sim.durableFound, new Set(withVault));
  assert.equal(reload.sim.prefs.volume, .4);
  assert.equal(reload.sim.gateFor("crown").open, true);
  assert.equal(reload.boot.campaign.port.initial?.completed, false);
  assert.ok(writes.length >= 2 && writes.every(k => k === V2_KEY));
  assert.equal(port.getItem(SAVE_KEY), null);
});

test("D17 integrated Continue distinguishes a win with three available goals from a full collection", () => {
  for (const count of [13, 16]) {
    const won = count === 13 ? [...withVault, "crown-finale"] : ids;
    const record = v2Record(won, { completed: true });
    new Sim(memoryCampaign(record), "smart", integrated);
    const hud = useHud.getState();
    assert.equal(titleAction(hud).label, "Continue");
    assert.match(titleAction(hud).detail!, new RegExp(`restored · ${count} of 16`));
    const courses = buildJournal(hud);
    assert.deepEqual(courses.map(c => c.courseId), integrated.boundOrder);
    const left = courses.flatMap(c => c.rows).filter(r => r.status === "not-earned");
    assert.deepEqual(new Set(left.map(r => r.id)), new Set(postgame(hud)!.remaining.map(o => o.id)));
    assert.equal(left.length, 16 - count);
    assert.ok(left.every(r => r.hint));
    assert.equal(courses.some(c => c.locked), false);
  }
});

test("D17 carryover opens an existing Ember save with the same V1 and V2 bytes, settings and grants", async t => {
  const port = memoryStorage()()!;
  const confirmed = ["keep-courtyard", "keep-lookout", "meadow-summit"];
  const v1 = JSON.stringify({ v: 1, stars: confirmed, muted: false });
  const record = v2Record(ids.filter(id => id !== "crown-finale"), {
    revision: 27, legacyAccess: ["clouds", "ember"], migration: { confirmedV1Ids: confirmed, watchV1: true },
    settings: { muted: true, volume: .45, music: .35, effects: .7, sensitivity: 1.2, reducedMotion: true, preset: "high" },
  });
  const v2 = JSON.stringify(record);
  port.setItem(SAVE_KEY, v1);
  port.setItem(V2_KEY, v2);
  const writes: string[] = [];
  const boot = (await bootIntegrated({}, {
    storage: {
      read: () => port,
      exclusive: async (_key, update) => update({
        getItem: key => port.getItem(key),
        setItem: (key, value) => { writes.push(key); port.setItem(key, value); },
      }),
    },
    host: { listen: () => () => {} }, log() {},
  }))!;
  t.after(() => boot.campaign.dispose());
  const sim = new Sim(boot.campaign.port, "smart", boot.context);
  await boot.campaign.watch.settled();
  boot.campaign.drain(sim);
  const hud = useHud.getState(), { durable, verified, pending } = boot.campaign.session.view();
  assert.equal(titleAction(hud).detail, "15 of 16 crests saved");
  assert.equal(sim.gateFor("crown").open, true);
  assert.equal(sim.gateFor("crown").legacy, false);
  assert.equal(postgame(hud), null);
  assert.equal(hud.muted, true);
  assert.equal(hud.prefs.reducedMotion, true);
  assert.equal(hud.prefs.sensitivity, 1.2);
  assert.deepEqual(durable, record);
  assert.ok(verified);
  assert.deepEqual(pending, {});
  assert.deepEqual(writes, []);
  assert.equal(port.getItem(SAVE_KEY), v1);
  assert.equal(port.getItem(V2_KEY), v2);
});

test("D17 carryover counts distinct routes and refreshes an active arrival hint on reconciliation", () => {
  const side = campaign.objectives.filter(o => o.kind !== "route" && o.kind !== "finale").map(o => o.id);
  const behind = new Sim(memoryCampaign(v2Record(side.slice(0, 11))), "smart", integrated);
  const copy = gateCopy(campaign, behind.gateFor("crown"));
  assert.equal(copy.caption, "3 routes");
  assert.equal(copy.need, "Top of the Rise, Last Isle, The Vault");
  const sim = new Sim(memoryCampaign(v2Record(noVault)), "smart", integrated);
  sim.start();
  assert.match(useHud.getState().tip!, /The Vault/);
  sim.applySave({ durable: v2Record([...noVault, "ember-vault"], { revision: 2 }), pending: {}, warnings: [] });
  assert.match(useHud.getState().tip!, /east tower/);
  assert.equal(buildJournal(useHud.getState()).find(c => c.courseId === "crown")!.locked, false);
});
