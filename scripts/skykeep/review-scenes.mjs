// A diagnostic draw uses the game's own scene, loaded assets, HUD, and controls.
// Held poses and progress fixtures are never submitted as legal input replays.
import { expectedHero, prepareHero, waitForHero } from "../stage7-assets/hero-profile.mjs";
import { chromium } from "playwright";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { arrange, measure, pose } from "../stage7-skykeep/followup/layout.mjs";

const views = [
  [390, 844],
  [1280, 800],
  [844, 390],
];

export async function ready(page, button = "Start") {
  await waitForHero(page, "illustrated");
  await page.getByRole("button", { name: button, exact: true }).click();
  await page.waitForFunction(
    () =>
      window.__controlsTest?.snapshot().grounded &&
      window.__controlsTest.snapshot().mode === "play",
  );
  await page.evaluate(async () => {
    const probe = window.__controlsTest;
    probe.holdFrame(true);
    // Resolve the actual HMR revision, including Vite's timestamp query.
    const src = performance
      .getEntriesByType("resource")
      .findLast((r) => new URL(r.name).pathname === "/src/game/render.ts");
    if (!src) throw Error("Missing dev renderer");
    const { World } = await import(src.name);
    const render = World.prototype.render;
    try {
      World.prototype.render = function (sim) {
        window.__camQa = { sim, world: this, canvas: this.renderer.domElement };
        return render.call(this, sim);
      };
      probe.pose({ course: "keep", pos: { x: 0, y: 0.58, z: 16 }, support: 0 });
    } finally {
      World.prototype.render = render;
    }
    if (!window.__camQa) throw Error("The loaded renderer changed. Restart this capture.");
  });
}

// Keep an inventory of the real, mounted meshes. Shared batches appear once
// here even where the source catalog references them from several bindings.
function inspectKit() {
  const { world } = window.__camQa;
  const meshes = [],
    materials = [],
    textures = [],
    geometries = [];
  const ids = new Map();
  function texture(t) {
    if (!ids.has(t)) {
      const id = textures.length;
      ids.set(t, id);
      const { width, height } = t.image;
      textures.push({
        id,
        width,
        height,
        mipmaps: t.generateMipmaps,
        format: t.format,
        type: t.type,
      });
    }
    return ids.get(t);
  }
  function material(m) {
    if (!ids.has(m)) {
      const id = materials.length;
      ids.set(m, id);
      materials.push({
        id,
        name: m.name,
        type: m.type,
        map: m.map ? texture(m.map) : null,
        ramp: m.gradientMap ? texture(m.gradientMap) : null,
      });
    }
    return ids.get(m);
  }
  function geometry(g) {
    if (!ids.has(g)) {
      const id = geometries.length;
      ids.set(g, id);
      const arrays = new Set(
        [...Object.values(g.attributes), g.index].filter(Boolean).map((a) => a.array),
      );
      geometries.push({
        id,
        triangles: (g.index?.count ?? g.attributes.position.count) / 3,
        bytes: [...arrays].reduce((sum, a) => sum + a.byteLength, 0),
      });
    }
    return ids.get(g);
  }
  world.levelRoot.traverse((o) => {
    if (!o.isMesh) return;
    const path = [];
    for (let current = o; current && current !== world.levelRoot; current = current.parent)
      if (current.name) path.unshift(current.name);
    meshes.push({
      path,
      geometry: geometry(o.geometry),
      materials: [o.material].flat().map(material),
      instances: o.isInstancedMesh ? o.count : 1,
      visible: o.visible,
    });
  });
  return { meshes, geometries, materials, textures };
}

async function sample() {
  await document.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const { world, canvas, sim, frame } = window.__camQa;
  const state = frame ?? sim;
  const { x, y, z } = state.player.pos;
  return {
    hero: canvas.dataset.pipModel,
    heroSha256: window.__pipProof?.observed ?? null,
    keep: canvas.dataset.skykeep,
    viewport: [innerWidth, innerHeight],
    dpr: devicePixelRatio,
    input: document.querySelector(".touch-controls")?.getClientRects().length
      ? "touch overlay"
      : "desktop overlay",
    cameraMode: state.cameraMode,
    camYaw: state.camYaw,
    camPitch: state.camPitch,
    trigger: state.prompt,
    muted: state.muted,
    reducedMotion: state.prefs.reducedMotion,
    fov: world.camera.fov,
    aspect: world.camera.aspect,
    profile: world.mobile ? "mobile" : "desktop",
    shadowSize: world.scene.getObjectByName("sun").shadow.mapSize.width,
    camera: world.camera.matrixWorld.toArray(),
    eyeDistance: world.cameraDebug().eyeDist,
    heroVisible: world.cameraDebug().heroVisible,
    pose: [x, y, z],
    yaw: state.player.yaw,
    mode: state.mode,
    course: state.level.id,
    support: state.player.support,
    grounded: state.player.grounded,
    found: [...state.found],
    durable: [...state.durableFound],
    timeSeconds: state.time,
    landing: world.landingAnchor(),
    coins: state.coins.filter((c) => c.got).map((c) => c.id),
    warning: state.saveWarning,
    counts: world.renderCounts(),
    cue: document.querySelector(".cue-lane")?.innerText,
    touch: !!document.querySelector(".touch-controls")?.getClientRects().length,
  };
}

// Reproduce each requested tick from a clean start. Stop in the observer so
// the mounted HUD and renderer represent the same instant. No game hooks ship.
export async function campaignFrame({ mode, tick, roof = false }) {
  const { world } = window.__camQa;
  const { cameraCampaign } = await import("/src/game/camera-campaign.ts");
  const end = {};
  let found;
  try {
    cameraCampaign(mode, (state, t) => {
      if (state.level.id === "keep" && (!roof || t >= 1535)) world.sync(state, 1 / 60);
      if (t !== (roof ? Math.min(1941, tick) : tick)) return;
      found = state;
      throw end;
    });
  } catch (e) {
    if (e !== end) throw e;
  }
  if (!found) throw Error("Missing tick " + tick);
  if (roof && tick > 1941) {
    const { Input } = await import("/src/game/input.ts");
    const { applyRecordedCommand } = await import("/src/game/replay-recording.ts");
    const input = new Input();
    try {
      input.cancelAll();
      for (let t = 1942; t <= tick; t++) {
        if (t === 2011 && !applyRecordedCommand(found, "continue")) throw Error("Missing Continue");
        input.beginFrame();
        found.step(1 / 60, true, input);
        input.clearEdges();
        world.sync(found, 1 / 60);
      }
    } finally {
      input.dispose();
    }
  }
  window.__camQa.frame = found;
  found.pushHud(true);
  world.render(found);
}

function westSigns() {
  const { world, sim, frame = sim } = window.__camQa;
  const marks = world.scene.getObjectsByProperty("name", "practice-marker-direction");
  const project = window.__controlsTest.project;
  const controls = [
    ...document.querySelectorAll("[data-hud-surface],button,[aria-label='Move joystick']"),
  ].map((e) => e.getBoundingClientRect());
  const pip = project([frame.player.pos.x, frame.player.pos.y, frame.player.pos.z]);
  const readable = (p) =>
    p.visible &&
    (Math.abs(p.x - pip.x) > 0.065 * innerHeight || p.y < pip.y - 0.14 * innerHeight) &&
    !controls.some((r) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom);
  // Project three points on the painted arrowhead, not the transparent
  // corners of its plane. The stem can pass behind Pip at spawn.
  const head = [];
  if (marks.length) {
    const mark = marks[0];
    mark.geometry.computeBoundingBox();
    const { min, max } = mark.geometry.boundingBox;
    for (const [u, v] of [
      [20, 97],
      [275, 48],
      [265, 295],
    ]) {
      const p = min.clone().lerp(max, u / 768);
      p.z = min.z + ((max.z - min.z) * v) / 384;
      head.push(project(mark.localToWorld(p).toArray()));
    }
  }
  const trail = world.scene.getObjectByName("west-leaves");
  const positions = trail?.geometry.attributes.position;
  const points = [];
  // Each leaf spans two triangles. Use the midpoint of their shared
  // diagonal so a single visible corner cannot qualify a hidden inlay.
  if (positions) {
    const center = trail.position.clone(),
      end = center.clone();
    for (let i = 0; i < positions.count; i += 6) {
      center.fromBufferAttribute(positions, i).lerp(end.fromBufferAttribute(positions, i + 2), 0.5);
      trail.localToWorld(center);
      if (center.x < -0.5 && center.z < frame.player.pos.z - 0.25)
        points.push(project(center.toArray()));
    }
  }
  return {
    directionCount: marks.length,
    head,
    headClear: head.every((p) => readable(p) && p.x < pip.x),
    leaves: points.length,
    clear: points.filter(readable).slice(0, 5),
  };
}
async function west({ page, shot }) {
  const signs = await page.evaluate(westSigns);
  const arrival = await shot("arrival", { signs });
  assert(arrival.grounded && arrival.support === 0);
  assert.equal(signs.directionCount, 1);
  assert(signs.headClear, "The west arrowhead is obscured at grounded arrival");
  const materials = await page.evaluate(() => {
    const scene = window.__camQa.world.scene;
    return [
      "garden-coping",
      "terrain-courtyard",
      "terrain-masonry",
      "BasinStone",
      "spring-water",
    ].map((n) => [n, scene.getObjectByName(n)?.material?.type]);
  });
  for (const [n, material] of materials) assert.equal(material, "MeshToonMaterial", n);
  // Grass tips at the soles are fine. Tall curled fronds inside the
  // character's path are not. Check the whole bypass between still frames.
  const brush = await page.evaluate(async () => {
    const { world } = window.__camQa;
    const plant = world.scene.getObjectByName("courtyard-plants");
    const position = plant.geometry.attributes.position;
    const points = [];
    const point = plant.position.clone();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(plant.matrixWorld);
      if (point.y > 0.16 && point.x < 0) points.push([point.x, point.z]);
    }
    if (!points.length) throw Error("No verge planting");
    const { cameraCampaign } = await import("/src/game/camera-campaign.ts");
    const hits = new Set();
    const end = {};
    try {
      cameraCampaign("smart", (sim, tick) => {
        if (tick >= 259) throw end;
        const { x, z } = sim.player.pos;
        if (points.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < 0.42 ** 2)) hits.add(tick);
      });
    } catch (e) {
      if (e !== end) throw e;
    }
    return [...hits];
  });
  assert.deepEqual(brush, [], "Verge planting hides Pip's boots along the west bypass");
  const checks = [];
  for (const mode of ["smart", "free"]) {
    for (const tick of [30, 55, 90, 237, 255]) {
      await page.evaluate(campaignFrame, { mode, tick });
      const colours = tick === 255 ? await page.evaluate(readHud, false) : undefined;
      const frame = await shot("west-" + mode + "-" + tick, { tick, mode, colours });
      assert(frame.grounded && frame.support === 0);
      assert.equal(frame.found.length, 0);
      if (tick === 255) assert.match(frame.cue, /Enter Meadow Rise/);
      if (tick > 90) continue;
      const check = await page.evaluate(westSigns);
      checks.push({ tick, mode, ...check });
    }
  }
  const entry = await page.evaluate(async () => {
    const { m2Entry } = await import("/src/game/m2-routes.ts");
    const { runReplay } = await import("/src/game/diagnostics.ts");
    return runReplay(m2Entry);
  });
  assert.equal(entry.course, "meadow");
  assert.equal(entry.found.length, 0);
  for (const c of checks) {
    assert.equal(c.directionCount, 1);
    assert(c.clear.length, `west before hint: no unobstructed leaf ahead at ${c.mode} ${c.tick}`);
  }
  return { materials, checks };
}

// Additional held poses stay separate from the signed input routes.
const perimeter = [
  ["north", -18, -17.8, Math.PI],
  ["west", -22.8, 1, -Math.PI / 2],
  ["south", 0, 21.8, 0],
  ["east", 22.8, -3, Math.PI / 2],
  ["canopy", -18, 4.82, 0],
  ["pad-tree", 22.5, 5.1, 0],
  ["tower", 15.8, 18, 0, -0.14],
  ["spring-corner", 1.5, 11.5, 0, 0.71, 3],
  ["spring-edge", -1.5, 8.5, Math.PI, 0.71, 3],
  ["void", 25, 2, Math.PI / 2, 0.4, -1],
];
async function inspectPose(page, shot, [label, x, z, camYaw, camPitch = 0.32, support = 0]) {
  const details = await page.evaluate(
    ({ x, z, camYaw, camPitch, support }) => {
      const qa = window.__camQa;
      const { sim, world } = qa;
      delete qa.frame;
      window.__controlsTest.pose({
        course: "keep",
        pos: { x, y: support === 3 ? 1.58 : 0.58, z },
        camYaw,
        camPitch,
        support,
      });
      if (support === -1) {
        sim.player.grounded = false;
        world.sync(sim, 0);
        world.render(sim);
      }
      sim.pushHud(true);
      return { held: true, support, camYaw, camPitch };
    },
    { x, z, camYaw, camPitch, support },
  );
  const frame = await shot(label, details);
  assert.equal(frame.support, support);
  if (support === -1) assert.equal(frame.landing, null, "disc over void");
  else assert(Math.abs(frame.landing.surfaceY - (support === 3 ? 1 : 0)) < 0.001, label + " disc");
}
async function gates({ page, shot }) {
  const masks = [];
  for (const count of [0, 1, 2, 3]) {
    const masksAtDoor = [];
    for (const [index, course] of ["meadow", "clouds", "ember"].entries()) {
      const state = await page.evaluate(
        ({ count, index, course }) => {
          const { world, sim } = window.__camQa;
          const doors = sim.level.doors;
          const earned = ["keep-courtyard", "keep-lookout", "keep-roof"].slice(0, count);
          sim.found = new Set(earned);
          for (const star of sim.stars) star.got = sim.found.has(star.id);
          sim.durableFound = new Set(earned.slice(0, -1));
          sim.pushHud(true);
          const x = doors[index].x;
          window.__controlsTest.pose({
            course: "keep",
            pos: { x: x + 0.32, y: 0.58, z: -5.55 },
            support: 0,
          });
          const materials = doors.map(
            (d) => world.scene.getObjectByName("gate-" + d.course).material.name,
          );
          const backing = world.scene.getObjectByName("gate-backing-" + course);
          const trim = world.scene.getObjectByName("garden-inlay").geometry.attributes.position;
          let crown = 0;
          for (let i = 0; i < trim.count; i++) {
            if (Math.abs(trim.getX(i) - x) < 0.55 && trim.getY(i) > 3.32 && trim.getZ(i) > -9.2)
              crown++;
          }
          return {
            mask: materials.map((n) => (n.endsWith("-true") ? "1" : "0")).join(""),
            solid: backing.visible && backing.material.opacity === 1,
            crown,
          };
        },
        { count, index, course },
      );
      assert(state.solid, course + " needs its sealed backing");
      await shot(course + "-" + count, { ...state, count });
      masksAtDoor.push(state);
    }
    masks.push(masksAtDoor);
  }
  for (let door = 0; door < 3; door++) {
    assert.deepEqual(
      masks.map((row) => row[door].mask),
      ["100", "110", "110", "111"],
    );
    assert(masks[0][door].crown > 18, "Missing carved keystone at G" + (door + 1));
  }
  for (const [i, x] of [-8, 0, 8].entries()) {
    // Recreate the normal keyboard stop inside the interaction radius.
    // A visible mesh and the right material can still draw zero pixels if
    // the obstruction shader mistakes the top of a tablet for foreground.
    await inspectPose(page, shot, ["close-" + i, x + 0.45, -8.3, 0]);
    const drawn = await page.evaluate((i) => {
      const { world, sim, canvas } = window.__camQa;
      const sign = world.scene.getObjectByName("gate-" + sim.level.doors[i].course);
      world.render(sim);
      const frame = canvas.toDataURL();
      try {
        sign.visible = false;
        world.render(sim);
        return frame !== canvas.toDataURL();
      } finally {
        sign.visible = true;
        world.render(sim);
      }
    }, i);
    assert(drawn, "The G" + (i + 1) + " tablet disappears at close approach");
    await inspectPose(page, shot, ["rear-" + i, x + 0.26, -11.4, Math.PI, 0.19]);
    // Here the signed boom sits behind the front of K01's relief. Hiding
    // the compass must not change the rendered image from this side.
    if (i === 1) {
      const same = await page.evaluate(() => {
        const { world, canvas, sim } = window.__camQa;
        const beacon = world.scene.getObjectByName("restoration-beacon");
        world.render(sim);
        const frame = canvas.toDataURL();
        const saved = beacon.visible;
        beacon.visible = false;
        world.render(sim);
        const matches = canvas.toDataURL() === frame;
        beacon.visible = saved;
        world.render(sim);
        return matches;
      });
      assert(same, "Rear orbit intersects the compass relief");
    }
  }
  return masks;
}

// Read actual HUD colours after rotation, including both warning states.
// Check opaque panels directly and composite pale control glyphs over the
// lightest and darkest scenes, including a dark glyph over a pale control.
export function readHud(returning = true) {
  if (returning) {
    const facade = window.__camQa.world.scene.getObjectByName("crest-restoration");
    if (!facade.visible || !facade.getObjectByName("restoration-beacon").visible)
      throw Error("The restoration face is hidden from the courtyard");
  }
  const colours = [];
  const parse = (colour) => {
    const rgba = colour.match(/^rgba?\(([^)]+)\)$/);
    if (!rgba) throw Error("Unexpected HUD colour " + colour);
    return rgba[1].split(",").map(Number);
  };
  function over([r, g, b, a = 1], paper = [255, 255, 255]) {
    return [r, g, b].map((v, i) => v * a + paper[i] * (1 - a));
  }
  function luminance(rgb) {
    return rgb.reduce((sum, value, i) => {
      const c = value / 255;
      return (
        sum +
        [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  }
  function check(part, ink, panel, min, pseudo) {
    const css = getComputedStyle(panel, pseudo);
    const backgrounds = [
      [0, 0, 0],
      [255, 255, 255],
    ].map((scene) => over(parse(css.backgroundColor), scene));
    const stops = css.backgroundImage.match(/rgba?\([^)]+\)/g)?.map(parse) ?? [];
    // The cue fades only in its outer 21px. Bound the opacity at the
    // closest possible edge of the text, including the short-screen style.
    const samples = [];
    for (const stop of stops) {
      if (part === "cue" && stop[3] === 0) continue;
      if (part === "cue") {
        if (!css.backgroundImage.includes("21px")) throw Error("Changed cue gradient");
        stop[3] =
          (stop[3] ?? 1) *
          Math.min(1, parseFloat(css.paddingLeft) / 21, parseFloat(css.paddingRight) / 21);
      }
      for (const bg of backgrounds) samples.push(over(stop, bg));
    }
    if (!samples.length) samples.push(...backgrounds);
    for (const paper of samples) compare(part, ink, paper, min);
  }
  function compare(part, ink, paper, min) {
    const a = luminance(over(parse(ink), paper)),
      b = luminance(paper);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < min) throw Error(part + " contrast " + ratio + " for " + ink + " on " + paper);
    colours.push({ part, fg: ink, bg: paper, min, ratio });
  }
  for (const part of ["location", "score", "pause", "warning", "cue"]) {
    const panel = document.querySelector(
      part === "cue" ? "[data-keep-hint] p" : '[data-keep-hud] [data-keep-part="' + part + '"]',
    );
    if (!panel) {
      if (part === "warning" || part === "cue") continue;
      throw Error("Missing " + part);
    }
    if (part === "location" && panel.querySelectorAll('[role="meter"] > span').length !== 8)
      throw Error("Health count");
    if (innerHeight > innerWidth && part !== "cue" && panel.getBoundingClientRect().width > 90.1)
      throw Error("Wide portrait panel " + part);
    for (const el of [panel, ...panel.querySelectorAll("p,button,svg,[data-meadow-guide],.text-keep-gold")]) {
      if (part === "pause" && el === panel) continue;
      // The compass and its name have their own backgrounds inside the cream panel.
      if (el.matches("[data-meadow-guide]")) {
        check("meadow-label", getComputedStyle(el).color, el, 4.5);
        continue;
      }
      if (el.matches("[data-meadow-guide] svg")) {
        const paper = parse(getComputedStyle(el.querySelector("circle")).fill);
        const paths = el.querySelectorAll("path");
        if (!paths.length) throw Error("Missing compass needle");
        for (const path of paths) compare("meadow-needle", getComputedStyle(path).fill, paper, 3);
        continue;
      }
      check(
        part,
        getComputedStyle(el).color,
        el.matches("button") ? el : panel,
        el.matches("svg") ? 3 : 4.5,
      );
    }
  }
  const stick = document.querySelector(".touch-stick");
  if (stick?.getClientRects().length) {
    const knob = stick.querySelector(".touch-knob");
    check("joystick", getComputedStyle(knob).borderColor, stick, 3, "::before");
    check("joystick", getComputedStyle(knob, "::before").backgroundColor, knob, 3);
  }
  for (const el of document.querySelectorAll(".touch-face")) {
    if (!el.getClientRects().length) continue;
    const part = el.parentElement.dataset.action;
    const glyph = el.querySelector("svg");
    check(part, getComputedStyle(glyph).color, el, 3);
    const accent = el.querySelector(".touch-ink");
    if (accent) check(part, getComputedStyle(accent).fill, el, 3);
    if (part === "interact") check(part, getComputedStyle(el).color, el, 4.5);
  }
  return colours;
}

async function returns({ page, shot, width, height }) {
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const freeze = (held) => page.evaluate((held) => window.__controlsTest.holdFrame(held), held);
  const results = {};
  async function denied(first) {
    await page.evaluate((first) => {
      window.denySave = true;
      window.__controlsTest.pose({
        course: "keep",
        ...(first
          ? { pos: { x: -9.5, y: 0.58, z: 14.5 }, support: 0 }
          : { pos: { x: 14, y: 2.83, z: 10.6 }, support: 10 }),
      });
      window.__controlsTest.holdFrame(false);
    }, first);
    await click("Return to Skykeep");
    await page.getByRole("dialog", { name: "Progress not saved" }).waitFor();
    await click("Retry save");
    await click("Return with warning");
  }
  async function record(key, count, saved, safeTop = 0) {
    await page.waitForFunction(
      () =>
        window.__controlsTest?.snapshot().mode === "play" &&
        window.__controlsTest.snapshot().grounded,
    );
    await freeze(true);
    // A successful retry can land before the remounted courtyard has
    // decoded. Hold the same simulation tick and draw pose() only after the
    // load settles. Do not accept fallback, missing or stalled artwork.
    await page.waitForFunction(() => window.__camQa.canvas.dataset.skykeep !== "loading");
    assert.equal(await page.evaluate(() => window.__camQa.canvas.dataset.skykeep), "illustrated");
    await page.evaluate(
      (inset) => document.documentElement.style.setProperty("--safe-top", inset + "px"),
      safeTop,
    );
    const view = await page.evaluate(pose);
    const layout = await page.evaluate(arrange, { apply: false, safeTop });
    const metrics = measure(layout, view.boxes);
    assert.equal(view.found.length, count);
    assert.equal(view.durable.length, saved);
    assert.equal(view.projection.beacon, saved ? "lit" : count ? "pending" : "inactive");
    const actual = await page.evaluate(
      (ids) => {
        const scene = window.__camQa.world.scene;
        const facade = scene.getObjectByName("crest-restoration");
        return ids.map((id) =>
          facade.getObjectByName("pending-" + id).visible
            ? "pending"
            : facade.getObjectByName(id).material.name === "skykeep-brass"
              ? "lit"
              : "inactive",
        );
      },
      view.projection.seals.map((s) => s.id),
    );
    assert.deepEqual(
      actual,
      view.projection.seals.map((s) => s.state),
    );
    if (count > saved) {
      assert.match(layout.score, /Not saved yet/);
      assert.match(layout.warning, /Retry save/);
    } else assert(!layout.warning);
    const colours = await page.evaluate(readHud);
    const frame = await shot(key, { metrics, safeTop, actual, colours });
    results[key] = { metrics, actual, warning: frame.warning };
    assert.equal(view.boxes.length, 12);
    assert(view.boxes.every((b) => b.visible));
    for (const field of ["tiles", "overlap", "overFeet", "undersized", "controlOverlap", "clipped"])
      assert.deepEqual(metrics[field], [], key + " " + field);
    if (width >= 1000) assert(metrics.coverage <= 20);
  }
  const retry = async () => {
    await page.evaluate(() => {
      window.denySave = false;
      window.__controlsTest.holdFrame(false);
    });
    await click("Retry save");
    await page.waitForFunction(() => !window.__controlsTest.snapshot().saveWarning);
  };
  const reload = async () => {
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready(page, "Continue");
  };
  await record("nothing earned", 0, 0);
  await denied(true);
  await record("pending", 1, 0);
  await retry();
  await record("durable", 1, 1);
  await denied(false);
  await record("denied save", 2, 1);
  if (width === 390) {
    for (const [w, h, inset] of [
      [320, 568, 0],
      [360, 800, 0],
      [375, 667, 0],
      [393, 852, 47],
      [430, 932, 59],
      [844, 390, 0],
      [width, height, 0],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      await record("rotate-" + w + "x" + h, 2, 1, inset);
    }
  }
  await reload();
  await record("reload-denied", 1, 1);
  await denied(false);
  await retry();
  await record("retry", 2, 2);
  await freeze(false);
  await click("Pause");
  await click("Course Journal");
  const journal = await page
    .locator("[data-crest-id]")
    .evaluateAll((els) => els.map((e) => [e.dataset.crestId, e.innerText]));
  assert.equal(journal.length, 11);
  await reload();
  await record("reload-retry", 2, 2);
  return { results, journal };
}

// Test the actual skinned vertices against the original envelope, including
// the dive rotation and landing squash. A hidden post must clear on pickup.
function postContact() {
  const { world, frame } = window.__camQa;
  const pip = world.scene.getObjectByName("Pip");
  const vertex = pip.position.clone();
  const prop = frame.level.props.find((p) => p.k === "post");
  let cap = 0,
    shaft = 0;
  for (let i = 0; i < pip.geometry.attributes.position.count; i++) {
    pip.getVertexPosition(i, vertex).applyMatrix4(pip.matrixWorld);
    const x = vertex.x - prop.x,
      y = vertex.y - prop.y,
      z = vertex.z - prop.z;
    if (y >= 0.88 && y <= 0.96 && Math.max(Math.abs(x), Math.abs(z)) < 0.275) cap++;
    if (y >= 0 && y < 0.9 && Math.hypot(x, z) < 0.1 - (y * 0.02) / 0.9) shaft++;
  }
  const raised = world.scene.getObjectByName("roof-timber");
  const socket = world.scene.getObjectByName("roof-socket");
  const hoop = world.starRings[frame.stars.findIndex((s) => s.id === "keep-roof")];
  return {
    cap,
    shaft,
    hoop: hoop.visible,
    earned: frame.found.has("keep-roof"),
    raised: raised?.visible ?? true,
    socket: socket?.visible ?? false,
  };
}

async function roof({ page, shot }) {
  const contacts = [];
  for (const mode of ["smart", "free"]) {
    const ticks =
      mode === "smart"
        ? [
            1777, 1826, 1834, 1837, 1840, 1907, 1908, 1909, 1920, 1935, 1940, 1941, 2013, 2014,
            2015, 2016, 2115,
          ]
        : [1834, 1837, 1907, 1908, 1940, 1941, 2014, 2016, 2115];
    for (const tick of ticks) {
      await page.evaluate(campaignFrame, { mode, tick, roof: true });
      const contact = await page.evaluate(postContact);
      const f = await shot(mode + "-" + tick, { tick, mode, ...contact });
      assert.equal(f.coins.includes("k6"), tick >= 1837);
      assert.equal(f.coins.includes("k7"), tick >= 1908);
      if ([1834, 1840, 1909].includes(tick))
        assert.equal(f.support, { 1834: 4, 1840: 5, 1909: 6 }[tick]);
      contacts.push({ tick, mode, ...contact });
      if (tick >= 2016) assert(f.grounded && f.support === 7);
    }
    for (const yaw of [-1.2, 1.15]) {
      await page.evaluate((yaw) => {
        const { world, frame } = window.__camQa;
        frame.camYaw = yaw;
        frame.snapCam = true;
        world.sync(frame, 0);
        world.render(frame);
      }, yaw);
      await shot(mode + "-turn-" + yaw, { yaw });
    }
  }
  const hits = contacts.filter((c) => c.raised && (c.cap || c.shaft));
  assert.deepEqual(hits, [], "roof through touchdown: post intersects Pip " + JSON.stringify(hits));
  assert(
    contacts.every((c) => c.socket && c.raised === !c.earned && c.hoop === !c.earned),
    "roof post state",
  );
  return contacts;
}

// Extra branches use normal inputs appended to the frozen routes. They're
// kept here so reviewing a miss or a camera reset never modifies the replay.
export async function practiceFrame({ branch, tick, quiet }) {
  const { world } = window.__camQa;
  const { runReplay } = await import("/src/game/diagnostics.ts");
  const {
    m2LongPractice: pad,
    m2WallPractice: wall,
    m2Courtyard,
    m2Lookout,
  } = await import("/src/game/m2-routes.ts");
  const keys = (...rows) =>
    rows.flatMap(([n, ...keys]) => Array.from({ length: n }, () => ({ keys })));
  const handoff = (route) => [
    ...route.tickInputs,
    ...keys([70]),
    { keys: [], command: "return" },
    ...keys([45]),
  ];
  const routes = {
    courtyard: handoff(m2Courtyard),
    lookout: handoff(m2Lookout),
    pads: pad.tickInputs,
    miss: [...pad.tickInputs.slice(0, 330), ...keys([1, "KeyW"], [80])],
    launchTurn: [...pad.tickInputs.slice(0, 312), ...keys([40, "KeyE"], [1, "KeyR"], [20])],
    brakeTurn: [
      ...pad.tickInputs.slice(0, 322),
      ...keys([1, "KeyW", "ShiftLeft", "Space"], [31, "KeyS"], [36, "KeyQ"], [1, "KeyR"], [24]),
    ],
    walls: [...wall.tickInputs, ...keys([30, "KeyQ"], [1, "KeyR"], [10], [72, "KeyS"])],
    sameWall: [...wall.tickInputs.slice(0, 364), ...keys([1], [1, "KeyA", "Space"])],
    spring: [...pad.tickInputs.slice(0, 26), ...keys([26, "KeyW"], [14, "KeyW", "Space"], [58])],
    westCoins: [
      ...pad.tickInputs.slice(0, 26),
      ...keys([51, "KeyA", "KeyW"], [64, "KeyW"], [20, "KeyA", "KeyW"], [37, "KeyW"], [35]),
    ],
  };
  const tickInputs = routes[branch].slice(0, tick);
  if (tickInputs.length !== tick) throw Error("missing " + branch + " tick " + tick);
  const ground = new Set(),
    kicks = [];
  let state;
  runReplay({ ...pad, tickInputs }, (s, t, sim) => {
    if (quiet) {
      sim.muted = true;
      sim.prefs.reducedMotion = true;
    }
    if (s.grounded) ground.add(s.support);
    if (s.action === "wall" && tickInputs[t - 1].keys.includes("Space") && s.wall !== kicks.at(-1))
      kicks.push(s.wall);
    world.sync(sim, 1 / 60);
    state = sim;
  });
  window.__camQa.frame = state;
  state.pushHud(true);
  world.render(state);
  const tile = world.scene.getObjectByName("keep-" + branch);
  return {
    tick,
    branch,
    ground: [...ground],
    kicks,
    yaw: state.camYaw,
    action: state.player.action,
    practice: state.practiceCue,
    lit: tile?.material.name === "skykeep-brass",
    muted: state.muted,
    reducedMotion: state.prefs.reducedMotion,
  };
}

const practiceTicks = {
  courtyard: [65, 112, 127, 128, 244],
  lookout: [142, 163, 194, 230, 253, 267, 410],
  pads: [262, 312, 330, 331, 340, 349, 354, 383],
  miss: [336, 350],
  launchTurn: [352, 373],
  brakeTurn: [390, 415],
  walls: [100, 184, 319, 344, 361, 364, 383, 385, 415, 426, 498],
  sameWall: [366],
  spring: [52, 76, 77, 124],
  westCoins: [72, 73, 164],
};
async function practice({ page, shot, width }) {
  const inventory = await page.evaluate(() => {
    const { world, sim } = window.__camQa;
    const marks = [],
      orchard = [];
    world.scene.traverse((obj) => {
      if (obj.name.startsWith("practice-marker-")) marks.push(obj);
      if (obj.name.startsWith("orchard-") && obj.isInstancedMesh)
        orchard.push([obj.name, obj.count]);
    });
    return {
      markers: marks.map((o) => ({
        name: o.name,
        finish: o.material.name,
        visible: o.visible,
        paint: !!o.material.map,
        anchor: o.position.toArray(),
      })),
      anchors: sim.level.props
        .filter((p) => p.k === "marker")
        .map((p) => ({ name: "practice-marker-" + p.kind, anchor: [p.x, p.y, p.z] })),
      orchard,
      finishes: ["lookout", "pad", "wallContact"].filter((n) =>
        world.scene.getObjectByName("terrain-" + n),
      ),
    };
  });
  for (const p of perimeter) await inspectPose(page, shot, p);
  const coins = new Set(),
    samples = {};
  for (const [branch, ticks] of Object.entries(practiceTicks)) {
    for (const tick of ticks) {
      const quiet = width === 844;
      const details = await page.evaluate(practiceFrame, { branch, tick, quiet });
      const frame = await shot(branch + "-" + tick, details);
      for (const id of frame.coins) coins.add(id);
      samples[branch] = details;
      if (quiet) assert(details.muted && details.reducedMotion);
      if (frame.grounded)
        assert(
          frame.landing && Math.abs(frame.landing.surfaceY - frame.pose[1] + 0.58) < 0.001,
          "landing disc " + branch + " " + tick,
        );
      if (branch === "walls" && tick === 385)
        assert.equal(details.practice, "Wall-kick practice complete");
      if (branch === "pads" && tick === 349)
        assert.equal(details.practice, "Long-jump practice complete");
      if (branch === "miss" && tick === 350) assert.equal(frame.support, 0);
      if (["launchTurn", "brakeTurn"].includes(branch)) {
        assert.equal(frame.support, branch === "launchTurn" ? 11 : 12);
        if (tick === ticks[0]) assert(Math.abs(details.yaw) > 0.5);
        else assert(Math.cos(details.yaw - frame.yaw) > 0.99, "camera did not reset behind Pip");
      }
      if (branch === "walls" && tick === 498) assert(frame.pose[2] > 4.5 && frame.grounded);
      if (branch === "spring" && tick >= 76) assert.equal(frame.support, 3);
    }
  }
  for (const name of ["courtyard", "lookout"]) assert(samples[name].lit, "return socket " + name);
  assert.deepEqual(samples.lookout.ground, [0, 8, 9, 10]);
  assert.deepEqual(samples.pads.ground, [0, 11, 12]);
  assert.deepEqual(samples.walls.kicks, [13, 14]);
  assert.equal(samples.sameWall.practice, null);
  assert.equal(samples.miss.practice, null);
  assert.deepEqual([...coins].sort(), ["k1", "k2", "k3", "k4", "k5"]);
  assert.equal(inventory.markers.length, 5);
  for (const { name, anchor } of inventory.anchors) {
    const matches = inventory.markers.filter(
      (m) => m.name === name && m.visible && m.anchor.every((x, i) => x === anchor[i]),
    );
    assert.equal(matches.length, 1, name + " at " + anchor);
    assert(matches[0].paint, "missing painted inlay " + name);
  }
  assert.equal(
    inventory.orchard.reduce((n, [, count]) => n + count, 0),
    7,
  );
  assert.equal(inventory.finishes.length, 3);
  return { inventory, samples, coins: [...coins] };
}

const scenes = { west, gates, return: returns, roof, practice };
function labelsFor(name, width) {
  const modes = ["smart", "free"];
  if (name === "west")
    return [
      "arrival",
      ...modes.flatMap((m) => [30, 55, 90, 237, 255].map((t) => "west-" + m + "-" + t)),
    ];
  if (name === "gates")
    return [
      "close-0",
      "close-1",
      "close-2",
      "rear-0",
      "rear-1",
      "rear-2",
      ...[0, 1, 2, 3].flatMap((n) => ["meadow", "clouds", "ember"].map((c) => c + "-" + n)),
    ];
  if (name === "return")
    return [
      "nothing earned",
      "pending",
      "durable",
      "denied save",
      "reload-denied",
      "retry",
      "reload-retry",
      ...(width === 390
        ? ["320x568", "360x800", "375x667", "393x852", "430x932", "844x390", "390x844"].map(
            (s) => "rotate-" + s,
          )
        : []),
    ];
  if (name === "roof")
    return modes.flatMap((m) =>
      [
        ...(m === "smart" ? [1777, 1826, 1840, 1909, 1920, 1935, 2013, 2015] : []),
        1834,
        1837,
        1907,
        1908,
        1940,
        1941,
        2014,
        2016,
        2115,
        "turn--1.2",
        "turn-1.15",
      ].map((n) => m + "-" + n),
    );
  if (name === "practice")
    return [
      ...perimeter.map((p) => p[0]),
      ...Object.entries(practiceTicks).flatMap(([route, ticks]) =>
        ticks.map((n) => route + "-" + n),
      ),
    ];
  throw Error("Unknown evidence set " + name);
}

export async function review({
  dir,
  selected,
  build,
  digest,
  identity,
  verifyCapture,
  verifyFrames,
  verifyServer,
  browserOptions,
  reviewOrigin: origin,
}) {
  const browser = await chromium.launch(browserOptions);
  const errors = [],
    frames = [],
    report = {
      ...build,
      browser: browser.version(),
      renderer: "Chromium / SwiftShader",
      selected,
      frames,
      errors,
      cases: {},
    };
  const save = () => writeFileSync(join(dir, "review.json"), JSON.stringify(report, null, 2));
  try {
    for (const name of selected) {
      assert(scenes[name], "Missing case " + name);
      for (const [width, height] of views) {
        const stamp = name + "-" + width + "x" + height;
        const page = await browser.newPage({
          viewport: { width, height },
          hasTouch: width < 1000,
          isMobile: width < 1000,
          deviceScaleFactor: 1,
        });
        page.setDefaultTimeout(45000);
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => {
          if (m.type() === "error" || /Using the fallback/.test(m.text())) errors.push(m.text());
        });
        const start = frames.length;
        const shot = async (label, details = {}) => {
          const file = stamp + "-" + label + ".png";
          const state = await page.evaluate(sample);
          assert.equal(state.keep, "illustrated");
          assert.equal(state.hero, expectedHero().model);
          if (expectedHero().model === "production") assert.equal(state.heroSha256, expectedHero().sha256);
          const pair = {};
          for (const gray of [false, true]) {
            const path = gray ? file.replace(".png", "-gray.png") : file;
            const data = await page.screenshot({
              style: gray ? "html{filter:grayscale(1)!important}" : undefined,
            });
            writeFileSync(join(dir, path), data, { flag: "wx" });
            pair[path] = digest(data);
          }
          frames.push({ name, label, pair, details, ...state });
          save();
          return state;
        };
        await page.addInitScript(() => performance.setResourceTimingBufferSize(2000));
        if (name === "return")
          await page.addInitScript(() => {
            const set = Storage.prototype.setItem;
            Storage.prototype.setItem = function (k, v) {
              if (window.denySave && this === localStorage && k === "starstep-save-v1")
                throw new DOMException("Skykeep QA", "QuotaExceededError");
              return set.call(this, k, v);
            };
          });
        await prepareHero(page);
        await page.goto(origin + "/?diag=1", { waitUntil: "domcontentloaded" });
        await ready(page);
        if (!report.served) {
          report.served = await verifyServer(page);
          report.kit = await page.evaluate(inspectKit);
          report.renderer = await page.evaluate(() => {
            const gl = window.__camQa.canvas.getContext("webgl2"),
              ext = gl.getExtension("WEBGL_debug_renderer_info");
            return ext
              ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
              : gl.getParameter(gl.RENDERER);
          });
        }
        report.cases[stamp] = await scenes[name]({ page, shot, width, height });
        const state = await page.evaluate(sample);
        const record = verifyFrames(dir, stamp, labelsFor(name, width), frames.slice(start));
        verifyCapture({ ...build, ...state, observed: identity().observed, errors, ...record });
        save();
        console.log(stamp, frames.length - start, "color and grayscale pairs");
        await page.close();
      }
    }
    assert.deepEqual(errors, []);
    report.passed = true;
  } catch (e) {
    report.failure = e.message;
    throw e;
  } finally {
    save();
    await browser.close();
  }
}
