// The title screen: its meadow moves, it holds, and Before is today's title.
//   node title.mjs <server at c27e2f9> <this branch> <preset> <out.json> [sheet.jpg]
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [base, branch, preset, out, sheet] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const problems = [];

async function title(url, query, picture = false) {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 1 })).newPage();
  page.on("pageerror", e => problems.push("page: " + e.message));
  page.on("console", m => { if (m.type() === "error") problems.push("console: " + m.text().slice(0, 300)); });
  await page.addInitScript(p => localStorage.setItem("starstep-graphics-v1", JSON.stringify({ v: 1, preset: p })), preset);
  await page.goto(`${url}/?diag=1${query}`, { waitUntil: "load", timeout: 40000 });
  await page.waitForFunction(() => document.querySelector("canvas")?.dataset.skykeep === "illustrated" && window.__controlsTest, null, { timeout: 60000 });
  const result = await page.evaluate(async picture => {
    const load = path => import(performance.getEntriesByType("resource").findLast(r => new URL(r.name).pathname === path).name);
    const { World } = await load("/src/game/render.ts"), { useScenery } = await load("/src/game/scenery.ts");
    const render = World.prototype.render;
    const { world, sim } = await new Promise(done => {
      World.prototype.render = function (state, ...rest) { done({ world: this, sim: state }); return render.call(this, state, ...rest); };
    });
    World.prototype.render = render;
    window.__controlsTest.holdFrame(true);
    if (sim.mode !== "title" || !world.garden) throw new Error("The greeting is not on screen");
    const gl = world.renderer.getContext(), src = world.renderer.domElement;
    const at = t => { sim.time = t; world.presentation.title = world.presentation.titleAir = t; world.sync(sim, 0); };
    const step = (n, dt = 0.05) => { for (let i = 0; i < n; i++) world.sync(sim, dt); };
    let eye;
    const shot = () => {
      world.render(sim, eye);
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    };
    const changed = (a, b, least) => {
      let n = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) >= least) n++;
      return n;
    };
    let jpeg;
    if (picture) {
      const c = document.createElement("canvas"), k = c.getContext("2d");
      c.width = 1560; c.height = 650;
      [0, 0.8, 1.6, 2.4, 3.2, 4].forEach((d, i) => {
        at(5 + d); world.render(sim);
        const x = i % 3 * 520, y = Math.floor(i / 3) * 325;
        k.drawImage(src, x, y, 520, 325);
        k.fillStyle = "#000b"; k.fillRect(x, y, 62, 19); k.fillStyle = "#fff"; k.font = "13px sans-serif"; k.fillText(d.toFixed(1) + " s", x + 6, y + 14);
      });
      jpeg = c.toDataURL("image/jpeg", 0.86).split(",")[1];
    }
    // Pip breathes on real time. Draw the garden alone, under its own lights.
    useScenery.setState({ wind: true });
    at(5);
    eye = world.camera.clone();
    eye.layers.set(5);
    world.scene.getObjectsByProperty("isLight", true).forEach(o => o.layers.enable(5));
    const parts = {}, meshes = world.garden.root.getObjectsByProperty("isMesh", true);
    for (const mesh of meshes) {
      mesh.layers.enable(5);
      let last, most = 0;
      for (const t of [5, 5.4, 5.8, 6.2, 6.6]) { at(t); const px = shot(); if (last) most = Math.max(most, changed(last, px, 12)); last = px; }
      mesh.layers.disable(5);
      parts[mesh.name] = most;
    }
    meshes.forEach(o => o.layers.enable(5));
    at(0); step(120);
    const shots = [shot()], hold = [];
    const then = act => { act(); shots.push(shot()); hold.push(changed(shots.at(-2), shots.at(-1), 1)); };
    then(() => step(1));
    then(() => { useScenery.setState({ wind: false }); step(1); });
    then(() => step(200));
    then(() => { useScenery.setState({ wind: true }); step(1, 0); });
    then(() => { sim.prefs = { ...sim.prefs, reducedMotion: true }; step(1); });
    then(() => step(200));
    then(() => { sim.prefs = { ...sim.prefs, reducedMotion: false }; step(1, 0); });
    then(() => step(1));
    const frames = [];
    for (const [wind, calm, t] of [[true, false, 7.3], [false, false, 7.3], [true, true, 7.3]]) {
      useScenery.setState({ wind }); sim.prefs = { ...sim.prefs, reducedMotion: calm };
      at(t);
      const px = shot();
      let text = "";
      for (let i = 0; i < px.length; i += 8192) text += String.fromCharCode(...px.subarray(i, i + 8192));
      frames.push(btoa(text));
    }
    return { parts, hold, frames, jpeg, programs: world.renderer.info.programs.length };
  }, picture);
  await page.close();
  return result;
}

const [after, today, again, before] = await Promise.all([
  title(branch, "", !!sheet), title(base, ""), title(base, ""), title(branch, "&p5=breeze&view=before"),
]);
if (after.jpeg) writeFileSync(sheet, Buffer.from(after.jpeg, "base64"));
const same = (a, b) => a.frames.map((f, i) => {
  const p = Buffer.from(f, "base64"), q = Buffer.from(b.frames[i], "base64");
  let n = 0;
  for (let k = 0; k < p.length; k += 4) if (p[k] !== q[k] || p[k + 1] !== q[k + 1] || p[k + 2] !== q[k + 2]) n++;
  return n;
});
const result = { preset, moves: after.parts, today: today.parts, hold: after.hold, "hold today": today.hold,
  "Before against today": same(today, before), control: same(today, again), programs: { today: today.programs, after: after.programs }, problems };
writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify(result));
await browser.close();
