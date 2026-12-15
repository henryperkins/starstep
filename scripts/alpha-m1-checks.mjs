import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { cameraCheck } from "./alpha-camera-check.mjs";
import { verifyRecordedBrowserSession } from "./replay-browser-evidence.mjs";
import { classifyRenderer, readRenderer } from "./webgl-renderer.mjs";

const key = "starstep-save-v1";
const timeout = 90000;

async function snapshot(page) {
  return page.evaluate(() => window.__controlsTest.snapshot());
}

async function mode(page, expected) {
  await page.waitForFunction((value) => window.__controlsTest?.snapshot().mode === value, expected, { timeout });
}

async function nextFrames(page, count = 3) {
  await page.evaluate((frames) => new Promise((resolve) => {
    let remaining = frames;
    function step() {
      if (--remaining === 0) resolve();
      else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }), count);
}

async function start(page, origin, record = false, expected = "Start", detail = null) {
  await page.goto(origin + "/?diag=1" + (record ? "&record=1" : ""), { waitUntil: "domcontentloaded", timeout });
  await mode(page, "title");
  if (record) await page.evaluate(() => window.__starstepQA.startTrace(true));
  if (detail) await page.getByText(detail, { exact: true }).waitFor();
  await page.getByRole("button", { name: expected, exact: true }).click();
  await mode(page, "play");
  await page.waitForFunction(() => window.__controlsTest.snapshot().grounded, undefined, { timeout });
}

async function screenshot(page, dir, name) {
  await page.screenshot({ path: dir + "/m1-" + name + ".png", timeout });
}

async function storageCheck(page, context, origin, dir) {
  await context.addInitScript(({ saveKey }) => {
    const write = Storage.prototype.setItem;
    if (!sessionStorage.getItem("starstep-qa-seeded")) {
      write.call(localStorage, saveKey, JSON.stringify({ v: 1, stars: ["keep-roof"], muted: false }));
      write.call(sessionStorage, "starstep-qa-seeded", "1");
    }
    window.__qaDenySave = false;
    Storage.prototype.setItem = function (name, value) {
      if (this === localStorage && name === saveKey && window.__qaDenySave) {
        throw new DOMException("QA storage denial", "QuotaExceededError");
      }
      return write.call(this, name, value);
    };
  }, { saveKey: key });
  await start(page, origin, false, "Continue", "1 of 11 crests saved");
  const initial = await page.evaluate((saveKey) => localStorage.getItem(saveKey), key);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await mode(page, "pause");
  await page.evaluate(() => { window.__qaDenySave = true; });
  await page.getByRole("button", { name: "Sound on", exact: true }).click();
  await page.getByRole("button", { name: "Retry save", exact: true }).waitFor();
  assert.ok((await snapshot(page)).saveWarning);
  assert.equal(await page.evaluate((saveKey) => localStorage.getItem(saveKey), key), initial);
  await page.getByRole("button", { name: "Retry save", exact: true }).click();
  assert.ok((await snapshot(page)).saveWarning);
  await screenshot(page, dir, "storage-denied");
  await page.evaluate(() => { window.__qaDenySave = false; });
  await page.getByRole("button", { name: "Retry save", exact: true }).click();
  await page.waitForFunction(() => window.__controlsTest.snapshot().saveWarning === null, undefined, { timeout });
  const saved = await page.evaluate((saveKey) => JSON.parse(localStorage.getItem(saveKey)), key);
  assert.deepEqual(saved, { v: 1, stars: ["keep-roof"], muted: true });
  await page.reload({ waitUntil: "domcontentloaded", timeout });
  await mode(page, "title");
  assert.deepEqual((await snapshot(page)).found, ["keep-roof"]);
  assert.equal((await snapshot(page)).muted, true);

  // Another version must survive even an explicit retry. This is a focused
  // storage fixture, not an acquisition replay.
  const future = '{"v":7,"payload":"must survive"}';
  await page.evaluate(({ saveKey, future }) => localStorage.setItem(saveKey, future), { saveKey: key, future });
  await page.reload({ waitUntil: "domcontentloaded", timeout });
  await mode(page, "title");
  assert.match((await snapshot(page)).saveWarning ?? "", /another version/);
  await page.getByRole("button", { name: "Retry save", exact: true }).click();
  assert.equal(await page.evaluate((saveKey) => localStorage.getItem(saveKey), key), future);
  return { deniedWritePreserved: true, retryPersisted: true, reloaded: true, futureVersionPreserved: true };
}

// Project a landmark one unit north of the player. Its screen offset changes
// when the rendered camera orbits, independently of Pip's own facing.
export function orbitProbe(watch, surface = window) {
  const sample = () => {
    const { x, y, z, vx, vy, vz, tick, grounded, support, mode, course } = surface.__controlsTest.snapshot();
    const point = surface.__controlsTest.project([x, y, z - 1]);
    return { x, y, z, vx, vy, vz, tick, grounded, support, mode, course,
      step: surface.__starstepQA.status().ticks, offset: point.x - surface.innerWidth / 2 };
  };
  if (!watch) return sample();

  // Arm before sending input. Count from the last stationary frame, not from
  // the return of a browser command. A slow render can batch simulation steps.
  const windowMs = 90000;
  const deadline = performance.now() + windowMs;
  const measurement = new Promise((resolve) => {
    let start = null;
    let frameId;
    let done = false;
    // A stopped render loop cannot check its own deadline. Settle once, even
    // if a late frame was already queued when the independent timer fired.
    const expired = () => finish(null, "Smart Follow timed out after 90 seconds");
    const timer = setTimeout(expired, windowMs);
    function finish(followed, error) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ start, followed, ...(error && { error }) });
      if (frameId !== undefined) surface.cancelAnimationFrame?.(frameId);
    }
    const frame = () => {
      if (done) return;
      frameId = undefined;
      try {
        const current = sample();
        if (performance.now() >= deadline) return expired();
        if (!start || current.x === start.x) start = current;
        else if (current.step - start.step >= 30) return finish(current);
        frameId = surface.requestAnimationFrame(frame);
      } catch (error) {
        // Preserve the failure in the report even if input is still being sent.
        finish(null, `Smart Follow sample failed (${String(error)})`);
      }
    };
    frame();
  });
  return { measurement };
}

async function measureFollow(page, dir, label, moveLeft) {
  // The held-input screenshot can finish over the fountain. Restart through
  // the menu to reset both position and camera without invalidating the replay.
  const beforeRestart = await page.evaluate(orbitProbe, false);
  const renderer = await readRenderer(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await mode(page, "pause");
  await page.locator("[data-pause-action=settings]").click();
  assert.equal(await page.locator("[data-pause-action=camera-smart]").getAttribute("aria-pressed"), "true");
  await page.locator("[data-pause-action=back]").click();
  await page.locator("[data-pause-action=restart]").click();
  await mode(page, "play");
  await page.waitForFunction(() => window.__controlsTest.snapshot().grounded, undefined, { timeout });
  const handle = await page.evaluateHandle(orbitProbe, true);
  try {
    await moveLeft();
    const result = await handle.evaluate((probe) => probe.measurement);
    writeFileSync(dir + "/m1-" + label + "-follow.json",
      JSON.stringify({ camera: "smart", ...renderer, beforeRestart, ...result }, null, 2) + "\n");
    assert.ok(result.followed, result.error ?? "no leftward run within the follow window");
    return result;
  } finally {
    await handle.dispose();
  }
}

async function travel(page, seconds) {
  const target = (await snapshot(page)).tick + seconds;
  await page.waitForFunction((end) => window.__controlsTest.snapshot().tick >= end, target, { timeout });
  return page.evaluate(orbitProbe, false);
}

export function checkOrbit(start, followed, manual, reset) {
  assert.ok(start.course === "keep" && start.mode === "play" && start.grounded && start.support === 0 &&
    start.x === 0 && start.y === .58 && start.z === 16 && start.vx === 0 && start.vy === 0 && start.vz === 0,
    "expected a stationary Skykeep lawn spawn: " + JSON.stringify(start));
  assert.ok(followed.mode === "play" && followed.course === start.course && followed.grounded &&
    followed.support === start.support && followed.vx < 0, "expected leftward motion on the starting support");
  const steps = followed.step - start.step;
  assert.ok(steps >= 30 && steps <= 33, "missed the first rendered frame at 30 steps: " + steps);
  assert.ok(followed.offset > start.offset + 5, "camera did not start following the leftward run");
  assert.ok(manual.offset < followed.offset - 5, "manual look did not override follow");
  assert.ok(reset.offset > manual.offset + 5, "reset did not return behind Pip");
  assert.ok(manual.x < followed.x && followed.x < start.x, "player stopped while looking");
  for (const sample of [followed, manual, reset]) {
    assert.ok(Math.abs(sample.z - start.z) < 1e-6, "camera redirected a held course");
  }
  return { start, followed, manual, reset };
}

async function touchCheck(page, context, origin, dir, orientation) {
  await start(page, origin, true);
  const client = await context.newCDPSession(page);
  const joystick = await page.getByRole("group", { name: "Move joystick" }).boundingBox();
  const jump = await page.getByRole("button", { name: "Jump", exact: true }).boundingBox();
  assert.ok(joystick && jump, "touch controls must have visible bounds");
  const point = (box, id, offsetY = 0) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 + offsetY, id });
  const left = point(joystick, 1, -32);
  const right = point(jump, 2);
  const begin = await snapshot(page);
  let orbit;
  try {
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(joystick, 1)] });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [left] });
    await page.waitForFunction((z) => window.__controlsTest.snapshot().z < z - .5, begin.z, { timeout });
    const groundY = (await snapshot(page)).y;
    // The second finger presses Jump while the first owns the joystick.
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [left, right] });
    await page.waitForFunction((y) => window.__controlsTest.snapshot().y > y + .25, groundY, { timeout });
    const held = page.locator('.touch-controls [data-held="true"]');
    assert.deepEqual(await held.evaluateAll((elements) => elements.map((el) => el.getAttribute("aria-label"))),
      ["Move joystick", "Jump"], "each contact has its own visual feedback");
    await screenshot(page, dir, "touch-" + orientation);
    await client.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await page.waitForFunction(() => window.__controlsTest.snapshot().grounded, undefined, { timeout });
    await page.waitForFunction(() => window.__controlsTest.getSpeed() < .1, undefined, { timeout });
    assert.equal(await held.count(), 0, "touch cancellation clears held feedback");
    const stick = { ...point(joystick, 1), x: joystick.x + joystick.width / 2 - 32 };
    const { width, height } = page.viewportSize();
    const look = { x: width * 0.34, y: height * 0.42, id: 2 };
    const { start: steady, followed } = await measureFollow(page, dir, "touch-" + orientation, () =>
      client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [stick] }));
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [stick, look] });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove", touchPoints: [stick, { ...look, x: width * 0.85, y: look.y - 25 }],
    });
    const manual = await travel(page, 0.12);
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    for (let i = 0; i < 2; i++) await page.touchscreen.tap(look.x, look.y);
    orbit = checkOrbit(steady, followed, manual, await travel(page, 0.07));
    await screenshot(page, dir, "touch-orbit-" + orientation);
  } finally {
    await client.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] }).catch(() => {});
    await client.detach();
  }
  await page.getByRole("button", { name: "Pause", exact: true }).tap();
  await mode(page, "pause");
  await page.getByRole("button", { name: "Resume", exact: true }).tap();
  await mode(page, "play");
  const replay = await verifyRecordedBrowserSession(page, dir, "m1-touch-" + orientation, { device: "touch", explicitStart: true });
  return { orientation, emulated: true, move: true, simultaneousJump: true, cancelNeutral: true, pauseResume: true, orbit, ...replay };
}

async function gamepadCheck(page, context, origin, dir) {
  // Browser gamepad emulation tests application polling and menu behavior,
  // not hardware latency, mapping or physical-controller ergonomics.
  await context.addInitScript(() => {
    const pad = {
      index: 0, id: "STARSTEP QA standard mapping", connected: true,
      mapping: "standard", timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    };
    Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [pad] });
    window.__qaPad = ({ axes = [0, 0, 0, 0], pressed = [] }) => {
      pad.axes = axes;
      pad.buttons = pad.buttons.map((_, index) => ({
        pressed: pressed.includes(index), touched: pressed.includes(index), value: Number(pressed.includes(index)),
      }));
      pad.timestamp = performance.now();
    };
  });
  const set = (value) => page.evaluate((data) => window.__qaPad(data), value);
  await page.goto(origin + "/?diag=1&record=1", { waitUntil: "domcontentloaded", timeout });
  await mode(page, "title");
  await page.waitForFunction(() => document.activeElement?.getAttribute("data-pause-action") === "start", undefined, { timeout });
  await nextFrames(page);
  await page.evaluate(() => window.__starstepQA.startTrace(true));
  await set({ pressed: [0] });
  await mode(page, "play");
  await set({});
  await nextFrames(page);
  await page.waitForFunction(() => window.__controlsTest.snapshot().grounded, undefined, { timeout });
  const z = (await snapshot(page)).z;
  await set({ axes: [0, -1, 0, 0] });
  await page.waitForFunction((startZ) => window.__controlsTest.snapshot().z < startZ - .5, z, { timeout });
  await set({ pressed: [0, 9] });
  await mode(page, "pause");
  await nextFrames(page, 4);
  assert.equal((await snapshot(page)).mode, "pause", "a held jump must not activate Resume");
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Resume", undefined, { timeout });
  await set({});
  await nextFrames(page);
  await set({ pressed: [13] });
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Course Journal", undefined, { timeout });
  await screenshot(page, dir, "pad-menu");
  await set({});
  await nextFrames(page);
  await set({ pressed: [12] });
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Resume", undefined, { timeout });
  await set({});
  await nextFrames(page);
  await set({ pressed: [0] });
  await mode(page, "play");
  await set({});
  await page.waitForFunction(() => window.__controlsTest.snapshot().grounded && window.__controlsTest.getSpeed() < .01,
    undefined, { timeout });
  const { start: steady, followed } = await measureFollow(page, dir, "controller", () =>
    set({ axes: [-1, 0, 0, 0] }));
  await set({ axes: [-1, 0, 1, -0.22] });
  const manual = await travel(page, 0.36);
  await set({ axes: [-1, 0, 0, 0] });
  const released = await travel(page, 0.12);
  assert.ok(Math.abs(released.offset - manual.offset) < 5, "right stick release snapped the camera back");
  await set({ axes: [-1, 0, 0, 0], pressed: [8] });
  const orbit = checkOrbit(steady, followed, manual, await travel(page, 0.07));
  await set({});
  const replay = await verifyRecordedBrowserSession(page, dir, "m1-controller", { device: "pad" });
  return { emulated: true, title: true, movement: true, heldActivationSuppressed: true, menuNavigation: true, resume: true, orbit, ...replay };
}

async function contextLossCheck(page, _context, origin, dir) {
  await start(page, origin);
  const supported = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const gl = canvas?.getContext("webgl2");
    const extension = gl?.getExtension("WEBGL_lose_context");
    if (!extension) return false;
    window.__qaContext = extension;
    extension.loseContext();
    return true;
  });
  assert.ok(supported, "WEBGL_lose_context unavailable; context-loss acceptance blocked");
  await mode(page, "pause");
  await page.getByRole("alert").waitFor();
  await screenshot(page, dir, "context-lost");
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__qaContext.restoreContext());
  await page.getByRole("alert").waitFor({ state: "hidden", timeout });
  assert.equal((await snapshot(page)).mode, "pause");
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await mode(page, "play");
  const z = (await snapshot(page)).z;
  await page.keyboard.down("w");
  try {
    await page.waitForFunction((startZ) => window.__controlsTest.snapshot().z < startZ - .5, z, { timeout });
  } finally {
    await page.keyboard.up("w");
  }
  await screenshot(page, dir, "context-restored");
  return { contextLost: true, recoveryPaused: true, intentionalResume: true, movementAfterRestore: true };
}

async function backgroundAudioCheck(page, context, origin) {
  await context.addInitScript(() => {
    const createGain = AudioContext.prototype.createGain;
    window.__qaAudio = () => ({});
    AudioContext.prototype.createGain = function () {
      window.__qaAudio = () => ({ state: this.state, time: this.currentTime });
      return createGain.call(this);
    };
  });
  const waitForAudio = (state) => page.waitForFunction(
    (expected) => window.__qaAudio().state === expected, state, { timeout: 5000 },
  );
  const visibility = (hidden) => page.evaluate((hide) => {
    // Dispatch the real game listener without relying on headless tab focus.
    if (hide) Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    else delete document.visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
  const audio = () => page.evaluate(() => window.__qaAudio());

  await start(page, origin);
  await waitForAudio("running");
  await visibility(true);
  await mode(page, "pause");
  await waitForAudio("suspended");
  const suspended = await audio();
  await visibility(false);
  await page.getByRole("button", { name: "Sound on", exact: true }).click();
  await page.getByRole("button", { name: "Sound off", exact: true }).click();
  await nextFrames(page);
  assert.equal((await snapshot(page)).mode, "pause");
  assert.deepEqual(await audio(), suspended, "showing the page and unmuting must not restart audio");
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await mode(page, "play");
  await waitForAudio("running");

  await visibility(true);
  await visibility(false);
  await page.keyboard.press("Escape");
  await mode(page, "play");
  await waitForAudio("running");
  await nextFrames(page);
  assert.equal((await audio()).state, "running", "a queued suspension must not outlast a deliberate resume");
  return { syntheticVisibility: true, clockStopped: true, intentionalResume: true, keyboardResume: true };
}

async function resourceCheck(page, _context, origin, dir) {
  // Focused renderer/lifecycle fixture. Direct course loads are intentional
  // here, and must never be counted as legal campaign acquisition evidence.
  const target = origin + "/__starstep-alpha-qa?diag=1";
  await page.route(target, (route) => route.fulfill({
    status: 200, contentType: "text/html",
    body: '<!doctype html><html><body style="margin:0"><main id="fixture"></main></body></html>',
  }));
  await page.goto(target, { waitUntil: "domcontentloaded", timeout });
  const evidence = await page.evaluate(async () => {
    const [{ World }, { Sim }, { Game }] = await Promise.all([
      import("/src/game/render.ts"), import("/src/game/sim.ts"), import("/src/game/game.ts"),
    ]);
    const host = document.querySelector("#fixture");
    const courses = ["keep", "meadow", "clouds", "ember"];
    const makeCanvas = () => {
      const canvas = document.createElement("canvas");
      canvas.style.cssText = "width:640px;height:400px;display:block";
      host.append(canvas);
      return canvas;
    };
    const canvas = makeCanvas();
    const world = new World(canvas);
    const gl = canvas.getContext("webgl2");
    const debug = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null;
    const sim = new Sim();
    const titleUploads = [];
    const sample = (course) => {
      const before = performance.now();
      sim.load(course, false);
      world.load(sim);
      world.sync(sim, 1 / 60);
      world.render(sim);
      // This is a fixture timing, not user-perceived transition time.
      return { course, elapsedMs: performance.now() - before, ...world.renderCounts() };
    };
    const warm = {};
    const transitions = [];
    try {
      // Draw both the wash and completed grain before network handoff.
      // A failed WebGL upload can be silent.
      world.load(sim);
      for (let frame = 0; frame < 3; frame++) {
        world.sync(sim, 1 / 60);
        world.render(sim);
        titleUploads.push({ frame, state: canvas.dataset.skykeep, error: gl.getError(), ...world.renderCounts() });
      }
      sim.mode = "play";
      for (let cycle = 0; cycle < 2; cycle++) for (const course of courses) warm[course] = sample(course);
      for (let n = 0; n < 20; n++) transitions.push(sample(courses[n % courses.length]));
    } finally {
      world.dispose();
      canvas.remove();
    }
    // Use the production random source here. A supplied camera generator
    // would hide interference from mesh allocation and sound synthesis.
    const shakeSamples = [0, 20].map(particleLimit => {
      const element = makeCanvas();
      const run = new Sim();
      run.start();
      const view = new World(element, { art: "graybox", particleLimit });
      try {
        view.load(run);
        run.shake = 0.2;
        run.fx.push({ kind: "coin", x: 0, y: 1, z: 16 });
        return Array.from({ length: 16 }, () => {
          view.sync(run, 1 / 60);
          return [...view.camera.position.toArray(), ...view.camera.quaternion.toArray()];
        });
      } finally {
        view.dispose();
        element.remove();
      }
    });
    const remounts = [];
    for (let n = 0; n < 5; n++) {
      const element = makeCanvas();
      const game = new Game(element);
      const mounted = Boolean(window.__controlsTest);
      const during = element.dispatchEvent(new MouseEvent("contextmenu", { cancelable: true }));
      game.dispose();
      const removed = !window.__controlsTest && !window.__starstepFrames && !window.__starstepRender && !window.__starstepQA;
      const after = element.dispatchEvent(new MouseEvent("contextmenu", { cancelable: true }));
      remounts.push({ mounted, probeRemoved: removed, contextMenuSuppressedWhileMounted: !during, contextMenuRestored: after });
      element.remove();
    }
    return { renderer, warm, transitions, remounts, shakeSamples, titleUploads };
  });
  writeFileSync(dir + "/m1-resource-lifecycle.json", JSON.stringify({ notDevicePerformance: true, ...evidence }, null, 2) + "\n");
  assert.equal(evidence.transitions.length, 20);
  assert.deepEqual(evidence.titleUploads.map(x => x.state), ["loading", "loading", "loading"]);
  assert.deepEqual(evidence.titleUploads.map(x => x.error), [0, 0, 0], "title texture upload failed");
  assert.notDeepEqual(evidence.shakeSamples[0][1], evidence.shakeSamples[0][2], "missing shake");
  assert.deepEqual(evidence.shakeSamples[0], evidence.shakeSamples[1], "particle count changed the camera");
  for (const sample of evidence.transitions) {
    const warm = evidence.warm[sample.course];
    assert.ok(sample.geometries <= warm.geometries, sample.course + ": geometry count grew after warmup");
    assert.ok(sample.textures <= warm.textures, sample.course + ": texture count grew after warmup");
  }
  assert.equal(evidence.remounts.length, 5);
  for (const record of evidence.remounts) assert.ok(Object.values(record).every(Boolean), "remount lifecycle failed");
  return { transitions: 20, remounts: 5, resourceCountsPlateau: true, fixture: true,
    renderer: evidence.renderer, softwareWebGL: classifyRenderer(evidence.renderer) };
}

export async function runM1BrowserChecks({ browser, origin, dir }) {
  const cases = [
    ["storage", { viewport: { width: 1280, height: 800 } }, storageCheck],
    ["touch-portrait", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, (page, context, url, output) => touchCheck(page, context, url, output, "portrait")],
    ["touch-landscape", { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }, (page, context, url, output) => touchCheck(page, context, url, output, "landscape")],
    ["controller", { viewport: { width: 1280, height: 800 } }, gamepadCheck],
    ["context-loss", { viewport: { width: 1280, height: 800 } }, contextLossCheck],
    ["background-audio", { viewport: { width: 1280, height: 800 } }, backgroundAudioCheck],
    ["camera", { viewport: { width: 1280, height: 800 } }, cameraCheck],
    ["resources", { viewport: { width: 800, height: 600 } }, resourceCheck],
  ];
  const report = { measuredAt: new Date().toISOString(), physicalDevices: false, softwareWebGL: null, checks: [] };
  for (const [name, options, run] of cases) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    page.setDefaultTimeout(timeout);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      // A forced loss is expected only in its dedicated recovery scenario.
      if (message.type() === "error" && !(name === "context-loss" && /context lost/i.test(message.text()))) errors.push(message.text());
    });
    try {
      const evidence = await run(page, context, origin, dir);
      if (!("renderer" in evidence)) Object.assign(evidence, await readRenderer(page));
      assert.deepEqual(errors, [], name + ": browser errors");
      report.checks.push({ name, status: "pass", evidence });
    } catch (error) {
      report.checks.push({ name, status: "fail", error: String(error), errors });
      await page.screenshot({ path: dir + "/m1-" + name + "-failure.png", timeout: 15000 }).catch(() => {});
    } finally {
      await context.close();
      const renderers = new Set(report.checks.map((check) => check.evidence?.softwareWebGL ?? null));
      report.softwareWebGL = renderers.size === 1 ? report.checks[0].evidence?.softwareWebGL ?? null : null;
      writeFileSync(dir + "/m1-browser-summary.json", JSON.stringify(report, null, 2) + "\n");
    }
  }
  assert.ok(report.checks.every((item) => item.status === "pass"), "M1 browser checks failed: see m1-browser-summary.json");
  return report;
}
