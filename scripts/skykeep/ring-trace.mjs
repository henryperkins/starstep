// Local, fixed-tick comparison. See the Ring Isles verification note for inputs.
import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { prepareHero } from "../stage7-assets/hero-profile.mjs";
import { browserOptions, claimOutput, digest, reviewOrigin, verifyServer } from "./review.mjs";
import { ready } from "./review-scenes.mjs";
import { installMeter } from "./ring-meter.mjs";

// Use the saved early turn verbatim. Other routes use campaign events, with
// a fresh start and exactly the same hub inputs for the zero-crest check.
async function begin({ test, earlier, option }) {
  const qa = window.__camQa,
    { world } = qa;
  const { Sim } = await import("/src/game/sim.ts");
  const { Input } = await import("/src/game/input.ts");
  const { PREFS_KEY, DEFAULT_PREFS } = await import("/src/game/prefs.ts");
  const { cameraCampaign } = await import("/src/game/camera-campaign.ts");
  const clip = await import("/src/game/view-clip.ts");
  const { tickSource, applyRecordedCommand, replayDigest, createRecorder, captureTick } =
    await import("/src/game/replay-recording.ts");
  if (option)
    (await import("/scripts/skykeep/ring-framing.mjs")).installSideRoom(world.constructor, clip);
  // ready() has already drawn a variable number of live spawn frames.
  // Restart the stock shake stream here so the two landings use the same samples.
  const { seedStream } = await import("/src/game/presentation.ts");
  world.shakeRandom = seedStream(0x5348414b);
  const mode = test.control === "free" ? "free" : "smart";
  const reduced = test.control === "reduced";
  const track = earlier ?? cameraCampaign(reduced ? "free" : mode);
  if (track.invalidReason) throw Error(track.invalidReason);
  const memory = new Map();
  if (reduced) memory.set(PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFS, reducedMotion: true }));
  const store = () => ({
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, v),
  });
  const sim = new Sim(store, mode);
  const recorder = createRecorder(sim, store);
  const input = new Input();
  input.cancelAll();
  let tick = test.locked ? test.start - 1 : 0,
    index = 0;
  function command(action) {
    if (!applyRecordedCommand(sim, action)) throw Error("Bad command " + action);
    recorder.command(action);
  }
  if (test.locked && !earlier) {
    let skipped = 0;
    while (skipped < tick) if (track.events[index++].kind === "tick") skipped++;
    while (track.events[index].kind === "command") index++;
    command("start");
  }
  const detour = test.branch !== undefined;
  function advance() {
    tick++;
    let sample;
    if (detour && tick > test.branch) {
      // Independent keyboard trials from a common prefix. Never splice them
      // into the campaign or submit them as replacement campaign evidence.
      const n = tick - test.branch;
      const keys =
        test.control === "west"
          ? n <= 43
            ? ["KeyA"]
            : n === 51
              ? ["KeyG"]
              : []
          : test.control === "manual"
            ? n <= 9
              ? ["KeyQ"]
              : n <= 18
                ? ["KeyE"]
                : n === 90
                  ? ["KeyR"]
                  : []
            : n <= 60
              ? ["KeyS", ...(n <= 7 ? ["Space"] : [])]
              : n <= 115
                ? ["KeyW"]
                : [];
      input.applyReplayKeys(keys);
      input.beginFrame();
      sample = captureTick(input, true);
      sim.step(1 / 60, true, input);
      recorder.tick(sample);
      input.clearEdges();
    } else {
      let event;
      do {
        event = track.events[index++];
        if (event.kind === "command") command(event.command);
        else {
          sample = event.input;
          sim.step(1 / 60, sample.first, tickSource(sample));
          recorder.tick(sample);
        }
        if (
          (earlier || (!test.locked && !reduced)) &&
          replayDigest(sim.replayState()) !== event.after
        )
          throw Error("Route drift at " + tick);
      } while (event.kind === "command");
    }
    if (tick >= test.start && sim.level.id === "keep") world.sync(sim, 1 / 60);
    return sample.actions.interactPressed;
  }
  qa.step = async (goal) => {
    let interact;
    while (tick < goal) interact = advance();
    sim.pushHud(true);
    await new Promise(requestAnimationFrame);
    const { pos, vel, support, grounded } = sim.player;
    const row = {
      tick,
      digest: replayDigest(sim.replayState()),
      course: sim.level.id,
      mode: sim.mode,
      crests: sim.found.size,
      pos: { ...pos },
      vel: { ...vel },
      grounded,
      support,
      near: sim.near?.course ?? null,
      interact,
      announcement: sim.announcement?.text ?? null,
      cue: document.querySelector(".cue-lane")?.innerText ?? "",
      detail: document.querySelector("[data-gate-detail]")?.innerText ?? null,
      camera: sim.cameraMode,
      reduced: sim.reducedMotion,
      manual: sim.camManual,
      yaw: sim.camYaw,
      moveYaw: sim.moveYaw,
      pitch: sim.camPitch,
      shake: sim.shake,
    };
    if (sim.level.id !== "keep") return row;
    const door = sim.level.doors.find((d) => d.course === test.gate);
    const debug = world.cameraDebug();
    return {
      ...row,
      label: door.label,
      need: door.need,
      open: sim.found.size >= door.need,
      hero: debug.heroVisible,
      landing: debug.landingVisible,
      baseEye: debug.base,
      eye: debug.eye,
      look: debug.look,
      nearClipped: clip
        .visualSolidBoxes(sim.solids)
        .some((b) => clip.nearRectIntersectsAabb(debug.nearRect, b)),
      projection: world.camera.projectionMatrix.toArray(),
      view: world.camera.matrixWorld.toArray(),
      ...qa.measure(sim, test.gate),
    };
  };
  qa.finish = () => {
    input.dispose();
    const recording = recorder.finish();
    if (recording.invalidReason) throw Error(recording.invalidReason);
    return recording;
  };
  const gl = world.renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return {
    preset: world.graphicsInfo().effective,
    art: qa.canvas.dataset.skykeep,
    pip: qa.canvas.dataset.pipModel,
    renderer: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
  };
}

const layouts = { portrait: [390, 844], landscape: [844, 390], desktop: [1280, 800] };
const cases = [];
function add(id, settings = {}) {
  cases.push({
    id,
    layout: "portrait",
    gate: "clouds",
    start: 2753,
    first: 2950,
    last: 3144,
    ...settings,
  });
}
for (const layout of Object.keys(layouts)) {
  for (const locked of [false, true]) add(layout + (locked ? "-locked" : ""), { layout, locked });
}
for (const locked of [false, true]) {
  add("early" + (locked ? "-locked" : ""), { first: 2880, last: 3073, early: true, locked });
  add("ember" + (locked ? "-locked" : ""), {
    first: 4370,
    last: 4528,
    gate: "ember",
    start: 4271,
    locked,
  });
}
add("meadow", { first: 100, last: 259, gate: "meadow", start: 1 });
for (const control of ["free", "reduced"]) add(control, { control });
for (const control of ["manual", "reverse"])
  add(control, { control, branch: 3020, first: 3000, last: 3150 });

add("west", { control: "west", branch: 3120, first: 3100, last: 3171 });

function movie(file) {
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
      file,
    ],
    { windowsHide: true, stdio: ["pipe", "ignore", "inherit"] },
  );
  const done = once(encoder, "close");
  return {
    async write(bytes) {
      if (!encoder.stdin.write(bytes)) await once(encoder.stdin, "drain");
    },
    async finish() {
      encoder.stdin.end();
      assert.equal((await done)[0], 0, "ffmpeg");
    },
  };
}

const [output, controls, ...selected] = process.argv.slice(2);
const root = resolve(output);
const browser = await chromium.launch(browserOptions);
try {
  for (const id of selected.length ? selected : cases.map((c) => c.id)) {
    const test = cases.find((c) => c.id === id);
    assert(test, "Unknown case " + id);
    const dir = claimOutput(join(root, id));
    const [width, height] = layouts[test.layout],
      mobile = test.layout !== "desktop";
    const file = "clouds" + (test.locked ? "-locked" : "") + "-replay-v2.json";
    const earlier = test.early ? JSON.parse(readFileSync(join(controls, file))) : null;
    const inputPath = join(dir, "input.json");
    for (const variant of ["baseline", "option"]) {
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error" || m.text().includes("Using the fallback")) errors.push(m.text());
      });
      await prepareHero(page);
      await page.addInitScript(() => performance.setResourceTimingBufferSize(2500));
      await page.goto(reviewOrigin + "/?diag=1", { waitUntil: "domcontentloaded" });
      await ready(page);
      await page.evaluate(() => document.fonts.ready);
      const served = await verifyServer(page);
      await page.evaluate(installMeter);
      const config = await page.evaluate(begin, { test, earlier, option: variant === "option" });
      assert.equal(config.preset, "balanced");
      assert.equal(config.art, "illustrated");
      assert.equal(config.pip, "craft");
      const rows = [],
        frames = [];
      const encoder = movie(join(dir, variant + ".webm"));
      try {
        for (let t = test.first; t <= test.last; t++) {
          const row = await page.evaluate((n) => window.__camQa.step(n), t);
          rows.push(row);
          if (row.course === "keep" && (t - test.first) % 2 === 0) {
            const image = await page.screenshot({ type: "jpeg", quality: 95 });
            await encoder.write(image);
            frames.push(t);
          }
        }
      } finally {
        await encoder.finish();
      }
      const recording = await page.evaluate(() => window.__camQa.finish());
      await page.close();
      if (earlier) assert.deepEqual(recording.events, earlier.events);
      const data = JSON.stringify(recording);
      if (existsSync(inputPath))
        assert(digest(readFileSync(inputPath)) === digest(data), "Changed recording");
      else writeFileSync(inputPath, data);
      writeFileSync(
        join(dir, variant + ".json"),
        JSON.stringify({
          test,
          variant,
          config,
          width,
          height,
          served,
          browser: browser.version(),
          errors,
          input: digest(data),
          frames,
          rows,
        }),
      );
      console.log(
        id,
        variant,
        frames.length,
        rows.filter((r) => r.tablet?.pixels === 0).length,
        rows.find((r) => r.detail)?.tick,
        rows.at(-1).course,
        errors,
      );
      assert.deepEqual(errors, []);
    }
  }
} finally {
  await browser.close();
}
