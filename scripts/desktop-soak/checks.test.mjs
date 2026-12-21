import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { assertCampaign, assertIdentity, assertIntegratedSave, assertTurretView, createResourceCheck, m2Ids, soakBinding, verifyFirstClear } from "./checks.mjs";
import { createHash } from "node:crypto";

const sectionArgs = { profile: "ring", hero: "study", art: "graybox" };
const bind = (args = sectionArgs) => soakBinding(args, undefined, {});

test("M3 sections select legal fixtures, V2, navigation and two warm tours from the named bindings", () => {
  const ring = bind();
  const ember = bind({ ...sectionArgs, profile: "ember" });
  assert.deepEqual(ring.order, ["meadow", "clouds"]);
  assert.deepEqual(ember.order, ["meadow", "clouds", "ember"]);
  assert.equal(ring.warmup, 4);
  assert.equal(ember.warmup, 6);
  assert.equal(ring.section.identity.includedIds.length, 11);
  assert.equal(ember.section.identity.includedIds.length, 15);
  assert.equal(ring.section.gates.ember, undefined);
  assert.equal(ember.section.gates.ember.x, 8);
  assert.equal(ember.section.bounds.ember.back, 8);
  assert.equal(ring.section.skykeep, null);
  assert.equal(ring.section.identity.campaign, "m3-16");
  assert.notEqual(ring.section.inputs, ember.section.inputs);
  assert.equal(ring.env.VITE_STARSTEP_REVIEW_STAGE, "ring");
  assert.equal(ember.env.VITE_STARSTEP_REVIEW_ART, "graybox");
  assert.equal(ember.hero.model, "craft");
  assert.match(ring.hero.sha256, /^[0-9a-f]{64}$/);
  assert.match(ring.scope, /course evidence/i);
  const m2 = bind({ profile: "m2-study" });
  assert.equal(m2.section, null);
  assert.equal(m2.warmup, 6);
  assert.deepEqual(m2.order, ["meadow", "clouds", "ember"]);
});

test("unknown, undeclared, incomplete and conflicting section profiles cannot fall back to M2", () => {
  for (const changes of [
    { profile: "unknown" }, { profile: "m2-study" }, { hero: undefined }, { hero: "craft" },
    { art: undefined }, { art: "stage7" }, { profile: "crown", hero: undefined },
    { profile: "integrated" }, { profile: "integrated", art: "illustrated", hero: undefined },
  ]) assert.throws(() => bind({ ...sectionArgs, ...changes }));
  assert.throws(() => soakBinding(sectionArgs, undefined, { VITE_STARSTEP_REVIEW_STAGE: "ember" }));
  assert.throws(() => soakBinding({ profile: "m2-study" }, undefined, { VITE_STARSTEP_REVIEW_ART: "graybox" }));
  assert.throws(() => soakBinding({ profile: "m2-production" }, undefined, { STARSTEP_GAME_ENTRY: "integrated" }));
  assert.throws(() => soakBinding(sectionArgs, undefined, { STARSTEP_GAME_ENTRY: "m2" }));
});

test("D17 evidence distinguishes the complete local entry from a Crown review", () => {
  const options = { profile: "integrated", art: "illustrated", hero: "study" };
  const { section, order, warmup, env, hero } = bind(options);
  const review = bind({ ...options, profile: "crown" });
  assert.equal(env.STARSTEP_GAME_ENTRY, "integrated");
  assert.equal(env.VITE_STARSTEP_REVIEW_STAGE, "");
  assert.equal(review.env.VITE_STARSTEP_REVIEW_STAGE, "crown");
  assert.notEqual(section.identity.revision, review.section.identity.revision);
  assert.deepEqual(order, ["meadow", "clouds", "ember", "crown"]);
  assert.equal(warmup, 8);
  assert.equal(section.finish, "sunwing-v1");
  assert.equal(section.firstClear.ticks, 14868);
  assert.equal(section.firstClear.finishTicks, 1757);
  assert.equal(section.gates.crown.x, 16.2);
  assert.ok(section.bounds.crown.back > section.bounds.crown.front);
  const record = { state: { mode: "play", course: "crown" }, review: section.identity,
    assets: { pipModel: hero.model, pipSha256: hero.sha256, skykeep: null,
      ringArt: null, emberArt: null, crownArt: "illustrated", musicSha256: [] } };
  assertIdentity(record, hero, section);
  assert.throws(() => assertIdentity(record, hero, review.section));
  for (const patch of [{ crownArt: null }, { crownArt: "fallback" }, { pipSha256: "0".repeat(64) }, { pipModel: "production" }]) {
    assert.throws(() => assertIdentity({ ...record, assets: { ...record.assets, ...patch } }, hero, section));
  }
});

test("the mounted tour verifies the individual summit inputs even when the claimed digest is unchanged", () => {
  const finishTicks = [{ keys: ["KeyW"] }, { keys: [], command: "continue" }];
  const firstClear = {
    ticks: 10, traceDigest: "1234abcd", finishTicks: 2,
    finishSHA256: createHash("sha256").update(JSON.stringify(finishTicks)).digest("hex"),
    awards: [{ id: "crown-finale", tick: 9 }], displays: ["victory"], save: { revision: 16 },
  };
  const fixture = { ...firstClear, finishTicks, persisted: firstClear.save };
  verifyFirstClear(fixture, firstClear);
  for (const patch of [{ ticks: 11 }, { traceDigest: "1234abce" }, { awards: [] }, { displays: [] },
    { finishTicks: [{ keys: ["KeyD"] }, finishTicks[1]] }, { persisted: { revision: 15 } }]) {
    assert.throws(() => verifyFirstClear({ ...fixture, ...patch }, firstClear));
  }
});

test("D17 evidence requires all IDs and a confirmed V2 readback after a mounted tour", () => {
  const { section } = bind({ profile: "integrated", art: "illustrated", hero: "study" });
  const ids = section.identity.includedIds;
  const observation = stars => {
    const stored = { v: 2, campaign: "m3-16", revision: 17, completed: true, stars, settings: section.settings,
      migration: { confirmedV1Ids: [], watchV1: true }, legacyAccess: [] };
    return { persisted: stored, durable: structuredClone(stored), pending: {}, verified: true };
  };
  const victory = observation(ids.filter(id => !id.endsWith("-mastery")));
  assert.deepEqual(assertIntegratedSave(victory, section, false), { saved: 13, complete: false });
  assert.throws(() => assertIntegratedSave(victory, section));
  const full = observation(ids);
  assert.deepEqual(assertIntegratedSave(full, section), { saved: 16, complete: true });
  for (const invalid of [
    observation(ids.filter(id => id !== "crown-finale")),
    observation(ids.map(id => id === "ember-vault" ? "crown-finale" : id)),
    observation(ids.map(id => id === "keep-roof" ? "unknown" : id)),
    { ...full, pending: { settings: { muted: true } } }, { ...full, pending: { earned: ["crown-finale"] } },
    { ...full, verified: false }, { ...full, durable: victory.durable },
  ]) assert.throws(() => assertIntegratedSave(invalid, section, false));
  for (const patch of [{ v: 1 }, { completed: false }, { settings: { ...section.settings, muted: true } }]) {
    const invalid = { ...full.persisted, ...patch };
    assert.throws(() => assertIntegratedSave({ ...full, persisted: invalid, durable: invalid }, section));
  }
  assert.throws(() => assertIntegratedSave(full, { ...section,
    identity: { ...section.identity, courses: section.identity.courses.slice(0, 4) } }));
});

test("an M3 run checks the live course set, treatment, study GLB digest and ready state on every renderer", () => {
  const { hero, section } = bind();
  const record = { ...grounded(), review: section.identity, assets: {
    skykeep: null, pipModel: "craft", pipSha256: hero.sha256, musicSha256: section.music.keep, ringArt: null, emberArt: null,
  } };
  assert.match(section.music.keep[0], /^[0-9a-f]{64}$/);
  assert.notDeepEqual(section.music.keep, section.music.meadow);
  assert.deepEqual(section.music.clouds, []);
  assert.doesNotThrow(() => assertIdentity({ ...record, state: { ...record.state, mode: "title" },
    assets: { ...record.assets, musicSha256: [] } }, hero, section));
  const check = createResourceCheck(hero, section);
  assert.doesNotThrow(() => check.compare(record, record, 0));
  for (const mutate of [
    (item) => { item.review = null; },
    (item) => { item.review.campaign = "m2"; },
    (item) => { item.review.stage = "ember"; },
    (item) => { item.review.treatment = "illustrated"; },
    (item) => { item.review.courses.push("ember"); },
    (item) => { item.review.includedIds.pop(); },
    (item) => { item.review.content = "changed"; },
    (item) => { item.review.assetDigest = "unmatched"; },
    (item) => { item.state.course = "ember"; },
    (item) => { item.assets.pipModel = "procedural"; },
    (item) => { item.assets.pipSha256 = "0".repeat(64); },
    (item) => { item.assets.musicSha256 = []; },
    (item) => { item.assets.musicSha256 = section.music.meadow; },
    (item) => { item.assets.musicSha256 = [...section.music.meadow, ...section.music.keep]; },
    (item) => { item.assets.skykeep = "illustrated"; },
  ]) {
    const bad = structuredClone(record);
    mutate(bad);
    assert.throws(() => check.compare(record, bad, 1));
    assert.throws(() => check.compare(bad, bad, 1));
  }
  assert.throws(() => assertIdentity(record, { model: "craft" }, null));
});

test("an illustrated section cannot qualify a renderer with pending, fallback or stale course art", () => {
  const { hero, section } = bind({ ...sectionArgs, profile: "ember", art: "illustrated" });
  const record = { state: { course: "ember", mode: "play" }, review: section.identity, assets: {
    skykeep: null, pipModel: "craft", pipSha256: hero.sha256, musicSha256: [], ringArt: null, emberArt: "illustrated",
  } };
  assert.doesNotThrow(() => assertIdentity(record, hero, section));
  for (const assets of [{ emberArt: null }, { emberArt: "loading" }, { emberArt: "fallback" }, { ringArt: "illustrated" }]) {
    assert.throws(() => assertIdentity({ ...record, assets: { ...record.assets, ...assets } }, hero, section));
  }
  const ring = bind({ ...sectionArgs, art: "illustrated" });
  const ringRecord = { state: { course: "clouds", mode: "play" }, review: ring.section.identity, assets: {
    skykeep: null, pipModel: "craft", pipSha256: ring.hero.sha256, musicSha256: [], ringArt: "illustrated", emberArt: null,
  } };
  assert.doesNotThrow(() => assertIdentity(ringRecord, ring.hero, ring.section));
  for (const ringArt of [null, "loading", "fallback"]) {
    assert.throws(() => assertIdentity({ ...ringRecord, assets: { ...ringRecord.assets, ringArt } }, ring.hero, ring.section));
  }
  assert.throws(() => assertIdentity({
    ...ringRecord, state: { course: "keep", mode: "play" },
    assets: { ...ringRecord.assets, skykeep: ring.section.skykeep, musicSha256: ring.section.music.keep },
  }, ring.hero, ring.section));
});

test("a V1 record of the same size, out-of-section IDs, pending writes and stale settings fail the V2 tour", () => {
  const { section } = bind();
  const found = [...section.identity.includedIds].sort();
  const valid = {
    ...fixture(11), identity: section.identity, content: section.identity.content, inputs: section.inputs, ticks: section.ticks,
    pending: {}, awards: found.map((id) => ({ id })), expected: { found },
    result: { ...fixture(11).result, found, durableFound: found, health: 8, pendingConfirm: null },
    portals: ["clouds"],
    persisted: { v: 2, campaign: "m3-16", revision: 11, stars: found, completed: false, settings: section.settings,
      legacyAccess: [], migration: { confirmedV1Ids: [], watchV1: true } },
  };
  assert.doesNotThrow(() => assertCampaign(valid, section));
  // A matching but incomplete fixture and build must also fail.
  const impostor = structuredClone({ fixture: valid, section });
  impostor.section.identity.includedIds = m2Ids;
  impostor.fixture.expected.found = impostor.fixture.result.found = impostor.fixture.result.durableFound = m2Ids;
  impostor.fixture.persisted.stars = m2Ids;
  impostor.fixture.awards = m2Ids.map((id) => ({ id }));
  assert.throws(() => assertCampaign(impostor.fixture, impostor.section));
  for (const mutate of [
    (f) => { f.portals = []; },
    (f) => { f.result.pendingConfirm = { token: 1 }; },
    (f) => { f.result.health = 6; },
    (f) => { f.persisted.migration.watchV1 = false; },
    (f) => { f.persisted = fixture(11).persisted; },
    (f) => { f.persisted.stars = [...found.slice(1), "ember-secret"]; },
    (f) => { f.persisted.stars = [...found, found[0]]; },
    (f) => { f.result.durableFound = []; },
    (f) => { f.awards.pop(); },
    (f) => { f.pending = { earned: ["clouds-far"] }; },
    (f) => { f.persisted.settings.muted = true; },
    (f) => { f.persisted.completed = true; },
    (f) => { f.persisted.legacyAccess = ["clouds"]; },
    (f) => { f.inputs = "drift"; },
  ]) {
    const bad = structuredClone(valid);
    mutate(bad);
    assert.throws(() => assertCampaign(bad, section));
  }
});

function fixture(count) {
  const found = m2Ids.slice(0, count);
  return {
    verified: true, startSave: null, expected: { found },
    result: { found, durableFound: found, mode: "play", course: "keep", saveWarning: null },
    persisted: { v: 1, stars: found.slice().reverse(), muted: false },
  };
}

test("the verified empty-save campaign must persist all eleven different earned crests", () => {
  const valid = fixture(11);
  assert.doesNotThrow(() => assertCampaign(valid));
  assert.throws(() => assertCampaign(fixture(8)));
  const impostor = fixture(11);
  impostor.expected.found[0] = "clouds-fake";
  impostor.persisted.stars = impostor.expected.found.slice();
  assert.throws(() => assertCampaign(impostor));
  assert.throws(() => assertCampaign({ ...valid, persisted: { ...valid.persisted, v: 2 } }));
  assert.throws(() => assertCampaign({ ...valid, verified: false }));
  assert.throws(() => assertCampaign({ ...valid, startSave: valid.persisted }));
  const unexpected = fixture(11);
  unexpected.persisted.stars[0] = "wrong-crest";
  assert.throws(() => assertCampaign(unexpected));
  const repeated = fixture(11);
  repeated.persisted.stars[0] = repeated.persisted.stars[1];
  assert.throws(() => assertCampaign(repeated));
});

function grounded(textures = 44, geometries = 51) {
  return {
    state: { course: "keep", mode: "play", support: 0, grounded: true,
      x: 0, y: .58, z: 16, vx: 0, vy: 0, vz: 0 },
    assets: { skykeep: "illustrated", pipModel: "craft" },
    camera: { eye: { x: 0, y: 2.79, z: 21.41 }, look: { x: 0, y: 1, z: 16 }, fov: 52, aspect: 1.6 },
    renderer: "hardware", canvas: [1280, 800], viewport: [1280, 800, 1],
    metrics: { textures, geometries },
  };
}

test("the soak must keep study and production assets distinct on both samples and on remount", () => {
  const study = grounded();
  const production = { model: "production", sha256: "f".repeat(64) };
  const next = grounded();
  next.assets = { ...next.assets, pipModel: "production", pipSha256: production.sha256 };
  const resource = createResourceCheck(production);
  assert.throws(() => resource.compare(study, study, 0));
  assert.doesNotThrow(() => resource.compare(next, next, 0));
  assert.throws(() => createResourceCheck().compare(next, next, 0));
  assert.throws(() => resource.compare(next, study, 0));
  next.assets.pipSha256 = "0".repeat(64);
  assert.throws(() => resource.compare(next, next, 1));
});

test("the narrow turret control rejects the wide pennant view and a different lifetime's camera", () => {
  const narrow = grounded();
  narrow.camera.eye = { x: 0, y: 2.031682338211315, z: 21.605856897301503 };
  const wide = grounded();
  wide.camera.eye = { x: 0, y: .1482026449004844, z: 21.63599514423544 };
  assert.doesNotThrow(() => assertTurretView(narrow, structuredClone(narrow)));
  assert.throws(() => assertTurretView(wide, wide), /narrow turret/);
  assert.throws(() => assertTurretView(grounded(), narrow), /narrow turret/);
  const different = structuredClone(narrow);
  different.camera.eye.y += 1e-8;
  assert.throws(() => assertTurretView(different, narrow), /lifetimes/);
});

test("a falling count cannot seed a session or remount baseline", () => {
  for (const transient of [grounded(45), grounded(44, 52)]) {
    const check = createResourceCheck();
    assert.throws(() => check.compare(transient, grounded(), 0), /unsettled/);
    assert.deepEqual(check.baselines, {});
    assert.deepEqual(check.perRenderer, {});
    check.compare(grounded(), grounded(), 0);
    assert.throws(() => check.compare(transient, grounded(), 1), /unsettled/);
    assert.equal(check.perRenderer[1], undefined);
    assert.deepEqual(check.compare(transient, transient, 1).map((sample) => sample.growth), [true, true]);
  }
});

test("a rise inside the first warmed pair is immediately flagged without accepting a baseline", () => {
  for (const increased of [grounded(45), grounded(44, 52)]) {
    const check = createResourceCheck();
    assert.deepEqual(check.compare(grounded(), increased, 0).map((sample) => sample.growth), [false, true]);
    assert.deepEqual(check.baselines, {});
    assert.deepEqual(check.perRenderer, {});
    check.compare(increased, increased, 0);
    assert.equal(check.compare(grounded(), increased, 0)[1].growth, true);
  }
});

test("strict growth applies across restorations and within a lower-count renderer", () => {
  const check = createResourceCheck();
  const pair = (record, generation) => check.compare(record, structuredClone(record), generation).map((s) => s.growth);
  assert.deepEqual(pair(grounded(), 0), [false, false]);
  assert.deepEqual(pair(grounded(45), 0), [true, true]);
  assert.deepEqual(pair(grounded(), 1), [false, false]);
  assert.deepEqual(pair(grounded(45), 2), [true, true]);
  assert.deepEqual(pair(grounded(44, 52), 3), [true, true]);
  assert.deepEqual(pair(grounded(43), 4), [false, false]);
  assert.deepEqual(pair(grounded(), 4), [true, true]);
  assert.equal(check.baselines["keep/play"].textures, 44);
});

test("loading assets, changed camera, movement and unmatched supports fail instead of shifting the baseline", () => {
  const check = createResourceCheck();
  check.compare(grounded(), grounded(), 0);
  for (const mutate of [
    (item) => { item.assets.skykeep = "loading"; },
    (item) => { item.assets.pipModel = "procedural"; },
    (item) => { item.camera.eye.y = 2.03; },
    (item) => { item.state.vz = -.1; },
    (item) => { item.state.support = 3; },
    (item) => { item.state.grounded = false; },
    (item) => { item.canvas[0] = 900; },
  ]) {
    const bad = grounded();
    mutate(bad);
    assert.throws(() => check.compare(bad, bad, 1));
    assert.throws(() => check.compare(grounded(), bad, 1));
  }
  assert.equal(check.compare(grounded(45), grounded(45), 1)[0].growth, true);
});

test("the page probe waits for submitted illustrations, keeps loading peaks and rejects fallback", async () => {
  const frames = [];
  const scene = grounded();
  const canvas = { isConnected: true, dataset: { pipModel: "craft", skykeep: "loading" }, getContext: () => null };
  let now = 0;
  let traces = 0;
  const window = {
    addEventListener() {},
    __controlsTest: { snapshot: () => scene.state },
    __starstepRender: () => scene.metrics,
    __starstepQA: {
      startTrace() { traces++; },
      stopTrace: () => ({ resources: [{ ...scene.state, camera: scene.camera, counts: scene.metrics }] }),
    },
  };
  runInNewContext(readFileSync(new URL("probe.js", import.meta.url), "utf8"), {
    window, document: { addEventListener() {}, querySelector: () => canvas },
    location: { hostname: "127.0.0.1", port: "8092" }, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
    requestAnimationFrame: (callback) => frames.push(callback),
    performance: { now: () => now, getEntriesByType: () => [] },
  });
  async function render(count) {
    for (let i = 0; i < count; i++) {
      now += 17;
      scene.state.tick = now / 1000;
      for (const callback of frames.splice(0)) callback(now);
      await new Promise((resolve) => setImmediate(resolve));
    }
  }
  const sample = window.__desktopSoak.settledResources("keep");
  scene.metrics = { textures: 50, geometries: 55 };
  await render(6);
  assert.equal(traces, 0);
  scene.metrics = { textures: 44, geometries: 51 };
  canvas.dataset.skykeep = "illustrated";
  await render(2);
  assert.equal(traces, 0);
  await render(22);
  assert.equal(traces, 0, "illustrated art alone cannot settle a shaking camera");
  await render(5);
  const result = await sample;
  assert.equal(traces, 1);
  assert.ok(result.state.tick - result.groundedAt >= 0.52);
  assert.equal(result.assets.skykeep, "illustrated");
  assert.equal(result.metrics.textures, 44);
  assert.equal(result.transientMaximums.textures, 50);
  canvas.dataset.skykeep = "fallback";
  const rejected = assert.rejects(window.__desktopSoak.settledResources("keep"), /fallback/);
  await render(1);
  await rejected;
});

test("M3 waits for the bound music to decode and start, ignoring silent titles and unrelated foley", async () => {
  const { section, hero } = bind();
  const scene = grounded();
  const frames = [];
  const canvas = { isConnected: true, dataset: { review: JSON.stringify(section.identity),
    pipModel: hero.model, pipDigest: hero.sha256 }, getContext: () => null };
  class Context {
    state = "running";
    addEventListener() {}
    async decodeAudioData(bytes) {
      if (!bytes.byteLength) throw Error("bad file");
      return {};
    }
  }
  class Source extends EventTarget {
    loop = true;
    start() {}
  }
  const window = {
    AudioContext: Context, __soakSection: { ...section, hero },
    addEventListener() {}, __controlsTest: { snapshot: () => scene.state },
    __starstepRender: () => scene.metrics,
    __starstepQA: { startTrace() {}, stopTrace: () => ({ content: section.identity.content,
      resources: [{ ...scene.state, camera: scene.camera, counts: scene.metrics }] }) },
  };
  let now = 0;
  runInNewContext(readFileSync(new URL("probe.js", import.meta.url), "utf8"), {
    window, crypto: globalThis.crypto, OscillatorNode: class { start() {} }, AudioBufferSourceNode: Source,
    document: { addEventListener() {}, querySelectorAll: () => [], querySelector: () => canvas },
    location: { hostname: "127.0.0.1", port: "8092" }, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
    requestAnimationFrame: (callback) => frames.push(callback), performance: { now: () => now, getEntriesByType: () => [] },
  });
  const render = async (ms) => {
    now += ms;
    scene.state.tick = now / 1000;
    for (const fn of frames.splice(0)) fn(now);
    await new Promise((resolve) => setImmediate(resolve));
  };
  const d = window.__desktopSoak;
  scene.state.mode = "title";
  const title = d.readyTitle();
  await render(17);
  assert.deepEqual([...(await title).assets.musicSha256], []);
  scene.state.mode = "play";
  const ctx = new window.AudioContext();
  const track = async (name) => {
    const data = readFileSync(new URL("../../src/game/music/" + name + ".mp3", import.meta.url));
    const source = new Source();
    source.context = ctx;
    source.buffer = await ctx.decodeAudioData(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
    return source;
  };
  const missing = async () => {
    const outcome = d.settledResources("keep").then(() => "accepted", (error) => error.message);
    // Let the stationary camera settle first. A single late frame would time
    // out even if the probe had wrongly accepted the soundtrack.
    for (let i = 0; i < 7; i++) await render(200);
    await render(16000);
    assert.match(await outcome, /failed to settle/);
  };
  await assert.rejects(ctx.decodeAudioData(new ArrayBuffer(0)), /bad file/);
  await missing();
  (await track("foley")).start();
  const keep = await track("skykeep");
  await missing(); // decoded but never started
  const wrong = await track("meadow");
  wrong.start();
  await missing();
  wrong.dispatchEvent(new Event("ended"));
  keep.start();
  const ready = d.settledResources("keep");
  for (let i = 0; i < 40; i++) await render(200);
  await render(16000); // resolve a missing success as a bounded failure
  assert.deepEqual([...(await ready).assets.musicSha256], section.music.keep);
  keep.dispatchEvent(new Event("ended"));
  await missing();
});

test("additional live shader programs fail a warm comparison even when mesh and texture counts stay level", () => {
  const checks = createResourceCheck({ model: "craft" });
  const sample = programs => {
    const point = grounded();
    point.metrics.programs = programs;
    return point;
  };
  assert.deepEqual(checks.compare(sample(8), sample(8), 0).map(s => s.growth), [false, false]);
  assert.deepEqual(checks.compare(sample(8), sample(9), 0).map(s => s.growth), [false, true]);
  assert.deepEqual(checks.compare(sample(9), sample(9), 1).map(s => s.growth), [true, true]);
  assert.throws(() => checks.compare(sample(8), grounded(), 1));
});

test("integrated remount preserves the literal campaignTour=1 on the installed router", async () => {
  const { defaultStringifySearch } = await import("@tanstack/react-router");
  const frames = [];
  let query, canvas = { isConnected: true };
  const window = {
    addEventListener() {},
    __soakSection: { finish: true, identity: {}, music: {} },
    __TSR_ROUTER__: { async navigate({ to, search }) {
      if (to !== "/") { canvas.isConnected = false; return; }
      query = new URLSearchParams(defaultStringifySearch(search));
      canvas = { isConnected: true };
      window.__controlsTest = { snapshot: () => ({ mode: "title" }) };
    } },
  };
  runInNewContext(readFileSync(new URL("probe.js", import.meta.url), "utf8"), {
    window, document: { addEventListener() {}, querySelector: () => canvas, querySelectorAll: () => [] },
    location: { hostname: "127.0.0.1", port: "8092" },
    requestAnimationFrame: callback => frames.push(callback),
    performance: { now: () => 0, getEntriesByType: () => [], timeOrigin: 123 },
  });
  const remount = window.__desktopSoak.remount();
  for (let i = 1; i <= 5; i++) {
    await new Promise(resolve => setImmediate(resolve));
    for (const draw of frames.splice(0)) draw(16 * i);
  }
  const result = await remount;
  assert.equal(result.timeOrigin, 123);
  assert.equal(query.get("campaignTour"), "1");
  assert.equal(query.get("diag"), "1");
});
