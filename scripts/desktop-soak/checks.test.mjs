import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { assertIdentity, assertIntegratedSave, assertTurretView, createResourceCheck, integratedSection, soakBinding, verifyFirstClear } from "./checks.mjs";
import { createHash } from "node:crypto";


const section = integratedSection();
const hero = { model: "production", sha256: JSON.parse(readFileSync(new URL("../../qa/pip-import.json", import.meta.url))).runtime.sha256 };
const bind = () => ({ section, hero });

test("the soak refuses incomplete profiles and legacy selection variables before launching", () => {
  for (const args of [{ profile: "ring" }, { profile: "unknown" }, { hero: "study" }, { art: "graybox" }])
    assert.throws(() => soakBinding(args, undefined, {}), /integrated|production|illustrated/);
  assert.throws(() => soakBinding({}, undefined, { VITE_STARSTEP_REVIEW_ART: "graybox" }), /Remove/);
  assert.throws(() => soakBinding({}, undefined, { STARSTEP_GAME_ENTRY: "old" }), /Remove/);
});

test("the mounted route spans every course and the Crown finish", () => {
  const order = section.identity.courses.slice(1);
  assert.deepEqual(order, ["meadow", "clouds", "ember", "crown"]);
  assert.equal(section.finish, "sunwing-v1");
  assert.equal(section.firstClear.ticks, 14868);
  assert.equal(section.firstClear.finishTicks, 1757);
  assert.equal(section.gates.crown.x, 16.2);
  assert.ok(section.bounds.crown.back > section.bounds.crown.front);
  const record = { state: { mode: "play", course: "crown" }, review: section.identity,
    assets: { saveVersion: "2", pipModel: hero.model, pipSha256: hero.sha256, skykeep: null,
      ringArt: null, emberArt: null, crownArt: "illustrated", musicSha256: [] } };
  assertIdentity(record, hero, section);
  for (const patch of [{ crownArt: null }, { crownArt: "fallback" }, { pipSha256: "0".repeat(64) }, { pipModel: "craft" }, { saveVersion: "1" }]) {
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
  const { section } = bind();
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

test("an M3 run checks the live course set, treatment, production GLB digest and ready state on every renderer", () => {
  const { hero, section } = bind();
  const record = grounded();
  assert.match(section.music.keep[0], /^[0-9a-f]{64}$/);
  assert.notDeepEqual(section.music.keep, section.music.meadow);
  assert.deepEqual(section.music.clouds, []);
  assert.doesNotThrow(() => assertIdentity({ ...record, state: { ...record.state, mode: "title" },
    assets: { ...record.assets, musicSha256: [] } }, hero, section));
  const check = createResourceCheck(hero, section);
  assert.doesNotThrow(() => check.compare(record, record, 0));
  for (const mutate of [
    (item) => { item.review = null; },
    (item) => { item.review.campaign = "wrong"; },
    (item) => { item.review.stage = "ember"; },
    (item) => { item.review.treatment = "graybox"; },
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
    (item) => { item.assets.skykeep = "loading"; },
  ]) {
    const bad = structuredClone(record);
    mutate(bad);
    assert.throws(() => check.compare(record, bad, 1));
    assert.throws(() => check.compare(bad, bad, 1));
  }
  assert.throws(() => assertIdentity(record, { model: "craft" }, null));
});


for (const [course, field] of [["clouds", "ringArt"], ["ember", "emberArt"], ["crown", "crownArt"]]) {
  test(course + " must be illustrated and have the right bound music", () => {
    const point = grounded();
    point.state.course = course;
    Object.assign(point.assets, { skykeep: null, [field]: "illustrated", musicSha256: section.music[course] });
    assertIdentity(point, hero, section);
    for (const value of [null, "loading", "fallback"]) {
      assert.throws(() => assertIdentity({ ...point, assets: { ...point.assets, [field]: value } }, hero, section));
    }
  });
}

function grounded(textures = 44, geometries = 51) {
  return {
    state: { course: "keep", mode: "play", support: 0, grounded: true,
      x: 0, y: .58, z: 16, vx: 0, vy: 0, vz: 0 },
    review: section.identity,
    assets: { skykeep: "illustrated", pipModel: hero.model, pipSha256: hero.sha256, saveVersion: "2",
      ringArt: null, emberArt: null, crownArt: null, musicSha256: section.music.keep },
    camera: { eye: { x: 0, y: 2.79, z: 21.41 }, look: { x: 0, y: 1, z: 16 }, fov: 52, aspect: 1.6 },
    renderer: "hardware", canvas: [1280, 800], viewport: [1280, 800, 1],
    metrics: { textures, geometries },
  };
}

test("an impostor or failed hero readback cannot qualify on remount", () => {
  const other = grounded();
  other.assets.pipModel = "craft";
  const valid = grounded();
  const resource = createResourceCheck(hero, section);
  assert.throws(() => resource.compare(other, other, 0));
  assert.doesNotThrow(() => resource.compare(valid, valid, 0));
  assert.throws(() => resource.compare(valid, other, 0));
  valid.assets.pipSha256 = "0".repeat(64);
  assert.throws(() => resource.compare(valid, valid, 1));
});

test("the narrow turret control rejects the wide pennant view and a different lifetime's camera", () => {
  const narrow = grounded();
  narrow.camera.eye = { x: 0, y: 2.031682338211315, z: 21.605856897301503 };
  const wide = grounded();
  wide.camera.eye = { x: 0, y: .1482026449004844, z: 21.63599514423544 };
  assert.doesNotThrow(() => assertTurretView(narrow, structuredClone(narrow), hero, section));
  assert.throws(() => assertTurretView(wide, wide, hero, section), /narrow turret/);
  assert.throws(() => assertTurretView(grounded(), narrow, hero, section), /narrow turret/);
  const different = structuredClone(narrow);
  different.camera.eye.y += 1e-8;
  assert.throws(() => assertTurretView(different, narrow, hero, section), /lifetimes/);
});

test("a falling count cannot seed a session or remount baseline", () => {
  for (const transient of [grounded(45), grounded(44, 52)]) {
    const check = createResourceCheck(hero, section);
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
    const check = createResourceCheck(hero, section);
    assert.deepEqual(check.compare(grounded(), increased, 0).map((sample) => sample.growth), [false, true]);
    assert.deepEqual(check.baselines, {});
    assert.deepEqual(check.perRenderer, {});
    check.compare(increased, increased, 0);
    assert.equal(check.compare(grounded(), increased, 0)[1].growth, true);
  }
});

test("strict growth applies across restorations and within a lower-count renderer", () => {
  const check = createResourceCheck(hero, section);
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
  const check = createResourceCheck(hero, section);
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
  const canvas = { isConnected: true, dataset: { pipModel: hero.model, skykeep: "loading", saveVersion: "2", campaign: JSON.stringify(section.identity) }, getContext: () => null };
  let now = 0;
  let traces = 0;
  const window = {
    __soakSection: { ...section, hero, music: { keep: [] } }, __pipProof: { observed: hero.sha256 },
    addEventListener() {},
    __controlsTest: { snapshot: () => scene.state },
    __starstepRender: () => scene.metrics,
    __starstepQA: {
      startTrace() { traces++; },
      stopTrace: () => ({ content: section.identity.content, resources: [{ ...scene.state, camera: scene.camera, counts: scene.metrics }] }),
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
  // Simulated frames can outrun WebCrypto when other suites occupy the CPU.
  // Keep the real digest, but finish it before advancing the synthetic clock.
  const digests = [];
  const subtle = { digest(...args) {
    const pending = globalThis.crypto.subtle.digest(...args);
    digests.push(pending);
    return pending;
  } };
  const canvas = { isConnected: true, dataset: { campaign: JSON.stringify(section.identity), skykeep: "illustrated", saveVersion: "2",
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
    AudioContext: Context, __pipProof: { observed: hero.sha256 }, __soakSection: { ...section, hero },
    addEventListener() {}, __controlsTest: { snapshot: () => scene.state },
    __starstepRender: () => scene.metrics,
    __starstepQA: { startTrace() {}, stopTrace: () => ({ content: section.identity.content,
      resources: [{ ...scene.state, camera: scene.camera, counts: scene.metrics }] }) },
  };
  let now = 0;
  runInNewContext(readFileSync(new URL("probe.js", import.meta.url), "utf8"), {
    window, crypto: { subtle }, OscillatorNode: class { start() {} }, AudioBufferSourceNode: Source,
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
    await Promise.all(digests.splice(0));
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
  const checks = createResourceCheck(hero, section);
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
    __soakSection: { ...section, hero },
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
