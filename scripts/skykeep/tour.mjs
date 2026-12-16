// Moving HUD evidence for the six Skykeep routes. Capture one real rendered
// frame every two simulation ticks, independent of host screenshot latency.
// Set FFMPEG to the ffmpeg executable. No encoder ships with the game.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { prepareHero, waitForHero } from "../stage7-assets/hero-profile.mjs";
import { chromium } from "playwright";
import {
  browserOptions,
  claimOutput,
  digest,
  identity,
  reviewOrigin,
  verifyServer,
} from "./review.mjs";
import { ready } from "./review-scenes.mjs";

const portrait = process.argv.includes("--portrait");
const viewport = portrait ? { width: 390, height: 844 } : { width: 1280, height: 800 };
const routes = [
  ["west", 17, 257],
  ["courtyard", 35, 257],
  ["lookout", 113, 413],
  ["roof", 1711, 2115],
  ["pads", 245, 383],
  ["walls", 285, 465],
];
const dir = claimOutput(
  join("artifacts/game-qa/skykeep/review", "tour-" + new Date().toISOString().replaceAll(":", "-")),
);
console.log(dir);
const report = {
  ...identity(),
  viewport,
  profile: portrait ? "coarse" : "desktop",
  fps: 30,
  audio: false,
  errors: [],
  clips: [],
};
const save = () => writeFileSync(join(dir, "tour.json"), JSON.stringify(report, null, 2));

// Step a single continuous Sim so dust, water, camera easing and the pickup
// burst never reset between frames. The neutral roof branch begins at 1942.
async function install() {
  const qa = window.__camQa;
  const { Sim } = await import("/src/game/sim.ts");
  const { Input } = await import("/src/game/input.ts");
  const { cameraCampaign } = await import("/src/game/camera-campaign.ts");
  const { applyRecordedCommand, tickSource, replayDigest } =
    await import("/src/game/replay-recording.ts");
  const {
    m2Courtyard: c,
    m2Lookout: l,
    m2LongPractice: p,
    m2WallPractice: w,
  } = await import("/src/game/m2-routes.ts");
  const track = cameraCampaign("smart");
  if (track.invalidReason) throw Error(track.invalidReason);
  const keys = (n, ...keys) => Array.from({ length: n }, () => ({ keys }));
  const handoff = (r) => [
    ...r.tickInputs,
    ...keys(70),
    { keys: [], command: "return" },
    ...keys(45),
  ];
  const keyboard = {
    courtyard: handoff(c),
    lookout: handoff(l),
    pads: p.tickInputs,
    walls: [...w.tickInputs, ...keys(60, "KeyS"), ...keys(20)],
  };
  qa.begin = (name) => {
    const memory = new Map();
    const store = () => ({
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => memory.set(k, v),
    });
    const sim = new Sim(store, keyboard[name] ? "legacy" : "smart");
    const input = new Input();
    input.cancelAll();
    let tick = 0,
      idx = 0;
    qa.end = () => {
      input.cancelAll();
      input.dispose();
    };
    qa.advance = async (goal) => {
      while (tick < goal) {
        const t = ++tick;
        if (keyboard[name] || (name === "roof" && t > 1941)) {
          const step = keyboard[name]?.[t - 1] ?? {
            keys: [],
            command: t === 2011 ? "continue" : null,
          };
          if (step.command) {
            if (!applyRecordedCommand(sim, step.command)) throw Error(name + " command " + t);
            input.cancelAll();
          }
          const before = sim.mode;
          input.applyReplayKeys(step.keys);
          input.beginFrame();
          sim.step(1 / 60, true, input);
          if (before !== sim.mode) input.cancelAll();
          input.clearEdges();
        } else {
          let event;
          do {
            event = track.events[idx++];
            if (event.kind === "command") {
              if (!applyRecordedCommand(sim, event.command)) throw Error(event.command);
            } else sim.step(1 / 60, event.input.first, tickSource(event.input));
            if (replayDigest(sim.replayState()) !== event.after)
              throw Error("campaign drift at " + t);
          } while (event.kind === "command");
        }
        if (sim.level.id === "keep" && (name !== "roof" || tick >= 1535))
          qa.world.sync(sim, 1 / 60);
      }
      if (sim.level.id !== "keep") throw Error(name + " left the hub at " + tick);
      sim.pushHud(true);
      qa.world.render(sim);
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const s = sim.snapshot();
      return {
        tick,
        mode: s.mode,
        action: s.action,
        xyz: [s.x, s.y, s.z],
        support: s.support,
        wall: s.wall,
        camera: qa.world.camera.matrixWorld.toArray(),
        found: s.found,
        durable: s.durableFound,
        practice: sim.practiceCue,
      };
    };
  };
}

const browser = await chromium.launch(browserOptions);
try {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: 1,
    isMobile: portrait,
    hasTouch: portrait,
  });
  page.on("pageerror", (e) => report.errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("Using the fallback"))
      report.errors.push(m.text());
  });
  await page.addInitScript(() => performance.setResourceTimingBufferSize(2500));
  await prepareHero(page);
  await page.goto(reviewOrigin + "/?diag=1", { waitUntil: "domcontentloaded" });
  await waitForHero(page, "illustrated");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(dir, "title.png") });
  await ready(page);
  report.served = await verifyServer(page);
  await page.evaluate(install);
  for (const [name, first, last] of routes) {
    await page.evaluate((n) => window.__camQa.begin(n), name);
    const file = name + ".webm";
    const encoder = spawn(
      process.env.FFMPEG || "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        "30",
        "-c:v",
        "mjpeg",
        "-i",
        "pipe:0",
        "-an",
        "-threads",
        "2",
        "-c:v",
        "libvpx-vp9",
        "-deadline",
        "realtime",
        "-cpu-used",
        "5",
        "-b:v",
        "0",
        "-crf",
        "24",
        "-pix_fmt",
        "yuv420p",
        join(dir, file),
      ],
      { windowsHide: true, stdio: ["pipe", "ignore", "inherit"] },
    );
    const done = once(encoder, "close");
    const frames = [];
    try {
      for (let tick = first; tick <= last; tick += 2) {
        const data = await page.evaluate((t) => window.__camQa.advance(t), tick);
        const image = await page.screenshot({ type: "jpeg", quality: 94 });
        if (encoder.exitCode !== null) throw Error("video encoder stopped");
        if (!encoder.stdin.write(image)) await once(encoder.stdin, "drain");
        frames.push(data);
      }
    } finally {
      encoder.stdin.end();
      await page.evaluate(() => window.__camQa.end());
    }
    assert.equal((await done)[0], 0, "ffmpeg");
    const final = frames.at(-1);
    if (name === "roof") assert(final.support === 7 && final.found.includes("keep-roof"));
    if (name === "pads") assert.equal(final.practice, "Long-jump practice complete");
    if (name === "walls") assert.equal(final.practice, "Wall-kick practice complete");
    if (["lookout", "courtyard"].includes(name)) assert.equal(final.durable[0], "keep-" + name);
    report.clips.push({ file, sha256: digest(readFileSync(join(dir, file))), frames });
    console.log(name, frames.length, final.support);
    save();
  }
  assert.deepEqual(report.errors, []);
  assert.equal(report.observed, identity().observed);
  report.passed = true;
} finally {
  save();
  await browser.close();
}
