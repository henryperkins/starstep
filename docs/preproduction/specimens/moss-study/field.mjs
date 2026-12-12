// Detached views of the real game world. The production renderer and Sim remain unmodified.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { GameOverlay } from "../../../../src/components/game-overlay.tsx";
import { useHud } from "../../../../src/game/store.ts";
import sheet from "../../../../src/styles.css?inline";
import { World } from "../../../../src/game/render.ts";
import { Sim } from "../../../../src/game/sim.ts";
import { runReplay } from "../../../../src/game/diagnostics.ts";
import { m2Entry } from "../../../../src/game/m2-routes.ts";
import { enemyBody } from "../../../../src/game/course-rules.ts";
import { nearRectIntersectsAabb, visualSolidBoxes } from "../../../../src/game/view-clip.ts";
import { buildStudy } from "../field-study/forms.mjs";
import { meadowTop, revised } from "../meadow-pass/materials.mjs";
import { play } from "../meadow-pass/trails.mjs";
import { sod, bank, sky } from "./landscape.mjs";
import { check } from "./studio.mjs";

async function load(model) {
  const bytes = Uint8Array.from(atob(model), (c) => c.charCodeAt(0));
  return (await new GLTFLoader().parseAsync(bytes.buffer, "")).scene;
}

const hold = (count, ...keys) => Array.from({ length: count }, () => ({ keys }));
function encounter(action, observe) {
  const ticks = [
    ...m2Entry.tickInputs,
    ...hold(22),
    ...hold(42, "KeyD", "KeyW"),
    ...hold(15, "KeyW"),
    ...hold(38, "KeyW", ...(action === "stomp" ? ["Space"] : [])),
    ...hold(69),
  ];
  const events = [];
  let hit = 0,
    hidden = 0;
  const end = runReplay({ ...m2Entry, tickInputs: ticks }, (s, t, live) => {
    if (s.course !== "meadow") return;
    const e = live.enemies[0];
    if (!hit && (!e.alive || s.health < 8)) hit = t;
    if (!hidden && e.deadT >= 0.8) hidden = t;
    if (
      [323, 339, 368, 372, 375, 381, 387, 398, 423, 445].includes(t) ||
      hit === t ||
      hidden === t
    ) {
      events.push({
        t,
        action: s.action,
        health: s.health,
        x: s.x,
        y: s.y,
        z: s.z,
        me1: { x: e.x, y: e.y, z: e.z, alive: e.alive, deadT: e.deadT },
        bounds: enemyBody(e),
      });
    }
    observe(s, t, live);
  });
  check(
    action === "stomp"
      ? hit === 375 && hidden > 0 && end.health === 8
      : hit === 372 && !hidden && events.some((e) => e.health === 6 && e.action === "hurt"),
    action + " route",
  );
  return { hit, hidden, events, end };
}

export async function field({ heroData, modelsData, orientation, quick }) {
  document.head.appendChild(document.createElement("style")).textContent = sheet;
  const movie = orientation === "motion",
    desktop = orientation === "desktop";
  const canvas = document.body.appendChild(document.createElement("canvas"));
  canvas.style.cssText = "display:block;width:100vw;height:100vh";
  const world = new World(canvas, { random: () => 0.5 }),
    sim = new Sim();
  sim.load("meadow", false);
  sim.mode = "play";
  world.load(sim);
  const { renderer, scene, camera, hero, grad, levelRoot, enemyRoots } = world;
  const gl = renderer.getContext(),
    debug = gl.getExtension("WEBGL_debug_renderer_info");
  const report = {
    orientation,
    viewport: [innerWidth, innerHeight],
    buffer: [canvas.width, canvas.height],
    dpr: devicePixelRatio,
    ratio: renderer.getPixelRatio(),
    shadow: scene.getObjectByName("sun").shadow.mapSize.toArray(),
    gpu: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
    three: T.REVISION,
    anchors: [],
    samples: 0,
    frames: [],
    routes: {},
  };
  const resources = new Set();
  const own = (x) => {
    resources.add(x);
    return x;
  };
  const overlays = new Map(),
    pending = [];
  const save = (name, image) => pending.push(window.record(name + ".png", image.toDataURL()));
  function texture(image, repeat = true) {
    const tex = own(new T.CanvasTexture(image));
    tex.colorSpace = T.SRGBColorSpace;
    if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }
  const toon = (map, vertexColors = true) =>
    own(new T.MeshToonMaterial({ map, gradientMap: grad, vertexColors }));
  const pip = (await load(heroData)).getObjectByName("Pip");
  own(pip.material);
  own(pip.material.map);
  pip.material = toon(pip.material.map, false);
  pip.castShadow = true;
  hero.children.forEach((o) => (o.visible = false));
  hero.add(pip);

  const { groups, bounds } = buildStudy(world, sim);
  check(bounds.length === 20, "support count");
  report.bounds = bounds;
  const switches = [];
  for (const { role, geometry } of groups) {
    const geo = role === "meadow" ? meadowTop(geometry) : geometry;
    if (geo !== geometry) geometry.dispose();
    const prior = toon(texture(revised[role]()));
    const item = new T.Mesh(geo, prior);
    item.castShadow = item.receiveShadow = true;
    scene.add(item);
    if (role === "sod" || role === "bank") {
      const surface = (role === "sod" ? sod : bank)();
      if (desktop) save("paint-" + role, surface);
      const fresh = toon(texture(surface));
      switches.push((on) => (item.material = on ? fresh : prior));
    }
  }
  const backdrop = scene.children.find((o) => o.material === world.skyMat);
  const panorama = sky();
  const clouds = own(
    new T.MeshBasicMaterial({
      map: texture(panorama, false),
      side: T.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  if (desktop) save("paint-horizon", panorama);
  switches.push((on) => (backdrop.material = on ? clouds : world.skyMat));
  const library = await load(modelsData);
  const source = library.getObjectByName("MossCritter");
  const ink = toon(own(source.material.map));
  library.traverse((o) => {
    if (o.isMesh) {
      own(o.geometry);
      own(o.material);
      check(o.material.map === ink.map, "shared atlas");
    }
  });
  const actors = enemyRoots.map((root) => {
    const old = root.children.slice();
    const critter = new T.Mesh(source.geometry, ink);
    critter.castShadow = true;
    root.add(critter);
    switches.push((on) => {
      critter.visible = on;
      old.forEach((o) => (o.visible = !on));
    });
    return critter;
  });
  check(actors.length === 4, "actor count");
  // All ten decoration anchors come directly from the sim. No surface is generated
  // at the actor position, and the original world still controls visibility and AI.
  const slots = [
    "Tiered",
    "Low",
    "Narrow",
    "Tiered",
    "Narrow",
    "Low",
    "Tiered",
    "Shrub",
    "Shrub",
    "Hedge",
  ];
  const props = sim.level.props.filter((p) => p.k === "tree" || p.k === "bush");
  check(props.length === slots.length, "review anchor assignments");
  function support(p) {
    return bounds.find(
      (b) =>
        Math.abs(b.max[1] - p.y) < 1e-6 &&
        p.x >= b.min[0] &&
        p.x <= b.max[0] &&
        p.z >= b.min[2] &&
        p.z <= b.max[2],
    );
  }
  const rejected = props.filter((p) => !support(p));
  check(
    rejected.length === 2 && rejected.every((p) => p.k === "tree" && [7.2, 7.4].includes(p.x)),
    "review ground contacts",
  );
  for (const name of new Set(slots)) {
    const places = props
      .filter((p, i) => slots[i] === name)
      .sort((a, b) => Number(!support(a)) - Number(!support(b)));
    const batch = new T.InstancedMesh(library.getObjectByName(name).geometry, ink, places.length);
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
    const grounded = places.filter(support).length;
    switches.push((on) => {
      batch.visible = !!on;
      batch.count = on === "all" ? places.length : grounded;
    });
    places.forEach(({ k, x, y, z, s = 1 }, i) => {
      const old = levelRoot.children.filter(
        (o) =>
          o.isMesh &&
          o.position.x === x &&
          o.position.z === z &&
          (k === "tree" ? ["CylinderGeometry", "ConeGeometry"] : ["SphereGeometry"]).includes(
            o.geometry.type,
          ),
      );
      check(old.length === (k === "tree" ? 4 : 1), name + " anchor");
      switches.push((on) => old.forEach((o) => (o.visible = !on)));
      const mat = new T.Matrix4().makeScale(s, s, s).setPosition(x, y, z);
      batch.setMatrixAt(i, mat);
      const surface = support({ x, y, z });
      const margin = surface
        ? Math.min(x - surface.min[0], surface.max[0] - x, z - surface.min[2], surface.max[2] - z)
        : null;
      report.anchors.push({ k, name, x, y, z, s, support: surface?.index ?? null, margin });
    });
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingSphere();
  }
  function setStudy(on) {
    for (const apply of switches) apply(on);
  }
  setStudy(true);
  const patrol = [];
  function projectedActor(tick) {
    const actor = actors[0],
      point = new T.Vector3();
    actor.updateWorldMatrix(true, false);
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    for (let i = 0; i < actor.geometry.attributes.position.count; i++) {
      actor.getVertexPosition(i, point).applyMatrix4(actor.matrixWorld).project(camera);
      const x = ((1 + point.x) * innerWidth) / 2,
        y = ((1 - point.y) * innerHeight) / 2;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    return {
      tick,
      left,
      right,
      top,
      bottom,
      inside: left >= 0 && right < innerWidth && top >= 0 && bottom < innerHeight,
    };
  }
  function sync(live, dt = 1 / 60) {
    world.sync(live, dt);
    hero.position.copy(live.player.pos);
    hero.scale.setScalar(1);
    hero.rotation.set(0, live.player.yaw + Math.PI, 0);
    actors.forEach((o, i) => {
      const e = live.enemies[i],
        root = enemyRoots[i];
      const swing = e.alive ? Math.sin(live.time * 7) : 0;
      o.morphTargetInfluences[0] = Math.max(0, -swing);
      o.morphTargetInfluences[1] = Math.max(0, swing);
      check(
        root.position.distanceTo(new T.Vector3(e.x, e.y, e.z)) < 1e-8 &&
          root.visible === e.deadT < 0.8 &&
          (e.alive ? root.scale.y === 1 : root.scale.y <= 0.4),
        "presentation drift",
      );
    });
    const info = world.cameraDebug();
    check(
      !visualSolidBoxes(live.solids).some((b) => nearRectIntersectsAabb(info.nearRect, b)),
      "near plane",
    );
    report.samples++;
    return info;
  }
  function render(live) {
    world.render(live);
    check(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, "WebGL");
  }
  function frame(id, live, info, { pair = false, hud = false, tick } = {}) {
    const stem = id + "-" + orientation;
    const { eye, look, eyeDist, fov, heroVisible, landingVisible } = info;
    check(heroVisible && fov === 52, stem + " camera");
    const shot = { id, eye, look, eyeDist, fov, heroVisible, landingVisible, tick };
    const modes = pair ? ["before", "study"] : ["study"];
    if (id.startsWith("ART-MR-V04")) modes.splice(1, 0, "all");
    for (const mode of modes) {
      setStudy(mode === "all" ? "all" : mode === "study");
      render(live);
      shot[mode] = world.renderCounts();
      const name = stem + "-" + mode;
      save(name, canvas);
      if (hud && mode === "study") overlays.set(name, { ...useHud.getState() });
    }
    report.frames.push(shot);
  }
  function pose(name, x, y, z, yaw = 0, pitch = 0.32) {
    Object.assign(sim.player.pos, { x, y, z });
    Object.assign(sim.player, { grounded: true, yaw, invuln: 0, action: "idle" });
    Object.assign(sim, { camYaw: yaw, moveYaw: yaw, camPitch: pitch, snapCam: true, shake: 0 });
    frame(name, sim, sync(sim, 1), { pair: true });
  }
  if (!movie) {
    if (desktop) {
      pose("ART-MR-V01-rest", 0, 0.58, 18);
      // Field portraits use an independent camera. These are explicitly outside the shot matrix.
      for (const [id, x, y, z, dx] of [
        ["front", -0.43, 0.68, 1.32, 0.08],
        ["profile", 1, 0.78, 0.96, 0.02],
        ["wide", -0.69, 0.96, 1.89, -0.31],
      ]) {
        const e = sim.enemies[0],
          lens = new T.PerspectiveCamera(43, camera.aspect, 0.05, 240);
        lens.position.set(e.x + x, y, e.z + z);
        lens.lookAt(e.x + dx, e.y + 0.023, e.z);
        renderer.render(scene, lens);
        save("study-portrait-" + id, canvas);
      }
      pose("ART-MR-V01-trail", 1.1, 0.58, 12.1, -0.34);
      pose("ART-MR-V02-edge", 0, 0.58, 5.4, 0.05);
      pose("ART-MR-V04-hedge", 9.6, 0.73, 0.2, -0.17, 0.36);
      pose("ART-MR-V04-return", 11.1, 0.73, -8.1, Math.PI - 0.31, 0.4);
    }
    report.routes.arrival = play("idle", (live, s, tick) => {
      const info = sync(live);
      if (tick >= 275) patrol.push(projectedActor(tick));
      if (tick === 305) frame("ART-MR-V01-entry", live, info, { pair: true, tick, hud: true });
      if (orientation === "portrait" && [275, 365].includes(tick))
        frame("ART-MR-V01-t" + tick, live, info, { tick });
    });
    report.patrol = {
      samples: patrol.length,
      inside: patrol.filter((s) => s.inside).length,
      entry: patrol.find((s) => s.tick === 305),
      firstCrop: patrol.find((s) => !s.inside)?.tick ?? null,
      firstReturn: patrol.find((s, i) => i > 0 && s.inside && !patrol[i - 1].inside)?.tick ?? null,
    };
    check(report.patrol.entry.inside && patrol.length === 375, "arrival");
    if (!quick)
      report.routes.crossing = play("success", (live, s, tick) => {
        const info = sync(live);
        if ([585, 604].includes(tick))
          frame("ART-MR-V08-" + tick, live, info, { tick, hud: tick === 604 });
      });
  }
  if ((desktop && !quick) || movie) {
    for (const action of ["stomp", "hurt"]) {
      report.routes[action] = encounter(action, (s, tick, live) => {
        const info = sync(live);
        if (movie) {
          if (tick >= 279 && tick <= 444 && tick % 3 === 0) {
            render(live);
            const name = "ART-PIP-V05-" + action + "-" + tick + ".jpg";
            pending.push(window.record(name, canvas.toDataURL("image/jpeg", 0.96)));
          }
        } else if (
          (action === "stomp" ? [339, 368, 375, 381, 423] : [372, 387, 398]).includes(tick)
        ) {
          frame("ART-PIP-V05-" + action + "-" + tick, live, info, {
            tick,
            hud: tick === 372 || tick === 375,
          });
        }
      });
    }
  }
  setStudy(false);
  world.dispose();
  resources.forEach((r) => r.dispose());
  canvas.remove();
  report.disposed = { ...renderer.info.memory };
  check(
    !report.disposed.geometries && !report.disposed.textures,
    "world disposal " + JSON.stringify(report.disposed),
  );
  await Promise.all(pending);
  const bg = document.body.appendChild(document.createElement("img"));
  bg.style.cssText = "width:100vw;height:100vh";
  const overlay = createRoot(document.body.appendChild(document.createElement("div")));
  window.mountShot = async (name, src) => {
    bg.src = src;
    await bg.decode();
    flushSync(() => {
      useHud.setState(overlays.get(name));
      overlay.render(createElement(GameOverlay));
    });
    await document.fonts.ready;
    check(document.querySelector('[aria-label="Pause"]'), "HUD");
    if (!desktop)
      check(
        document.querySelector(".touch-controls").getBoundingClientRect().height > 0,
        "controls",
      );
  };
  return { ...report, overlays: [...overlays.keys()] };
}
