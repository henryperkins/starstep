import * as T from "three";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { GameOverlay } from "@/components/game-overlay.tsx";
import { useHud } from "@/game/store.ts";
import sheet from "@/styles.css?inline";
import { World } from "@/game/render.ts";
import { Sim, SAVE_KEY } from "@/game/sim.ts";
import { freezeManifest, signedM2 } from "@/game/graybox-freeze.ts";
import { m2Entry } from "@/game/m2-routes.ts";
import { runReplay } from "@/game/diagnostics.ts";
import { replayDigest } from "@/game/replay-recording.ts";
import { nearRectIntersectsAabb, visualSolidBoxes } from "@/game/view-clip.ts";
import { prepare, preparePaint, readTerrain, requireThat as check } from "./look.mjs";

const encode = JSON.stringify;
async function digest(data) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const result = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(result), (n) => n.toString(16).padStart(2, "0")).join("");
}
function project(camera, xyz) {
  const p = new T.Vector3(...xyz).project(camera);
  return {
    x: ((1 + p.x) * innerWidth) / 2,
    y: ((1 - p.y) * innerHeight) / 2,
    visible: Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1,
  };
}

// Use transformed vertices, including the study critter's existing stride targets.
// These bounds report cropping, not the number of visible silhouette pixels.
function extent(root, camera, instance) {
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  const point = new T.Vector3(),
    mat = new T.Matrix4();
  root.updateWorldMatrix(true, true);
  root.traverseVisible((mesh) => {
    if (!mesh.isMesh) return;
    if (instance !== undefined) mesh.getMatrixAt(instance, mat);
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      mesh
        .getVertexPosition(i, point)
        .applyMatrix4(mat)
        .applyMatrix4(mesh.matrixWorld)
        .project(camera);
      const x = ((1 + point.x) * innerWidth) / 2,
        y = ((1 - point.y) * innerHeight) / 2;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  });
  check([left, right, top, bottom].every(Number.isFinite), "missing mesh " + root.name);
  return {
    left,
    top,
    right,
    bottom,
    inside: left >= 0 && right < innerWidth && top >= 0 && bottom < innerHeight,
  };
}

function hudSurfaces() {
  return [...document.querySelectorAll("[data-hud-surface]")]
    .filter((e) => e.getClientRects().length)
    .map((e) => {
      const { left, right, top, bottom } = e.getBoundingClientRect();
      return {
        label: e.getAttribute("aria-label") || e.textContent.trim(),
        left,
        right,
        top,
        bottom,
      };
    });
}
function covers(surfaces, point) {
  return surfaces
    .filter(
      (s) => point.x >= s.left && point.x <= s.right && point.y >= s.top && point.y <= s.bottom,
    )
    .map((s) => s.label);
}

// Sample the real M01 top all the way across its width. Test visible geometry
// and real HUD rectangles separately from the signed projected target point.
function terrace(world, sim, hud) {
  const { camera, scene } = world,
    { min, max } = sim.solids[1];
  const ray = new T.Raycaster(),
    all = [];
  scene.traverseVisible((o) => {
    if (o.isMesh) all.push(o);
  });
  const result = {
    samples: 0,
    inFrame: 0,
    blockedByHud: 0,
    blockedByMesh: 0,
    visible: 0,
    obstructions: [],
  };
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 5; j++) {
      const at = new T.Vector3(
        min[0] + ((i + 0.5) * (max[0] - min[0])) / 11,
        max[1],
        min[2] + ((j + 0.5) * (max[2] - min[2])) / 5,
      );
      const px = project(camera, at.toArray());
      result.samples++;
      if (!px.visible) continue;
      result.inFrame++;
      if (covers(hud, px).length) {
        result.blockedByHud++;
        continue;
      }
      const d = at.clone().sub(camera.position);
      ray.set(camera.position, d.clone().normalize());
      ray.far = d.length() + 1e-3;
      const hit = ray.intersectObjects(all, false)[0];
      if (hit && hit.point.distanceTo(at) < 1e-3) result.visible++;
      else {
        const enemy = hit
          ? world.enemyRoots.findIndex((root) => root.getObjectById(hit.object.id))
          : -1;
        const by = !hit
          ? "miss"
          : enemy >= 0
            ? sim.enemies[enemy].id
            : world.hero.getObjectById(hit.object.id)
              ? "hero"
              : hit.object === world.coins
                ? "coin"
                : hit.object === world.reds
                  ? "red"
                  : hit.object.geometry.type;
        result.obstructions.push({ column: i, row: j, by });
        result.blockedByMesh++;
      }
    }
  return result;
}

// Count sampled rays that hit the first gold pickup, then classify the
// nearest competing hit from Pip or the unchanged post. This distinguishes
// bounding box overlap from actual obstruction without a mask render.
function coinSightline(world, coin, heroBounds) {
  const { camera, levelRoot, coins, hero } = world;
  const post = levelRoot.children.filter(
    (o) =>
      o.isMesh &&
      o.visible &&
      o.position.x === 0 &&
      o.position.z === 16.2 &&
      ["CylinderGeometry", "BoxGeometry"].includes(o.geometry.type),
  );
  check(post.length === 2, "signed Meadow post");
  const body = [];
  hero.traverseVisible((o) => {
    if (o.isMesh) body.push(o);
  });
  const ray = new T.Raycaster(),
    side = 25;
  const result = { side, hits: 0, post: 0, hero: 0, clearOfBoth: 0 };
  for (let i = 0; i < side; i++)
    for (let j = 0; j < side; j++) {
      const x = coin.left + ((i + 0.5) * (coin.right - coin.left)) / side;
      const y = coin.top + ((j + 0.5) * (coin.bottom - coin.top)) / side;
      ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera);
      ray.far = Infinity;
      const hit = ray.intersectObject(coins, false).find((s) => s.instanceId === 0);
      if (!hit) continue;
      result.hits++;
      ray.far = hit.distance;
      const obstacles = y >= heroBounds.top ? [...post, ...body] : post;
      const block = ray.intersectObjects(obstacles, false)[0];
      if (!block) result.clearOfBoth++;
      else if (post.includes(block.object)) result.post++;
      else result.hero++;
    }
  check(result.hits > 0, "empty coin sightline");
  return result;
}

function lights(scene) {
  const data = [];
  scene.traverseVisible((o) => {
    if (!o.isLight) return;
    const l = {
      type: o.type,
      rgb: o.color.toArray(),
      intensity: o.intensity,
      at: o.position.toArray(),
    };
    if (o.groundColor) l.ground = o.groundColor.toArray();
    if (o.shadow) {
      const { mapSize, bias, normalBias, camera } = o.shadow;
      l.target = o.target.position.toArray();
      l.shadow = {
        size: mapSize.toArray(),
        bias,
        normalBias,
        projection: camera.projectionMatrix.toArray(),
      };
    }
    data.push(l);
  });
  return data;
}

const idle = {
  ...m2Entry,
  tickInputs: [...m2Entry.tickInputs, ...Array.from({ length: 390 }, () => ({ keys: [] }))],
};
function fixed() {
  const sim = new Sim();
  sim.mode = "play";
  sim.load("meadow", false);
  const player = sim.player;
  Object.assign(player.pos, { x: 0, y: 0.58, z: 18 });
  Object.assign(player, { support: 0, grounded: true, yaw: 0, action: "idle" });
  check(player.pos.y - 0.58 === sim.solids[0].max[1] && sim.camPitch === 0.32, "rest pose");
  return sim;
}

export async function mount({ pipBytes, orchardBytes, freeze, referenceMaps }) {
  check(!localStorage.length, "expected disposable empty storage");
  check(
    encode(freezeManifest(signedM2)) === encode(freeze),
    "served simulation does not match signed freeze",
  );
  const meadow = freeze.courses.find((c) => c.id === "meadow");
  document.head.appendChild(document.createElement("style")).textContent = sheet;
  const canvas = document.querySelector("canvas");
  const overlay = createRoot(document.getElementById("overlay"));
  const fonts = await Promise.all([
    document.fonts.load('400 20px "Baloo 2"', "Meadow Rise"),
    document.fonts.load('400 12px "Outfit"', "Hills and hedges"),
    document.fonts.load('600 14px "Outfit"', "Jump 0/11"),
  ]);
  check(
    fonts.every((faces) => faces.length > 0 && faces.every((f) => f.status === "loaded")),
    "signed fonts missing",
  );
  await document.fonts.ready;
  let live = fixed();
  const { tiles, paint, attempts } = await preparePaint(referenceMaps, digest);
  const world = new World(canvas, { random: () => 0.5 });
  world.load(live);
  const { camera, scene, renderer, hero, enemyRoots } = world;
  const gl = renderer.getContext(),
    gpu = gl.getExtension("WEBGL_debug_renderer_info");
  const profile = {
    hudFonts: fonts.flat().map((f) => ({ family: f.family, weight: f.weight, status: f.status })),
    viewport: [innerWidth, innerHeight],
    ratio: renderer.getPixelRatio(),
    dpr: devicePixelRatio,
    buffer: [canvas.width, canvas.height],
    touch: matchMedia("(pointer:coarse)").matches,
    antialias: gl.getContextAttributes().antialias,
    output: renderer.outputColorSpace,
    toneMapping: renderer.toneMapping,
    shadows: renderer.shadowMap.enabled,
    shadowType: renderer.shadowMap.type,
    shadowMap: scene.getObjectByName("sun").shadow.mapSize.toArray(),
    fog: scene.fog.toJSON(),
    ramp: Array.from(world.grad.image.data),
    three: T.REVISION,
    gpu: gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    font: getComputedStyle(document.body).fontFamily,
  };
  check(
    profile.output === T.SRGBColorSpace &&
      profile.toneMapping === T.NoToneMapping &&
      profile.shadows &&
      profile.shadowType === T.PCFShadowMap,
    "renderer profile drift",
  );
  world.sync(live, 1);
  world.render(live);
  const pristine = canvas.toDataURL();
  const pristineCounts = world.renderCounts();
  const read = readTerrain(world);
  const native = encode(read());
  const terrainHash = await digest(native);
  const art = await prepare(world, live, { pipBytes, orchardBytes, tiles });
  const simState = (sim) => encode(sim.replayState());
  const reference = [];
  runReplay(idle, (_s, t, sim) => reference.push(simState(sim)));
  const referenceHash = await digest(reference.join("\n"));
  let tick = 0;
  function follow(sim, dt) {
    const before = simState(sim);
    world.sync(sim, dt);
    art.follow(sim);
    const dbg = world.cameraDebug();
    check(before === simState(sim), "render adapter changed replay state");
    check(
      !visualSolidBoxes(sim.solids).some((b) => nearRectIntersectsAabb(dbg.nearRect, b)),
      "near plane hit",
    );
    return dbg;
  }
  function render(mode) {
    art.select(mode);
    world.render(live);
    check(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, "WebGL error");
    if (mode !== "fit") check(encode(read()) === native, "signed vertex or index drift");
    const cameraInfo = world.cameraDebug();
    check(
      cameraInfo.heroVisible && cameraInfo.landingVisible && world.blob.visible,
      "hidden player or contact",
    );
    const solids = live.solids.map(({ min, max, move }, index) => ({
      index,
      min,
      max,
      move: move ?? null,
    }));
    check(encode(solids) === encode(meadow.solids), "changed ordered support");
    check(
      world.starMeshes[0].visible &&
        !world.starMeshes[3].visible &&
        !world.starRings[3].visible &&
        !world.returnPortal.visible,
      "wrong reward visibility",
    );
    const surfaces = hudSurfaces(),
      target = project(camera, [0, 1.11, -2]),
      landing = world.landingAnchor();
    const contact = project(camera, landing.point);
    const shared = {
      player: live.snapshot(),
      pose: {
        yaw: live.player.yaw,
        cameraYaw: live.camYaw,
        pitch: live.camPitch,
        root: hero.matrixWorld.toArray(),
      },
      camera: cameraInfo,
      view: camera.matrixWorldInverse.toArray(),
      projection: camera.projectionMatrix.toArray(),
      far: camera.far,
      lighting: lights(scene),
      landing,
      contact,
      target,
      firstCoin: Array.from(world.coins.instanceMatrix.array.slice(0, 16)),
      me1: enemyRoots[0].matrixWorld.toArray(),
      crest: project(camera, world.starMeshes[0].position.toArray()),
      crestHud: covers(surfaces, project(camera, world.starMeshes[0].position.toArray())),
      save: localStorage.getItem(SAVE_KEY),
      hud: {
        surfaces,
        touch: !!document.querySelector(".touch-controls")?.getClientRects().length,
        covered: [...covers(surfaces, target), ...covers(surfaces, contact)],
        state: useHud.getState(),
      },
    };
    const { calls, triangles } = world.renderCounts();
    const heroBounds = extent(hero, camera),
      coin = extent(world.coins, camera, 0);
    const variant = {
      calls,
      triangles,
      hero: heroBounds,
      coin,
      pomToCoinBounds: heroBounds.top - coin.bottom,
      coinSightline: coinSightline(world, coin, heroBounds),
      critter: extent(enemyRoots[0], camera),
      terrace: terrace(world, live, surfaces),
    };
    if (mode !== "graybox") {
      const soleY = new T.Vector3(0, art.box.min.y, 0).applyMatrix4(art.pip.matrixWorld).y;
      check(Math.abs(soleY - landing.surfaceY) < 1e-5, "sole height changed");
      variant.soleY = soleY;
    }
    return { shared, variant };
  }

  async function pose(next) {
    tick = next;
    art.select("graybox");
    if (tick) {
      runReplay({ ...idle, tickInputs: idle.tickInputs.slice(0, tick) }, (s, t, sim) => {
        if (s.course === "meadow") follow(sim, 1 / 60);
        check(reference[t - 1] === simState(sim), "pose replay divergence at " + t);
        live = sim;
      });
    } else follow(live, 1);
    flushSync(() => overlay.render(createElement(GameOverlay)));
    await document.fonts.ready;
    check(
      document.querySelector('[aria-label="Pause"]') && useHud.getState().courseId === "meadow",
      "signed HUD missing",
    );
    return { input: tick ? idle.tickInputs[tick - 1] : null, state: await digest(simState(live)) };
  }

  function capture(mode) {
    const before = simState(live);
    const result = render(mode);
    const png = canvas.toDataURL();
    if (!tick && mode === "graybox") check(pristine === png, "baseline contaminated by study");
    check(simState(live) === before, "capture changed gameplay");
    return { ...result, png };
  }

  async function patrol() {
    const states = [],
      samples = [];
    let firstMeadowTick, touchdown;
    art.select("A");
    const final = runReplay(idle, (s, t, sim) => {
      if (s.course === "meadow") {
        firstMeadowTick ??= t;
        follow(sim, 1 / 60);
        if (s.grounded) {
          touchdown ??= t;
          samples.push({ tick: t, ...extent(art.actors[0], camera) });
        }
      }
      const state = simState(sim);
      check(reference[t - 1] === state, "patrol replay divergence at " + t);
      states.push(state);
    });
    const inside = samples.filter((s) => s.inside).length;
    const outside = (s) =>
      s.left >= innerWidth || s.right < 0 || s.top >= innerHeight || s.bottom < 0;
    return {
      entryDigest: replayDigest(m2Entry.tickInputs),
      extendedDigest: replayDigest(idle.tickInputs),
      firstMeadowTick,
      touchdown,
      referenceTicks: reference.length,
      checkedStates: states.length,
      stateHash: await digest(states.join("\n")),
      referenceHash,
      final,
      patrol: {
        samples: samples.length,
        inside,
        firstCrop: samples.find((s) => !s.inside)?.tick ?? null,
        fullyOutside: samples.filter(outside).length,
        firstOutside: samples.find(outside)?.tick ?? null,
        firstReentry:
          samples.find((s, i) => i > 0 && !outside(s) && outside(samples[i - 1]))?.tick ?? null,
        firstReturn:
          samples.find((s, i) => i > 0 && s.inside && !samples[i - 1].inside)?.tick ?? null,
        entry: samples.find((s) => s.tick === 305),
      },
    };
  }

  function finish() {
    overlay.unmount();
    art.dispose();
    world.dispose();
    const memory = { ...renderer.info.memory };
    check(!memory.geometries && !memory.textures, "leaked geometry or texture " + encode(memory));
    return memory;
  }
  window.arrival = { pose, capture, patrol, finish };
  return {
    profile,
    terrainHash,
    pristineCounts,
    bounds: art.bounds,
    anchors: art.anchors,
    paint,
    paintAttempts: attempts,
    pipBounds: art.box,
    entry: idle.tickInputs,
    solids: meadow.solids,
  };
}
