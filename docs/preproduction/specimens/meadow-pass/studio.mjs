// Temporary renderer only. Reuse the original support checks and unmodified
// game, including its overlay and camera. No new client entry point.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { GameOverlay } from "../../../../src/components/game-overlay.tsx";
import { useHud } from "../../../../src/game/store.ts";
import sheet from "../../../../src/styles.css?inline";
import { World } from "../../../../src/game/render.ts";
import { Sim, TUNE } from "../../../../src/game/sim.ts";
import { nearRectIntersectsAabb, visualSolidBoxes } from "../../../../src/game/view-clip.ts";
import { buildStudy } from "../field-study/forms.mjs";
import { paints } from "../field-study/paint.mjs";
import { meadowTop, revised, coinFace } from "./materials.mjs";
import { play } from "./trails.mjs";

function check(value, message) {
  if (!value) throw Error(message);
}
const roughness = {
  meadow: 0.72,
  bank: 0.88,
  sod: 0.8,
  timber: 0.85,
  grain: 0.85,
  tablet: 0.9,
  limestone: 0.9,
};
const compare = ["prior", "A", "B"];

// Use the mesh vertices after the instance and world transforms. This sees
// the rotating coin's narrow edge and the whole critter, including its feet.
function extent(root, camera, instance) {
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  const p = new T.Vector3(),
    m = new T.Matrix4();
  root.updateWorldMatrix(true, true);
  root.traverseVisible((o) => {
    if (!o.isMesh) return;
    const positions = o.geometry.attributes.position;
    if (instance !== undefined) o.getMatrixAt(instance, m);
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i)
        .applyMatrix4(m)
        .applyMatrix4(o.matrixWorld)
        .project(camera);
      const x = ((1 + p.x) * innerWidth) / 2,
        y = ((1 - p.y) * innerHeight) / 2;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  });
  return { left, right, top, bottom };
}

export async function capture({ model, course, orientation, saveMaps }) {
  document.head.appendChild(document.createElement("style")).textContent = sheet;
  const desktop = orientation === "desktop",
    keep = course === "keep";
  const sim = new Sim();
  sim.load(course, false);
  sim.mode = "play";
  const canvas = document.body.appendChild(document.createElement("canvas"));
  canvas.style.cssText = "display:block;width:100vw;height:100vh";
  const world = new World(canvas, { random: () => 0.5 });
  world.load(sim);
  const { renderer, grad, hero, scene, camera } = world;
  const gl = renderer.getContext(),
    debug = gl.getExtension("WEBGL_debug_renderer_info");
  const { groups, bounds } = buildStudy(world, sim);
  const result = {
    course,
    orientation,
    bounds,
    profile: {
      viewport: [innerWidth, innerHeight],
      buffer: [canvas.width, canvas.height],
      dpr: devicePixelRatio,
      ratio: renderer.getPixelRatio(),
      shadow: scene.getObjectByName("sun").shadow.mapSize.toArray(),
      gpu: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
      three: T.REVISION,
      antialias: gl.getContextAttributes().antialias,
      toneMapping: renderer.toneMapping,
    },
    frames: [],
    routes: {},
    cameraSamples: 0,
  };
  const gltf = await new GLTFLoader().parseAsync(
    Uint8Array.from(atob(model), (c) => c.charCodeAt(0)).buffer,
    "",
  );
  const pip = gltf.scene.getObjectByName("Pip");
  const matte = pip.material;
  check(pip.geometry.index.count / 3 === 10376, "wrong hero");
  const toon = new T.MeshToonMaterial({ map: matte.map, gradientMap: grad });
  hero.children.forEach((c) => (c.visible = false));
  hero.add(pip);
  pip.castShadow = true;
  const pending = [],
    overlays = new Map(),
    items = [],
    resources = new Set([toon, matte, matte.map, pip.geometry]);
  const label = sim.level.doors.find((d) => d.course === "meadow")?.label;
  const record = (name, surface) => pending.push(window.record(name + ".png", surface.toDataURL()));
  const recipe = {};
  for (const { role, geometry } of groups) {
    const refined = role === "meadow" ? meadowTop(geometry) : geometry;
    const textures = new Map();
    const versions = {};
    for (const mode of compare) {
      const make = (mode === "prior" ? paints : revised)[role];
      if (!textures.has(make)) {
        const image = make(label);
        const map = new T.CanvasTexture(image);
        map.colorSpace = T.SRGBColorSpace;
        if (role !== "tablet") map.wrapS = map.wrapT = T.RepeatWrapping;
        map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        textures.set(make, map);
        resources.add(map);
        if (saveMaps && make === revised[role] && make !== paints[role])
          record("tile-" + role, image);
      }
      const base = { map: textures.get(make), color: 0xffffff, vertexColors: true };
      const material =
        mode === "B"
          ? new T.MeshStandardMaterial({ ...base, roughness: roughness[role], metalness: 0 })
          : new T.MeshToonMaterial({ ...base, gradientMap: grad });
      versions[mode] = { geometry: mode === "prior" ? geometry : refined, material };
      resources.add(material);
    }
    const mesh = new T.Mesh(refined, versions.A.material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    resources.add(geometry);
    resources.add(refined);
    recipe[role] = {
      triangles: refined.attributes.position.count / 3,
      roughnessB: roughness[role],
    };
    items.push({ mesh, versions });
  }
  result.recipe = recipe;
  function sync(live, dt) {
    world.sync(live, dt);
    // Pip remains a static reference. Retain player heading and contact,
    // omitting the procedural fallback's bob, squash and action pitch.
    const p = live.player;
    hero.position.copy(p.pos);
    hero.scale.setScalar(1);
    hero.rotation.set(0, p.yaw + Math.PI, 0);
    const info = world.cameraDebug();
    check(
      !visualSolidBoxes(live.solids).some((b) => nearRectIntersectsAabb(info.nearRect, b)),
      "near plane",
    );
    result.cameraSamples++;
    return info;
  }
  function framing() {
    const me1 = extent(world.enemyRoots[0], camera);
    const coin = extent(world.coins, camera, 0);
    const player = extent(pip, camera);
    return {
      me1,
      coin,
      player,
      gap: player.top - coin.bottom,
      inside: me1.left > 0 && me1.right < innerWidth && me1.top > 0 && me1.bottom < innerHeight,
    };
  }
  function frame(name, live, info, { modes = ["A"], hud = false, entry = false, tick } = {}) {
    const { eye, look, eyeDist, fov, heroVisible, landingVisible, landingY } = info;
    const stem = name + "-" + orientation;
    const shot = {
      name: stem,
      tick,
      eye,
      look,
      eyeDist,
      fov,
      heroVisible,
      landingVisible,
      landingY,
    };
    if (entry) shot.framing = framing();
    check(heroVisible && fov === 52, stem + " camera");
    pip.updateWorldMatrix(true, true);
    const bottom = new T.Box3().setFromObject(pip, true).min.y;
    check(
      Math.abs(bottom - live.player.pos.y + TUNE.halfY) < 1e-5,
      stem + " sole " + bottom + " vs " + (live.player.pos.y - TUNE.halfY),
    );
    for (const mode of modes) {
      pip.material = mode === "B" ? matte : toon;
      for (const { mesh, versions } of items) Object.assign(mesh, versions[mode]);
      world.render(live);
      check(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, "WebGL error");
      shot[mode] = world.renderCounts();
      const file = stem + "-" + mode;
      record(file, canvas);
      if (hud && mode === "A") overlays.set(file, { ...useHud.getState() });
    }
    if (shot.B)
      check(
        shot.A.calls === shot.B.calls && shot.A.triangles === shot.B.triangles,
        "material parity",
      );
    result.frames.push(shot);
  }

  function pose(name, x, y, z, yaw = 0, pitch = 0.32) {
    const p = sim.player;
    Object.assign(p.pos, { x, y, z });
    Object.assign(p.vel, { x: 0, y: 0, z: 0 });
    Object.assign(p, { grounded: true, yaw: 0, invuln: 0, action: "idle" });
    Object.assign(sim, { camYaw: yaw, moveYaw: yaw, camPitch: pitch, snapCam: true, shake: 0 });
    const info = sync(sim, 1);
    frame(name, sim, info, { entry: name === "ART-MR-V01-fixture", modes: compare });
  }
  if (keep) pose("ART-SK-V04-G1", -8, 0.58, -6);
  else {
    pose("ART-MR-V01-fixture", 0, 0.58, 18);
    if (desktop) {
      pose("ART-MR-V02-crown", 0, 0.58, 5.4, 0.05);
      pose("ART-MR-V03-deck", -8, 2.08, 14, 0.58, 0.67);
      pose("ART-PIP-V04-wall", -6.32, 0.58, -2, -Math.PI / 2);
    }
    const steps = { 566: "approach", 585: "launch", 596: "air", 604: "contact", 629: "brake" };
    for (const name of ["idle", "success", "miss", "coins"]) {
      const patrol = [];
      result.routes[name] = play(name, (live, s, tick) => {
        const info = sync(live, 1 / 60);
        if (name === "idle") {
          if (tick >= 275) {
            const { me1, inside, gap } = framing();
            patrol.push({ tick, right: me1.right, inside, gap });
          }
          if ([275, 305, 335, 365].includes(tick)) {
            frame("ART-MR-V01-t" + tick, live, info, {
              entry: true,
              tick,
              hud: tick === 305,
              modes: tick === 305 ? ["A", "B"] : ["A"],
            });
          }
          if (tick === 305 && orientation !== "landscape") {
            // Optional sign-legibility trial only. Keep the altar anchor and
            // reward rules. Restore the original meshes before any further tick.
            const post = live.level.props.find((p) => p.k === "post");
            const pieces = world.levelRoot.children.filter(
              (o) =>
                o.position.x === post.x &&
                o.position.z === post.z &&
                o.isMesh &&
                !o.isInstancedMesh &&
                o.position.y < 1,
            );
            check(pieces.length === 2, "post parts");
            const ratio = 0.58 / 0.96;
            const starts = pieces.map((o) => o.position.y);
            pieces.forEach((o) => {
              o.scale.y = ratio;
              o.position.y *= ratio;
            });
            frame("ART-MR-V01-low-post", live, info, { tick, entry: true });
            const original = world.coins.material;
            const tile = coinFace();
            if (saveMaps) record("tile-coin", tile);
            const map = new T.CanvasTexture(tile);
            map.colorSpace = T.SRGBColorSpace;
            const sample = new T.MeshToonMaterial({ map, gradientMap: grad, emissive: 0x39210a });
            world.coins.material = sample;
            frame("ART-MR-V01-rim", live, info, { tick, entry: true });
            world.coins.material = original;
            resources.add(map);
            resources.add(sample);
            pieces.forEach((o, i) => {
              o.scale.y = 1;
              o.position.y = starts[i];
            });
          }
        } else if (name === "coins" && tick === 324 && orientation === "portrait") {
          frame("ART-MR-V01-collected", live, info, { tick, hud: true });
        } else if (name === "success" && steps[tick]) {
          frame("ART-MR-V08-" + steps[tick], live, info, {
            tick,
            hud: tick === 585 || tick === 604,
            modes: desktop && tick === 585 ? compare : ["A"],
          });
        } else if (name === "miss" && [609, 621].includes(tick)) {
          frame("ART-MR-V08-" + (tick === 609 ? "miss" : "catch"), live, info, { tick });
        }
      });
      if (name === "idle") {
        result.patrol = {
          range: [275, 649],
          inside: patrol.filter((p) => p.inside).length,
          firstCrop: patrol.find((p) => !p.inside)?.tick ?? null,
          firstReturn:
            patrol.find((p, i) => p.inside && i > 0 && !patrol[i - 1].inside)?.tick ?? null,
          coinClear: patrol.filter((p) => p.gap > 0).length,
          gapRange: [Math.min(...patrol.map((p) => p.gap)), Math.max(...patrol.map((p) => p.gap))],
        };
      }
    }
  }
  pip.removeFromParent();
  for (const { mesh } of items) mesh.removeFromParent();
  for (const r of resources) r.dispose();
  world.dispose();
  canvas.remove();
  result.disposed = { ...renderer.info.memory };
  check(!result.disposed.geometries && !result.disposed.textures, "resources");
  await Promise.all(pending);
  // Replay the captured HUD state over the exact A frame, never a hand-drawn UI.
  const backdrop = document.body.appendChild(document.createElement("img"));
  backdrop.style.cssText = "width:100vw;height:100vh";
  const overlay = createRoot(document.body.appendChild(document.createElement("div")));
  window.mountShot = async (name, data) => {
    backdrop.src = data;
    await backdrop.decode();
    flushSync(() => {
      useHud.setState(overlays.get(name));
      overlay.render(createElement(GameOverlay));
    });
    await document.fonts.ready;
    check(document.querySelector('[aria-label="Pause"]'), "missing HUD");
    check(
      desktop || document.querySelector(".touch-controls").getBoundingClientRect().height > 0,
      "touch",
    );
  };
  return { ...result, overlays: [...overlays.keys()] };
}
