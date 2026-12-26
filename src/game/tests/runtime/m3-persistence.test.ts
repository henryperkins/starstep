import assert from "node:assert/strict";
import { test } from "node:test";
import { setChannel, installAudio, useSound } from "@/game/audio";
import { LEGACY_CREST_IDS } from "@/game/legacy-crests";
import { m3Campaign } from "@/game/content/campaign";
import { COURIER_KEY } from "@/game/courier-record";
import { buildIntegratedContext } from "@/game/content/integrated";
import { GRAPHICS_KEY } from "@/game/graphics";
import { launchGraphics, selectGraphics, useGraphics } from "@/game/graphics-store";
import { Input } from "@/game/input";
import { openCampaign } from "@/game/m3-persistence";
import { memoryStorage } from "@/game/test-fixture";
import { PREFS_KEY } from "@/game/prefs";
import { bootIntegrated } from "@/game/campaign-boot";
import { SAVE_KEY } from "@/game/save";
import { SAVE_WARNINGS, V2_KEY, type CampaignStorage, type LegacySignal, type M3Definition, type SaveV2 } from "@/game/save-v2";
import { Sim } from "@/game/sim";
import { MIX_KEY } from "@/game/sound-mix";
import { campaignSummary } from "@/game/campaign-identity";

const V1_KEYS = [SAVE_KEY, PREFS_KEY, MIX_KEY, GRAPHICS_KEY];
const ring = buildIntegratedContext();
const campaign = m3Campaign as M3Definition;

/** One origin. The adapter reads through `storage`; any other code would reach the page's localStorage spy. */
function origin(records: Record<string, string> = {}) {
  const map = new Map(Object.entries(records));
  const adapter: { key: string; op: "read" | "write" }[] = [];
  const outside: { key: string; op: "read" | "write" }[] = [];
  const port = {
    getItem: (key: string) => { adapter.push({ key, op: "read" }); return map.get(key) ?? null; },
    setItem: (key: string, value: string) => { adapter.push({ key, op: "write" }); map.set(key, value); },
    removeItem: (key: string) => { map.delete(key); },
  };
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key: string) => { outside.push({ key, op: "read" }); return map.get(key) ?? null; },
      setItem: (key: string, value: string) => { outside.push({ key, op: "write" }); map.set(key, value); },
      removeItem: (key: string) => { map.delete(key); },
    },
  });
  let tail: Promise<unknown> = Promise.resolve();
  let lock: "ok" | "deny" = "ok";
  const storage: CampaignStorage = {
    read: () => port,
    exclusive<T>(_key: string, update: (p: typeof port) => T): Promise<T> {
      const run = tail.then(() => {
        if (lock === "deny") throw new Error("lock request denied");
        return update(port);
      });
      tail = run.then(() => undefined, () => undefined);
      return run;
    },
  };
  const handlers = new Set<(signal: LegacySignal) => void>();
  const host = { listen: (handler: (signal: LegacySignal) => void) => { handlers.add(handler); return () => { handlers.delete(handler); }; } };
  return {
    map, adapter, outside, storage, host, handlers,
    setLock: (mode: "ok" | "deny") => { lock = mode; },
    stored: () => JSON.parse(map.get(V2_KEY)!) as SaveV2,
  };
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const v1 = (stars: string[], muted = false) => JSON.stringify({ v: 1, stars, muted });

/** Stand Pip on a crest and run one tick from active play. */
function earn(sim: Sim, id: string) {
  const crest = sim.stars.find((s) => s.id === id)!;
  if (sim.mode === "title") sim.start();
  Object.assign(sim.player.pos, { x: crest.x, y: crest.y, z: crest.z });
  const input = new Input();
  input.setOverride([]);
  input.beginFrame();
  sim.step(1 / 60, true, input);
  input.clearEdges();
  input.dispose();
}

test("a change before the first V2 write unions validated V1 history even if the older writer shortens it", async t => {
  const three = ["meadow-summit", "keep-roof", "keep-lookout"];
  for (const [first, later] of [[3, 1], [2, 3], [0, 3], [3, 0]]) {
    const o = origin({ [SAVE_KEY]: v1(three.slice(0, first)) });
    const live = await openCampaign(o.storage, campaign, o.host);
    t.after(() => live.dispose());
    const sim = new Sim(live.port, "smart", ring);
    await live.watch.settled();
    live.drain(sim);
    assert.equal(o.map.has(V2_KEY), false);
    o.map.set(SAVE_KEY, v1(three.slice(0, later)));
    for (const signal of o.handlers) signal({ kind: "storage", key: SAVE_KEY, newValue: v1(["clouds-reds"]) });
    await live.watch.settled();
    live.drain(sim);
    assert.deepEqual(sim.durableFound, new Set(three));
    assert.deepEqual(live.session.view().durable?.legacyAccess, ["clouds", "ember"]);
    live.port.save({ earned: ["clouds-far"] });
    await flush();
    live.drain(sim);
    const reopened = await openCampaign(o.storage, campaign, o.host);
    t.after(() => reopened.dispose());
    assert.deepEqual(new Set(reopened.port.initial?.stars), new Set([...three, "clouds-far"]));
    assert.deepEqual(reopened.port.initial?.legacyAccess, ["clouds", "ember"]);
    assert.deepEqual(new Set(reopened.port.initial?.migration.confirmedV1Ids), new Set(three));
    assert.equal(o.map.get(SAVE_KEY), v1(three.slice(0, later)));
  }
});

test("a stale or missing V2 cannot be written over a session's known newer save", async t => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof"]) });
  const live = await openCampaign(o.storage, campaign, o.host);
  t.after(() => live.dispose());
  const sim = new Sim(live.port, "smart", ring);
  await live.watch.settled();
  live.port.save({ earned: ["keep-courtyard"] });
  await flush();
  live.drain(sim);
  const first = o.map.get(V2_KEY)!;
  live.port.save({ earned: ["keep-lookout"] });
  await flush();
  live.drain(sim);
  const latest = o.map.get(V2_KEY)!;
  for (const older of [first, null]) {
    if (older) o.map.set(V2_KEY, older);
    else o.map.delete(V2_KEY);
    live.port.save({ earned: ["clouds-far"] });
    await flush();
    live.drain(sim);
    assert.equal(o.map.get(V2_KEY) ?? null, older);
    assert.ok(sim.saveWarning);
    assert.deepEqual(live.session.view().pending.earned, ["clouds-far"]);
  }
  o.map.set(V2_KEY, latest);
  live.port.retry();
  await flush();
  live.drain(sim);
  assert.deepEqual(o.stored().stars, ["keep-roof", "keep-courtyard", "keep-lookout", "clouds-far"]);
  assert.equal(sim.saveWarning, null);
});

test("an M3 context never persists through V1 storage", () => {
  assert.throws(() => Reflect.construct(Sim, [memoryStorage(), "smart", ring]), /Save V2/);
  assert.throws(() => Reflect.construct(Sim, [undefined, "smart", ring]), /Save V2/);
});

test("a fresh iPhone keeps High through the first M3 save and honors later choices on reopen", async (t) => {
  t.mock.getter(globalThis, "navigator", () => ({ platform: "iPhone" } as Navigator));
  const state = useGraphics.getState();
  t.after(() => {
    useGraphics.setState(state);
  });
  const o = origin();
  const open = await openCampaign(o.storage, campaign, o.host);
  t.after(() => open.dispose());
  useGraphics.setState({ safeBoot: true });
  assert.equal(launchGraphics(open.preset), "balanced");
  assert.equal(open.preset.read().preset, "high", "safe boot is temporary");
  useGraphics.setState({ safeBoot: false });
  assert.equal(launchGraphics(open.preset), "high");
  await flush();
  assert.equal(o.map.size, 0, "launch alone does not create a save");
  open.port.save({ settings: { volume: 0.4 } });
  await flush();
  assert.equal(o.stored().settings.preset, "high");
  selectGraphics("balanced");
  await flush();
  assert.equal(o.stored().settings.preset, "balanced");
  const reopened = await openCampaign(o.storage, campaign, o.host);
  t.after(() => reopened.dispose());
  assert.equal(launchGraphics(reopened.preset), "balanced");
  assert.deepEqual([...o.map.keys()], [V2_KEY]);
  assert.deepEqual(o.outside, []);
});

test("iPhone imports an explicit V1 preset, defaults missing graphics to High and keeps damaged records safe", async (t) => {
  t.mock.getter(globalThis, "navigator", () => ({ platform: "iPhone" } as Navigator));
  for (const [raw, preset, warning] of [
    [null, "high", false],
    [JSON.stringify({ v: 1, preset: "balanced" }), "balanced", false],
    [JSON.stringify({ v: 1, preset: "performance" }), "performance", false],
    ["{", "balanced", true],
    [JSON.stringify({ v: 2, preset: "high" }), "balanced", true],
  ] as const) {
    const progress = v1(["keep-roof"]);
    const o = origin({ [SAVE_KEY]: progress, ...(raw === null ? {} : { [GRAPHICS_KEY]: raw }) });
    const open = await openCampaign(o.storage, campaign, o.host);
    t.after(() => open.dispose());
    assert.equal(open.preset.read().preset, preset);
    assert.equal(open.session.view().warnings.includes(SAVE_WARNINGS.graphics), warning);
    open.port.save({ settings: { muted: true } });
    await flush();
    assert.equal(o.stored().settings.preset, preset);
    assert.deepEqual(o.stored().stars, ["keep-roof"]);
    assert.equal(o.map.get(SAVE_KEY), progress);
    assert.equal(o.map.get(GRAPHICS_KEY) ?? null, raw);
    assert.deepEqual(o.outside, []);
  }
});

test("an unreadable or newer M3 save is not treated as a fresh iPhone", async (t) => {
  t.mock.getter(globalThis, "navigator", () => ({ platform: "iPhone" } as Navigator));
  for (const raw of ["{", JSON.stringify({ v: 3 })]) {
    const o = origin({ [V2_KEY]: raw });
    const open = await openCampaign(o.storage, campaign, o.host);
    t.after(() => open.dispose());
    assert.ok(open.port.blocked);
    assert.equal(open.preset.read().preset, "balanced");
    open.port.save({ settings: { muted: true } });
    await flush();
    assert.equal(o.map.get(V2_KEY), raw);
    assert.ok(o.adapter.every(({ op }) => op === "read"));
  }
});

test("another tab's courier awards stay out of campaign observations during boot and later play", async t => {
  const o = origin();
  const stamp: LegacySignal = { kind: "storage", key: COURIER_KEY, newValue: '{"v":1,"mask":32}' };
  const opening = openCampaign(o.storage, campaign, o.host);
  for (const send of o.handlers) send(stamp);
  const open = await opening;
  t.after(() => open.dispose());
  for (const send of o.handlers) {
    send({ ...stamp, newValue: '{"v":1,"mask":48}' });
    send({ kind: "storage", key: V2_KEY, newValue: null });
    send({ kind: "focus" });
  }
  const seen = open.session.events().filter(e => e.kind === "observation");
  assert.deepEqual(seen.map(e => [e.signal, e.key]), [["storage", V2_KEY], ["focus", null]]);
  assert.ok(!JSON.stringify(open.session.events()).includes(COURIER_KEY));
  assert.equal(o.map.has(V2_KEY), false);
});

test("the upgrade watch subscribes before the first read, then the session starts from the loaded snapshot", async () => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof"], true) });
  let readsAtSubscribe = -1;
  const open = await openCampaign(o.storage, campaign, {
    listen: (handler) => { readsAtSubscribe = o.adapter.length; return o.host.listen(handler); },
  });
  assert.equal(readsAtSubscribe, 0);
  const sim = new Sim(open.port, "smart", ring);
  assert.deepEqual([...sim.durableFound], ["keep-roof"]);
  assert.equal(sim.snapshot().muted, true);
  assert.deepEqual(sim.gateFor("clouds"), { open: true, requiredCount: 3, missingCount: 0, missingIds: [], legacy: true });
  open.dispose();
});

test("awards and explicit settings reach V2 only; legacy keys are never read outside the adapter", async (t) => {
  const o = origin({
    [SAVE_KEY]: v1(["keep-roof"]),
    [PREFS_KEY]: JSON.stringify({ v: 1, volume: 0.8, reducedMotion: false, sensitivity: 1 }),
    [MIX_KEY]: JSON.stringify({ v: 1, music: 0.5, effects: 1 }),
    [GRAPHICS_KEY]: JSON.stringify({ v: 1, preset: "performance" }),
  });
  const open = await openCampaign(o.storage, campaign, o.host);
  t.after(() => open.dispose());
  const disposeAudio = installAudio(open.mix);
  t.after(disposeAudio);
  assert.deepEqual(useSound.getState().mix, { music: 0.5, effects: 1 });
  assert.equal(launchGraphics(open.preset), "performance");
  const sim = new Sim(open.port, "smart", ring);
  const before = new Map(o.map);

  earn(sim, "keep-courtyard");
  assert.equal(sim.mode, "crest");
  await flush();
  open.drain(sim);
  assert.ok(sim.durableFound.has("keep-courtyard"));
  const migrated = o.adapter.length;

  sim.updatePrefs({ volume: 0.3 });
  setChannel("music", 0.2);
  selectGraphics("high");
  sim.toggleMute();
  await flush();
  open.drain(sim);

  const saved = o.stored();
  assert.deepEqual(saved.stars, ["keep-roof", "keep-courtyard"]);
  assert.deepEqual(saved.settings, { muted: true, volume: 0.3, music: 0.2, effects: 1, sensitivity: 1, reducedMotion: false, preset: "high" });
  assert.equal(useGraphics.getState().preference.preset, "high");
  assert.deepEqual(Object.keys(saved).sort(), ["campaign", "completed", "legacyAccess", "migration", "revision", "settings", "stars", "v"]);
  for (const key of V1_KEYS) assert.equal(o.map.get(key), before.get(key), `${key} unchanged`);
  assert.deepEqual(o.outside, [], "nothing read or wrote the page's storage outside the adapter");
  assert.ok(o.adapter.every(({ key, op }) => op === "read" || key === V2_KEY), "the adapter writes only V2");
  const afterMigration = o.adapter.slice(migrated).filter(({ key }) => key === PREFS_KEY || key === MIX_KEY || key === GRAPHICS_KEY);
  assert.deepEqual(afterMigration, [], "no legacy preference reads after migration");
});

test("once V1 watching ends, no V1 key is read at all", async (t) => {
  const o = origin({ [SAVE_KEY]: v1([...LEGACY_CREST_IDS]) });
  const open = await openCampaign(o.storage, campaign, o.host);
  t.after(() => open.dispose());
  const sim = new Sim(open.port, "smart", ring);
  sim.updatePrefs({ sensitivity: 1.5 });
  await flush();
  open.drain(sim);
  assert.equal(o.stored().migration.watchV1, false);
  const mark = o.adapter.length;
  sim.toggleMute();
  await flush();
  open.drain(sim);
  await open.watch.settled();
  assert.deepEqual(o.adapter.slice(mark).filter(({ key }) => V1_KEYS.includes(key)), []);
  assert.equal(o.handlers.size, 0, "the upgrade watch released its listeners");
});

test("reload continues in Skykeep from the durable record", async () => {
  const o = origin();
  const first = await openCampaign(o.storage, campaign, o.host);
  const sim = new Sim(first.port, "smart", ring);
  earn(sim, "keep-courtyard");
  await flush();
  first.drain(sim);
  first.dispose();
  const again = await openCampaign(o.storage, campaign, o.host);
  const reloaded = new Sim(again.port, "smart", ring);
  assert.equal(reloaded.mode, "title");
  assert.equal(reloaded.level.id, "keep");
  assert.deepEqual([...reloaded.durableFound], ["keep-courtyard"]);
  again.dispose();
});

test("a denied write keeps the crest pending for gates, warns, and a retry confirms it", async () => {
  const o = origin({ [V2_KEY]: JSON.stringify({
    v: 2, campaign: "m3-16", revision: 1, stars: ["keep-roof", "meadow-summit"], legacyAccess: [],
    migration: { confirmedV1Ids: [], watchV1: true },
    settings: { muted: false, volume: 1, music: 0.65, effects: 1, sensitivity: 1, reducedMotion: false, preset: "balanced" }, completed: false,
  }) });
  const open = await openCampaign(o.storage, campaign, o.host);
  const sim = new Sim(open.port, "smart", ring);
  o.setLock("deny");
  earn(sim, "keep-courtyard");
  await flush();
  open.drain(sim);
  assert.equal(sim.saveWarning, SAVE_WARNINGS.coordination);
  assert.ok(!sim.durableFound.has("keep-courtyard"));
  assert.equal(sim.gateFor("clouds").open, true, "the pending crest still counts toward the gate");
  o.setLock("ok");
  sim.retrySave();
  await flush();
  open.drain(sim);
  assert.equal(sim.saveWarning, null);
  assert.ok(sim.durableFound.has("keep-courtyard"));
  assert.deepEqual(o.stored().stars, ["keep-roof", "meadow-summit", "keep-courtyard"]);
  open.dispose();
});

test("session events record the boot reconciliation, each request and its outcome in order", async () => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof"]) });
  const open = await openCampaign(o.storage, campaign, o.host);
  const sim = new Sim(open.port, "smart", ring);
  await flush();
  open.drain(sim);
  earn(sim, "keep-lookout");
  await flush();
  open.drain(sim);
  const kinds = open.session.events().map((e) => e.kind);
  assert.deepEqual(kinds.filter((k) => k === "request" || k === "outcome"), ["request", "outcome", "request", "outcome"]);
  open.dispose();
});

test("a recording keeps an entry for every tick", async (t) => {
  const o = origin();
  const open = await openCampaign(o.storage, campaign, o.host, 1, (_id, _kind, run) => run());
  t.after(() => open.dispose());
  for (let i = 0; i < 3; i++) open.session.tick();
  assert.deepEqual(open.session.events().filter((e) => e.kind === "tick").map((e) => e.tick), [1, 2, 3]);
});

test("an ordinary session counts ticks without keeping an entry for each", async (t) => {
  const o = origin();
  const open = await openCampaign(o.storage, campaign, o.host);
  t.after(() => open.dispose());
  await open.watch.settled();
  const before = open.session.events().length;
  const minute = 60 * 60;
  for (let i = 0; i < minute; i++) open.session.tick();
  assert.equal(open.session.events().length, before);
  open.session.command("pause");
  const last = open.session.events().at(-1)!;
  assert.deepEqual([last.kind, last.tick], ["command", minute]);
});

test("migrated Ember crests stay durable and count toward campaign gates", async () => {
  const o = origin({ [SAVE_KEY]: v1(["ember-vault", "ember-reds"]) });
  const open = await openCampaign(o.storage, campaign, o.host);
  const sim = new Sim(open.port, "smart", ring);
  assert.deepEqual([...sim.durableFound].sort(), ["ember-reds", "ember-vault"]);
  assert.deepEqual(sim.gateFor("clouds"), { open: true, requiredCount: 3, missingCount: 0, missingIds: [], legacy: true },
    "two V1 crests grant Ring access, with their original identities");
  sim.found = new Set([...sim.found, "keep-roof", "keep-courtyard"]);
  assert.equal(gateCount(sim), 4);
  open.dispose();
});

function gateCount(sim: Sim) {
  return sim.context.campaign.objectives.filter(({ id }) => sim.found.has(id)).length;
}


test("the integrated campaign opens Save V2 before any simulation exists", async () => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof"], true) });
  const logged: unknown[] = [];
  const boot = await bootIntegrated({}, { storage: o.storage, host: o.host, log: (summary) => logged.push(summary) });
  assert.ok(boot);
  assert.equal(boot.context.stage, "integrated");
  assert.deepEqual(boot.campaign.port.initial?.stars, ["keep-roof"], "the loaded snapshot reaches the session");
  assert.deepEqual(logged, [campaignSummary(boot.context)]);
  const sim = new Sim(boot.campaign.port, "smart", boot.context);
  assert.deepEqual([...sim.durableFound], ["keep-roof"]);
  assert.equal(sim.snapshot().muted, true);
  assert.deepEqual(o.outside, []);
  boot.campaign.dispose();
});

test("the integrated entry refuses obsolete selectors before reading storage", async () => {
  const o = origin({ [V2_KEY]: "{}", [SAVE_KEY]: v1(["keep-roof"]) });
  const deps = { storage: o.storage, host: o.host, log: () => undefined };
  await assert.rejects(bootIntegrated({ VITE_STARSTEP_REVIEW_STAGE: "ring" }, deps), /must not set/);
  await assert.rejects(bootIntegrated({ VITE_STARSTEP_REVIEW_STAGE: "crown", VITE_STARSTEP_REVIEW_ART: "illustrated" }, deps), /must not set/);
  assert.deepEqual(o.adapter, [], "a stored record never chooses the campaign");
  assert.equal(o.handlers.size, 0);
});

test("a stale mount releases its campaign and constructs nothing; the next mount converges", async (t) => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof"]) });
  const rejections: unknown[] = [];
  const onRejection = (reason: unknown) => { rejections.push(reason); };
  process.on("unhandledRejection", onRejection);
  t.after(() => { process.off("unhandledRejection", onRejection); });
  const deps = { storage: o.storage, host: o.host, log: () => undefined };
  const stale = new AbortController();
  const first = bootIntegrated({}, { ...deps, signal: stale.signal });
  stale.abort();
  assert.equal(await first, null);
  assert.equal(o.handlers.size, 0, "the stale mount released its listeners");
  const second = await bootIntegrated({}, deps);
  assert.ok(second);
  assert.deepEqual([...new Sim(second.campaign.port, "smart", second.context).durableFound], ["keep-roof"]);
  await second.campaign.watch.settled();
  second.campaign.dispose();
  await flush();
  assert.deepEqual(rejections, []);
  assert.equal(o.map.has(V2_KEY), false, "booting alone commits nothing; only awards and explicit settings do");
});

test("two mounted sessions changing different sound channels preserve both edits", async t => {
  const o = origin();
  const a = await openCampaign(o.storage, campaign, o.host);
  const b = await openCampaign(o.storage, campaign, o.host);
  t.after(() => { a.dispose(); b.dispose(); });
  a.mix.save("music", 0.15);
  await flush();
  b.mix.save("effects", 0.3);
  await flush();
  const loaded = JSON.parse(o.map.get(V2_KEY)!);
  assert.equal(loaded.settings.music, 0.15);
  assert.equal(loaded.settings.effects, 0.3);
  assert.deepEqual([...o.map.keys()], [V2_KEY]);
});
