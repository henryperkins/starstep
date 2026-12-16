// Playable comparisons from the normal menu. Frame counts are diagnostic only.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { approach } from "./m2-journey.mjs";
import { start, walk } from "./m2-play-check.mjs";
import { waitForHero } from "./stage7-assets/hero-profile.mjs";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const action = (page, name) => page.locator('[data-pause-action="' + name + '"]');
const snapshot = page => page.evaluate(() => window.__controlsTest.snapshot());
const choices = page => page.locator('[data-pause-action^="scene-"]');
async function openScenery(page) {
  await button(page, "Pause").click();
  for (const key of ["settings", "graphics", "scenery"]) await action(page, key).click();
  assert.equal(await choices(page).count(), 15);
}
async function resume(page) {
  for (let i = 0; i < 3; i++) await button(page, "Back").click();
  await button(page, "Resume").click();
}
async function counts(page) {
  return page.evaluate(async () => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    return window.__starstepRender?.() ?? null;
  });
}
const pressed = page => choices(page).evaluateAll(nodes => nodes
  .filter(node => node.getAttribute("aria-pressed") === "true")
  .map(node => node.dataset.pauseAction.slice(6)));

async function original(page, preset) {
  const launched = await pressed(page);
  const off = action(page, "scenery-original");
  // The signed comparison has only Reset. The preset build has separate
  // controls for clearing the effects and restoring the quality defaults.
  if (await off.count()) {
    const defaults = ["halos", "spring", "glints", "soundscape"];
    if (preset !== "performance") defaults.push("horizon", "shadows", "haze", "palette",
      "wind", "wildlife", "reflections", "terrain");
    if (preset === "high") defaults.push("shafts", "heat");
    assert.deepEqual([...launched].sort(), defaults.sort(), "unexpected scenery preset");
    await off.click();
  }
  assert.deepEqual(await pressed(page), [], "comparison must start with all effects off");
  return launched;
}

export async function compareScenery(page, url, dir, preset) {
  await page.addInitScript(preset => localStorage.setItem("starstep-graphics-v1", JSON.stringify({ v: 1, preset })), preset);
  await start(page, url, "smart");
  const [settle, west, gate] = approach("smart");
  const still = label => page.screenshot({ path: join(dir, preset + "-" + label + ".png") });
  const stages = async label => {
    const result = [];
    for (const [name, input] of [["spawn", null], ["west", west], ["gate", gate]]) {
      if (input) await walk(page, [input]);
      result.push({ name, state: await snapshot(page), counts: await counts(page) });
      await still(label + "-" + name);
    }
    return result;
  };
  await walk(page, [settle]);
  const initial = await snapshot(page);
  await openScenery(page);
  const defaults = await original(page, preset);
  const enabled = await choices(page).evaluateAll(nodes => nodes.filter(node => !node.disabled)
    .map(node => node.dataset.pauseAction.slice(6)));
  assert.equal(enabled.length, preset === "high" ? 15 : 13);
  await resume(page);
  const baseline = await stages("original");
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForHero(page, "illustrated");
  await button(page, "Start").click();
  assert.deepEqual(await walk(page, [settle]), initial);
  await openScenery(page);
  assert.deepEqual(await original(page, preset), defaults);
  const singles = {};
  for (const key of enabled) {
    const choice = action(page, "scene-" + key);
    await choice.click();
    assert.deepEqual(await pressed(page), [key]);
    singles[key] = await counts(page);
    await choice.click();
    assert.deepEqual(await pressed(page), []);
  }
  for (const key of enabled) await action(page, "scene-" + key).click();
  assert.deepEqual(await pressed(page), enabled);
  await resume(page);
  const combined = await stages("combined");
  writeFileSync(join(dir, preset + "-comparison.json"), JSON.stringify({ baseline, singles, combined }, null, 2));
  assert.deepEqual(combined.map(s => s.state), baseline.map(s => s.state));
  await openScenery(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("Reduced motion keeps the scenery still.", { exact: true }).waitFor();
  assert.deepEqual(await pressed(page), enabled.filter(k => !["wind", "wildlife", "terrain", "shafts", "heat"].includes(k)));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByText("Reduced motion keeps the scenery still.", { exact: true }).waitFor({ state: "hidden" });
  await action(page, "scenery-reset").click();
  assert.deepEqual(await pressed(page), defaults);
  await action(page, "scene-horizon").click();
  assert.notDeepEqual(await pressed(page), defaults);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForHero(page, "illustrated");
  await button(page, "Start").click();
  await walk(page, [settle]);
  await openScenery(page);
  assert.deepEqual(await pressed(page), defaults, "scenery must reset on reload");
  return { defaults, enabled, singles, baseline, combined };
}

export async function checkPhoto(page, url, dir) {
  await start(page, url, "free");
  await walk(page, [[25]]);
  await button(page, "Pause").click();
  if (!(await snapshot(page)).muted) await action(page, "mute").click();
  const paused = await snapshot(page);
  assert.ok(paused.muted);
  await action(page, "photo").click();
  await button(page, "Zoom in").click();
  await page.keyboard.press("ArrowRight");
  await page.setViewportSize({ width: 390, height: 844 });
  await counts(page);
  await page.screenshot({ path: join(dir, "photo-controls.png") });
  const [download] = await Promise.all([page.waitForEvent("download"), button(page, "Save photo").click()]);
  const target = join(dir, "photo-export.png");
  await download.saveAs(target);
  const png = readFileSync(target);
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  assert.ok(width > 0 && height > width);
  await button(page, "Exit photo mode").click();
  await button(page, "Resume").waitFor();
  assert.deepEqual(await snapshot(page), paused);
  assert.ok(await action(page, "photo").evaluate(el => el === document.activeElement));
  await button(page, "Resume").click();
  const after = await walk(page, [[10, "KeyA"]]);
  assert.ok(after.muted && after.x < paused.x && after.mode === "play");
  return { width, height, bytes: png.length, paused, after };
}
