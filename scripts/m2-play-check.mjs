import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { approach, climb, lookout, afterFall, summit, sevenReds, lastRed, altar, checkRecovery } from "./m2-journey.mjs";
import { prepareHero, waitForHero } from "./stage7-assets/hero-profile.mjs";
import { readRenderer } from "./webgl-renderer.mjs";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const snapshot = page => page.evaluate(() => window.__controlsTest.snapshot());

// Browser-side only. Pace the approach in 60 Hz ticks without altering the
// game, controls, collisions, saves or render loop. Keep native frame spacing
// during the actual fall. This fixture is not a frame-rate measurement.
function installClock() {
  const raf = window.requestAnimationFrame.bind(window);
  const frame = () => new Promise(raf);
  let elapsed = 0;
  window.requestAnimationFrame = cb => raf(() => cb(elapsed));
  const samples = [];
  const read = () => window.__controlsTest.snapshot();
  const sample = () => samples.push({ ...read(), ms: performance.now(),
    cue: document.querySelector(".cue-lane")?.textContent ?? null });
  window.__m2Walk = {
    samples,
    async hold(ticks) {
      // Each batch has a constant key set and stays below the frame cap.
      for (let left = ticks; left > 0; left -= 2) {
        if (elapsed === 0) elapsed = .001; // Keep exact tick boundaries above rounding noise.
        elapsed += Math.min(2, left) * 1000 / 60;
        await frame();
        sample();
      }
    },
    async fall() {
      const points = [];
      const start = performance.now();
      let previous = await frame();
      let released = false;
      const release = () => {
        for (const code of ["KeyA", "KeyW"]) window.dispatchEvent(new KeyboardEvent("keyup", { code }));
        released = true;
      };
      try {
        points.push({ ...read(), ms: 0 });
        for (const code of ["KeyA", "KeyW"]) window.dispatchEvent(new KeyboardEvent("keydown", { code }));
        while (performance.now() - start < 10000) {
          const now = await frame();
          if (performance.now() - start >= 10000) throw Error("Timed out waiting for grounded recovery");
          elapsed += now - previous;
          previous = now;
          const state = read();
          points.push({ ...state, ms: performance.now() - start });
          if (state.health !== 8 && !released) release();
          if (released && state.grounded) break;
        }
      } finally {
        release();
      }
      return points;
    },
  };
}

export async function start(page, url, camera) {
  await prepareHero(page);
  await page.addInitScript(installClock);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await waitForHero(page, "illustrated");
  if (camera === "free") {
    await button(page, "Settings").click();
    await button(page, "Free Camera").click();
    await button(page, "Back").click();
  }
  await button(page, "Start").click();
  await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "play");
  assert.deepEqual((await snapshot(page)).found, []);
}

export async function walk(page, runs) {
  const held = new Set();
  try {
    for (const [n, ...keys] of runs) {
      for (const key of held) if (!keys.includes(key)) {
        await page.keyboard.up(key);
        held.delete(key);
      }
      for (const key of keys) if (!held.has(key)) {
        await page.keyboard.down(key);
        held.add(key);
      }
      await page.evaluate(count => window.__m2Walk.hold(count), n);
    }
  } finally {
    for (const key of held) await page.keyboard.up(key);
  }
  return snapshot(page);
}

function evidence(page, dir, label) {
  const path = name => join(dir, label + "-" + name);
  return {
    image: name => page.screenshot({ path: path(name + ".png") }),
    async save(data) {
      const samples = await page.evaluate(() => window.__m2Walk.samples);
      writeFileSync(path("inputs.json"), JSON.stringify({ ...data, samples }) + "\n");
    },
  };
}

export async function checkMeadowRecovery(page, url, dir, mode) {
  const name = mode + "-meadow-c2";
  const proof = evidence(page, dir, name);
  const data = { approach: approach("smart"), summit, sevenReds, fallKeys: ["KeyA", "KeyW"] };
  await start(page, url, "smart");
  try {
    data.renderer = await readRenderer(page);
    assert.equal((await walk(page, data.approach)).course, "meadow");
    await walk(page, summit);
    await button(page, "Continue exploring").click();
    const before = await walk(page, sevenReds);
    assert.deepEqual(before.durableFound, ["meadow-summit"]);
    assert.equal(before.reds, 7);
    assert.equal(before.support, 13);
    await proof.image("seven");
    data.fall = await page.evaluate(() => window.__m2Walk.fall());
    const result = checkRecovery(data.fall, 7);
    await proof.image("recovered");
    return { ...result, ...data.renderer };
  } finally {
    await proof.save(data);
  }
}

export async function checkMutedReds(page, url, dir) {
  const proof = evidence(page, dir, "reduced-muted");
  const data = { camera: "free", approach: approach("free"), summit, sevenReds, fall: [[117, "KeyA", "KeyW"], [90]], lastRed, altar };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, url, "free");
  const ids = ["meadow-reds", "meadow-summit"];
  try {
    await button(page, "Pause").click();
    await page.locator('[data-pause-action="mute"]').click();
    assert.equal((await snapshot(page)).muted, true);
    await button(page, "Resume").click();
    assert.equal((await walk(page, data.approach)).course, "meadow");
    await walk(page, summit);
    await button(page, "Continue exploring").click();
    assert.equal((await walk(page, sevenReds)).reds, 7);
    const index = await page.evaluate(() => window.__m2Walk.samples.length - 1);
    await walk(page, data.fall);
    checkRecovery(await page.evaluate(i => window.__m2Walk.samples.slice(i), index), 7);
    const eight = await walk(page, lastRed);
    assert.equal(eight.reds, 8);
    assert.deepEqual(eight.found, ["meadow-summit"]);
    assert.match(await page.locator(".cue-lane").textContent(), /altar.*entrance/i);
    await proof.image("eight");
    const result = await walk(page, altar);
    assert.equal(result.mode, "crest");
    assert.deepEqual(result.durableFound, ids);
    await proof.image("reward");
    await button(page, "Return to Skykeep").click();
    assert.equal((await walk(page, [[25]])).course, "keep");
    await proof.image("return");
  } finally {
    await proof.save(data);
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForHero(page, "illustrated");
  await button(page, "Continue").click();
  const restored = await walk(page, [[25]]);
  assert.deepEqual(restored.durableFound, ids);
  assert.ok(restored.muted && restored.reds === 0 && restored.checkpointRank === 0);
  return { restored };
}

export async function checkFirstVisit(page, url, dir, camera, branch, quiet = false) {
  const proof = evidence(page, dir, (quiet ? "quiet" : camera) + "-" + branch);
  const data = { camera, branch, approach: approach(camera), climb, fall: [[98, "KeyA"], [90]], afterFall };
  await start(page, url, camera);
  const earned = [];
  try {
    if (branch === "lookout-first") {
      data.lookout = lookout(camera);
      await walk(page, data.lookout);
      await button(page, "Return to Skykeep").click();
      earned.push("keep-lookout");
    }
    await walk(page, data.approach.slice(0, 2));
    await proof.image("west");
    const entry = await walk(page, data.approach.slice(2));
    assert.equal(entry.course, "meadow");
    assert.deepEqual(entry.found, earned);
    await proof.image("entry");
    const checkpoint = await walk(page, climb);
    assert.equal(checkpoint.checkpointRank, 2);
    const index = await page.evaluate(() => window.__m2Walk.samples.length - 1);
    await walk(page, data.fall);
    checkRecovery(await page.evaluate(i => window.__m2Walk.samples.slice(i), index), 0);
    await proof.image("recovered");
    const crest = await walk(page, afterFall);
    assert.equal(crest.mode, "crest");
    assert.deepEqual(crest.found, [...earned, "meadow-summit"]);
    if (branch !== "denied") earned.push("meadow-summit");
    assert.deepEqual(crest.durableFound, earned);
    await proof.image("summit");
    if (branch === "continue" || branch === "interrupted") {
      if (branch === "interrupted") {
        await page.keyboard.press("Escape");
        await button(page, "Resume").click();
      } else {
        await button(page, "Continue exploring").click();
      }
      assert.equal((await walk(page, [[35]])).course, "meadow");
      await page.getByText(/ring under the gem/).waitFor();
      await proof.image("ring");
      await button(page, "Pause").click();
    }
    await button(page, "Return to Skykeep").click();
    if (branch === "denied") await button(page, "Return with warning").click();
    data.returned = await walk(page, [[25]]);
    assert.equal(data.returned.course, "keep");
    if (quiet) {
      assert.equal(data.returned.muted, true);
      assert.ok(await page.evaluate(() => window.__m2Walk.samples.every(s => s.muted)));
      assert.equal((await page.getByText("Not saved yet", { exact: true }).count()) > 0, branch === "denied");
      assert.equal((await button(page, "Retry save").count()) > 0, branch === "denied");
    }
    await proof.image("return");
  } finally {
    await proof.save(data);
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForHero(page, "illustrated");
  await button(page, earned.length ? "Continue" : "Start").click();
  const reloaded = await walk(page, [[25]]);
  assert.deepEqual(reloaded.durableFound, earned);
  await proof.image("reload");
  await button(page, "Pause").click();
  await button(page, "Course Journal").click();
  const row = page.locator('[data-crest-id="meadow-summit"]');
  await row.waitFor();
  assert.match(await row.textContent(), /Top of the Rise/);
  assert.match(await row.textContent(), earned.length ? /· Saved/ : /· Not earned/);
  const ring = page.locator("section").filter({ has: page.getByRole("heading", { name: "Ring Isles" }) });
  assert.match(await ring.locator("h3 + p").textContent(), earned.length ? /^Open$/ : /^Locked · needs 1 crest$/);
  await row.scrollIntoViewIfNeeded();
  await proof.image("journal");
  return { returned: data.returned.found, persisted: reloaded.durableFound };
}
