// Shared stage for the motion captures. It drives a development server that
// runs the integrated M3 build, holds its frame loop, and steps the real
// renderer by hand. Nothing here writes to the game or its saves.
import { chromium } from "playwright";

export const courses = ["keep", "meadow", "clouds", "ember", "crown"];
// A shared machine can take minutes to open a page. Waiting changes no result.
const patience = 240000;

// Everything the wind moves, by mesh name. The outskirts of Skykeep and Ring,
// the painted valleys, the forge brickwork and the flecks joined with the
// living scenery, as did the shade on Ring and Crown stone.
export const windy = {
  keep: /^(courtyard-(plants|pennants|blooms)|arch-embroidery|skykeep-pennant|garden-ivy(-wall)?|gate-ferns|turf-fringe|wind-grass|orchard-.+|keep-(alpine-cloud|outskirts))$/,
  meadow: /^(orchard-.+|wind-grass|turf-fringe|meadow-wildflowers|meadow-outskirts|meadow-alpine-cloud)$/,
  clouds: /^(ring-(vapor|wisps|cloudstone)|clouds-(alpine-cloud|painted-valley|outskirts)|breeze-flecks)$/,
  ember: /^(ember-transmission|works-exhaust|hearth-fluting|ember-alpine-cloud|breeze-flecks)$/,
  crown: /^(crown-(belfries|dawn|paving|summit)|crown-(alpine-cloud|painted-valley)|breeze-flecks)$/,
};

export async function open(url, { preset, width = 480, height = 300, query = "" }) {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
  page.setDefaultTimeout(patience);
  const problems = [];
  page.on("pageerror", e => problems.push("page: " + e.message));
  page.on("console", m => { if (m.type() === "error") problems.push("console: " + m.text().slice(0, 300)); });
  await page.addInitScript(p => localStorage.setItem("starstep-graphics-v1", JSON.stringify({ v: 1, preset: p })), preset);
  await page.goto(`${url}/?diag=1${query}`, { waitUntil: "load", timeout: patience });
  await page.waitForFunction(() => document.querySelector('[data-pause-action="start"]:enabled') &&
    window.__controlsTest && !["", "procedural"].includes(document.querySelector("canvas")?.dataset.pipModel ?? ""), null, { timeout: patience });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForFunction(() => window.__controlsTest?.snapshot().mode === "play" &&
    document.querySelector("canvas").dataset.skykeep === "illustrated", null, { timeout: patience });
  await page.evaluate(async () => {
    const probe = window.__controlsTest;
    probe.holdFrame(true);
    const load = path => import(performance.getEntriesByType("resource").findLast(r => new URL(r.name).pathname === path).name);
    const { World } = await load("/src/game/render.ts"), { useScenery } = await load("/src/game/scenery.ts");
    const render = World.prototype.render, seen = {};
    World.prototype.render = function (sim, ...rest) { Object.assign(seen, { world: this, sim }); return render.call(this, sim, ...rest); };
    probe.pose({ course: "keep", pos: { x: 0, y: 0.58, z: 16 }, support: 0 });
    World.prototype.render = render;
    const { world, sim } = seen;
    const gl = world.renderer.getContext(), lights = () => world.scene.getObjectsByProperty("isLight", true);
    window.stage = {
      world, sim,
      crests(n) { sim.found = new Set(sim.manifest.slice(0, n)); sim.durableFound = new Set(sim.found); },
      wind(on) { useScenery.setState({ wind: on }); },
      // Distant scenery. Without it the sky draws its own simple clouds.
      horizon(on) { useScenery.setState({ horizon: on }); },
      calm(on) { sim.prefs = { ...sim.prefs, reducedMotion: on }; },
      // Play the presentation forward through its own frame path.
      step(frames, dt = 0.05) { for (let i = 0; i < frames; i++) world.sync(sim, dt); },
      // Put the course at an exact moment.
      at(t) {
        // Critters and Pip read the simulation's own clock. Pin that too.
        sim.time = t;
        world.presentation.course = world.presentation.courseAir = t;
        world.sync(sim, 0);
      },
      look(eye, target, fov = 50) {
        const c = world.camera.clone();
        c.fov = fov; c.near = 0.05; c.far = 400; c.position.set(...eye); c.up.set(0, 1, 0);
        c.lookAt(new c.position.constructor(...target));
        c.updateProjectionMatrix(); c.updateMatrixWorld(true);
        return c;
      },
      meshes(test) {
        const out = [];
        world.scene.traverse(o => {
          if (!o.isMesh || !test.test(o.name)) return;
          for (let p = o; p; p = p.parent) if (!p.visible) return;
          out.push(o);
        });
        return out;
      },
      // Everything on show, named or not.
      drawn() {
        const out = [];
        world.scene.traverseVisible(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) out.push(o); });
        return out;
      },
      // Draw a set of meshes alone, under the course's own lights.
      alone(meshes, camera, work) {
        const lit = lights(), eye = camera.clone();
        eye.layers.set(5);
        for (const o of [...lit, ...meshes]) o.layers.enable(5);
        try { return work(eye); } finally { for (const o of [...lit, ...meshes]) o.layers.disable(5); }
      },
      shot(camera) {
        world.render(sim, camera ?? world.camera);
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px;
      },
      changed(a, b, least) {
        let n = 0;
        for (let i = 0; i < a.length; i += 4)
          if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) >= least) n++;
        return n;
      },
      // A readable view of one mesh, or of its instance nearest the spawn.
      frame(mesh) {
        const M = mesh.matrixWorld.constructor, V = mesh.position.constructor, m = new M();
        mesh.updateWorldMatrix(true, false);
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        m.copy(mesh.matrixWorld);
        if (mesh.isInstancedMesh && mesh.count) {
          const one = new M(), home = new V(0, 1, 6);
          let best = 0, least = Infinity;
          for (let i = 0; i < mesh.count; i++) {
            mesh.getMatrixAt(i, one);
            const d = new V().setFromMatrixPosition(one).applyMatrix4(mesh.matrixWorld).distanceTo(home);
            if (d < least) { least = d; best = i; }
          }
          mesh.getMatrixAt(best, one);
          m.multiply(one);
        }
        const c = mesh.geometry.boundingSphere.center.clone().applyMatrix4(m);
        const r = mesh.geometry.boundingSphere.radius * m.getMaxScaleOnAxis();
        const eye = c.clone().add(new V(0.35, 0.3, 1).normalize().multiplyScalar(Math.max(0.2, r * 2.6)));
        const view = this.look(eye.toArray(), c.toArray(), world.camera.fov);
        view.near = Math.max(0.01, r * 0.05);
        view.updateProjectionMatrix();
        return view;
      },
    };
  });
  return { browser, page, problems };
}

export async function enter(page, course) {
  await page.evaluate(c => {
    window.stage.wind(true);
    window.stage.calm(false);
    window.stage.crests(16);
    window.__controlsTest.pose({ course: c, pos: { x: 0, y: 1.2, z: 6 }, camYaw: 0, support: 0 });
  }, course);
  const key = { keep: "skykeep", clouds: "ringArt", ember: "emberArt", crown: "crownArt" }[course];
  if (key) await page.waitForFunction(k => document.querySelector("canvas").dataset[k] === "illustrated", key, { timeout: patience });
  // The sculpted crown over the gate replaces a simple outline when it loads.
  // The ordinary campaign has no crown.
  if (course === "keep") await page.waitForFunction(() => {
    window.stage.at(0.4);
    window.stage.shot();
    return !window.stage.world.scene.getObjectByName("crown-outline")?.visible;
  }, null, { timeout: patience });
  // Two frames let late materials bind before anything is measured.
  await page.evaluate(() => { const s = window.stage; s.at(0.5); s.shot(); s.at(1); s.shot(); });
}
