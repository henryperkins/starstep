// Play the recorded 16-crest route in the real game and draw it from the
// game's own chase camera, in Smart Follow or Free. survey.mjs and
// sequences.mjs use it. Only a throwaway browser is touched.
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
const route = JSON.parse(readFileSync(new URL("route.json", import.meta.url)));
export const legs = route.legs;
const headings = route.headings.flatMap(([yaw, ticks]) => Array(ticks).fill(yaw));
// A shared machine can take minutes to open a page. Waiting changes no result.
const patience = 240000;

export async function open({ width, height, preset = "balanced", mode = "smart", query = "", url }) {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await context.route(/\/src\/game\/game\.ts/, async route => {
    const response = await route.fetch(), body = await response.text(), hook = "window.__controlsTest = controls;";
    if (body.split(hook).length !== 2) throw new Error("game.ts changed");
    await route.fulfill({ response, body: body.replace(hook, hook + " Object.assign(window, { G: this, BOOT: boot });") });
  });
  const page = await context.newPage(), problems = [];
  page.setDefaultTimeout(0);
  page.on("pageerror", e => problems.push("page: " + e.message));
  page.on("console", m => { if (m.type() === "error") problems.push(m.text().slice(0, 200)); });
  await page.addInitScript(p => localStorage.setItem("starstep-graphics-v1", JSON.stringify({ v: 1, preset: p })), preset);
  await page.goto(`${url}/?diag=1${query}`, { waitUntil: "load", timeout: patience });
  await page.waitForFunction(() => document.querySelector('[data-pause-action="start"]:enabled') && window.G &&
    !["", "procedural"].includes(document.querySelector("canvas")?.dataset.pipModel ?? ""), null, { timeout: patience });
  await page.locator('[data-pause-action="start"]').evaluate(e => e.click());
  await page.waitForFunction(() => window.__controlsTest.snapshot().mode === "play" && document.querySelector("canvas").dataset.skykeep === "illustrated", null, { timeout: patience });
  await page.waitForFunction(() => !window.G.world.firstFrame && !window.G.world.initialPaint.finish.length && window.G.world.pip?.production, null, { timeout: patience });
  await page.evaluate(async ([mode, moveYaw, smartPath]) => {
    const load = path => import(performance.getEntriesByType("resource").findLast(r => new URL(r.name).pathname === path)?.name ?? path);
    window.__controlsTest.holdFrame(true);
    const { Sim } = await load("/src/game/sim.ts"), { Input, setTouchMove } = await load("/src/game/input.ts");
    const { stepSection } = await load("/src/game/m3-route-runner.ts"), { sectionRoute, crownTraversal } = await load("/src/game/m3-routes.ts");
    const { useScenery } = await load("/src/game/scenery.ts");
    const { world } = window.G, { campaign, context } = window.BOOT;
    await campaign.watch.settled();
    const sim = new Sim(campaign.port, mode, context), input = new Input();
    const gl = world.renderer.getContext(), canvas = world.renderer.domElement;
    const authored = sectionRoute("integrated").tickInputs, dirs = new Set(["KeyW", "KeyS", "KeyD", "KeyA"]);
    let tick = 0, crown, live = false;
    const steer = angle => { const d = angle + sim.camYaw; setTouchMove(Math.sin(d), Math.cos(d)); };
    function frame() {
      if (tick < authored.length) return authored[tick];
      setTouchMove(0, 0);
      crown ??= crownTraversal(sim);
      return crown.next().value;
    }
    async function step() {
      campaign.drain(sim);
      let f;
      // In Free, walk the recorded path to the Crown gate, then let the
      // authored climb take over. It supports both cameras.
      if (mode === "free" && tick >= authored.length && sim.level.id === "keep" && !crown) {
        const { pos } = sim.player, goal = smartPath.at(-1);
        if (sim.near?.course === "crown") { setTouchMove(0, 0); f = { keys: sim.player.grounded && Math.hypot(sim.player.vel.x, sim.player.vel.z) < .05 ? ["KeyG"] : [] }; }
        else {
          let best = 0, least = Infinity;
          smartPath.forEach(([x, , z], i) => { const d = Math.hypot(x - pos.x, z - pos.z); if (d < least) { least = d; best = i; } });
          const [x, , z] = smartPath[Math.min(smartPath.length - 1, best + 14)] ?? goal;
          steer(Math.atan2(x - pos.x, -(z - pos.z)));
          f = { keys: [] };
        }
      } else {
        if (mode === "free" && tick >= authored.length && !crown && sim.player.grounded) { setTouchMove(0, 0); crown = crownTraversal(sim, true); }
        f = mode === "free" && tick >= authored.length && !crown ? { keys: [] } : mode === "free" && crown && sim.mode === "crest" ? { keys: [], command: "continue" } : frame();
        if (!f) return false;
        if (mode === "free" && tick < authored.length && !f.command) {
          const x = +f.keys.includes("KeyD") - +f.keys.includes("KeyA"), y = +f.keys.includes("KeyW") - +f.keys.includes("KeyS");
          if (x || y) { steer(Math.atan2(x, y) - moveYaw[tick]); f = { keys: f.keys.filter(k => !dirs.has(k)) }; }
          else setTouchMove(0, 0);
        }
      }
      const course = sim.level.id, was = sim.mode;
      stepSection(sim, input, f, tick++);
      campaign.session.tick();
      // The courtyard follows saved crests. Wait for the real write, as the
      // project's own tour does. No game time passes.
      if (sim.mode === "crest" && was !== "crest") {
        const until = performance.now() + 15000;
        while (!sim.durableFound.has(sim.crestId)) {
          if (performance.now() > until) throw new Error("save never landed: " + sim.crestId + " " + sim.saveWarning);
          await new Promise(r => setTimeout(r, 4));
          campaign.drain(sim);
        }
      }
      if (sim.level.id !== course) { setTouchMove(0, 0); if (live) await enter(); }
      if (live) world.sync(sim, 1 / 60);
      return true;
    }
    async function enter() {
      world.load(sim);
      world.sync(sim, 0);
      const key = { keep: "skykeep", clouds: "ringArt", ember: "emberArt", crown: "crownArt" }[sim.level.id];
      for (let i = 0; i < 2400 && key && canvas.dataset[key] !== "illustrated"; i++) await new Promise(r => setTimeout(r, 50));
      if (key && canvas.dataset[key] !== "illustrated") throw new Error(sim.level.id + " never got its artwork");
      for (let i = 0; i < 4; i++) { world.sync(sim, 0); world.render(sim); await new Promise(r => setTimeout(r, 30)); }
    }
    const read = () => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
    window.T = {
      world, sim, step, enter, useScenery,
      get tick() { return tick; },
      // Skip ahead without drawing. Start drawing on entering a course, so
      // the wind has the phase a player would meet there.
      async goTo(target) {
        while (tick < target) if (!await step()) return false;
        return true;
      },
      async begin() { live = true; await enter(); },
      draw() { world.render(sim); return read(); },
      // The same view without Pip, coins and crests.
      scenery() {
        const hidden = [world.hero, world.blob, world.coins, world.reds, ...world.starMeshes, ...(world.starRings ?? [])].filter(o => o?.visible);
        for (const o of hidden) o.visible = false;
        try { world.render(sim); return read(); } finally { for (const o of hidden) o.visible = true; }
      },
      size: () => [gl.drawingBufferWidth, gl.drawingBufferHeight],
      // Let only the scenery run on. The simulation and the camera hold still.
      drift(seconds) {
        const c = world.camera, p = c.position.clone(), q = c.quaternion.clone(), f = c.fov;
        for (let i = 0; i < Math.round(seconds * 20); i++) world.sync(sim, .05);
        c.position.copy(p); c.quaternion.copy(q); if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld(true);
      },
      picture(px, scale = 1, _quality, marks) {
        const [w, h] = this.size(), c = new OffscreenCanvas(w, h), g = c.getContext("2d"), d = g.createImageData(w, h);
        for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
        for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
        if (marks) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (marks[(h - 1 - y) * w + x]) { const i = (y * w + x) * 4; d.data[i] = 255; d.data[i + 1] = 0; d.data[i + 2] = 200; }
        g.putImageData(d, 0, 0);
        const o = new OffscreenCanvas(Math.round(w * scale), Math.round(h * scale)), k = o.getContext("2d");
        k.imageSmoothingQuality = "high"; k.drawImage(c, 0, 0, o.width, o.height);
        return o;
      },
    };
  }, [mode, headings, route.crownGate]);
  return { browser, page, problems };
}
