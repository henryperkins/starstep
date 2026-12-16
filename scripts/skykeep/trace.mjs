// Cross-check the same legal inputs with the illustrated, unillustrated and
// failed courtyard. Exercise renderer sync on every tick, including returns.
import { waitForHero } from "../stage7-assets/hero-profile.mjs";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { mountCameraFixture } from "../alpha-camera-check.mjs";
import {
  claimOutput,
  digest,
  identity,
  reviewOrigin,
  verifyServer,
  browserOptions,
} from "./review.mjs";

const build = identity();
const dir = claimOutput(
  join(
    "artifacts/game-qa/skykeep/review",
    "trace-" + new Date().toISOString().replaceAll(":", "-"),
  ),
);
const report = { ...build, passes: {}, errors: [] };
console.log(dir);
const save = () => writeFileSync(join(dir, "traces.json"), JSON.stringify(report, null, 2));
const browser = await chromium.launch(browserOptions);
try {
  for (const art of ["illustrated", "graybox", "fallback"]) {
    const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
    page.on("pageerror", (e) => report.errors.push(e.message));
    page.on("console", (m) => {
      if (
        m.type() === "error" ||
        (/Using the fallback/.test(m.text()) && !(art === "fallback" && /courtyard/.test(m.text())))
      )
        report.errors.push(m.text());
    });
    if (art === "fallback") {
      await page.route(/\/assets\/basin\.glb$/, (r) => r.fulfill({ body: "corrupt" }));
    }
    await mountCameraFixture(page, reviewOrigin);
    if (art === "illustrated") report.served = await verifyServer(page);
    if (art === "graybox") {
      await page.evaluate(() => {
        const qa = window.__camQa;
        qa.dispose();
        qa.world = new qa.World(qa.canvas, { art: "graybox" });
        qa.world.load(qa.sim);
        if (qa.world.artEnabled || qa.canvas.dataset.skykeep) throw Error("Expected graybox");
      });
    } else await waitForHero(page, art);
    const traces = await page.evaluate(async () => {
      const { runReplay, world } = window.__camQa;
      const routes = await import("/src/game/m2-routes.ts");
      const logs = {};
      let course = "keep";
      // Include the complete eleven-crest campaign last. Its loads are
      // synchronous replay events. Loading races are tested by playable-art.
      for (const key of [
        "m2Courtyard",
        "m2Lookout",
        "m2LongPractice",
        "m2WallPractice",
        "m2Entry",
        "m2Campaign",
      ]) {
        const ticks = [],
          changes = [];
        const final = runReplay(routes[key], (s, n, sim) => {
          const switchLevel = course !== s.course;
          if (switchLevel) {
            world.load(sim);
            course = s.course;
          }
          world.sync(sim, 1 / 60);
          if (switchLevel || n === 30 || n === routes[key].tickInputs.length) world.render(sim);
          const state = sim.snapshot();
          const doorMask = sim.level.doors.map((d) => sim.found.size >= d.need);
          // Snapshot includes position, action, health, support, wall contact,
          // mode, course, both crest sets, counts and save warnings.
          ticks.push([state, sim.practiceCue, doorMask, localStorage.getItem("starstep-save-v1")]);
          if (switchLevel || n === 1 || ticks.at(-2)[0].mode !== state.mode)
            changes.push([n, state.course, state.mode, state.support, state.found.length]);
        });
        const bytes = new TextEncoder().encode(JSON.stringify(ticks));
        const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (v) =>
          v.toString(16).padStart(2, "0"),
        ).join("");
        logs[key] = { ticks: ticks.length, sha256: hash, changes, final };
      }
      world.dispose();
      return logs;
    });
    await page.close();
    assert.equal(traces.m2Entry.final.course, "meadow");
    assert.equal(traces.m2Campaign.final.durableFound.length, 11);
    report.passes[art] = traces;
    save();
    for (const [key, value] of Object.entries(traces)) {
      assert.deepEqual(value, report.passes.illustrated[key], art + " diverged in " + key);
    }
    console.log(art, digest(JSON.stringify(traces)));
  }
  assert.deepEqual(report.errors, []);
  assert.equal(identity().observed, build.expected);
  report.passed = true;
} finally {
  save();
  await browser.close();
}
