import * as T from "three";
import { World } from "@/game/render.ts";
import { Sim, SAVE_KEY } from "@/game/sim.ts";
import { Input } from "@/game/input.ts";
import { freezeManifest, signedM2 } from "@/game/graybox-freeze.ts";
import { runReplay } from "@/game/diagnostics.ts";
import { m2SummitPortal } from "@/game/m2-routes.ts";
import { meadowRoute } from "@/game/meadow-route.ts";
import { nearRectIntersectsAabb, visualSolidBoxes } from "@/game/view-clip.ts";
import { freeze } from "./pinned.mjs";
import { check } from "./protocol.mjs";
import { loadArt } from "./assets.mjs";
import { attach } from "./surfaces.mjs";
import { hashJson } from "./digest.mjs";
export const routes = { m2SummitPortal, meadowRoute };
const encode = JSON.stringify;
const steps = 1 / 60;
export const trace = (s) => encode(s.replayState());

export function checkSource() {
  check(encode(freezeManifest(signedM2)) === encode(freeze), "Signed freeze mismatch");
  check(localStorage.getItem(SAVE_KEY) === null, "Use a fresh origin with no saved game");
}
export function clearTrial() {
  localStorage.removeItem(SAVE_KEY);
}
export function hardware(world) {
  const { renderer, scene, grad } = world,
    gl = renderer.getContext();
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = gl.getParameter(dbg?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  const profile = {
    viewport: [innerWidth, innerHeight],
    ratio: renderer.getPixelRatio(),
    dpr: devicePixelRatio,
    buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    touch: matchMedia("(pointer:coarse)").matches,
    antialias: gl.getContextAttributes().antialias,
    output: renderer.outputColorSpace,
    toneMapping: renderer.toneMapping,
    shadowType: renderer.shadowMap.type,
    shadows: renderer.shadowMap.enabled,
    shadowMap: scene.getObjectByName("sun").shadow.mapSize.toArray(),
    ramp: [...grad.image.data],
    three: T.REVISION,
    gpu,
    vendor: gl.getParameter(dbg?.UNMASKED_VENDOR_WEBGL ?? gl.VENDOR),
    gl: gl.getParameter(gl.VERSION),
    timer: !!gl.getExtension("EXT_disjoint_timer_query_webgl2"),
    browser: navigator.userAgent,
  };
  const phone = profile.touch || innerWidth < 820;
  check(
    profile.shadows &&
      profile.shadowType === T.PCFShadowMap &&
      profile.output === T.SRGBColorSpace &&
      profile.toneMapping === T.NoToneMapping &&
      profile.shadowMap.every((x) => x === (phone ? 1024 : 2048)) &&
      profile.antialias === !phone &&
      encode(profile.ramp) === "[62,62,108,148,196,228,255,255]",
    "Signed renderer profile changed",
  );
  return profile;
}
export function snapshot(world, sim) {
  const { scene, camera } = world;
  const info = world.cameraDebug();
  check(
    info.fov === 52 && info.heroVisible && info.landingVisible && world.landingAnchor(),
    "Camera or safe landing missing",
  );
  check(
    !visualSolidBoxes(sim.solids).some((b) => nearRectIntersectsAabb(info.nearRect, b)),
    "Near plane enters support",
  );
  const lighting = [];
  scene.traverseVisible((o) => {
    if (!o.isLight) return;
    const row = {
      type: o.type,
      color: o.color.toArray(),
      intensity: o.intensity,
      position: o.position.toArray(),
      ground: o.groundColor?.toArray(),
    };
    if (o.shadow) {
      const s = o.shadow;
      Object.assign(row, {
        target: o.target.position.toArray(),
        shadow: {
          size: s.mapSize.toArray(),
          bias: s.bias,
          normalBias: s.normalBias,
          radius: s.radius,
          projection: s.camera.projectionMatrix.toArray(),
          shadowMatrix: s.matrix.toArray(),
        },
      });
    }
    lighting.push(row);
  });
  const s = sim.player.pos;
  check(
    lighting.length === 2 &&
      lighting[0].intensity === 1.15 &&
      lighting[1].intensity === 2.35 &&
      encode(lighting[1].position) === encode([s.x + 16, 26, s.z + 10]) &&
      encode(lighting[1].target) === encode([s.x, 0, s.z]),
    "Sun or fill drift",
  );
  return {
    camera: {
      ...info,
      far: camera.far,
      view: camera.matrixWorldInverse.toArray(),
      projection: camera.projectionMatrix.toArray(),
    },
    lights: {
      lighting,
      fog: scene.fog.toJSON(),
      sky: [
        world.skyMat.uniforms.top.value.toArray(),
        world.skyMat.uniforms.bottom.value.toArray(),
        world.skyMat.uniforms.uTime.value,
      ],
    },
    pose: {
      level: sim.level.id,
      player: sim.snapshot(),
      pitch: sim.camPitch,
      yaw: sim.camYaw,
      bodyYaw: sim.player.yaw,
      hero: world.hero.matrixWorld.toArray(),
    },
    contact: world.landingAnchor(),
  };
}
function supports(sim) {
  const actual = sim.solids.map(({ min, max, move }, index) => ({
    index,
    min,
    max,
    move: move ?? null,
  }));
  check(
    encode(actual) === encode(freeze.courses.find((c) => c.id === sim.level.id).solids),
    "Signed supports changed",
  );
  return actual;
}

export async function session(inputs) {
  const host = document.getElementById("playfield");
  const canvas = document.createElement("canvas");
  canvas.className = "field";
  host.replaceChildren(canvas);
  const world = new World(canvas, { random: () => 0.5 });
  const profile = hardware(world);
  const art = await loadArt(world, inputs);
  let binding, active, cache;
  const loads = [];
  function unload() {
    if (!binding) return;
    binding.detach();
    binding = null;
  }
  function load(sim, fit) {
    unload();
    world.load(sim);
    active = sim.level.id;
    const t = performance.now();
    binding = attach(world, sim, art, fit);
    const env = {
      sky: [world.skyMat.uniforms.top.value.getHex(), world.skyMat.uniforms.bottom.value.getHex()],
      fog: world.scene.fog.color.getHex(),
      range: [world.scene.fog.near, world.scene.fog.far],
    };
    const l = sim.level;
    check(
      encode(env) ===
        encode({
          sky: [new T.Color(l.skyTop).getHex(), new T.Color(l.skyBottom).getHex()],
          fog: new T.Color(l.fog).getHex(),
          range: [28, 78],
        }),
      "Course retained wrong profile",
    );
    loads.push({ course: active, fit, attachmentMs: performance.now() - t, env });
    check(art.pip.parent === world.hero, "Pip disconnected");
  }
  function sync(sim, seconds) {
    check(sim.level.id === active, "Wrong course");
    world.sync(sim, seconds);
  }
  function pose(def, fit = false) {
    const before = localStorage.getItem(SAVE_KEY);
    if (before !== null) clearTrial();
    let sim;
    if (def.route) {
      const replay = routes[def.route];
      const startTick = def.route === "meadowRoute" ? 2269 : def.course === "meadow" ? 259 : 1;
      const part = { ...replay, tickInputs: replay.tickInputs.slice(0, def.tick) };
      runReplay(part, (_s, t, s) => {
        if (t < startTick) return;
        if (t === startTick) load(s, fit);
        const state = trace(s);
        sync(s, steps);
        check(trace(s) === state, "World changed replay " + t);
        sim = s;
      });
    } else {
      sim = new Sim();
      sim.mode = "play";
      sim.load(def.course, false);
      const [x, y, z] = def.at;
      Object.assign(sim.player.pos, { x, y, z });
      Object.assign(sim.player.vel, { x: 0, y: 0, z: 0 });
      Object.assign(sim.player, {
        support: def.support,
        grounded: true,
        action: "idle",
        invuln: 0,
        yaw: 0,
      });
      Object.assign(sim, {
        camYaw: def.yaw ?? 0,
        moveYaw: def.yaw ?? 0,
        camPitch: def.pitch ?? 0.32,
        snapCam: true,
        shake: 0,
      });
      check(Math.abs(y - 0.58 - sim.solids[def.support].max[1]) < 1e-6, "Posed height");
      load(sim, fit);
      sync(sim, 1);
    }
    check(
      sim.level.id === def.course && sim.player.support === def.support,
      "Unexpected support " + def.label + " " + sim.player.support,
    );
    const input = def.route
      ? { route: def.route, tick: def.tick, held: routes[def.route].tickInputs[def.tick - 1] }
      : { fixture: def.at, yaw: def.yaw ?? 0, pitch: def.pitch ?? 0.32 };
    return { sim, input, support: supports(sim), audit: binding.audit };
  }
  function startTrace(window, fit, mode) {
    const { start, route, course } = window,
      replay = routes[route];
    const first = route === "meadowRoute" ? 2269 : course === "meadow" ? 259 : 1;
    let sim;
    runReplay({ ...replay, tickInputs: replay.tickInputs.slice(0, start - 1) }, (_s, t, s) => {
      if (t < first) return;
      if (t === first) {
        load(s, fit);
        binding.select(mode);
      }
      sync(s, steps);
      sim = s;
    });
    supports(sim);
    const input = new Input();
    input.applyReplayKeys(replay.tickInputs[start - 2].keys);
    input.beginFrame();
    input.clearEdges();
    return {
      sim,
      step(t) {
        const tick = replay.tickInputs[t - 1];
        check(
          !tick.menu && !tick.command && sim.mode === "play" && sim.level.id === course,
          "Not continuous gameplay",
        );
        input.applyReplayKeys(tick.keys);
        input.beginFrame();
        sim.step(steps, true, input);
        input.clearEdges();
        sync(sim, steps);
      },
      end() {
        input.dispose();
      },
    };
  }
  return {
    world,
    art,
    canvas,
    profile,
    loads,
    pose,
    startTrace,
    select: (mode) => binding.select(mode),
    verifyCache() {
      const a = art.mat("meadow", "A"),
        b = art.mat("tablet", "B");
      if (cache) check(a === cache[0] && b === cache[1], "Lost reusable material after transition");
      cache = [a, b];
      return art.cacheChecks();
    },
    dispose() {
      unload();
      art.dispose();
      const { renderer } = world;
      world.dispose();
      const counts = { ...renderer.info.memory };
      renderer.forceContextLoss();
      canvas.remove();
      check(
        !counts.geometries && !counts.textures,
        "Live resources after disposal " + encode(counts),
      );
      clearTrial();
      return counts;
    },
  };
}

export async function baseline(window) {
  const replay = routes[window.route];
  const states = [];
  runReplay({ ...replay, tickInputs: replay.tickInputs.slice(0, window.end) }, (_s, t, sim) => {
    if (t >= window.start) states.push(trace(sim));
  });
  return { states, digest: await hashJson(states) };
}
