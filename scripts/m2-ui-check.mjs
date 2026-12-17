import assert from "node:assert/strict";
import { renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { overlapping, undersized, unionArea } from "./ui-geometry.mjs";
import { verifyRecordedBrowserSession } from "./replay-browser-evidence.mjs";
import { checkFirstVisit, checkMeadowRecovery, checkMutedReds } from "./m2-play-check.mjs";
import { retryRun } from "./m2-journey.mjs";
import { readRenderer } from "./webgl-renderer.mjs";
import { readHud } from "./skykeep/review-scenes.mjs";
import { prepareHero, waitForHero } from "./stage7-assets/hero-profile.mjs";

const SAVE = "starstep-save-v1";
const PREFS = "starstep-prefs-v1";
const GRAPHICS = "starstep-graphics-v1";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const dialog = (page, name) => page.getByRole("dialog", { name, exact: true });
const snapshot = (page) => page.evaluate(() => window.__controlsTest.snapshot());
const active = (page) => page.evaluate(() => document.activeElement?.textContent?.trim());
const frames = (page, count = 3) => page.evaluate((n) => new Promise((resolve) => {
  const step = () => { if (--n === 0) resolve(); else requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), count);
const waitMode = (page, expected) => page.waitForFunction((mode) => window.__controlsTest?.snapshot().mode === mode, expected);
const read = (page, key) => page.evaluate((name) => localStorage.getItem(name), key);

// Start can be enabled while the study is still loading. At the two artwork
// checkpoints wait for installation and a draw, then record what was visible.
async function settledArt(page, course = "keep") {
  await waitForHero(page, course === "keep" ? "illustrated" : undefined);
  await frames(page, 2);
  const state = await page.locator("canvas").evaluate(canvas => ({
    course: window.__controlsTest.snapshot().course,
    model: canvas.dataset.pipModel,
    skykeep: canvas.dataset.skykeep ?? null,
  }));
  assert.equal(state.course, course);
  return state;
}

async function enter(page, label = "Start") {
  await button(page, label).click();
  await waitMode(page, "play");
  await page.waitForFunction(() => window.__controlsTest.snapshot().grounded);
}

async function walkToCourtyard(page) {
  await page.keyboard.down("w");
  try {
    await page.waitForFunction(() => window.__controlsTest.snapshot().z < 14.95);
  } finally {
    await page.keyboard.up("w");
  }
  await page.keyboard.down("a");
  try {
    await dialog(page, "The Courtyard Trail").waitFor();
  } finally {
    await page.keyboard.up("a");
  }
}

async function denyStorage(page, { save = false, prefs = false } = {}) {
  await page.addInitScript(({ save, prefs, SAVE, PREFS }) => {
    const write = Storage.prototype.setItem;
    window.__m2Writes = { save: 0, prefs: 0, denySave: save, denyPrefs: prefs };
    Storage.prototype.setItem = function (key, raw) {
      if (this === localStorage && (key === SAVE || key === PREFS)) {
        const counters = window.__m2Writes;
        const isSave = key === SAVE;
        counters[isSave ? "save" : "prefs"]++;
        if (isSave ? counters.denySave : counters.denyPrefs) throw new DOMException("M2 test denial", "QuotaExceededError");
      }
      return write.call(this, key, raw);
    };
  }, { save, prefs, SAVE, PREFS });
}

async function interruptGraphics(page) {
  await page.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    window.__m2Loss = gl.getExtension("WEBGL_lose_context");
    if (!window.__m2Loss) throw Error("Cannot exercise WebGL context loss");
    window.__m2Loss.loseContext();
  });
  await page.getByRole("heading", { name: "Graphics interrupted" }).waitFor();
  assert.equal((await snapshot(page)).mode, "pause");
}

async function restoreGraphics(page) {
  await page.evaluate(() => window.__m2Loss.restoreContext());
  // Recovery may be showing its second, discard-confirmation heading.
  await page.locator("#recovery-title").waitFor({ state: "hidden" });
  await frames(page);
  assert.equal((await snapshot(page)).mode, "pause", "restoring graphics must not resume play");
}

async function installPad(page) {
  await page.addInitScript(() => {
    const pad = { index: 0, id: "Stage 6 standard controller fixture", mapping: "standard", axes: [0, 0, 0, 0] };
    const set = (buttons) => {
      pad.connected = buttons !== null;
      if (!pad.connected) return;
      pad.buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: buttons.includes(i), value: Number(buttons.includes(i)) }));
    };
    set([]);
    Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [pad.connected ? pad : null] });
    window.__m2Pad = set;
  });
}

async function holdPad(page, buttons) {
  await page.evaluate((pressed) => window.__m2Pad(pressed), buttons);
  await frames(page);
}

async function tapPad(page, button) {
  await holdPad(page, [button]);
  await holdPad(page, []);
}

async function checkFocusRing(page, name, color) {
  assert.equal(await active(page), name);
  const ring = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth), color: style.outlineColor };
  });
  assert.equal(ring.style, "solid", `${name} needs a visible outline after pointer → controller`);
  assert.ok(ring.width >= 2);
  assert.equal(ring.color, color);
}

function fullyInView(locator) {
  return locator.evaluate((element) => new Promise((resolve) => {
    const observer = new IntersectionObserver(([entry]) => {
      observer.disconnect();
      resolve(entry.intersectionRatio >= 0.99);
    });
    observer.observe(element);
  }));
}

async function checkTargets(page, selector) {
  const result = await page.locator(selector).evaluateAll((elements) => {
    const scoped = elements.filter((element) => element.getClientRects().length > 0);
    const rects = scoped.map((element) => {
      const r = element.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
    const unreachable = scoped.flatMap((element) => {
      element.scrollIntoView({ block: "nearest", inline: "nearest" });
      const r = element.getBoundingClientRect();
      const parent = element.closest("[role=dialog]")?.getBoundingClientRect();
      return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight ||
        (parent && (r.top < parent.top || r.bottom > parent.bottom || r.left < parent.left || r.right > parent.right))
        ? [element.getAttribute("aria-label") || element.textContent?.trim()] : [];
    });
    return { rects, unreachable, overflow: document.documentElement.scrollWidth > innerWidth };
  });
  assert.ok(result.rects.length > 0, `${selector}: no rendered controls measured`);
  assert.deepEqual(undersized(result.rects), [], "touch targets under 44 CSS pixels");
  assert.deepEqual(overlapping(result.rects), [], "overlapping touch targets");
  assert.deepEqual(result.unreachable, [], "cropped touch targets");
  assert.equal(result.overflow, false, "horizontal overflow");
  return result.rects.length;
}

export { retryRun as movedAfterRetry };

export async function runM2UiChecks({ browser, origin, dir, mode, journeys = false, studies = false, accelerated = false, only }) {
  const scenarios = [];
  const file = join(dir, "m2-ui-summary.json");
  function record(running, complete = false) {
    const passed = complete && scenarios.length > 0 && scenarios.every((entry) => entry.passed);
    const report = { passed, complete, mode, journeys, studies, accelerated, only, running, scenarios };
    // Keep the previous valid record if the parent times out during a write.
    writeFileSync(file + ".tmp", JSON.stringify(report, null, 2) + "\n");
    renameSync(file + ".tmp", file);
  }
  record(null);
  const url = origin + "/?diag=1&record=1";
  const run = async (name, check, options = {}) => {
    if (only && only !== name) return;
    record(name);
    const started = performance.now();
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error" && !(name === "boot-retry" && message.text().includes("Error creating WebGL context"))) errors.push(message.text());
    });
    try {
      await prepareHero(page);
      const result = await check(page);
      await waitForHero(page);
      if (mode === "production") {
        const exposed = await page.evaluate(() => ["pose", "project", "holdFrame", "landingAnchor"]
          .filter((name) => typeof window.__controlsTest?.[name] === "function"));
        assert.deepEqual(exposed, [], "camera fixture hooks are dev-only");
      }
      assert.deepEqual(errors, [], name + ": unexpected browser errors");
      const renderer = await readRenderer(page);
      if (accelerated) assert.equal(renderer.softwareWebGL, false, "hardware renderer required for " + name);
      scenarios.push({ ...result, ...renderer, name, passed: true, elapsedMs: Math.round(performance.now() - started) });
    } catch (error) {
      await page.screenshot({ path: join(dir, `${name}-failure.png`), timeout: 5000 }).catch((captureError) => {
        errors.push(`Failure screenshot: ${captureError.message}`);
      });
      scenarios.push({ name, passed: false, error: String(error), errors, elapsedMs: Math.round(performance.now() - started) });
    } finally {
      try {
        record(null);
        const last = scenarios.at(-1);
        console.log(name, last.passed ? "passed" : last.error, last.elapsedMs + "ms");
      } finally {
        await context.close();
      }
    }
  };
  const image = (page, name) => page.screenshot({ path: join(dir, `${mode}-${name}.png`) });
  const visit = (page) => page.goto(url, { waitUntil: "domcontentloaded" });
  const save = (page, raw) => page.addInitScript(({ raw, SAVE }) => localStorage.setItem(SAVE, raw), { raw, SAVE });

  if (studies) {
    const { compareScenery, checkPhoto } = await import("./m2-scenery-check.mjs");
    for (const preset of ["performance", "balanced", "high"]) {
      await run("scenery-" + preset, page => compareScenery(page, url, dir, preset));
    }
    await run("photo-pause-and-export", page => checkPhoto(page, url, dir));
    record(null, true);
    assert.deepEqual(scenarios.filter(s => !s.passed), [], file);
    return;
  }
  await run("meadow-c2-damage-respawn", page => checkMeadowRecovery(page, url, dir, mode));
  if (journeys) {
    await run("muted-reduced-reds", page => checkMutedReds(page, url, dir));
    for (const camera of ["smart", "free"]) {
      for (const branch of ["return", "continue", "denied", "lookout-first", "interrupted"]) {
        await run(camera + "-" + branch, async page => {
          if (branch === "denied") await denyStorage(page, { save: true });
          return checkFirstVisit(page, url, dir, camera, branch);
        });
      }
    }
    // Reduced motion forces Free. Start muted once, then verify what the game
    // actually retained on reload, including when a later write is denied.
    for (const branch of ["return", "continue", "denied", "lookout-first"]) {
      await run("quiet-" + branch, async page => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.addInitScript(key => {
          if (localStorage.getItem(key) === null && !sessionStorage.getItem("seeded")) {
            localStorage.setItem(key, JSON.stringify({ v: 1, stars: [], muted: true }));
            sessionStorage.setItem("seeded", "1");
          }
        }, SAVE);
        if (branch === "denied") await denyStorage(page, { save: true });
        const result = await checkFirstVisit(page, url, dir, "free", branch, true);
        assert.equal((await snapshot(page)).muted, true);
        return result;
      });
    }
    record(null, true);
    assert.deepEqual(scenarios.filter(s => !s.passed), [], file);
    return;
  }

  await run("loading-and-title", async (page) => {
    let release;
    const readyToLoad = new Promise((resolve) => { release = resolve; });
    await page.route("**/*", async (route) => {
      if (route.request().resourceType() === "script") await readyToLoad;
      await route.continue();
    });
    try {
      await page.goto(url, { waitUntil: "commit" });
      await page.getByText("Opening Skykeep…", { exact: true }).waitFor();
      assert.equal(await button(page, "Start").isDisabled(), true);
      assert.doesNotMatch(await page.getByRole("status").filter({ hasText: "Opening Skykeep" }).textContent(), /%/);
    } finally {
      release();
    }
    await page.getByText("Opening Skykeep…", { exact: true }).waitFor({ state: "hidden" });
    await page.unrouteAll({ behavior: "wait" });
    const titleArt = await settledArt(page);
    await image(page, "desktop-title");
    await button(page, "Start").dblclick();
    await waitMode(page, "play");
    if (mode === "dev") {
      const starts = await page.evaluate(() => window.__starstepQA.finishRecording().events.filter((entry) => entry.command === "start").length);
      assert.equal(starts, 1);
    }
    return { titleArt };
  });
  await run("continue", async (page) => {
    await save(page, JSON.stringify({ v: 1, stars: ["keep-roof", "meadow-summit"], muted: false }));
    await visit(page);
    await page.getByText("2 of 11 crests saved", { exact: true }).waitFor();
    await enter(page, "Continue");
    const state = await snapshot(page);
    assert.equal(state.course, "keep");
    assert.deepEqual(state.durableFound, ["keep-roof", "meadow-summit"]);
    assert.equal(state.x, 0);
    assert.equal(state.z, 16);
  });
  await run("controller-continue-after-save-recovery", async (page) => {
    await installPad(page);
    await page.addInitScript((key) => {
      localStorage.setItem(key, '{"v":1,"stars":["keep-roof"],"muted":false}');
      const getItem = Storage.prototype.getItem;
      window.__m2Readable = false;
      Storage.prototype.getItem = function (name) {
        if (this === localStorage && name === key && !window.__m2Readable) {
          throw new DOMException("M2 test denial", "SecurityError");
        }
        return getItem.call(this, name);
      };
    }, SAVE);
    await visit(page);
    await button(page, "Retry save").waitFor();
    await frames(page);
    await tapPad(page, 12); // Up wraps from Play this session to Retry save.
    assert.equal(await active(page), "Retry save");
    await tapPad(page, 0);
    assert.equal(await active(page), "Retry save", "failed retry remains available");

    await page.evaluate(() => { window.__m2Readable = true; });
    await holdPad(page, [0]);
    await button(page, "Continue").waitFor();
    await button(page, "Retry save").waitFor({ state: "hidden" });
    await frames(page);
    assert.equal((await snapshot(page)).mode, "title", "held south must not activate Continue");
    assert.equal(await active(page), "Continue", "the removed Retry save action hands focus back to Continue");
    await holdPad(page, []);
    await page.evaluate(() => {
      const motion = { rose: false, settled: false };
      window.__m2ContinueMotion = motion;
      let firstGroundedTick = null;
      function observe() {
        const state = window.__controlsTest.snapshot();
        if (state.mode === "play") {
          motion.rose ||= state.vy > 0 || state.action === "jump";
          if (state.grounded) firstGroundedTick ??= state.tick;
          if (firstGroundedTick !== null && state.tick - firstGroundedTick >= 12 / 60) {
            motion.settled = true;
            return;
          }
        }
        requestAnimationFrame(observe);
      }
      requestAnimationFrame(observe);
    });
    await holdPad(page, [0]);
    await waitMode(page, "play");
    // Skykeep spawns above the ground. Check the fall and the first landing with south still held.
    await page.waitForFunction(() => window.__m2ContinueMotion.settled);
    const state = await snapshot(page);
    assert.equal(await page.evaluate(() => window.__m2ContinueMotion.rose), false, "Continue must not become a gameplay jump");
    assert.deepEqual(state.durableFound, ["keep-roof"]);
    assert.equal(state.grounded, true, "the spawn fall ends on the ground");
    await holdPad(page, []);
    await holdPad(page, null);
    await holdPad(page, [0, 9]);
    assert.equal((await snapshot(page)).mode, "play", "reconnecting with Menu held must not pause");
    await holdPad(page, [0]);
    assert.ok((await snapshot(page)).grounded, "reconnecting with Jump held must not launch Pip");
    await holdPad(page, []);
    await tapPad(page, 9);
    await dialog(page, "Paused").waitFor();
    assert.equal(await active(page), "Resume", "a fresh press after neutral still works");
    await page.keyboard.press("ArrowDown");
    assert.equal(await active(page), "Course Journal");
    // No empty poll between disconnect and reuse of index zero.
    await page.evaluate(() => {
      const gamepad = navigator.getGamepads()[0];
      window.dispatchEvent(Object.assign(new Event("gamepaddisconnected"), { gamepad }));
      window.__m2Pad([0]);
    });
    await frames(page);
    assert.equal(await active(page), "Course Journal", "held south on a replacement must not activate the menu");
    await holdPad(page, [1]);
    assert.equal(await active(page), "Course Journal", "changing held buttons is not a neutral sample");
    await holdPad(page, []);
    await tapPad(page, 0);
    await dialog(page, "Course Journal").waitFor();
    assert.equal(await active(page), "Back");
  });
  for (const [kind, raw] of [["corrupt", "not JSON"], ["future", '{"v":7,"test":"unchanged"}']]) {
    await run(`protected-${kind}`, async (page) => {
      await save(page, raw);
      await visit(page);
      await button(page, "Retry save").click();
      assert.equal(await read(page, SAVE), raw);
      await enter(page, "Play this session");
      await button(page, "Retry save").click();
      assert.equal(await read(page, SAVE), raw);
      const warning = (await snapshot(page)).saveWarning;
      assert.ok(warning);
      await interruptGraphics(page);
      await button(page, "Retry save").click();
      const alert = await page.getByRole("alert").textContent();
      assert.ok(alert.includes(warning));
      assert.match(alert, /Save retry failed/);
      assert.equal(await read(page, SAVE), raw, "graphics recovery must also protect this save");
      await restoreGraphics(page);
      assert.equal((await snapshot(page)).saveWarning, warning);
    });
  }
  await run("boot-retry", async (page) => {
    const raw = '{"v":1,"stars":["keep-roof"],"muted":false}';
    await save(page, raw);
    await page.addInitScript(() => {
      const context = HTMLCanvasElement.prototype.getContext;
      window.__m2BlockWebGl = true;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (window.__m2BlockWebGl && /^(webgl2|webgl|experimental-webgl)$/.test(kind)) return null;
        return context.call(this, kind, ...args);
      };
    });
    await visit(page);
    assert.match(await page.getByRole("alert").textContent(), /WebGL/i);
    await page.evaluate(() => { window.__m2BlockWebGl = false; });
    await button(page, "Try again").click();
    await button(page, "Continue").waitFor();
    assert.equal(await page.locator("canvas").count(), 1);
    assert.equal(await read(page, SAVE), raw);
    const high = '{"v":1,"preset":"high"}';
    await page.evaluate(({ key, high }) => localStorage.setItem(key, high), { key: GRAPHICS, high });
    await page.reload({ waitUntil: "domcontentloaded" });
    await button(page, "Try again with Balanced").waitFor();
    await page.evaluate(() => { window.__m2BlockWebGl = false; });
    await button(page, "Try again with Balanced").click();
    await button(page, "Continue").waitFor();
    await button(page, "Settings").click();
    await button(page, "Graphics").click();
    const status = await dialog(page, "Graphics").getByRole("status").textContent();
    assert.match(status, /Active · Balanced/);
    assert.match(status, /Next launch · High/);
    assert.equal(await read(page, GRAPHICS), high);
    assert.equal(await read(page, SAVE), raw);
  });
  await run("graphics-loss-pending-crest", async (page) => {
    await denyStorage(page, { save: true });
    await installPad(page);
    await visit(page);
    await enter(page);
    await walkToCourtyard(page);
    const before = await snapshot(page);
    assert.deepEqual(before.found, ["keep-courtyard"]);
    assert.deepEqual(before.durableFound, []);
    await interruptGraphics(page);
    assert.ok((await page.getByRole("alert").textContent()).includes(before.saveWarning));
    assert.equal(await active(page), "Retry save");
    await page.getByRole("heading", { name: "Graphics interrupted" }).click();
    await tapPad(page, 13);
    await checkFocusRing(page, "Retry save", "rgb(226, 163, 27)");
    await image(page, "graphics-interrupted");
    await tapPad(page, 0);
    assert.equal(await page.evaluate(() => window.__m2Writes.save), 2, "failed retry attempted a real write");
    assert.equal(await read(page, SAVE), null);
    assert.equal(await active(page), "Retry save");
    await button(page, "Reload game").focus();
    await page.keyboard.down("Enter");
    await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    assert.equal(await active(page), "Keep waiting");
    await page.keyboard.press("Escape");
    assert.equal(await button(page, "Discard and reload").count(), 0);
    assert.equal((await snapshot(page)).tick, before.tick);
    await page.evaluate(() => { window.__m2Writes.denySave = false; });
    await button(page, "Retry save").click();
    await button(page, "Retry save").waitFor({ state: "hidden" });
    assert.deepEqual((await snapshot(page)).durableFound, before.found);
    assert.deepEqual(JSON.parse(await read(page, SAVE)).stars, before.found);
    assert.equal(await active(page), "Reload game");
    // No confirmation is open to consume Escape. A queued pause edge must not resume play.
    await page.keyboard.press("Escape");
    await restoreGraphics(page);
    await button(page, "Resume").click();
    await waitMode(page, "play");
    await interruptGraphics(page);
    assert.equal(await button(page, "Retry save").count(), 0);
    await button(page, "Reload game").click();
    await button(page, "Continue").waitFor();
    assert.deepEqual((await snapshot(page)).durableFound, before.found);
  });
  await run("graphics-loss-during-return", async (page) => {
    await denyStorage(page, { save: true });
    await visit(page);
    await enter(page);
    await walkToCourtyard(page);
    await button(page, "Return to Skykeep").tap();
    await dialog(page, "Progress not saved").waitFor();
    await interruptGraphics(page);
    await checkTargets(page, "button");
    await button(page, "Reload game").tap();
    await checkTargets(page, "button");
    await image(page, "graphics-confirm-reload");
    await button(page, "Keep waiting").tap();
    await restoreGraphics(page);
    await dialog(page, "Progress not saved").waitFor();
    assert.deepEqual((await snapshot(page)).durableFound, []);
    await interruptGraphics(page);
    await page.evaluate(() => { window.__m2Writes.denySave = false; });
    await button(page, "Retry save").tap();
    await restoreGraphics(page);
    const saved = await snapshot(page);
    assert.equal(saved.saveWarning, null);
    assert.equal(saved.pendingConfirm, null, "a successful retry retires the pending save prompt");
    assert.deepEqual(saved.durableFound, ["keep-courtyard"]);
    await button(page, "Resume").waitFor();
  }, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  await run("graphics-loss-discard", async (page) => {
    const prior = '{"v":1,"stars":["keep-roof"],"muted":false}';
    await visit(page);
    await waitMode(page, "title");
    // Seed once. The reload must read the original save without test setup rewriting it.
    await page.evaluate(({ SAVE, prior }) => localStorage.setItem(SAVE, prior), { SAVE, prior });
    await denyStorage(page, { save: true });
    await page.reload({ waitUntil: "domcontentloaded" });
    await enter(page, "Continue");
    await walkToCourtyard(page);
    await interruptGraphics(page);
    await checkTargets(page, "button");
    await image(page, "graphics-pending-portrait");
    await button(page, "Reload game").tap();
    assert.deepEqual((await snapshot(page)).found, ["keep-courtyard", "keep-roof"]);
    assert.equal(await read(page, SAVE), prior);
    await button(page, "Discard and reload").tap();
    await button(page, "Continue").waitFor();
    assert.equal(await read(page, SAVE), prior);
    assert.deepEqual((await snapshot(page)).found, ["keep-roof"]);
  }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  for (const [preset, gate, cap] of [
    ["performance", "clouds"], ["balanced", "clouds"], ["high", "ember"], ["high", "clouds", 1],
  ]) {
    await run(`graphics-gate-${preset}-${gate}`, async (page) => {
      await page.addInitScript(({ preset, gate, cap, GRAPHICS, SAVE }) => {
        localStorage.setItem(GRAPHICS, JSON.stringify({ v: 1, preset }));
        if (gate === "ember") localStorage.setItem(SAVE, JSON.stringify({ v: 1, stars: ["keep-lookout", "keep-roof"], muted: false }));
        if (cap) {
          const original = WebGL2RenderingContext.prototype.getParameter;
          WebGL2RenderingContext.prototype.getParameter = function (p) {
            return p === 0x84ff ? cap : original.call(this, p);
          };
        }
        // Observe the real scene without shipping a test hook in the game.
        const tools = window.__THREE_DEVTOOLS__ = new EventTarget();
        const scenes = [];
        tools.addEventListener("observe", ({ detail }) => { if (detail.isScene) scenes.push(detail); });
        window.__m2Gate = () => scenes.map((s) => s.getObjectByName("gate-" + gate)).find(Boolean).material.map;
      }, { preset, gate, cap, GRAPHICS, SAVE });
      await visit(page);
      await enter(page, gate === "ember" ? "Continue" : "Start");
      await page.locator('canvas[data-skykeep="illustrated"]').waitFor();
      const map = () => page.evaluate(() => {
        const { uuid, anisotropy } = window.__m2Gate();
        return { uuid, anisotropy };
      });
      const locked = await map();
      const expected = cap ?? { performance: 2, balanced: 4, high: 8 }[preset];
      assert.equal(locked.anisotropy, expected);
      await walkToCourtyard(page);
      const open = await map();
      assert.notEqual(open.uuid, locked.uuid, "the crest must actually replace the gate painting");
      assert.equal(open.anisotropy, expected, "the new painting keeps the resolved filter");
      return { locked: locked.anisotropy, open: open.anisotropy };
    }, { viewport: { width: 640, height: 400 } });
  }
  await run("panel-input-and-focus", async (page) => {
    await installPad(page);
    await visit(page);
    const pad = (buttons) => page.evaluate((pressed) => window.__m2Pad(pressed), buttons);
    async function check(panel, parent) {
      await button(page, panel).click();
      await dialog(page, panel).waitFor();
      await dialog(page, panel).getByRole("heading", { name: panel, exact: true }).click();
      await frames(page);
      assert.equal(await active(page), "Back", `${panel}: reading the heading must not drop menu focus`);
      if (panel === "Settings") {
        await tapPad(page, 14);
        await checkFocusRing(page, "Graphics", "rgb(26, 39, 68)");
        await tapPad(page, 15);
        assert.equal(await active(page), "Back");
      }
      if (panel === "Course Journal") {
        const journal = await dialog(page, panel).evaluate((root) => ({
          first: root.querySelector("section h3")?.textContent,
          firstState: root.querySelector("section p")?.textContent,
          rows: [...root.querySelectorAll("[data-crest-id]")].map((row) => ({ id: row.dataset.crestId, text: row.textContent })),
          locked: [...root.querySelectorAll("section")].filter((section) => /Locked · needs/.test(section.textContent)).length,
        }));
        assert.equal(journal.first, "Skykeep", "Journal opens on the active course");
        assert.equal(journal.firstState, "Current course");
        assert.equal(journal.rows.length, 11, "Journal lists every crest");
        assert.equal(new Set(journal.rows.map(({ id }) => id)).size, 11);
        for (const row of journal.rows) assert.match(row.text, /Not earned|Earned this session - not saved|Saved/, row.id);
        assert.equal(journal.locked, 2, "Ring Isles and Ember Stair show their crest requirement");
        await image(page, "desktop-journal");
      }
      await frames(page);
      await pad([9]);
      await frames(page, 5);
      assert.equal((await snapshot(page)).mode, parent, `${panel}: Menu starts/resumes beneath modal`);
      await pad([0, 9]);
      await dialog(page, panel).waitFor({ state: "hidden" });
      await frames(page, 5);
      assert.equal((await snapshot(page)).mode, parent, `${panel}: held A/Menu leaked to game`);
      assert.equal(await active(page), panel);
      await pad([]);
      await frames(page);
    }
    await check("Settings", "title");
    await check("Controls", "title");
    await enter(page);
    await button(page, "Pause").click();
    await check("Course Journal", "pause");
    await check("Settings", "pause");
    await check("Controls", "pause");
    await button(page, "Resume").click();
    await frames(page);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Starstep playfield");
  });
  await run("graphics-presets", async (page) => {
    const ready = () => page.getByText("Opening Skykeep…", { exact: true }).waitFor({ state: "hidden" });
    await visit(page);
    await ready();
    await button(page, "Settings").click();
    await button(page, "Graphics").click();
    const graphics = dialog(page, "Graphics");
    await graphics.waitFor();
    const status = graphics.getByRole("status");
    assert.match(await status.textContent(), /Active · Balanced/);
    assert.doesNotMatch(await status.textContent(), /Next launch/);
    await button(graphics, "High").click();
    await status.getByText("Next launch · High").waitFor();
    assert.equal(await read(page, GRAPHICS), '{"v":1,"preset":"high"}');
    assert.match(await status.textContent(), /Active · Balanced/);
    if (mode === "dev") {
      const info = await page.evaluate(() => window.__starstepQA.graphics());
      assert.equal(info.requested, "balanced");
      assert.equal(info.effective, "balanced");
      assert.equal(info.rampEntries, 8);
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready();
    await button(page, "Settings").click();
    await button(page, "Graphics").click();
    const reloaded = dialog(page, "Graphics");
    await reloaded.waitFor();
    const reloadedStatus = reloaded.getByRole("status");
    assert.match(await reloadedStatus.textContent(), /Active · High/);
    assert.doesNotMatch(await reloadedStatus.textContent(), /Next launch/);
    if (mode === "dev") {
      const info = await page.evaluate(() => window.__starstepQA.graphics());
      assert.equal(info.requested, "high");
      assert.equal(info.effective, "high");
      assert.equal(info.rampEntries, 16);
      assert.ok(info.ratio > 1, "High increases the drawing buffer");
      assert.equal(info.buffer[0], Math.floor(1280 * info.ratio));
    }
    await button(reloaded, "Balanced").click();
    await reloadedStatus.getByText("Next launch · Balanced").waitFor();
    assert.equal(await read(page, GRAPHICS), '{"v":1,"preset":"balanced"}');
    assert.match(await reloadedStatus.textContent(), /Active · High/);
    await button(reloaded, "Back").click();
    await dialog(page, "Settings").waitFor();
  });
  await run("graphics-storage-denied", async (page) => {
    await page.addInitScript((key) => {
      const get = Storage.prototype.getItem;
      const set = Storage.prototype.setItem;
      Storage.prototype.getItem = function (name) {
        if (this === localStorage && name === key) throw new DOMException("M2 test denial", "SecurityError");
        return get.call(this, name);
      };
      Storage.prototype.setItem = function (name, raw) {
        if (this === localStorage && name === key) throw new DOMException("M2 test denial", "SecurityError");
        return set.call(this, name, raw);
      };
    }, GRAPHICS);
    await visit(page);
    await page.getByText("Opening Skykeep…", { exact: true }).waitFor({ state: "hidden" });
    await button(page, "Settings").click();
    await button(page, "Graphics").click();
    const graphics = dialog(page, "Graphics");
    await graphics.waitFor();
    const status = graphics.getByRole("status");
    assert.match(await status.textContent(), /Active · Balanced/);
    await status.getByText("Graphics settings can’t be changed because this browser blocks storage.").waitFor();
    for (const name of ["Performance", "Balanced", "High"]) {
      assert.equal(await button(graphics, name).isDisabled(), true, `${name} is disabled when graphics storage is blocked`);
    }
    await button(graphics, "Back").click();
    await dialog(page, "Settings").waitFor();
  });
  await run("graphics-limited-fallback", async (page) => {
    await page.addInitScript((key) => {
      localStorage.setItem(key, '{"v":1,"preset":"high"}');
      const wrap = (proto) => {
        if (!proto) return;
        const original = proto.getParameter;
        proto.getParameter = function (name) {
          if (name === 0x0D3A) return new Int32Array([1200, 1200]);
          if (name === 0x84E8) return 1200;
          return original.call(this, name);
        };
      };
      wrap(window.WebGLRenderingContext?.prototype);
      wrap(window.WebGL2RenderingContext?.prototype);
    }, GRAPHICS);
    await visit(page);
    await page.getByText("Opening Skykeep…", { exact: true }).waitFor({ state: "hidden" });
    await button(page, "Settings").click();
    await button(page, "Graphics").click();
    const graphics = dialog(page, "Graphics");
    await graphics.waitFor();
    const status = graphics.getByRole("status");
    await status.getByText("High is limited on this device · using Balanced.").waitFor();
    assert.match(await status.textContent(), /Active · Balanced/);
    assert.doesNotMatch(await status.textContent(), /Next launch · High/);
    assert.equal(await button(graphics, "High").getAttribute("aria-pressed"), "true");
    if (mode === "dev") {
      const info = await page.evaluate(() => window.__starstepQA.graphics());
      assert.equal(info.requested, "high");
      assert.equal(info.effective, "balanced");
      assert.equal(info.limited, true);
    }
  });
  await run("controller-scrolls-read-only-panels", async (page) => {
    await installPad(page);
    await visit(page);
    await enter(page);
    await frames(page);
    await tapPad(page, 9);
    await dialog(page, "Paused").waitFor();
    await tapPad(page, 13);
    assert.equal(await active(page), "Course Journal");
    await tapPad(page, 0);
    const journal = dialog(page, "Course Journal");
    await journal.waitFor();
    const last = journal.locator('[data-crest-id="ember-reds"]');
    const first = journal.locator('[data-crest-id="keep-roof"]');
    assert.equal(await fullyInView(last), false, "Journal must overflow in this viewport");
    for (let i = 0; i < 12 && !await fullyInView(last); i++) await tapPad(page, 13);
    assert.equal(await fullyInView(last), true, "D-pad reaches the final Ember objective");
    assert.equal(await active(page), "Back");
    assert.equal(await fullyInView(button(journal, "Back")), true, "Back remains visible while reading");
    await image(page, "controller-journal-final-objective");
    for (let i = 0; i < 12 && !await fullyInView(first); i++) await tapPad(page, 12);
    assert.equal(await fullyInView(first), true, "D-pad also scrolls back up");
    await tapPad(page, 1);
    await dialog(page, "Paused").waitFor();
    assert.equal(await active(page), "Course Journal");

    await tapPad(page, 13);
    await tapPad(page, 13);
    assert.equal(await active(page), "Controls");
    await tapPad(page, 0);
    const controls = dialog(page, "Controls");
    await controls.waitFor();
    const finalBinding = controls.getByRole("row", { name: /Reset camera/ });
    assert.equal(await fullyInView(finalBinding), false, "Controls must overflow in this viewport");
    for (let i = 0; i < 4 && !await fullyInView(finalBinding); i++) await tapPad(page, 13);
    assert.equal(await fullyInView(finalBinding), true, "D-pad reaches the last binding");
    await tapPad(page, 1);
    await dialog(page, "Paused").waitFor();
    assert.equal(await active(page), "Controls");
  }, { viewport: { width: 640, height: 360 } });
  await run("session-camera-modes", async (page) => {
    await installPad(page);
    await visit(page);
    const smart = button(page, "Smart Follow"), free = button(page, "Free Camera");
    await button(page, "Settings").click();
    if (mode === "dev") await page.evaluate(() => window.__starstepQA.startTrace(true));
    assert.equal(await smart.getAttribute("aria-pressed"), "true");
    await frames(page);
    await tapPad(page, 13);
    assert.equal(await active(page), "Smart Follow");
    await tapPad(page, 15);
    assert.equal(await active(page), "Free Camera");
    await tapPad(page, 0);
    assert.equal(await free.getAttribute("aria-pressed"), "true");
    await tapPad(page, 1);
    await enter(page);
    await button(page, "Pause").click();
    await button(page, "Settings").click();
    assert.equal(await free.getAttribute("aria-pressed"), "true");
    await free.press("ArrowLeft");
    assert.equal(await active(page), "Smart Follow");
    await page.keyboard.press("Enter");
    assert.equal(await smart.getAttribute("aria-pressed"), "true");
    await button(page, "Back").click();
    await button(page, "Resume").click();
    await waitMode(page, "play");
    await frames(page);
    assert.equal(await read(page, PREFS), null);
    assert.equal(await read(page, SAVE), null);
    if (mode === "dev") {
      const replay = await verifyRecordedBrowserSession(page, dir, "camera-modes", { explicitStart: true });
      return replay;
    }
  });
  await run("camera-reduced-motion", async (page) => {
    await visit(page);
    const smart = button(page, "Smart Follow"), free = button(page, "Free Camera");
    await button(page, "Settings").tap();
    await free.tap();
    await page.reload({ waitUntil: "domcontentloaded" });
    await button(page, "Settings").tap();
    assert.equal(await smart.getAttribute("aria-pressed"), "true", "a new session starts in Smart Follow");
    await smart.focus();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByText("Your device already asks for reduced motion.").waitFor();
    assert.equal(await free.getAttribute("aria-pressed"), "true");
    assert.equal(await smart.isDisabled(), true);
    assert.equal(await active(page), "Free Camera", "focus follows the available camera when Smart Follow is disabled");
    await image(page, "camera-reduced");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.getByText("Your device already asks for reduced motion.").waitFor({ state: "hidden" });
    assert.equal(await smart.getAttribute("aria-pressed"), "true");
    const reduce = page.getByRole("switch", { name: /Reduced motion/ });
    await reduce.tap();
    assert.equal(await free.getAttribute("aria-pressed"), "true");
    assert.equal(await smart.isDisabled(), true);
    const prefs = JSON.parse(await read(page, PREFS));
    assert.equal(prefs.reducedMotion, true);
    assert.deepEqual(Object.keys(prefs).sort(), ["reducedMotion", "sensitivity", "v", "volume"]);
    await reduce.tap();
    assert.equal(await smart.getAttribute("aria-pressed"), "true");
    await image(page, "camera-smart");
  }, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await run("sound-settings-reload", async (page) => {
    const slider = id => page.locator("#prefs-" + id);
    const help = page.locator("#sound-help");
    const results = [];
    const check = async (label, hint, muted, levels) => {
      await button(page, "Test sound").click();
      await help.getByText(hint, { exact: true }).waitFor();
      await page.reload({ waitUntil: "domcontentloaded" });
      await button(page, "Settings").click();
      await help.getByText(hint, { exact: true }).waitFor();
      assert.equal((await snapshot(page)).muted, muted);
      const actual = await Promise.all(["volume", "music", "effects"].map(id => slider(id).inputValue().then(Number)));
      assert.deepEqual(actual, levels);
      const save = JSON.parse(await read(page, SAVE));
      assert.deepEqual(save, { v: 1, stars: [], muted });
      results.push({ label, muted, levels: actual, hint });
      await image(page, "sound-" + label);
      const visible = await help.evaluate(node => {
        const panel = node.closest(".game-settings").getBoundingClientRect();
        const status = node.getBoundingClientRect();
        return status.bottom <= panel.bottom + 1 && status.top >= panel.top - 1;
      });
      assert.ok(visible, label + " hint clipped at 320×568");
    };
    await visit(page);
    await button(page, "Settings").click();
    await button(page, "Mute").click();
    await check("muted", "Unmute to hear the test.", true, [1, .65, 1]);
    await button(page, "Unmute").click();
    await slider("volume").press("Home");
    await check("master", "Raise master volume to hear sound.", false, [0, .65, 1]);
    await slider("volume").press("End");
    await slider("music").press("Home");
    await slider("effects").press("Home");
    await check("channels", "Raise music or sound effects to hear sound.", false, [1, 0, 0]);
    await slider("effects").press("ArrowRight");
    assert.doesNotMatch(await help.textContent(), /Raise music/);
    return { results };
  }, { viewport: { width: 320, height: 568 } });

  await run("prefs-commit", async (page) => {
    await denyStorage(page);
    await visit(page);
    await button(page, "Settings").click();
    const volume = page.getByRole("slider", { name: "Master volume", exact: true });
    await page.getByRole("slider", { name: "Music", exact: true }).waitFor();
    await page.getByRole("slider", { name: "Sound effects", exact: true }).waitFor();
    await button(page, "Test sound").waitFor();
    const r = await volume.boundingBox();
    assert.ok(r);
    await page.mouse.move(r.x + r.width - 8, r.y + r.height / 2);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 6 });
    assert.equal(await page.evaluate(() => window.__m2Writes.prefs), 0);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => window.__m2Writes.prefs), 1);
    await volume.press("ArrowRight");
    assert.equal(await page.evaluate(() => window.__m2Writes.prefs), 2);
    const committed = await volume.getAttribute("aria-valuetext");
    await page.reload({ waitUntil: "domcontentloaded" });
    await button(page, "Settings").click();
    assert.equal(await volume.getAttribute("aria-valuetext"), committed);
    const raw = await read(page, PREFS);
    await page.evaluate(() => { window.__m2Writes.denyPrefs = true; });
    await volume.press("ArrowLeft");
    await page.getByText("Changes apply for this session only.", { exact: false }).waitFor();
    assert.equal(await page.evaluate(() => window.__m2Writes.prefs), 1);
    assert.notEqual(await volume.getAttribute("aria-valuetext"), committed);
    assert.equal(await read(page, PREFS), raw);
    assert.equal(await read(page, SAVE), null);
  });
  await run("crest-confirm-and-retry", async (page) => {
    await denyStorage(page, { save: true });
    await visit(page);
    await enter(page);
    await walkToCourtyard(page);
    const crest = dialog(page, "The Courtyard Trail");
    const warning = dialog(page, "Progress not saved");
    const live = page.locator("[data-game-announcement]");
    assert.match(await crest.textContent(), /Not saved yet/);
    await live.getByText("Crest earned: The Courtyard Trail.", { exact: false }).waitFor({ state: "attached" });
    const failed = await live.textContent();
    await image(page, "desktop-crest");
    await button(crest, "Return to Skykeep").press("Enter");
    await warning.waitFor();
    await image(page, "desktop-confirm");
    await button(warning, "Stay").click();
    await crest.waitFor();
    assert.equal(await active(page), "Return to Skykeep");
    await button(crest, "Return to Skykeep").click();
    await button(warning, "Retry save").click();
    await warning.waitFor();
    assert.equal(await read(page, SAVE), null);
    assert.equal(await live.textContent(), failed);
    await page.evaluate(() => { window.__m2Writes.denySave = false; });
    await button(warning, "Retry save").click();
    await crest.getByText("1 of 11 crests · Saved", { exact: true }).waitFor();
    await live.getByText("Progress saved.", { exact: true }).waitFor({ state: "attached", timeout: 5000 });
    await button(crest, "Continue exploring").click();
    await button(page, "Pause").click();
    await button(page, "Course Journal").click();
    const row = page.locator('[data-crest-id="keep-courtyard"]');
    assert.match(await row.textContent(), /Saved/);
  });
  await run("in-play-retry-returns-keyboard-control", async (page) => {
    await denyStorage(page, { save: true });
    await visit(page);
    await enter(page);
    await walkToCourtyard(page);
    await button(dialog(page, "The Courtyard Trail"), "Continue exploring").click();
    await waitMode(page, "play");
    const retry = button(page, "Retry save");
    const attempts = () => page.evaluate(() => window.__m2Writes.save);
    const before = await attempts();
    await retry.click();
    assert.equal(await attempts(), before + 1);
    assert.equal(await retry.isVisible(), true, "the save is still denied");

    // Let go of all momentum from the courtyard approach before pressing W.
    await page.waitForFunction(() => {
      const state = window.__controlsTest.snapshot();
      return state.grounded && state.action === "idle" && state.vx === 0 && state.vz === 0;
    }, undefined, { timeout: 4000 });
    const start = await snapshot(page);
    await page.keyboard.down("w");
    try {
      await page.waitForFunction(retryRun, start, { timeout: 4000 });
    } finally {
      await page.keyboard.up("w");
    }

    await retry.press("Space");
    await frames(page, 5);
    assert.equal(await attempts(), before + 2);
    assert.equal((await snapshot(page)).grounded, true, "Space activates Retry save without jumping");
    await page.keyboard.down("Space");
    try {
      await page.waitForFunction(() => !window.__controlsTest.snapshot().grounded, undefined, { timeout: 4000 });
    } finally {
      await page.keyboard.up("Space");
    }
    assert.equal(await retry.isVisible(), true);
    assert.equal(await read(page, SAVE), null);
    const live = page.locator("[data-game-announcement]");
    assert.match(await live.textContent(), /Not saved yet/);
    await page.evaluate(() => { window.__m2Writes.denySave = false; });
    await retry.click();
    await live.getByText("Progress saved.", { exact: true }).waitFor({ state: "attached", timeout: 5000 });
    await retry.waitFor({ state: "hidden" });
    assert.deepEqual((await snapshot(page)).durableFound, ["keep-courtyard"]);
  });
  await run("pending-reload", async (page) => {
    await denyStorage(page, { save: true });
    await visit(page);
    await enter(page);
    await walkToCourtyard(page);
    // The recorder seals itself at the first storage failure, so count world loads with a trace instead.
    if (mode === "dev") await page.evaluate(() => window.__starstepQA.startTrace(false));
    const warning = dialog(page, "Progress not saved");
    await button(page, "Return to Skykeep").focus();
    await page.keyboard.down("Enter");
    await warning.waitFor();
    await page.keyboard.down("Enter");
    await page.keyboard.down("Enter");
    await frames(page, 5);
    await page.keyboard.up("Enter");
    assert.equal(await warning.isVisible(), true, "a held Enter must not activate the confirmation's first action");
    assert.equal((await snapshot(page)).mode, "crest");
    await button(warning, "Return with warning").click();
    await waitMode(page, "play");
    await frames(page, 10);
    const state = await snapshot(page);
    assert.deepEqual(state.durableFound, []);
    assert.equal(state.course, "keep");
    if (mode === "dev") {
      const hubLoads = await page.evaluate(() => window.__starstepQA.stopTrace().transitions.filter((entry) => entry.reason === "hub").length);
      assert.equal(hubLoads, 1, "Return with warning loads the hub exactly once");
    }
    await button(page, "Pause").click();
    await button(page, "Course Journal").click();
    const row = page.locator('[data-crest-id="keep-courtyard"]');
    assert.match(await row.textContent(), /Earned this session - not saved/);
    await page.reload({ waitUntil: "domcontentloaded" });
    await enter(page);
    await button(page, "Pause").click();
    await button(page, "Course Journal").click();
    assert.match(await row.textContent(), /Not earned/);
  });
  await run("muted-reduced-motion", async (page) => {
    await page.addInitScript(({ SAVE, PREFS }) => {
      localStorage.setItem(SAVE, JSON.stringify({ v: 1, stars: [], muted: true }));
      localStorage.setItem(PREFS, JSON.stringify({ v: 1, volume: 0.5, reducedMotion: true, sensitivity: 1 }));
    }, { SAVE, PREFS });
    await denyStorage(page, { save: true });
    await visit(page);
    await enter(page);
    assert.equal((await snapshot(page)).muted, true);
    await page.locator(".cue-lane").getByText("Move with WASD. Drag the mouse or press Q and E to look.", { exact: true }).waitFor();
    await image(page, "muted-reduced-cue");
    await walkToCourtyard(page);
    const crest = dialog(page, "The Courtyard Trail");
    assert.match(await crest.textContent(), /1 of 11 crests · Not saved yet/);
    assert.equal(await crest.evaluate((element) => getComputedStyle(element).animationName), "none", "reward scaling is suppressed");
    assert.ok(await crest.getByText("Retry save", { exact: true }).count() > 0, "crest card keeps its retry action");
    await image(page, "muted-reduced-crest");
    await button(crest, "Continue exploring").click();
    const chip = page.locator("[data-hud-surface]").filter({ has: button(page, "Retry save") });
    await chip.waitFor();
    assert.ok((await chip.textContent()).replace("Retry save", "").trim().length > 0, "save chip keeps its warning text");
    await page.getByText("Not saved yet", { exact: true }).waitFor();
    await image(page, "muted-reduced-save-chip");
    await button(page, "Pause").click();
    await button(page, "Sound off").waitFor();
  });
  for (const camera of ["smart", "free"]) {
    const name = `meadow-compass-${camera}`;
    await run(name, async (page) => {
      await visit(page);
      await waitMode(page, "title");
      if (mode === "dev") await page.evaluate(() => window.__starstepQA.startTrace(true));
      if (camera === "free") {
        await button(page, "Settings").tap();
        await button(page, "Free Camera").tap();
        await button(page, "Back").tap();
      }
      await button(page, "Start").tap();
      await waitMode(page, "play");
      const guide = page.locator("[data-meadow-guide]");
      await guide.waitFor();
      assert.equal(await guide.getAttribute("data-meadow-guide"), "315");
      const stick = await page.getByRole("group", { name: "Move joystick" }).boundingBox();
      assert.ok(stick);
      const cdp = await page.context().newCDPSession(page);
      const end = () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      async function steer(degrees, duration) {
        const angle = degrees * Math.PI / 180;
        const x = stick.x + stick.width / 2 + 32 * Math.sin(angle);
        const y = stick.y + stick.height / 2 - 32 * Math.cos(angle);
        const start = (await snapshot(page)).tick;
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
        await page.waitForFunction((until) => window.__controlsTest.snapshot().tick >= until, start + duration);
        await end();
        await frames(page, 2);
      }
      try {
        // Miss the turn on purpose. Recover with the rendered arrow alone,
        // using ordinary touches without poses, frame holds or route inputs.
        await steer(0, 1);
        assert.equal(await guide.getAttribute("data-meadow-guide"), "270");
        await image(page, name + "-spring");
        for (let i = 0; i < 32 && await guide.count(); i++) {
          const direction = await guide.getAttribute("data-meadow-guide");
          assert.match(direction, /^(0|45|90|135|180|225|270|315)$/);
          await steer(Number(direction), 0.24);
        }
      } finally {
        await cdp.detach();
      }
      const gate = button(page, "Enter");
      assert.equal(await gate.innerText(), "Enter Meadow Rise\nNo crests needed");
      assert.equal(await guide.count(), 0);
      await image(page, name + "-gate");
      await gate.tap();
      await page.waitForFunction(() => window.__controlsTest.snapshot().course === "meadow");
      assert.equal(await guide.count(), 0);
      assert.deepEqual((await snapshot(page)).found, []);
      if (mode === "dev") return verifyRecordedBrowserSession(page, dir, name, { device: "touch", explicitStart: true });
    }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  }
  await run("rotate-with-held-touch", async (page) => {
    await visit(page);
    await enter(page);
    const cdp = await page.context().newCDPSession(page);
    const joystick = await page.getByRole("group", { name: "Move joystick" }).boundingBox();
    assert.ok(joystick);
    const z = (await snapshot(page)).z;
    const stick = { id: 1, x: joystick.x + joystick.width / 2, y: joystick.y + joystick.height / 2 - 24 };
    const look = { id: 2, x: 220, y: 240 };
    const touch = (type, ...touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const canvas = page.locator("canvas");
    await canvas.evaluate((el) => el.addEventListener("pointerdown", (event) => {
      window.__m2LookId = event.pointerId;
    }));
    const captured = () => canvas.evaluate((el) => el.hasPointerCapture(window.__m2LookId));
    const ahead = () => page.evaluate(() => {
      const { x, y, z } = window.__controlsTest.snapshot();
      return window.__controlsTest.project([x, y, z - 1]).x;
    });
    await touch("touchStart", stick);
    try {
      await page.waitForFunction((start) => window.__controlsTest.snapshot().z < start - 0.25, z);
      await touch("touchStart", stick, look);
      assert.equal(await captured(), true, "the second finger owns camera look");
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForFunction(() => window.__controlsTest.getSpeed() < 0.01);
      const stopped = await snapshot(page);
      await frames(page, 5);
      assert.equal((await snapshot(page)).z, stopped.z, "rotation left the stick held");
      assert.equal(await page.locator('.touch-controls [data-held="true"]').count(), 0);
      const before = mode === "dev" && await ahead();
      await touch("touchMove", stick, { ...look, x: 620 });
      await frames(page, 5);
      if (mode === "dev") {
        const drift = Math.abs(await ahead() - before);
        assert.ok(drift < 1, `old finger rotated the camera after resize by ${drift} px`);
      }
      assert.equal(await captured(), false, "rotation must release the old camera finger");
      await touch("touchEnd");
      await touch("touchStart", look);
      await touch("touchMove", { ...look, x: 320 });
      await frames(page, 5);
      assert.equal(await captured(), true, "a fresh drag must work after rotation");
      if (mode === "dev") assert.ok(Math.abs(await ahead() - before) > 5, "new drag must turn the view");
    } finally {
      await touch("touchEnd");
      await cdp.detach();
    }
    await button(page, "Pause").tap();
    await dialog(page, "Paused").waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await frames(page);
    assert.equal(await dialog(page, "Paused").evaluate((element) => element.contains(document.activeElement)), true);
    await button(page, "Resume").tap();
    await waitMode(page, "play");
  }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  if (mode === "dev") {
    // Isolate the recovery dialog with the existing dev pose tool. The journey
    // tests reach these objectives with ordinary inputs in both camera modes.
    const { LEVELS } = await import("../src/game/levels.ts");
    const reds = LEVELS.meadow.coins.filter((coin) => coin.red);
    const place = (page, { x, y, z }, support) => page.evaluate((point) => {
      window.__controlsTest.pose({ course: "meadow", ...point });
    }, { pos: { x, y, z }, support });
    async function collectRed(page, index) {
      await place(page, reds[index], 7 + index);
      await page.waitForFunction((n) => window.__controlsTest.snapshot().reds === n, index + 1);
    }
    async function sevenReds(page) {
      await visit(page);
      await enter(page);
      await place(page, { x: 0, y: 2.73, z: -9 }, 2);
      await page.waitForFunction(() => window.__controlsTest.snapshot().checkpointRank === 2);
      await place(page, { x: 0, y: 4.45, z: -17.2 }, 3);
      await button(page, "Continue exploring").tap();
      await waitMode(page, "play");
      for (let i = 0; i < 7; i++) await collectRed(page, i);
    }

    for (const [width, height, source] of [[390, 844, "Reload game"], [844, 390, "Keep waiting"]]) {
      await run(`graphics-repeat-across-restore-${width}x${height}`, async (page) => {
        await sevenReds(page);
        await button(page, "Pause").tap();
        await button(page, "Return to Skykeep").tap();
        const prompt = dialog(page, "Return to Skykeep?");
        const accept = await button(prompt, "Return to Skykeep").boundingBox();
        const before = await snapshot(page);
        assert.equal(before.reds, 7);
        assert.ok(before.pendingConfirm?.hasRunProgress);
        await interruptGraphics(page);
        if (source === "Keep waiting") await button(page, "Reload game").tap();
        const previous = await button(page, source).boundingBox();
        assert.ok(accept && previous);
        const left = Math.max(previous.x, accept.x), top = Math.max(previous.y, accept.y);
        const right = Math.min(previous.x + previous.width, accept.x + accept.width);
        const bottom = Math.min(previous.y + previous.height, accept.y + accept.height);
        assert.ok(right - left >= 2 && bottom - top >= 2, "fixture needs a real overlap " + JSON.stringify({ previous, accept }));
        const point = { x: Math.round((left + right) / 2), y: Math.round((top + bottom) / 2) };
        await page.touchscreen.tap(point.x, point.y);
        assert.equal(await active(page), source === "Keep waiting" ? "Reload game" : "Keep waiting");
        // Capture the actual new hit target before React handles it. Repeat
        // immediately instead of waiting for the usual three settling frames.
        await page.evaluate(() => {
          document.querySelector("canvas").addEventListener("webglcontextrestored", () => {
            const restored = performance.now();
            document.addEventListener("pointerdown", (event) => {
              const target = event.target.closest("[data-pause-action]");
              window.__m2RestoredPress = {
                action: target?.dataset.pauseAction, rect: target?.getBoundingClientRect().toJSON(),
                device: event.pointerType, elapsedMs: performance.now() - restored,
              };
            }, { once: true, capture: true });
          }, { once: true });
          window.__m2Loss.restoreContext();
        });
        await page.waitForFunction(() => Boolean(document.querySelector('[data-pause-action="confirm"]')), undefined, { polling: 5 });
        await page.touchscreen.tap(point.x, point.y);
        const hit = await page.evaluate(() => window.__m2RestoredPress);
        assert.equal(hit?.device, "touch");
        assert.equal(hit.action, "confirm", "repeat must hit the restored destructive button");
        await frames(page);
        const after = await snapshot(page);
        assert.equal(after.pendingConfirm?.token, before.pendingConfirm.token, JSON.stringify({ point, hit, after }));
        assert.equal(after.reds, 7);
        assert.deepEqual(after, before);
        assert.equal(await active(page), "Stay");
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await page.waitForFunction(() => window.__controlsTest.snapshot().course === "keep");
        return { source, previous, accept, point, hit, pendingToken: after.pendingConfirm.token, reds: after.reds };
      }, { viewport: { width, height }, hasTouch: true, isMobile: true });
    }

    await run("graphics-loss-meadow-run", async (page) => {
      await installPad(page);
      await sevenReds(page);
      const raw = await read(page, SAVE);
      assert.deepEqual(JSON.parse(raw).stars, ["meadow-summit"]);
      const started = await page.evaluate(() => performance.timeOrigin);
      await button(page, "Pause").tap();
      await button(page, "Return to Skykeep").tap();
      await dialog(page, "Return to Skykeep?").waitFor();
      const paused = await snapshot(page);
      assert.equal(paused.reds, 7);
      assert.equal(paused.saveWarning, null);
      assert.equal(paused.pendingConfirm.hasRunProgress, true);
      await interruptGraphics(page);
      assert.equal(await button(page, "Retry save").count(), 0);
      assert.match(await page.getByRole("alert").textContent(), /7 of 8 red coins.*checkpoint 2/);
      await frames(page);
      await holdPad(page, [0]);
      assert.equal(await active(page), "Keep waiting");
      await holdPad(page, []);
      await tapPad(page, 14);
      assert.equal(await active(page), "Discard and reload");
      await tapPad(page, 1);
      const reload = await button(page, "Reload game").boundingBox();
      assert.ok(reload);
      // Test the original tap's left edge, where a full-width target could
      // otherwise move Discard under someone's finger on the second tap.
      const tap = () => page.touchscreen.tap(reload.x + 12, reload.y + reload.height / 2);
      await tap();
      assert.equal(await active(page), "Keep waiting");
      await tap();
      assert.equal(await active(page), "Reload game");
      await page.keyboard.down("Enter");
      await page.keyboard.down("Enter");
      assert.equal(await active(page), "Keep waiting");
      await checkTargets(page, "button");
      await image(page, "graphics-seven-reds");
      await restoreGraphics(page);
      await page.keyboard.down("Enter");
      await page.keyboard.up("Enter");
      assert.equal(await active(page), "Stay");
      assert.deepEqual(await snapshot(page), paused, "held input cannot resolve the pending choice after restoration");
      assert.equal(await page.evaluate(() => performance.timeOrigin), started);
      assert.equal(await read(page, SAVE), raw);
      await button(page, "Stay").tap();
      await button(page, "Resume").tap();
      await waitMode(page, "play");
      await collectRed(page, 7);
      await interruptGraphics(page);
      await button(page, "Reload game").tap();
      assert.equal(await active(page), "Keep waiting");
      assert.match(await page.getByRole("alert").textContent(), /8 of 8 red coins/);
      await button(page, "Discard and reload").tap();
      await button(page, "Continue").waitFor();
      assert.notEqual(await page.evaluate(() => performance.timeOrigin), started);
      assert.equal(await read(page, SAVE), raw);
      assert.equal((await snapshot(page)).reds, 0);
    }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    await run("graphics-loss-meadow-retry", async (page) => {
      await denyStorage(page, { save: true });
      await sevenReds(page);
      await button(page, "Pause").tap();
      await button(page, "Return to Skykeep").tap();
      await dialog(page, "Progress not saved").waitFor();
      const before = await snapshot(page);
      await interruptGraphics(page);
      const alert = page.getByRole("alert");
      assert.match(await alert.textContent(), /1 unsaved crest.*7 of 8 red coins/);
      await checkTargets(page, "button");
      await image(page, "graphics-mixed-loss");
      await button(page, "Retry save").tap();
      assert.match(await alert.textContent(), /Save retry failed.*7 of 8 red coins/);
      await button(page, "Reload game").tap();
      assert.equal(await active(page), "Keep waiting");
      await button(page, "Keep waiting").tap();
      assert.deepEqual(await snapshot(page), before);
      assert.equal(await read(page, SAVE), null);
      await page.evaluate(() => { window.__m2Writes.denySave = false; });
      await button(page, "Retry save").tap();
      await button(page, "Retry save").waitFor({ state: "hidden" });
      assert.deepEqual(JSON.parse(await read(page, SAVE)).stars, ["meadow-summit"]);
      assert.doesNotMatch(await alert.textContent(), /unsaved crest|Save retry failed/);
      assert.match(await alert.textContent(), /7 of 8 red coins/);
      const retried = await snapshot(page);
      assert.equal(retried.pendingConfirm.hasRunProgress, true);
      assert.equal(retried.pendingConfirm.hasUnsavedProgress, false);
      await button(page, "Reload game").tap();
      assert.equal(await active(page), "Keep waiting");
      await checkTargets(page, "button");
      await image(page, "graphics-after-crest-retry");
      await restoreGraphics(page);
      await dialog(page, "Return to Skykeep?").waitFor();
      assert.equal(await active(page), "Stay");
      assert.deepEqual(await snapshot(page), retried, "restoration must preserve the pending return choice");
      await button(page, "Stay").tap();
      await button(page, "Resume").tap();
      await waitMode(page, "play");
      const resumed = await snapshot(page);
      assert.equal(resumed.reds, 7);
      assert.deepEqual(resumed.durableFound, ["meadow-summit"]);
    }, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

    await run("touch-locked-gate-refusal", async (page) => {
      await visit(page);
      await enter(page);
      async function approach(x) {
        await page.evaluate((gateX) => window.__controlsTest.pose({
          course: "keep", pos: { x: gateX, y: 0.58, z: -7.8 }, support: 0,
        }), x);
      }
      const live = page.locator("[data-game-announcement]");
      await approach(0);
      await page.getByText("Need 1 crest", { exact: true }).waitFor();
      await page.locator('[data-meadow-guide="270"]').waitFor();
      const gate = button(page, "Enter");
      assert.equal(await gate.innerText(), "Need 1 crest\nRing Isles", "the requirement and gate name are one touch target");
      const cdp = await page.context().newCDPSession(page);
      try {
        for (const [width, height, bottom] of [[412, 732, 34], [320, 568, 0]]) {
          await page.setViewportSize({ width, height });
          await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom } });
          await frames(page);
          assert.equal(await checkTargets(page, 'button, [aria-label="Move joystick"]'), 5);
          const feet = await page.evaluate(() => window.__controlsTest.project([0, 0, -7.8]));
          assert.ok((await gate.boundingBox()).y > feet.y, `${width}x${height}: the gate prompt covers Pip's feet`);
          const stick = await page.getByRole("group", { name: "Move joystick" }).boundingBox();
          assert.ok(stick.y + stick.height <= height - bottom, "stick intrudes into the home indicator");
        }
      } finally {
        await cdp.detach();
      }
      await gate.tap({ timeout: 4000 });
      await live.getByText("Ring Isles needs 1 crest", { exact: true }).waitFor({ state: "attached" });
      assert.equal((await snapshot(page)).course, "keep");

      await page.setViewportSize({ width: 844, height: 390 });
      await approach(8);
      await page.getByText("Need 3 crests", { exact: true }).waitFor();
      assert.equal(await gate.innerText(), "Need 3 crests\nEmber Stair");
      await gate.tap({ timeout: 4000 });
      await live.getByText("Ember Stair needs 3 crests", { exact: true }).waitFor({ state: "attached" });
      assert.equal((await snapshot(page)).course, "keep");

      await approach(-8);
      await page.locator(".cue-lane").getByText("Enter Meadow Rise", { exact: false }).waitFor();
      assert.equal(await gate.innerText(), "Enter Meadow Rise\nNo crests needed");
      await gate.tap({ timeout: 4000 });
      await page.waitForFunction(() => window.__controlsTest.snapshot().course === "meadow");
    }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    await run("meadow-touch-guidance", async (page) => {
      await denyStorage(page, { save: true });
      await visit(page);
      await button(page, "Start").tap();
      await waitMode(page, "play");
      // Isolate presentation and save recovery here. m2SummitPortal covers legal traversal.
      const place = (y, z, support) => page.evaluate((point) => {
        window.__controlsTest.pose({ course: "meadow", ...point });
      }, { pos: { x: 0, y, z }, support });
      const hint = page.locator(".cue-lane");
      await place(0.58, 18, 0);
      await hint.getByText(/summit crest/).waitFor();
      await place(0.58, 6.8, 0);
      await page.getByText("Checkpoint 1", { exact: true }).waitFor();
      await hint.getByText(/Tap Jump/).waitFor();
      const center = await page.locator(".touch-knob").evaluate((node) => getComputedStyle(node, "::before").backgroundColor);
      assert.equal(center, "rgb(13, 50, 51)", "keep the dark compass center against the pale stick");
      await image(page, "meadow-hop");
      await page.setViewportSize({ width: 844, height: 390 });
      await place(1.63, -4.2, 1);
      await hint.getByText(/Jump again/).waitFor();
      await place(2.73, -9, 2);
      await page.getByText("Checkpoint 2", { exact: true }).waitFor();
      await hint.getByText(/Jump again/).waitFor();
      await image(page, "meadow-chain");
      await place(4.45, -17.2, 3);
      const card = dialog(page, "Top of the Rise");
      await card.getByText(/Not saved yet/).waitFor();
      assert.deepEqual((await snapshot(page)).durableFound, []);
      await page.evaluate(() => { window.__m2Writes.denySave = false; });
      await button(card, "Retry save").tap();
      await page.waitForFunction(() => window.__controlsTest.snapshot().durableFound.includes("meadow-summit"));
      await button(card, "Return to Skykeep").tap();
      await hint.getByText(/middle gate to Ring Isles/).waitFor();
      assert.equal(await page.locator("[data-meadow-guide]").count(), 0);
      assert.equal((await snapshot(page)).checkpointRank, 0);
      await page.reload({ waitUntil: "domcontentloaded" });
      await button(page, "Continue").tap();
      await hint.getByText(/middle gate to Ring Isles/).waitFor();
      assert.deepEqual((await snapshot(page)).durableFound, ["meadow-summit"]);
    }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    await run("locked-gate-announcement", async (page) => {
      await visit(page);
      await enter(page);
      await page.evaluate(() => {
        const live = document.querySelector("[data-game-announcement]");
        window.__m2Announcements = [];
        new MutationObserver(() => window.__m2Announcements.push(live.textContent)).observe(live, {
          childList: true, subtree: true, characterData: true,
        });
        window.__controlsTest.pose({ course: "keep", pos: { x: 0, y: 0.58, z: -7.8 } });
      });
      await page.getByText("Need 1 crest", { exact: true }).waitFor();
      await page.keyboard.down("g");
      await page.keyboard.down("g");
      await frames(page, 5);
      await page.keyboard.up("g");
      const heard = () => page.evaluate(() => window.__m2Announcements.filter(Boolean));
      assert.deepEqual(await heard(), ["Ring Isles needs 1 crest"]);
      assert.equal((await snapshot(page)).course, "keep");

      await page.evaluate(() => window.__controlsTest.pose({ course: "meadow", pos: { x: 0, y: 0.95, z: 6.8 }, support: 0 }));
      await page.waitForFunction(() => window.__controlsTest.snapshot().checkpointRank === 1);
      await page.locator(".cue-lane").getByText("Tap Space to hop. Hold Space to jump higher.", { exact: true }).waitFor();
      await frames(page, 30);
      assert.deepEqual(await heard(), ["Ring Isles needs 1 crest", "Checkpoint reached"], "lessons never announce");

      await page.evaluate(() => window.__controlsTest.pose({ course: "keep", pos: { x: -12.2, y: 5.7, z: -11 } }));
      await waitMode(page, "crest");
      await frames(page, 10);
      const all = await heard();
      assert.equal(all.length, 3, JSON.stringify(all));
      assert.match(all[2], /^Crest earned: .+\. Saved\.$/);
    });
  }

  const layouts = [
    [1280, 800], [1280, 720], [320, 568], [360, 800], [375, 667],
    [390, 844], [393, 852, 47], [430, 932, 59], [844, 390], [640, 360],
  ];
  for (const [width, height, top = 0] of layouts) {
    const touch = width < 1000;
    const size = `${width}x${height}`;
    await run(`layout-${size}`, async (page) => {
      if (top) {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top } });
      }
      const warningLayout = !touch && mode === "dev";
      if (warningLayout) await denyStorage(page, { save: true });
      await visit(page);
      await page.getByText("Opening Skykeep…", { exact: true }).waitFor({ state: "hidden" });
      const targets = {};
      async function measure(name, selector) {
        if (touch) targets[name] = await checkTargets(page, selector);
        await image(page, `${size}-${name}`);
      }
      const titleArt = await settledArt(page);
      await measure("title", "button");
      await enter(page);
      const colours = await page.evaluate(readHud, false);
      assert.ok(colours.length > 0, "no HUD contrast checks");
      if (top) {
        const location = await page.locator('[data-keep-part="location"]').boundingBox();
        assert.ok(location.y >= top, `HUD overlaps the ${top}px inset`);
      }
      if (warningLayout) {
        await walkToCourtyard(page);
        await button(page, "Continue exploring").click();
        await page.evaluate(() => window.__controlsTest.pose({
          course: "meadow", pos: { x: -6.2, y: 0.58, z: 14.2 },
        }));
        await button(page, "Retry save").waitFor();
        await page.locator("[data-hud-surface]").filter({ hasText: "0/8" }).waitFor();
        await page.getByText("Not saved yet", { exact: true }).waitFor();
        // This is the first step of Meadow Reds. Long jumps belong at the Timber stripe.
        const cue = page.locator(".cue-lane");
        await cue.getByText("Tap Space to hop. Hold Space to jump higher.", { exact: true }).waitFor();
        assert.equal(await cue.count(), 1, "the save warning must leave one readable route cue");
      }
      const hudArt = await settledArt(page, warningLayout ? "meadow" : "keep");
      await measure("hud", 'button, [role="group"][aria-label="Move joystick"]');
      const hud = await page.locator("[data-hud-surface]").evaluateAll((elements) => elements
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => element.getBoundingClientRect().toJSON()));
      const area = unionArea(hud) / (width * height);
      const keepBar = page.locator("[data-keep-hud]");
      if (warningLayout) assert.equal(await keepBar.count(), 0, "Keep layout leaked into Meadow");
      if (height > width) {
        const location = await keepBar.locator('[data-keep-part="location"]').boundingBox();
        assert(location && location.width <= 90, "portrait HUD intrudes on restoration");
      }
      if (!touch) assert.ok(area <= 0.2, `HUD occupies ${(area * 100).toFixed(2)}%`);
      await button(page, "Pause").click();
      await measure("pause", '[role="dialog"] button');
      for (const panel of ["Course Journal", "Settings", "Controls"]) {
        await button(page, panel).click();
        if (panel === "Settings") {
          const clipped = await page.locator('[role="dialog"] button, [role="dialog"] input').evaluateAll((items) =>
            items.filter((item) => {
              const { left, top, right, bottom } = item.getBoundingClientRect();
              return left < 0 || right > innerWidth || top < 0 || bottom > innerHeight ||
                !item.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
            }).map((item) => item.dataset.pauseAction));
          assert.deepEqual(clipped, [], size + ": settings must fit before scrolling");
        }
        await measure(panel.toLowerCase().replaceAll(" ", "-"), '[role="dialog"] button, [role="dialog"] input');
        await button(page, "Back").click();
      }
      return { area, targets, top, colours, titleArt, hudArt };
    }, { viewport: { width, height }, hasTouch: touch, isMobile: touch });
  }
  const failed = scenarios.filter((entry) => !entry.passed);
  record(null, true);
  assert.ok(scenarios.length, "No matching UI scenario");
  assert.deepEqual(failed, [], file);
  console.log(JSON.stringify({ mode, m2Ui: true, scenarios: scenarios.length, evidence: file }));
}
