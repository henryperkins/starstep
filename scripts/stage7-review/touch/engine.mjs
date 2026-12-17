// The game, HUD, input and camera resolve only in the signed checkout.
// Use a fresh in-memory save per run. The device's own saves are never read or cleared.
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { GameOverlay } from "@/components/game-overlay.tsx";
import { bindGame } from "@/game/bridge.ts";
import { Sim } from "@/game/sim.ts";
import { Input, releaseTouch, setTouchButton, setTouchMove } from "@/game/input.ts";
import { World } from "@/game/render.ts";
import { useHud } from "@/game/store.ts";
import { freezeManifest, signedM2 } from "@/game/graybox-freeze.ts";
import { nearRectIntersectsAabb, visualSolidBoxes } from "@/game/view-clip.ts";
import { replayDigest } from "@/game/replay-recording.ts";
import css from "@/styles.css?inline";
import { readTerrain, requireThat as check } from "./original.mjs";
import { surfaces, footprint, markerPixels, extent } from "./sightlines.mjs";
import { pins, keys } from "./session.mjs";
import { assets, dress } from "./paint.mjs";
import { sha } from "./digest.mjs";

const pack = JSON.stringify;
function fresh() {
  const map = new Map();
  return new Sim(() => ({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }));
}

// Only the device label can differ between a scripted touch step and its keyboard control.
function comparable(sim) {
  const state = sim.replayState();
  delete state.promptDevice;
  return pack(state);
}
function step(sim, input) {
  const prev = sim.mode,
    area = sim.level.id,
    confirm = sim.pendingConfirm;
  sim.step(1 / 60, true, input);
  if (prev !== sim.mode || area !== sim.level.id || confirm !== sim.pendingConfirm)
    input.cancelAll();
  input.clearEdges();
}
function keyStep(sim, input, tick) {
  input.applyReplayKeys(keys[tick - 1]);
  input.beginFrame();
  step(sim, input);
}
function reference() {
  const sim = fresh(),
    input = new Input(),
    control = [];
  try {
    for (let tick = 1; tick <= keys.length; tick++) {
      keyStep(sim, input, tick);
      control.push(comparable(sim));
    }
  } finally {
    input.dispose();
  }
  return control;
}

let prepared;
export async function load() {
  if (prepared) return prepared;
  check(replayDigest(keys.map((keys) => ({ keys }))) === pins.replayDigest, "Wrong route");
  check(pack(freezeManifest(signedM2)) === pack(pins.freeze), "Freeze mismatch");
  const cssNode = document.createElement("style");
  cssNode.textContent = css;
  document.head.append(cssNode);
  const data = await assets();
  const faces = await Promise.all(
    ['600 20px "Baloo 2"', "400 12px Outfit", "600 14px Outfit"].map((font) =>
      document.fonts.load(font),
    ),
  );
  await document.fonts.ready;
  check(
    faces.every((f) => f.length && f.every((v) => v.status === "loaded")),
    "Missing HUD font",
  );
  prepared = data;
  return data;
}

export async function start({ mode, live, cancel }) {
  const baked = await load(),
    control = reference();
  // The next World must not inherit GL state from a disposed renderer.
  const previous = document.querySelector("#play");
  const canvas = previous.cloneNode(false);
  previous.replaceWith(canvas);
  const root = createRoot(document.getElementById("overlay"));
  const sim = fresh(),
    world = new World(canvas, { random: () => 0.5 });
  const gl = world.renderer.getContext(),
    gpu = gl.getExtension("WEBGL_debug_renderer_info");
  const profile = {
    viewport: [innerWidth, innerHeight],
    buffer: [canvas.width, canvas.height],
    dpr: devicePixelRatio,
    ratio: world.renderer.getPixelRatio(),
    coarse: matchMedia("(pointer: coarse)").matches,
    maxTouchPoints: navigator.maxTouchPoints,
    browser: navigator.userAgent,
    automation: navigator.webdriver === true,
    gpu: gl.getParameter(gpu?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
    shadowMap: world.scene.getObjectByName("sun").shadow.mapSize.toArray(),
  };
  let input = new Input(),
    tick = 0,
    art,
    read,
    terrain,
    closed = false;
  const frames = [];
  const next = () => {
    check(tick < keys.length, "End of miss");
    tick++;
    if (tick <= 577) keyStep(sim, input, tick);
    else {
      if (tick === 578) {
        input.dispose();
        input = new Input();
      }
      if (tick <= 585 || !live) {
        if (tick === 578) setTouchMove(0, 1);
        if (tick === 586) setTouchButton("jump", true);
        if (tick === 587) releaseTouch();
      }
      input.beginFrame();
      const actions = input.sample();
      step(sim, input);
      if (tick >= 585) frames.push({ tick, actions });
    }
    if (tick <= 585 || !live)
      check(comparable(sim) === control[tick - 1], "Replay diverged at " + tick);
    if (tick === 259) world.load(sim);
    if (tick >= 259) {
      world.sync(sim, 1 / 60);
      art?.follow(sim);
      const camera = world.cameraDebug();
      check(
        !visualSolidBoxes(sim.solids).some((b) => nearRectIntersectsAabb(camera.nearRect, b)),
        "Near-plane collision at " + tick,
      );
      if (tick >= 585) {
        const state = sim.snapshot();
        const entry = frames.at(-1);
        Object.assign(entry, {
          state,
          prompt: sim.promptDevice,
          eye: camera.eye,
          distance: camera.eyeDist,
          landing: world.landingAnchor(),
        });
        if (!live) {
          check(sim.promptDevice === "touch", "Expected touch prompt");
          if (tick === 614)
            check(
              state.grounded &&
                state.support === 15 &&
                state.health === 8 &&
                !state.found.length &&
                !state.masteryQualified,
              "Miss changed",
            );
        }
      }
    }
  };
  function draw(presentation = mode, inspect = false) {
    const before = comparable(sim);
    flushSync(() => root.render(createElement(GameOverlay)));
    const hud = surfaces();
    art.select(presentation);
    world.render(sim);
    check(!gl.isContextLost(), "WebGL context interrupted");
    const error = gl.getError();
    check(error === gl.NO_ERROR, "WebGL draw failed (" + error + ")");
    check(comparable(sim) === before, "Rendering changed play");
    const frame = frames.at(-1);
    frame.rendered = true;
    frame.hud = hud;
    if (!inspect) return;
    const view = {
      camera: world.cameraDebug(),
      pose: sim.snapshot(),
      hud,
      device: useHud.getState().promptDevice,
      lamp: world.scene.getObjectByName("sun").position.toArray(),
      fog: world.scene.fog.toJSON(),
      eyeMatrix: world.camera.matrixWorldInverse.toArray(),
      projection: world.camera.projectionMatrix.toArray(),
      landing: world.landingAnchor(),
      hero: world.hero.matrixWorld.toArray(),
      bounds: presentation === "A" ? extent(art.pip, world.camera) : null,
      patch: footprint(world, sim, art, hud, "miss", tick),
      disc: markerPixels(world, sim, hud),
    };
    check(comparable(sim) === before, "Diagnostic changed play");
    return view;
  }
  function dispose() {
    if (closed) return;
    closed = true;
    bindGame(null);
    releaseTouch();
    input.dispose();
    root.unmount();
    art?.dispose();
    world.dispose();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const { geometries, textures } = world.renderer.info.memory;
    check(!geometries && !textures, "Resource leak");
    return { geometries, textures };
  }
  try {
    while (tick < 259) next();
    read = readTerrain(world);
    terrain = pack(read());
    art = await dress(world, sim, baked);
    art.follow(sim);
    while (tick < 585) next();
    if (live) {
      input.dispose();
      input = new Input();
    }
    bindGame({ pause: cancel, toggleMute: () => {} });
    draw();
    const terrainHash = await sha(terrain);
    const controlHash = await sha(control.join("\n"));
    return {
      next,
      draw,
      frames,
      profile,
      terrainHash,
      controlHash,
      dispose,
      get tick() {
        return tick;
      },
      get ready() {
        return input.sample().jumpPressed;
      },
      finish() {
        check(pack(read()) === terrain, "Terrain changed");
        check(tick === keys.length, "Incomplete run");
        const last = sim.snapshot(),
          disposed = dispose();
        return { profile, terrainHash, controlHash, frames, disposed, last };
      },
    };
  } catch (e) {
    dispose();
    throw e;
  }
}
