// Local browser replay of D13 inputs. Nothing in this harness ships in the review.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { Box3, Ray, Vector3 } from "three";
import { buildEmber } from "../src/game/content/ember.ts";
import { chimneyApproach, emberApproach, emberRoutes, otherVaultExit, practiceClimb, revisitEmber, sectionTicks } from "../src/game/m3-routes.ts";
import { playFresh } from "../src/game/tests/m3-play.ts";
import { nearRectIntersectsAabb } from "../src/game/view-clip.ts";
import { replayDigest } from "../src/game/replay-recording.ts";
import { checkedUrl } from "./browser-guard.mjs";

const [paintedUrl, baselineUrl, label = "ember-study", only] = process.argv.slice(2);
assert.ok(paintedUrl && baselineUrl && /^[a-z0-9-]+$/.test(label),
  "Usage: ember-study.mjs <illustrated origin> <graybox origin> [evidence-name] [desktop|portrait|landscape|diagnostics]");
const dir = join("artifacts", "game-qa", label);
mkdirSync(dir);
const variants = [["illustrated", checkedUrl(paintedUrl)], ["graybox", checkedUrl(baselineUrl)]];
const layouts = [
  { name: "desktop", width: 1280, height: 800, touch: false },
  { name: "portrait", width: 390, height: 844, touch: true },
  { name: "landscape", width: 844, height: 390, touch: true },
].filter(({ name }) => !only || name === only);
assert.ok(layouts.length || only === "diagnostics", "Unknown layout");

const canvas = page => page.locator('canvas[aria-label="Starstep playfield"]');
const action = (page, name) => page.locator(`[data-pause-action="${name}"]`).filter({ visible: true });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const snapshot = page => page.evaluate(() => window.__controlsTest.snapshot());
const save = page => page.evaluate(() => JSON.parse(localStorage.getItem("starstep-save-v2")));
const kitUrl = (url, kit) => new RegExp(`/(?:${kit}-[^/]+\\.js|art/${kit}\\.ts)(?:\\?|$)`).test(url);
const due = (page, keys) => page.evaluate(ticks => window.__emberClock.advance(ticks), keys);
const hub = page => button(page, "Return to Skykeep").click();
const pause = page => button(page, "Pause").click();
const practice = [...sectionTicks([57, "KeyW"], [20]), ...practiceClimb];
const { solids } = buildEmber().level;
const solidBoxes = solids.map(({ min, max }) => new Box3(new Vector3(...min), new Vector3(...max)));

function installClock() {
  const realFrame = window.requestAnimationFrame.bind(window);
  const cancelFrame = window.cancelAnimationFrame.bind(window);
  const callbacks = new Map();
  let now = 0, sequence = 0;
  let held = new Set();
  window.requestAnimationFrame = callback => {
    const id = ++sequence;
    const real = realFrame(() => {
      if (!callbacks.delete(id)) return;
      callback(now);
    });
    callbacks.set(id, { callback, real });
    return id;
  };
  window.cancelAnimationFrame = id => {
    const frame = callbacks.get(id);
    if (frame) cancelFrame(frame.real);
    callbacks.delete(id);
  };
  function draw(dt) {
    now += dt;
    const ready = [...callbacks.values()];
    callbacks.clear();
    for (const { real, callback } of ready) {
      cancelFrame(real);
      callback(now);
    }
  }
  window.__emberClock = {
    draw() { draw(0); },
    advance(ticks) {
      const read = () => window.__controlsTest.snapshot();
      for (const keys of ticks) {
        const next = new Set(keys);
        for (const code of held) if (!next.has(code)) window.dispatchEvent(new KeyboardEvent("keyup", { code }));
        for (const code of next) if (!held.has(code)) window.dispatchEvent(new KeyboardEvent("keydown", { code }));
        held = next;
        draw(1000 / 60 + 1e-8);
      }
      return read();
    },
  };
}

async function ready(page, url, treatment) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await canvas(page).and(page.locator("canvas[data-pip-model=craft]")).waitFor();
  if (treatment === "illustrated") await page.locator("canvas[data-skykeep=illustrated]").waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.__emberClock.draw();
  });
  const review = JSON.parse(await canvas(page).getAttribute("data-review"));
  assert.equal(review.stage, "ember");
  assert.equal(review.treatment, treatment);
  assert.deepEqual(review.courses, ["keep", "meadow", "clouds", "ember"]);
}

async function start(page, url, treatment, preset, mute = true) {
  await ready(page, url, treatment);
  if (mute || preset) await button(page, "Settings").click();
  if (mute) {
    await action(page, "mute").click();
    assert.equal((await snapshot(page)).muted, true);
  }
  if (preset) {
    await action(page, "graphics").click();
    await action(page, `graphics-${preset}`).click();
    await page.waitForFunction(want => JSON.parse(localStorage.getItem("starstep-save-v2"))?.settings.preset === want, preset);
    await ready(page, url, treatment);
    await button(page, "Settings").click();
    await action(page, "graphics").click();
    assert.ok((await page.locator(".graphics-panel [role=status]").textContent())
      .includes(`Active · ${preset === "high" ? "High" : "Performance"}`));
    await button(page, "Back").click();
    await button(page, "Back").click();
  } else if (mute) await button(page, "Back").click();
  assert.deepEqual((await snapshot(page)).found, []);
  // The original Enter recording consumes one fixed tick on the title.
  await due(page, [[]]);
  await button(page, "Start").click();
}

async function waitSaved(page) {
  for (let i = 0; i < 30; i++) {
    const { found, durableFound, saveWarning } = await snapshot(page);
    assert.equal(saveWarning, null);
    if (found.length === durableFound.length) return;
    await page.waitForFunction(expected => {
      const record = JSON.parse(localStorage.getItem("starstep-save-v2"));
      return expected.every(id => record?.stars.includes(id));
    }, found);
    await due(page, [[]]); // Consume the V2 readback while the crest panel holds play.
  }
  assert.fail("V2 readback did not reach the HUD");
}

async function drive(page, frames, stops = new Map(), capture = async () => {}) {
  let i = 0;
  while (i < frames.length) {
    const command = frames[i].command;
    if (command) {
      const before = await snapshot(page);
      assert.ok(command === "confirm" ? before.pendingConfirm : before.mode === "crest",
        `Cannot ${command} at input ${i}: ${JSON.stringify(before)}`);
      if (before.mode === "crest" && !before.pendingConfirm) await waitSaved(page);
      assert.ok(["continue", "return", "confirm"].includes(command), `Unexpected command ${command}`);
      if (command === "continue") await button(page, "Continue exploring").click();
      else await hub(page);
    }
    const start = i++;
    while (i < frames.length && i - start < 90 && !stops.has(i) && !frames[i].command) i++;
    const state = await due(page, frames.slice(start, i).map(({ keys }) => keys));
    if (stops.has(i)) await capture(stops.get(i), state);
  }
  return snapshot(page);
}

function core(state) {
  const { mode, course, x, y, z, grounded, support, wall, health, reds, checkpointRank, found } = state;
  return { mode, course, x, y, z, grounded, support, wall, health, reds, checkpointRank, found };
}

async function plan(route, exit) {
  const stops = new Map(), seen = new Set(), landmarks = {};
  await playFresh(route, (sim, tick) => {
    const state = sim.snapshot();
    function mark(id, yes) {
      if (!yes || seen.has(id)) return;
      seen.add(id);
      stops.set(tick, [...(stops.get(tick) ?? []), id]);
      landmarks[id] = core(state);
    }
    if (sim.level.id !== "ember") return;
    mark("em-v01-court", tick === emberApproach.length);
    mark("em-v01-practice", tick === emberApproach.length + practice.length);
    for (const [index, ord] of [[0, 1], [3, 2], [4, 3]]) {
      mark(`em-v01-gap-${ord}`, state.grounded && state.support === index && state.z < sim.level.solids[index].min[2] + 0.63);
      const next = sim.level.solids[index + (index ? 1 : 3)];
      mark(`em-v01-air-${ord}`, !state.grounded && state.z < sim.level.solids[index].min[2] - 0.6 &&
        state.z > next.max[2] + 0.65);
    }
    mark("em-v02-left", state.wall === 7 && sim.player.wallT > 0);
    mark("em-v02-right", state.wall === 8 && sim.player.wallT > 0);
    mark("em-v02-toward-right", state.wall === 7 && state.action === "wall" && state.x > 0.35);
    mark("em-v02-toward-left", state.wall === 8 && state.action === "wall" && state.x < -0.35);
    mark("em-v03-lip", state.support === exit && state.grounded);
    mark("em-v03-deck", state.support === 9 && state.grounded);
    mark("em-v03-vault", state.mode === "crest" && state.found.includes("ember-vault"));
  });
  return { stops, landmarks };
}

async function shot(page, filename, grayscale = false) {
  await page.evaluate(() => window.__emberClock.draw());
  await page.screenshot({
    path: join(dir, `${filename}.png`),
    ...(grayscale ? { style: ".game-root { filter: grayscale(1); }" } : {}),
  });
}

async function viewProbe(page, name, state) {
  const points = {
    pip: [state.x, state.y + 0.2, state.z],
    boots: [state.x, state.y - 0.43, state.z],
  };
  const gap = name.match(/(?:gap|air)-([123])$/)?.[1];
  if (gap) {
    const [from, next] = [[0, 3], [3, 4], [4, 5]][Number(gap) - 1].map(i => solids[i]);
    for (const i of [-2, -1, 0, 1, 2]) {
      points[`tread${i}`] = [0.72 * i, next.max[1], next.max[2] - 0.32];
    }
    for (let i = -14; i <= 14; i++) {
      points[`lava${i}`] = [0.72 * i, 0.08, (from.min[2] + next.max[2]) / 2];
      points[`lavaSide${i}`] = [0.72 * i, 0.08, next.max[2] - 0.45];
    }
  }
  if (name.startsWith("em-v02")) {
    const next = state.wall === 7 ? solids[8] : solids[7];
    const x = state.wall === 7 ? next.min[0] : next.max[0];
    const y = Math.min(next.max[1] - 0.4, state.y + 0.55);
    for (const dz of [-4, -2, -1, 0, 1]) points[`nextWall${dz}`] = [x, y, state.z + dz];
  }
  const view = await page.evaluate(points => {
    const qa = window.__starstepQA, project = window.__controlsTest.project;
    if (!qa || !project) return null;
    qa.startTrace();
    window.__emberClock.draw();
    const { resources, gpu, graphics } = qa.stopTrace();
    const hud = [...document.querySelectorAll("[data-hud-surface]")].filter(e =>
      e.getClientRects().length && getComputedStyle(e).visibility === "visible").map(e => {
      const { left, right, top, bottom } = e.getBoundingClientRect();
      return { left, right, top, bottom };
    });
    const projected = Object.fromEntries(Object.entries(points).map(([name, point]) => {
      const p = project(point);
      return [name, { ...p, behindHud: hud.some(({ left, right, top, bottom }) =>
        p.x >= left && p.x <= right && p.y >= top && p.y <= bottom) }];
    }));
    return { ...resources[0], gpu, graphics, projected, hud };
  }, points);
  if (view?.camera) {
    view.nearPlaneSolids = solids.flatMap(({ min: [minX, minY, minZ], max: [maxX, maxY, maxZ] }, i) =>
      nearRectIntersectsAabb(view.camera.nearRect, { minX, minY, minZ, maxX, maxY, maxZ }) ? [i] : []);
    const eye = new Vector3(view.camera.eye.x, view.camera.eye.y, view.camera.eye.z);
    const ray = new Ray(eye);
    const hit = new Vector3();
    for (const [name, point] of Object.entries(points)) {
      if (name === "pip" || name === "boots") continue;
      const target = new Vector3(...point);
      ray.direction.subVectors(target, eye).normalize();
      view.projected[name].occluded = solidBoxes.some(box =>
        ray.intersectBox(box, hit) && hit.distanceTo(eye) + 0.03 < target.distanceTo(eye));
    }
  }
  return view;
}

function observeForgeAudio() {
  const connected = new WeakMap(), voices = new Set();
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (next, ...args) {
    if (next instanceof AudioNode) connected.set(this, next);
    return connect.call(this, next, ...args);
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    const band = connected.get(this);
    if (this.loop && band?.type === "bandpass" && band.frequency.value === 1970) {
      const fade = connected.get(band), effects = connected.get(fade), master = connected.get(effects);
      const voice = { fade, effects, master, source: this };
      voices.add(voice);
      this.addEventListener("ended", () => voices.delete(voice), { once: true });
    }
    return start.apply(this, args);
  };
  window.__forgeAudio = () => [...voices].map(({ fade, effects, master, source }) => ({
    level: fade.gain.value, effects: effects.gain.value, master: master.gain.value, context: source.context.state,
  }));
}

async function diagnostics(browser, url, report) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.addInitScript(installClock);
  await page.addInitScript(observeForgeAudio);
  const log = watch(page);
  const proof = report.diagnostics = { ...log, audio: {}, resources: [] };
  const emberModule = target => kitUrl(target.href, "ember");
  const art = () => canvas(page).getAttribute("data-ember-art");
  const visits = () => log.network.filter(r => kitUrl(r.url, "ember")).length;
  const resources = () => page.evaluate(() => window.__starstepRender?.() ?? null);
  async function leave(confirm = false) {
    await pause(page);
    await hub(page);
    if (confirm) await hub(page);
    const state = await drive(page, sectionTicks([25]));
    assert.equal(state.course, "keep");
    assert.equal(await art(), null);
  }
  async function audio(label, count, effects) {
    await page.waitForFunction(({ count, effects }) => {
      const voices = window.__forgeAudio();
      return voices.length === count && voices.every(v => v.context === "running" &&
        v.level > 0.025 && v.master > 0 && (effects === undefined || Math.abs(v.effects - effects) < 0.01));
    }, { count, effects });
    proof.audio[label] = await page.evaluate(() => window.__forgeAudio());
  }
  async function reenter() {
    assert.equal((await drive(page, revisitEmber)).course, "ember");
    await page.locator("canvas[data-ember-art=illustrated]").waitFor();
    await page.evaluate(() => window.__emberClock.draw());
  }
  try {
    let release;
    const delayed = new Promise(resolve => { release = resolve; });
    await page.route(emberModule, async route => { await delayed; await route.continue(); });
    await start(page, url, "illustrated", "high", false);
    assert.equal((await drive(page, emberApproach.slice(1))).course, "ember");
    assert.equal(await art(), "loading");
    assert.equal(visits(), 1);
    await audio("loading", 1);
    await leave();
    await audio("returnedWhileLoading", 0);
    await page.locator("canvas[data-skykeep=illustrated]").waitFor();
    const before = await resources();
    const response = page.waitForResponse(r => emberModule(new URL(r.url())) && r.ok());
    release();
    await response;
    await due(page, [[]]);
    assert.equal(await art(), null);
    assert.deepEqual(await resources(), before);
    await audio("afterDelayedResolution", 0);
    proof.delayedReturn = { course: "keep", kitRequests: visits(), counts: before };

    await reenter();
    proof.resources.push(await resources());
    await audio("reenter", 1, 1);
    await pause(page);
    await audio("paused", 0);
    await button(page, "Resume").click();
    await audio("resume", 1, 1);
    await pause(page);
    await button(page, "Settings").click();
    await action(page, "mute").click();
    await button(page, "Back").click();
    await button(page, "Resume").click();
    assert.ok((await snapshot(page)).muted);
    await audio("muted", 0);

    await pause(page);
    await button(page, "Settings").click();
    await action(page, "mute").click();
    const slider = page.getByRole("slider", { name: "Sound effects" });
    await slider.press("Home");
    for (let i = 0; i < 7; i++) await slider.press("ArrowRight");
    const reduced = Number(await slider.inputValue());
    assert.ok(reduced > 0 && reduced < 1);
    await button(page, "Back").click();
    await button(page, "Resume").click();
    await audio("reducedEffects", 1, reduced);
    await pause(page);
    await button(page, "Settings").click();
    await slider.press("Home");
    await button(page, "Back").click();
    await button(page, "Resume").click();
    await audio("zeroEffects", 0);

    await leave();
    await reenter();
    proof.resources.push(await resources());
    assert.deepEqual(proof.resources[0], proof.resources[1], "Same grounded view after a repeated reentry");
    assert.equal(visits(), 1, "The resolved kit must not transfer on every visit");
    const beforeHeat = await resources();
    await pause(page);
    await button(page, "Settings").click();
    await action(page, "graphics").click();
    await action(page, "scenery").click();
    const heat = action(page, "scene-heat");
    assert.equal(await heat.getAttribute("aria-pressed"), "true");
    await heat.click();
    assert.equal(await heat.getAttribute("aria-pressed"), "false");
    for (let i = 0; i < 3; i++) await button(page, "Back").click();
    await button(page, "Resume").click();
    await page.evaluate(() => window.__emberClock.draw());
    const afterHeat = await resources();
    if (beforeHeat && afterHeat) {
      assert.ok(beforeHeat.calls > afterHeat.calls, "Heat is an optional draw, not the lava surface");
      proof.heat = { before: beforeHeat, after: afterHeat };
    }
    const red = emberRoutes.find(route => route.target === "ember-reds");
    const lastJump = red.tickInputs.findLastIndex(tick => tick.keys.includes("ShiftLeft"));
    const seven = await drive(page, red.tickInputs.slice(emberApproach.length, lastJump));
    assert.equal(seven.reds, 7);
    await shot(page, "em-v04-seven-reds");
    const west = await drive(page, sectionTicks([14, "KeyD"], [120]));
    assert.ok(west.grounded && west.health === 6 && west.reds === 7 && west.support === 3);
    proof.recoveredReds = core(west);
    await shot(page, "em-v04-recovered-reds");
    await leave(true);

    await reenter();
    await drive(page, chimneyApproach);
    const launched = await drive(page, sectionTicks([1, "KeyW", "ShiftLeft", "Space"]));
    assert.equal(launched.action, "long");
    const partial = await drive(page, sectionTicks([28, "KeyW"]));
    assert.ok(partial.grounded && partial.support === 16 && !partial.masteryQualified);
    const east = await drive(page, sectionTicks([80, "KeyS"], [100]));
    assert.ok(east.grounded && east.health === 6 && east.support === 5 && !east.masteryQualified);
    proof.recoveredChimney = core(east);
    await shot(page, "em-v04-recovered-chimney");
    assert.deepEqual(log.errors, []);
    await leave();

    await page.unroute(emberModule);
    await page.route(emberModule, route => route.abort("failed"));
    await ready(page, url, "illustrated");
    await button(page, "Continue").click();
    await drive(page, revisitEmber);
    await page.locator("canvas[data-ember-art=fallback]").waitFor();
    await page.getByText("Illustration unavailable. Playing the graybox.").waitFor({ state: "visible" });
    const recovered = await drive(page, sectionTicks([122, "KeyW"], [80]));
    assert.ok(recovered.grounded && recovered.health === 6 && recovered.support === 0);
    assert.equal(await art(), "fallback");
    proof.blockedImport = { playable: core(recovered), result: "fallback" };
    assert.ok(log.errors.some(error => error.includes("Ember Stair illustration failed to load")));
    assert.deepEqual(log.errors.filter(error =>
      !/Ember Stair illustration failed to load|net::ERR_FAILED|Failed to load resource/.test(error)), []);
    await shot(page, "em-v04-fallback-recovery");
    await leave();
  } catch (error) {
    proof.failure = String(error);
    proof.lastState = await page.evaluate(() => window.__controlsTest?.snapshot());
    await shot(page, "diagnostics-failed");
    throw error;
  } finally {
    await context.close();
  }
}

function watch(page) {
  const network = [], errors = [];
  page.on("request", request => network.push({ url: request.url() }));
  page.on("response", r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  page.on("requestfailed", r => errors.push(`${r.failure()?.errorText} ${r.url()}`));
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  return { network, errors };
}

const browser = await chromium.launch({ channel: "msedge" });
const report = { browser: browser.version(), layouts: [] };
const reportPath = join(dir, "report.json");
try {
  if (only === "diagnostics") {
    try {
      await diagnostics(browser, paintedUrl, report);
    } finally {
      writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
    }
  }
  for (const layout of layouts) {
    const base = layout.name === "landscape" ? otherVaultExit : emberRoutes[0];
    const route = { ...base, tickInputs: [
      ...emberApproach, ...practice, ...sectionTicks([17, "KeyD"], [80], [52, "KeyW"]),
      ...base.tickInputs.slice(emberApproach.length + 108),
    ] };
    const { stops, landmarks } = await plan(route, layout.name === "landscape" ? 8 : 7);
    const captures = [];
    for (const [treatment, url] of variants) {
      const context = await browser.newContext({
        viewport: { width: layout.width, height: layout.height }, deviceScaleFactor: 1,
        hasTouch: layout.touch, isMobile: layout.touch,
      });
      const page = await context.newPage();
      await page.addInitScript(installClock);
      const log = watch(page);
      const prefix = `${layout.name}-${treatment}`;
      const observations = { layout, treatment, inputs: replayDigest(route.tickInputs), ...log, snapshots: {}, views: {} };
      report.layouts.push(observations);
      console.log("Running", prefix);
      try {
        await start(page, url, treatment, layout.name === "landscape" ? "performance" : undefined);
        assert.equal(log.network.filter(r => kitUrl(r.url, "ember")).length, 0, "Ember requested on the title");
        const gate = emberApproach.length - 26; // Before KeyG at the right gate.
        const atGate = await drive(page, route.tickInputs.slice(1, gate));
        assert.equal(atGate.course, "keep");
        assert.ok(atGate.x > 0);
        assert.equal(atGate.found.length, 6);
        assert.ok(atGate.found.includes("clouds-far"));
        observations.gate = core(atGate);
        assert.equal(log.network.filter(r => kitUrl(r.url, "ember")).length, 0, "Ember requested in a previous course");
        await drive(page, route.tickInputs.slice(gate, emberApproach.length));
        assert.equal((await snapshot(page)).course, "ember");
        if (treatment === "illustrated") await page.locator("canvas[data-ember-art=illustrated]").waitFor();
        assert.equal(log.network.filter(r => kitUrl(r.url, "ember")).length, treatment === "illustrated" ? 1 : 0);
        if (treatment === "illustrated") assert.equal(log.network.filter(r => kitUrl(r.url, "ring")).length, 1);
        observations.kitTransfer = await page.evaluate(() => performance.getEntriesByType("resource")
          .filter(entry => /\/(?:ember-[^/]+\.js|art\/ember\.ts)(?:\?|$)/.test(entry.name))
          .map(({ transferSize, encodedBodySize, decodedBodySize }) => ({ transferSize, encodedBodySize, decodedBodySize })));
        async function capture(names, state) {
          for (const name of names) {
            const expected = landmarks[name];
            assert.deepEqual(core(state), expected, `${name}: replay drift`);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
            if (layout.touch && state.mode === "play") assert.ok(await page.locator(".touch-controls").isVisible());
            observations.snapshots[name] = core(state);
            const probe = await viewProbe(page, name, state);
            if (probe && name.startsWith("em-v02")) {
              assert.deepEqual(probe.nearPlaneSolids, [], `${name}: near plane intersects a solid`);
              assert.ok(probe.projected.pip.visible && !probe.projected.pip.behindHud);
              assert.ok(probe.projected.boots.visible && !probe.projected.boots.behindHud);
            }
            if (probe) observations.views[name] = probe;
            await shot(page, `${prefix}-${name}`);
            if (name.includes("v01") || layout.name === "landscape") await shot(page, `${prefix}-${name}-gray`, true);
          }
        }
        await capture(stops.get(emberApproach.length), await snapshot(page));
        const rest = new Map([...stops].filter(([i]) => i > emberApproach.length)
          .map(([i, names]) => [i - emberApproach.length, names]));
        const returned = await drive(page, route.tickInputs.slice(emberApproach.length), rest, capture);
        assert.deepEqual(core(returned).found, route.expected.found);
        assert.equal(returned.course, "keep");
        assert.equal(returned.health, 8);
        assert.equal(await canvas(page).getAttribute("data-ember-art"), null);
        await shot(page, `${prefix}-returned`);
        assert.deepEqual((await save(page)).stars.slice().sort(), route.expected.found);
        assert.equal(await page.evaluate(() => localStorage.getItem("starstep-save-v1")), null);
        await ready(page, url, treatment);
        assert.deepEqual((await snapshot(page)).durableFound, route.expected.found);
        captures.push(observations.snapshots);

        if (layout.name === "desktop" && treatment === "illustrated" && !new URL(url).searchParams.has("diag")) {
          await button(page, "Continue").click();
          for (const next of emberRoutes.slice(1)) {
            const trip = [...revisitEmber, ...next.tickInputs.slice(emberApproach.length)];
            assert.equal((await drive(page, trip)).course, "keep", next.target);
            assert.ok((await save(page)).stars.includes(next.target), next.target);
          }
          const complete = await save(page);
          assert.equal(complete.v, 2);
          assert.equal(complete.completed, false);
          assert.equal(complete.stars.length, 10);
          await ready(page, url, treatment);
          assert.deepEqual((await snapshot(page)).durableFound, complete.stars.slice().sort());
          await button(page, "Continue").click();
          const mastery = emberRoutes.find(route => route.target === "ember-mastery");
          const climb = mastery.tickInputs.slice(emberApproach.length).filter(frame => !frame.command);
          const repeated = await drive(page, [...revisitEmber, ...climb]);
          assert.equal(repeated.support, 17);
          assert.equal(repeated.mode, "play");
          assert.deepEqual(await save(page), complete, "Mastery revisit did not award or write again");
          observations.allObjectives = complete.stars.filter(id => id.startsWith("ember-"));
        }
        assert.deepEqual(log.errors, []);
      } catch (error) {
        observations.failure = String(error);
        observations.lastState = await page.evaluate(() => window.__controlsTest?.snapshot());
        await shot(page, `${prefix}-failed`);
        throw error;
      } finally {
        await context.close();
        writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
      }
    }
    assert.deepEqual(captures[0], captures[1]);
  }
} finally {
  await browser.close();
}
