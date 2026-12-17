// Browser fixture. Authoritative game imports resolve ONLY in the signed checkout.
import * as T from "three";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { GameOverlay } from "@/components/game-overlay.tsx";
import { useHud } from "@/game/store.ts";
import css from "@/styles.css?inline";
import { freezeManifest, signedM2 } from "@/game/graybox-freeze.ts";
import { runReplay, applyCrestCommand } from "@/game/diagnostics.ts";
import { replayDigest } from "@/game/replay-recording.ts";
import { Sim, SAVE_KEY } from "@/game/sim.ts";
import { Input } from "@/game/input.ts";
import { World } from "@/game/render.ts";
import { nearRectIntersectsAabb, visualSolidBoxes } from "@/game/view-clip.ts";
import { prepare, preparePaint, readTerrain, requireThat as check } from "./look.mjs";
import { trials } from "./variants.mjs";
import { markerPixels, surfaces, landmarks, footprint, extent, pickup } from "./sightlines.mjs";
import { variants, filmFrame, shots } from "./routes.mjs";

const pack = JSON.stringify;
async function digest(data) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function lightRig(scene) {
  const lights = [];
  scene.traverseVisible((o) => {
    if (!o.isLight) return;
    lights.push({
      type: o.type,
      color: o.color.toArray(),
      at: o.position.toArray(),
      intensity: o.intensity,
      ground: o.groundColor?.toArray(),
      target: o.target?.position.toArray(),
      shadow: o.shadow && {
        size: o.shadow.mapSize.toArray(),
        bias: o.shadow.bias,
        normal: o.shadow.normalBias,
        projection: o.shadow.camera.projectionMatrix.toArray(),
      },
    });
  });
  return lights;
}

// Mirror diagnostics.runReplay so that a browser screenshot can be awaited without
// advancing the game. Check the full state before and after every sync against the real runner.
function step(sim, input, record) {
  if (record.menu) {
    check(sim.pauseAction(record.menu), "Invalid menu action");
    input.cancelAll();
  }
  if (record.command) {
    check(applyCrestCommand(sim, record.command), "Invalid crest action");
    input.cancelAll();
  }
  const before = [sim.mode, sim.level.id, sim.pendingConfirm];
  input.applyReplayKeys(record.keys);
  input.beginFrame();
  sim.step(1 / 60, true, input);
  if (sim.mode !== before[0] || sim.level.id !== before[1] || sim.pendingConfirm !== before[2])
    input.cancelAll();
  input.clearEdges();
}
function facts(world, sim, hud) {
  const { hero, camera, scene } = world;
  const dbg = world.cameraDebug();
  const player = sim.snapshot();
  const coins = (m) => Array.from(m.instanceMatrix.array.slice(0, m.count * 16));
  return {
    player,
    save: localStorage.getItem(SAVE_KEY),
    camera: dbg,
    pose: {
      yaw: sim.player.yaw,
      camYaw: sim.camYaw,
      pitch: sim.camPitch,
      root: hero.matrixWorld.toArray(),
    },
    view: camera.matrixWorldInverse.toArray(),
    projection: camera.projectionMatrix.toArray(),
    far: camera.far,
    landing: world.landingAnchor(),
    lights: lightRig(scene),
    fog: scene.fog.toJSON(),
    coinMatrices: coins(world.coins),
    redMatrices: coins(world.reds),
    actors: world.enemyRoots.map((o) => [o.visible, ...o.matrixWorld.toArray()]),
    stars: world.starMeshes.map((o, i) => [
      o.visible,
      world.starRings[i].visible,
      ...o.matrixWorld.toArray(),
    ]),
    hud: {
      state: useHud.getState(),
      surfaces: hud,
      touch: !!document.querySelector(".touch-controls")?.getClientRects().length,
    },
  };
}
function profile(world, canvas) {
  const { renderer, scene } = world,
    gl = renderer.getContext(),
    info = gl.getExtension("WEBGL_debug_renderer_info");
  return {
    viewport: [innerWidth, innerHeight],
    buffer: [canvas.width, canvas.height],
    dpr: devicePixelRatio,
    ratio: renderer.getPixelRatio(),
    touch: matchMedia("(pointer:coarse)").matches,
    antialias: gl.getContextAttributes().antialias,
    output: renderer.outputColorSpace,
    toneMapping: renderer.toneMapping,
    shadows: renderer.shadowMap.enabled,
    shadowType: renderer.shadowMap.type,
    shadowMap: scene.getObjectByName("sun").shadow.mapSize.toArray(),
    ramp: Array.from(world.grad.image.data),
    three: T.REVISION,
    gpu: gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
  };
}
export async function mount({
  label,
  route,
  replay,
  parts,
  pipBytes,
  orchardBytes,
  freeze,
  maps,
  coinHash,
  quick,
}) {
  check(!localStorage.length && replay.startSave === null, "Disposable empty start");
  check(pack(freezeManifest(signedM2)) === pack(freeze), "Signed freeze mismatch");
  const course = freeze.courses.find((c) => c.id === "meadow");
  document.head.appendChild(document.createElement("style")).textContent = css;
  const canvas = document.querySelector("canvas");
  const fonts = await Promise.all([
    document.fonts.load('600 20px "Baloo 2"'),
    document.fonts.load('400 12px "Outfit"'),
    document.fonts.load('600 14px "Outfit"'),
  ]);
  check(
    fonts.every((s) => s.length && s.every((f) => f.status === "loaded")),
    "HUD fonts missing",
  );
  await document.fonts.ready;
  const overlay = createRoot(document.getElementById("overlay"));
  const { tiles, attempts } = await preparePaint(maps, digest);
  const reference = [],
    states = [],
    frameHashes = {},
    perTick = [],
    contactSeries = [];
  runReplay(replay, (_s, t, sim) => (reference[t - 1] = pack(sim.replayState())));
  const controlHash = await digest(reference.join("\n"));
  localStorage.clear();
  const sim = new Sim(),
    input = new Input();
  const world = new World(canvas, { random: () => 0.5 });
  const { renderer, camera } = world,
    gl = renderer.getContext();
  let art,
    trial,
    terrain,
    terrainHash,
    read,
    tick = 0,
    nativePng,
    current,
    nearChecks = 0;
  const firstTick = ["hedge", "west"].includes(route) ? 911 : 259;
  const settings = profile(world, canvas);
  for (let i = 0; i < firstTick; i++) advanceTick();
  check(sim.level.id === "meadow", "Meadow entry");
  world.load(sim);
  world.sync(sim, 1 / 60);
  read = readTerrain(world);
  terrain = pack(read());
  terrainHash = await digest(terrain);
  art = await prepare(world, sim, { pipBytes, orchardBytes, tiles });
  trial = await trials(world, sim, art, parts, digest, coinHash);
  check(pack(sim.replayState()) === reference[tick - 1], "Loading the study altered state");
  const solids = () =>
    sim.solids.map(({ min, max, move }, index) => ({ index, min, max, move: move ?? null }));
  check(pack(solids()) === pack(course.solids), "Meadow supports changed");
  function advanceTick() {
    step(sim, input, replay.tickInputs[tick++]);
    const state = pack(sim.replayState());
    check(reference[tick - 1] === state, "State divergence at " + tick);
    states.push(state);
  }
  function draw(variant) {
    const delta = trial.select(variant);
    world.render(sim);
    check(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, "WebGL error");
    check(pack(read()) === terrain, "Native terrain buffer or transform drift");
    check(pack(sim.replayState()) === reference[tick - 1], "Render changed the simulation");
    return delta;
  }
  function validateCamera() {
    const dbg = world.cameraDebug();
    check(
      !visualSolidBoxes(sim.solids).some((b) => nearRectIntersectsAabb(dbg.nearRect, b)),
      "Near-plane hit at " + tick,
    );
    check(dbg.fov === 52 && dbg.near === 0.12 && camera.far === 240, "Lens changed");
    check(pack(sim.replayState()) === reference[tick - 1], "Presentation changed the simulation");
    nearChecks++;
    return dbg;
  }
  validateCamera();
  async function next() {
    check(!current, "End the previous frame first");
    while (tick < replay.tickInputs.length) {
      advanceTick();
      world.sync(sim, 1 / 60);
      art.follow(sim);
      const dbg = validateCamera();
      const film = quick ? null : filmFrame(route, label, tick);
      const key =
        shots[route][tick] &&
        (!quick ||
          [
            1254, 1298, 1570, 1656, 609, 672, 585, 596, 604, 606, 614, 629, 275, 305, 318, 319, 341,
          ].includes(tick));
      const measure = route === "coins" && tick >= 275 && tick < 347;
      const crossing =
        tick >= 585 && ((route === "timber" && tick <= 604) || (route === "miss" && tick <= 614));
      if (!key && !film && !measure && !crossing) continue;
      check(
        dbg.heroVisible && dbg.landingVisible && pack(solids()) === pack(course.solids),
        "Hidden Pip, missing landing or support drift at " + tick,
      );
      flushSync(() => overlay.render(createElement(GameOverlay)));
      await document.fonts.ready;
      const hud = surfaces();
      check(
        useHud.getState().courseId === "meadow" && useHud.getState().mode === sim.mode,
        "HUD drift at " + tick,
      );
      if (sim.mode === "play") {
        for (const label of [
          "Pause",
          ...(settings.touch ? ["Jump", "Crouch", "Move joystick", "Dive", "Cam"] : []),
        ])
          check(
            hud.some((h) => h.label === label),
            "Missing signed control " + label + " at " + tick,
          );
      }
      if (measure) {
        const index = tick < 319 ? 0 : 1;
        const row = { tick };
        for (const v of ["original", "short"]) {
          trial.select(v);
          world.scene.updateMatrixWorld(true);
          row[v] = pickup(world, art, trial, hud, index, false);
        }
        trial.select("native");
        perTick.push(row);
      }
      if (crossing) {
        const record = {
          tick,
          pose: sim.snapshot(),
          lens: dbg,
          landing: world.landingAnchor(),
          input: replay.tickInputs[tick - 1],
          hud,
        };
        for (const v of ["native", "held"]) {
          draw(v);
          record[v] = markerPixels(world, sim, hud);
        }
        trial.select("native");
        contactSeries.push(record);
      }
      if (!key && !film) continue;
      // Render a native baseline at each retained still. Repeat after switching back.
      if (key) {
        draw("native");
        nativePng = canvas.toDataURL();
      } else world.scene.updateMatrixWorld(true);
      const locked = facts(world, sim, hud);
      const stateHash = await digest(reference[tick - 1]);
      if (key) frameHashes[tick] = stateHash;
      current = {
        tick,
        stateHash,
        input: replay.tickInputs[tick - 1],
        film,
        key: !!key,
        shared: locked,
      };
      if (key) {
        current.landmarks = landmarks(world, sim, trial, hud, route, tick);
        if (["timber", "miss"].includes(route)) {
          current.native = {
            patch: footprint(world, sim, trial, hud, route, tick),
            disc: markerPixels(world, sim, hud),
          };
        }
      }
      return current;
    }
    return null;
  }
  function paint(variant) {
    check(current && variants[route].includes(variant), "Variant outside the study");
    const delta = draw(variant);
    const hud = surfaces(),
      shared = facts(world, sim, hud);
    check(
      pack(shared) === pack(current.shared),
      "Camera, light, pose, HUD, reward or save changed at " + tick,
    );
    const { calls, triangles } = world.renderCounts();
    const result = { delta, calls, triangles };
    if (current.key) {
      result.png = canvas.toDataURL();
      result.hero = extent(art.pip, camera);
      result.patch = footprint(world, sim, trial, hud, route, tick);
      const vertex = new T.Vector3(),
        pos = art.pip.geometry.attributes.position;
      let minY = Infinity;
      for (let i = 0; i < pos.count; i++)
        minY = Math.min(
          minY,
          vertex.fromBufferAttribute(pos, i).applyMatrix4(art.pip.matrixWorld).y,
        );
      result.lowestY = minY;
      if (current.native) result.disc = markerPixels(world, sim, hud);
      if (route === "coins" && tick === 305)
        result.nextCoin = pickup(world, art, trial, hud, 1, true);
      if (route === "coins" && tick < 347)
        result.pickup = pickup(world, art, trial, hud, tick < 319 ? 0 : 1, true);
    }
    return result;
  }
  async function restore() {
    check(current, "No active frame");
    const key = current.key;
    if (key) {
      draw("native");
      check(canvas.toDataURL() === nativePng, "Signed pixels did not restore at tick " + tick);
      check(
        pack(facts(world, sim, surfaces())) === pack(current.shared),
        "Restoring the native scene changed state",
      );
    } else trial.select("native");
    current = null;
    if (!key) return null;
    return digest(Uint8Array.from(atob(nativePng.split(",")[1]), (c) => c.charCodeAt(0)));
  }
  async function finish() {
    check(!current && tick === replay.tickInputs.length, "Incomplete route");
    const end = sim.snapshot(),
      save = localStorage.getItem(SAVE_KEY);
    const stateHash = await digest(states.join("\n"));
    check(stateHash === controlHash, "Replay mismatch");
    const summary = {
      ticks: tick,
      digest: replayDigest(replay.tickInputs),
      stateHash,
      end,
      save,
      reloaded: new Sim().snapshot().durableFound,
      frameHashes,
    };
    input.dispose();
    overlay.unmount();
    trial.dispose();
    art.dispose();
    world.dispose();
    const disposed = { ...renderer.info.memory };
    check(
      disposed.geometries === 0 && disposed.textures === 0,
      "Leaked resources " + pack(disposed),
    );
    return { summary, controlHash, nearChecks, disposed, perTick, contactSeries };
  }
  window.study = { next, paint, restore, finish, baseline: () => nativePng };
  return {
    reference,
    settings,
    terrainHash,
    bases: trial.bases,
    anchors: art.anchors,
    attempts,
    controlHash,
  };
}
