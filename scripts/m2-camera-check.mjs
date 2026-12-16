import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { mountCameraFixture } from "./alpha-camera-check.mjs";
import { prepareHero, waitForHero } from "./stage7-assets/hero-profile.mjs";
import { verifyRecordedBrowserSession } from "./replay-browser-evidence.mjs";
import { smartFollowCheck } from "./smart-follow-check.mjs";

const evidence = new URL("../docs/preproduction/blueprints-v0.3/data/camera-sightline-evidence.json", import.meta.url);
const sightlines = [
  "SK-V01", "SK-V01B", "SK-V02", "SK-V03", "SK-V04", "SK-V05",
  "MR-V01", "MR-V02", "MR-V03", "MR-V04", "MR-V05", "MR-V06", "MR-V07",
];
const sizes = [[640, 360], [390, 844]];
const fails = ({ eyeInside, rectHits, heroInView }) => eyeInside || rectHits !== 0 || !heroInView;
const compact = ({ eyeInside, rectHits, heroInView, dbg }) => ({
  eyeInside, rectHits, heroInView, eyeDist: dbg.eyeDist, landingVisible: dbg.landingVisible, landingY: dbg.landingY,
});

async function restorationLifecycle(page) {
  return page.evaluate(() => {
    const { sim, world, pose } = window.__camQa;
    const retained = new Map();
    let disposedGeometries = 0;
    const landing = { x: 0, y: 0.58, z: 16 };
    for (let cycle = 0; cycle < 3; cycle++) {
      sim.found.clear();
      sim.durableFound.clear();
      pose({ course: "keep", pos: landing });
      const facade = world.scene.getObjectByName("crest-restoration");
      const pending = facade?.getObjectByName("pending-meadow-summit");
      const face = facade?.getObjectByName("meadow-summit");
      const beacon = facade?.getObjectByName("restoration-beacon");
      if (facade?.children.length !== 23 || !pending || !face || !beacon) throw new Error("missing facade/seals");
      const geometries = new Map();
      const track = (object) => {
        if (object.geometry && !geometries.has(object.geometry)) {
          const tracked = { releases: 0 };
          geometries.set(object.geometry, tracked);
          object.geometry.addEventListener("dispose", () => tracked.releases++);
        }
        if (object.material && !retained.has(object.material)) {
          const tracked = { releases: 0 };
          retained.set(object.material, tracked);
          object.material.addEventListener("dispose", () => tracked.releases++);
        }
      };
      facade.traverse(track);
      let markers = 0;
      world.scene.traverse((object) => {
        if (object.name.startsWith("practice-marker-")) { markers++; track(object); }
      });
      if (markers !== 5) throw new Error("missing Skykeep practice markers");
      const stone = face.material;
      if (pending.visible) throw new Error("an unearned seal must be inactive");
      sim.found.add("meadow-summit");
      pose({ course: "keep", pos: landing });
      if (!pending.visible || face.material !== stone) throw new Error("pending seal must not use the durable finish");
      if (world.scene.getObjectByName("courtyard-blooms")?.count) throw new Error("pending seal opened a bed");
      sim.durableFound.add("meadow-summit");
      pose({ course: "keep", pos: landing });
      if (pending.visible || face.material === stone) throw new Error("confirmed seal must use the durable finish");
      track(face);
      track(beacon);
      const blooms = world.scene.getObjectByName("courtyard-blooms");
      if (!blooms?.count) throw new Error("no bed after local confirmation");
      const original = blooms.count;
      for (const name of ["keep-lookout", "keep-courtyard", "keep-roof"]) {
        sim.found.add(name);
        sim.durableFound.add(name);
      }
      pose({ course: "keep", pos: landing });
      if (blooms.count <= original || facade.children.length !== 23) throw new Error("bad batch restoration");
      const owned = new Map();
      for (const name of ["courtyard-blooms", "courtyard-inlay", "collection-frame", "courtyard-pennants"]) {
        const mesh = world.scene.getObjectByName(name);
        if (!mesh?.isInstancedMesh || facade.getObjectByName(name)) throw new Error("missing separate " + name);
        for (const part of [mesh, mesh.geometry, mesh.material]) {
          if (owned.has(part)) continue;
          owned.set(part, 0);
          part.addEventListener("dispose", () => owned.set(part, owned.get(part) + 1));
        }
      }

      pose({ course: "meadow", pos: { x: 0, y: 0.58, z: 18 } });
      const returned = world.scene.getObjectByName("return-portal");
      if (!returned?.visible || facade.parent || [...geometries.values()].some(({ releases }) => releases !== 1)) {
        throw new Error("level transition did not release the old facade and markers exactly once");
      }
      disposedGeometries += geometries.size;
      if ([...owned.values()].some(n => n !== 1)) throw new Error("ornament resource not released once");
      if ([...retained.values()].some(({ releases }) => releases !== 0)) throw new Error("shared finish disposed during level transition");
    }
    world.dispose();
    if ([...retained.values()].some(({ releases }) => releases !== 1)) throw new Error("final disposal leaked a shared finish");
    return { cycles: 3, disposedGeometries, disposedMaterials: retained.size };
  });
}

export async function m2CameraCheck({ browser, origin, dir }) {
  const { scenarios } = JSON.parse(readFileSync(evidence, "utf8"));
  assert.deepEqual(
    scenarios.map(({ id, viewport }) => `${id}:${viewport.join("x")}`).sort(),
    sightlines.flatMap((id) => sizes.map((size) => `${id}:${size.join("x")}`)).sort(),
  );

  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  try {
    await mountCameraFixture(page, origin);
    await waitForHero(page, "illustrated");
    async function pose([width, height], setup) {
      await page.setViewportSize({ width, height });
      return page.evaluate(({ width, height, setup }) => {
        window.__camQa.resize(width, height);
        return window.__camQa.pose(setup);
      }, { width, height, setup });
    }

    const cases = [];
    for (const scenario of scenarios) {
      const [x, y, z] = scenario.playerCenter;
      const course = scenario.id.startsWith("SK") ? "keep" : "meadow";
      const result = await pose(scenario.viewport, {
        course, pos: { x, y, z }, camYaw: scenario.yawRad, camPitch: scenario.pitchRad,
      });
      const file = `${scenario.id}-${scenario.viewport.join("x")}.png`;
      await page.screenshot({ path: join(dir, file), timeout: 90000 });
      cases.push({ id: scenario.id, viewport: scenario.viewport, file, ...compact(result) });
    }

    const wallLane = [];
    for (const viewport of sizes) {
      for (let angle = 0; angle < 12; angle++) {
        const result = await pose(viewport, {
          course: "keep", pos: { x: 19.8, y: 0.58, z: 1.5 }, camYaw: angle * Math.PI / 6,
        });
        wallLane.push({ viewport, angle, ...compact(result) });
      }
    }
    const deck = await pose(sizes[0], { course: "meadow", pos: { x: 15.3, y: 4.4, z: 6 }, grounded: false });
    const apron = await pose(sizes[1], { course: "meadow", pos: { x: 15.3, y: 3, z: 1.5 }, grounded: false });
    await smartFollowCheck(page, dir);
    const report = {
      scenariosChecked: cases.length,
      uniqueSightlines: new Set(cases.map(({ id }) => id)).size,
      violations: cases.filter(fails).length,
      wallLaneViolations: wallLane.filter(fails).length,
      mp04LandingOk: !fails(deck) && deck.dbg.landingVisible && Math.abs(deck.dbg.landingY - 2.25) < 1e-4,
      mp00bLandingOk: !fails(apron) && apron.dbg.landingVisible && apron.dbg.landingY === 0,
      errors,
      cases,
      wallLane,
      restorationLifecycle: await restorationLifecycle(page),
    };
    const file = join(dir, "summary.json");
    writeFileSync(file, JSON.stringify(report, null, 2) + "\n");
    assert.equal(report.violations, 0, file);
    assert.equal(report.wallLaneViolations, 0, file);
    assert.ok(report.mp04LandingOk && report.mp00bLandingOk, file);
    assert.deepEqual(errors, [], file);
    console.log(`M2 camera: ${report.scenariosChecked} cases, ${report.uniqueSightlines} sightlines, 0 violations (${file})`);
  } finally {
    try {
      await page.evaluate(() => window.__camQa?.dispose());
    } finally {
      await page.close();
    }
  }
}

const holdFrame = (page, held) => page.evaluate((value) => window.__controlsTest.holdFrame(value), held);
const settleFrame = (page) => page.evaluate(() =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

function measureHud(target) {
  const probe = window.__controlsTest;
  const { x, y, z, tick, mode, grounded, support, action } = probe.snapshot();
  const landing = probe.landingAnchor();
  const worldPoint = target ?? landing?.point;
  const point = worldPoint ? probe.project(worldPoint) : null;
  const surfaces = [...document.querySelectorAll("[data-hud-surface]")]
    .filter((element) => element.getClientRects().length > 0)
    .map((element) => ({
      label: element.getAttribute("aria-label") || element.textContent?.trim(),
      rect: element.getBoundingClientRect().toJSON(),
    }));
  const covering = surfaces.filter(({ rect }) => point?.visible &&
    point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom)
    .map(({ label }) => label);
  return {
    point, covering, surfaces, landing, state: { x, y, z, tick, mode, grounded, support, action },
    touchControls: Boolean(document.querySelector(".touch-controls")?.getClientRects().length),
  };
}

async function captureHudFrame(page, dir, file, target, issues) {
  await holdFrame(page, true);
  await settleFrame(page);
  const sample = await page.evaluate(measureHud, target);
  await page.screenshot({ path: join(dir, file) });
  const stable = isDeepStrictEqual(await page.evaluate(measureHud, target), sample);
  if (!stable) issues.push(`${file}: scene or HUD changed across the screenshot`);
  if (sample.state.mode !== "play" || !sample.touchControls) issues.push(`${file}: real play HUD and touch controls required`);
  return { file, stable, ...sample };
}

function requireTarget(sample, targetName, inFrame, issues) {
  if (sample.point?.visible !== inFrame) {
    issues.push(`${sample.file}: ${targetName} expected ${inFrame ? "inside" : "outside"} the viewport`);
  }
  if (sample.covering.length) issues.push(`${sample.file}: ${targetName} behind ${sample.covering.join(", ")}`);
}

const landingPoses = [
  { id: "MR-MP04", z: 6, key: "Space", surfaceY: 2.25, support: 20, edgeZ: null },
  { id: "MR-MP00B", z: 3.6, key: "w", surfaceY: 0, support: 16, edgeZ: 2.9 },
];

async function enterFreshHudScene(page) {
  // Clear the previous posed routes' transient cues and jump chain before each case.
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForHero(page, "illustrated");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "play");
}

async function captureHudLanding(page, dir, viewport, pose, issues) {
  const { id, z, key, surfaceY, support, edgeZ } = pose;
  const name = `${id}-${viewport.join("x")}`;
  await enterFreshHudScene(page);
  await page.evaluate((setup) => window.__controlsTest.pose(setup), {
    course: "meadow", pos: { x: 15.3, y: 2.83, z }, support: 20,
  });
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ top, edge }) => {
      const probe = window.__controlsTest;
      const { y, z, g, yv } = probe.getPos();
      const inFlight = edge === null ? yv > 0 : z < edge && yv < 0;
      if (g || y < top + 1.25 || !inFlight) return false;
      probe.holdFrame(true);
      return true;
    }, { top: surfaceY, edge: edgeZ });
  } finally {
    await page.keyboard.up(key);
  }
  const airborne = await captureHudFrame(page, dir, `${name}-hud-airborne.png`, null, issues);
  requireTarget(airborne, "airborne landing-disc center", true, issues);
  if (airborne.state.grounded || Math.abs((airborne.landing?.surfaceY ?? Infinity) - surfaceY) > 1e-4) {
    issues.push(`${airborne.file}: airborne indicator must be on the expected support height ${surfaceY}`);
  }

  await holdFrame(page, false);
  await page.waitForFunction(() => {
    const probe = window.__controlsTest;
    if (!probe.snapshot().grounded) return false;
    probe.holdFrame(true);
    return true;
  });
  const contact = await captureHudFrame(page, dir, `${name}-hud-contact.png`, null, issues);
  requireTarget(contact, "grounded contact-disc center", true, issues);
  if (!contact.state.grounded || contact.state.support !== support ||
    Math.abs((contact.landing?.surfaceY ?? Infinity) - surfaceY) > 1e-4) {
    issues.push(`${contact.file}: contact must be on support ${support} at height ${surfaceY}`);
  }
  return { id, viewport, airborne, contact };
}

async function touchPoint(locator, id) {
  const box = await locator.boundingBox();
  assert.ok(box, "touch control needs a visible target");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
}

async function captureTimberTrail(page, dir, viewport, issues) {
  const name = `MR-Timber-Trail-${viewport.join("x")}`;
  await enterFreshHudScene(page);
  await page.evaluate(() => {
    const probe = window.__controlsTest;
    probe.holdFrame(true);
    probe.pose({ course: "meadow", pos: { x: 15.3, y: 2.83, z: 11 }, support: 19 });
  });
  const stick = await touchPoint(page.getByRole("group", { name: "Move joystick" }), 1);
  const forward = { ...stick, y: stick.y - 32 };
  const dive = await touchPoint(page.getByRole("button", { name: "Dive", exact: true }), 2);
  const jump = await touchPoint(page.getByRole("button", { name: "Jump", exact: true }), 2);
  const client = await page.context().newCDPSession(page);
  let airborne, launchLesson;
  try {
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [stick] });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [forward] });
    await holdFrame(page, false);
    await page.waitForFunction(() => {
      const probe = window.__controlsTest;
      const state = probe.snapshot();
      if (state.support !== 19 || state.z > 10.24 || probe.getSpeed() < 6.4) return false;
      probe.holdFrame(true);
      return true;
    });
    launchLesson = await page.locator(".cue-lane").textContent();
    assert.match(launchLesson, /Slide from Dive to Jump/);
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [forward, dive] });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [forward, jump] });
    await holdFrame(page, false);
    await page.waitForFunction(() => {
      const probe = window.__controlsTest;
      const state = probe.snapshot();
      if (state.grounded || state.action !== "long" || state.z >= 7.9 || probe.landingAnchor()?.surfaceY !== 2.25) return false;
      probe.holdFrame(true);
      return true;
    });
    await page.locator('[data-action="jump"][data-gesture="combo"] [data-icon="long"]').waitFor();
    airborne = await captureHudFrame(page, dir, `${name}-hud-airborne.png`, null, issues);
    requireTarget(airborne, "Timber Trail landing-disc center", true, issues);
  } finally {
    await client.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] }).catch(() => {});
    await client.detach();
  }

  await holdFrame(page, false);
  const crest = page.getByRole("dialog", { name: "Timber Trail", exact: true });
  await crest.waitFor();
  const contact = await page.evaluate(() => window.__controlsTest.snapshot());
  assert.equal(contact.support, 20);
  assert.ok(contact.durableFound.includes("meadow-mastery"));
  await crest.getByRole("button", { name: "Continue exploring", exact: true }).tap();
  await page.waitForFunction(() => {
    const probe = window.__controlsTest;
    if (probe.snapshot().mode !== "play" || probe.getSpeed() > 0.01) return false;
    probe.holdFrame(true);
    return true;
  });
  const braked = await captureHudFrame(page, dir, `${name}-hud-braked.png`, null, issues);
  requireTarget(braked, "Timber Trail contact-disc center", true, issues);
  if (braked.state.support !== 20 || !braked.state.grounded || braked.state.z <= 2.9 + 0.32) {
    issues.push(`${braked.file}: neutral braking must stop Pip on the marked deck`);
  }
  return { viewport, launchLesson, airborne, braked };
}

// Traverse the Lookout from a fresh start without a pose, camera input or
// frame hold. Use actual touch contacts on the joystick and Jump button.
async function lookoutTouch(browser, origin, dir, mode) {
  const free = mode === "free";
  const label = free ? "lookout-touch-free" : "lookout-touch";
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  const stages = [];
  try {
    await prepareHero(page);
    await page.goto(origin + "/?diag=1&record=1", { waitUntil: "domcontentloaded" });
    await waitForHero(page, "illustrated");
    await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "title");
    await page.evaluate(() => window.__starstepQA.startTrace(true));
    if (free) {
      await page.getByRole("button", { name: "Settings", exact: true }).tap();
      await page.getByRole("button", { name: "Free Camera", exact: true }).tap();
      await page.getByRole("button", { name: "Back", exact: true }).tap();
    }
    await page.getByRole("button", { name: "Start", exact: true }).tap();
    await page.waitForFunction(() => window.__controlsTest.snapshot().grounded);
    const stick = await touchPoint(page.getByRole("group", { name: "Move joystick" }), 1);
    const jump = await touchPoint(page.getByRole("button", { name: "Jump", exact: true }), 2);
    const right = { ...stick, x: stick.x + 32 };
    // Same world direction. Smart Follow has turned behind the first run.
    const climb = free ? { ...stick, y: stick.y - 32 } : { ...stick, x: stick.x - 32 };
    const client = await context.newCDPSession(page);
    const touch = (...touchPoints) => client.send("Input.dispatchTouchEvent", {
      type: touchPoints.length ? "touchStart" : "touchEnd", touchPoints,
    });
    async function landing(support, target) {
      await page.waitForFunction((id) => {
        const p = window.__controlsTest;
        return p.snapshot().support === id && p.getSpeed() < 0.05;
      }, support);
      await page.waitForFunction((point) => window.__controlsTest.project(point).visible, target);
      const sample = await page.evaluate(measureHud, target);
      const file = `${label}-${stages.length + 1}.png`;
      await page.screenshot({ path: join(dir, file) });
      stages.push({ file, target, ...sample });
      assert.ok(sample.touchControls && sample.point.visible, file);
      assert.deepEqual(sample.covering, [], file);
    }
    try {
      await touch(right);
      await page.waitForFunction(() => window.__controlsTest.snapshot().x > 12.17);
      await landing(0, free ? [12.95, 0.76, 16.5] : [14, 0.76, 17]);
      await touch(right, jump);
      await page.waitForFunction(() => window.__controlsTest.snapshot().x > 12.9);
      await touch();
      await landing(8, free ? [14.9, 1.51, 13.8] : [14, 1.51, 14.8]);
      await touch(climb);
      await page.waitForFunction(() => window.__controlsTest.snapshot().z < 15.63);
      await touch(climb, jump);
      await page.waitForFunction(() => window.__controlsTest.snapshot().z < 14.04);
      await touch();
      await landing(9, free ? [14.9, 2.26, 10.6] : [14, 2.26, 11.7]);
      await touch(climb, jump);
      await page.waitForFunction(() => window.__controlsTest.snapshot().z < 11.9);
      await touch();
      await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "crest");
    } finally {
      await client.detach();
    }
    const state = await page.evaluate(() => window.__controlsTest.snapshot());
    assert.deepEqual(state.durableFound, ["keep-lookout"]);
    await page.getByRole("dialog", { name: "Lookout Lesson", exact: true }).waitFor();
    await page.screenshot({ path: join(dir, label + "-crest.png"), animations: "disabled" });
    const replay = await verifyRecordedBrowserSession(page, dir, label, { device: "touch", explicitStart: true });
    const recording = JSON.parse(readFileSync(replay.recording, "utf8"));
    assert.equal(recording.cameraMode, "smart");
    const changes = recording.events.filter((event) => event.kind === "command" && event.command.startsWith("camera-"));
    assert.deepEqual(changes.map((event) => event.command), free ? ["camera-free"] : []);
    const ticks = recording.events.filter((event) => event.kind === "tick");
    assert.ok(ticks.every(({ input }) => !input.looking && !input.actions.camReset && !input.actions.camLeft &&
      !input.actions.camRight && !input.look.x && !input.look.y && !input.stickLook.x && !input.stickLook.y));
    assert.deepEqual(errors, []);
    writeFileSync(join(dir, label + ".json"), JSON.stringify({ mode, stages, state, replay, errors }, null, 2) + "\n");
  } catch (error) {
    const state = await page.evaluate(() => window.__controlsTest?.snapshot());
    writeFileSync(join(dir, label + "-failure.json"), JSON.stringify({ mode, stages, state, errors, error: String(error) }, null, 2));
    throw error;
  } finally {
    await context.close();
  }
}

export async function m2CameraHudCheck({ browser, origin, dir }) {
  for (const mode of ["smart", "free"]) await lookoutTouch(browser, origin, dir, mode);
  const { scenarios } = JSON.parse(readFileSync(evidence, "utf8"));
  const cases = [];
  const landings = [];
  const timberTrail = [];
  const errors = [];
  const issues = [];
  for (const [width, height] of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    try {
      await page.addInitScript(() => {
        localStorage.setItem("starstep-save-v1", JSON.stringify({ v: 1, stars: ["meadow-summit"], muted: false }));
      });
      await prepareHero(page);
      await page.goto(origin + "/?diag=1", { waitUntil: "domcontentloaded" });
      await waitForHero(page, "illustrated");
      await page.getByRole("button", { name: "Continue", exact: true }).click();
      await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "play");
      for (const scenario of scenarios.filter((entry) => entry.viewport[0] === width && entry.viewport[1] === height)) {
        const [x, y, z] = scenario.playerCenter;
        const file = `${scenario.id}-${width}x${height}-hud`;
        await holdFrame(page, false);
        await page.evaluate((setup) => window.__controlsTest.pose(setup), {
          course: scenario.id.startsWith("SK") ? "keep" : "meadow", pos: { x, y, z },
          camYaw: scenario.yawRad, camPitch: scenario.pitchRad,
        });
        await settleFrame(page);
        const still = await captureHudFrame(page, dir, `${file}-still.png`, scenario.target, issues);
        // The locked portrait SK-V01 target is deliberately out of frame in both phases.
        requireTarget(still, scenario.targetName, scenario.inFrame, issues);
        const [lockedX, lockedY] = scenario.projectedPixel;
        const drift = Math.hypot(still.point.x - lockedX, still.point.y - lockedY);
        if (drift > 0.5) issues.push(`${still.file}: ${scenario.targetName} projects ${drift.toFixed(2)} px from its locked pixel`);
        await page.keyboard.down("w");
        try {
          await holdFrame(page, false);
          await page.waitForFunction((prior) => {
            const probe = window.__controlsTest;
            if (probe.snapshot().tick < prior + 20 / 60) return false;
            probe.holdFrame(true);
            return true;
          }, still.state.tick);
        } finally {
          await page.keyboard.up("w");
        }
        const moving = await captureHudFrame(page, dir, `${file}-moving.png`, scenario.target, issues);
        requireTarget(moving, scenario.targetName, scenario.inFrame, issues);
        cases.push({
          id: scenario.id, viewport: scenario.viewport, target: scenario.targetName,
          still: { ...still, drift, lockedInFrame: scenario.inFrame }, moving: { ...moving, lockedInFrame: scenario.inFrame },
        });
      }
      for (const pose of landingPoses) landings.push(await captureHudLanding(page, dir, [width, height], pose, issues));
      timberTrail.push(await captureTimberTrail(page, dir, [width, height], issues));
    } finally {
      await context.close();
    }
  }
  const file = join(dir, "m2-camera-hud.json");
  const captures = (cases.length + landings.length + timberTrail.length) * 2;
  const passed = cases.length === scenarios.length && landings.length === sizes.length * landingPoses.length &&
    timberTrail.length === sizes.length && !errors.length && !issues.length;
  const namedReview = {
    "GEOM/SK-V01 west-bypass cue": ["SK-V01"], "GEOM/SK-V01B west-bypass cue": ["SK-V01B"],
    "GEOM/SK-V05 KP05 tree clearance": ["SK-V05"], "GEOM/MR-V02 landing disc": ["MR-V02"],
    "GEOM/MR-V05 enabled portal and prompt": ["MR-V05"],
    "GEOM/MR-V06 launch edge, first landing, brake margin, missed-jump catch": ["MR-V06"],
  };
  const review = Object.fromEntries(Object.entries(namedReview).map(([name, ids]) => [name, cases
    .filter(({ id }) => ids.includes(id)).flatMap(({ still, moving }) => [still.file, moving.file])]));
  const lockedOutside = cases.filter(({ still }) => still.lockedInFrame === false).map(({ still, target }) => ({ file: still.file, target }));
  writeFileSync(file, JSON.stringify({
    passed, scenarios: cases.length, captures, errors, issues, lockedOutside, review, cases, landings, timberTrail,
    scope: "Projects locked target points and landing/contact disc centers against HUD rectangles. Landing footprints require visual review.",
  }, null, 2) + "\n");
  assert.equal(cases.length, scenarios.length, "missing HUD camera cases");
  assert.equal(landings.length, sizes.length * landingPoses.length, "missing HUD landing cases");
  assert.equal(timberTrail.length, sizes.length, "missing HUD Timber Trail cases");
  assert.deepEqual(errors, [], file);
  assert.deepEqual(issues, [], file);
  console.log(`M2 camera HUD: ${captures} held-frame captures with real UI (${file})`);
}

export async function m2CrestBrowserCheck({ browser, origin, dir }) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  try {
    await page.addInitScript(() => {
      const write = Storage.prototype.setItem;
      window.__m2SaveDenied = true;
      Storage.prototype.setItem = function (key, raw) {
        if (key === "starstep-save-v1" && this === localStorage && window.__m2SaveDenied) {
          throw new DOMException("M2 test denial", "QuotaExceededError");
        }
        return write.call(this, key, raw);
      };
    });
    await prepareHero(page);
    await page.goto(origin + "/?diag=1", { waitUntil: "domcontentloaded" });
    await waitForHero(page, "illustrated");
    await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "title");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.waitForFunction(() => {
      const state = window.__controlsTest?.snapshot();
      return state?.mode === "play" && state.grounded;
    });
    await page.locator('canvas[aria-label="Starstep playfield"]').focus();
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.__controlsTest.snapshot().z < 14.95);
    await page.keyboard.up("w");
    await page.keyboard.down("Enter");
    await page.keyboard.down("a");
    const crest = page.getByRole("dialog", { name: "The Courtyard Trail" });
    await crest.waitFor();
    await page.keyboard.up("a");

    const frozen = await page.evaluate(() => window.__controlsTest.snapshot().tick);
    await page.keyboard.down("Enter");
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => window.__controlsTest.snapshot().tick), frozen, "held Enter dismissed the crest");
    await page.keyboard.up("Enter");
    await page.screenshot({ path: join(dir, "crest-paused.png") });

    const requestReturn = () => crest.getByRole("button", { name: "Return to Skykeep" }).click();
    await requestReturn();
    const confirm = page.getByRole("dialog", { name: "Progress not saved" });
    await confirm.getByRole("button", { name: "Retry save" }).click();
    assert.equal(await page.evaluate(() => localStorage.getItem("starstep-save-v1")), null);
    await page.screenshot({ path: join(dir, "crest-return-warning.png") });
    await confirm.getByRole("button", { name: "Stay" }).click();
    await crest.waitFor();
    await page.evaluate(() => { window.__m2SaveDenied = false; });
    await requestReturn();
    await confirm.getByRole("button", { name: "Retry save" }).click();
    await crest.waitFor();
    await requestReturn();
    await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "play");
    const snapshot = await page.evaluate(() => window.__controlsTest.snapshot());
    assert.deepEqual(snapshot.durableFound, ["keep-courtyard"]);
    assert.equal(snapshot.saveWarning, null);
    assert.deepEqual(errors, []);
    writeFileSync(join(dir, "crest-browser-summary.json"), JSON.stringify({ passed: true, snapshot, errors }, null, 2) + "\n");
  } catch (error) {
    const snapshot = await page.evaluate(() => window.__controlsTest?.snapshot());
    writeFileSync(join(dir, "crest-browser-summary.json"), JSON.stringify({ passed: false, snapshot, errors, error: String(error) }, null, 2) + "\n");
    throw error;
  } finally {
    await page.close();
  }
}
