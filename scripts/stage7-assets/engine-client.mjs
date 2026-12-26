// Entry point bundled only by engine.mjs. No application route or game module imports this.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { World } from "@/game/render";
import { courseArtKits } from "@/game/content/integrated";
import { Sim } from "@/game/sim";
import { disposeOwned } from "@/game/resources";

const check = (c, m) => {
  if (!c) throw Error(m);
};
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const identity = new T.Matrix4().elements;
const sha = async (bytes) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
const cameraPose = (world, sim) => {
  const { camera, hero, scene } = world;
  return JSON.stringify({
    state: sim.replayState(),
    solids: sim.solids,
    hero: hero.matrixWorld.elements,
    sky: world.skyMat.uniforms,
    contact: world.landingAnchor(),
    camera: [camera.projectionMatrix.elements, camera.matrixWorld.elements],
    lights: scene.children
      .filter((c) => c.isLight)
      .map((c) => [
        c.type,
        c.position.toArray(),
        c.intensity,
        c.color.toArray(),
        c.target?.position.toArray(),
      ]),
    fog: scene.fog.toJSON(),
  });
};

function collect(scene) {
  const meshes = [],
    owned = new Set(),
    skeletons = new Set(),
    images = new Set();
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    meshes.push(obj);
    owned.add(obj.geometry);
    if (obj.skeleton) skeletons.add(obj.skeleton);
    for (const material of [].concat(obj.material)) {
      owned.add(material);
      for (const val of Object.values(material))
        if (val?.isTexture) {
          owned.add(val);
          if (val.image?.close) images.add(val.image);
        }
    }
  });
  function release() {
    const counts = new Map();
    const watch = (obj) => {
      counts.set(obj, 0);
      obj.addEventListener("dispose", () => counts.set(obj, counts.get(obj) + 1));
    };
    for (const obj of owned) watch(obj);
    for (const s of skeletons) if (s.boneTexture) watch(s.boneTexture);
    // Skeleton disposes its own bone texture. Renderer, level and shared paints are borrowed.
    disposeOwned([...skeletons, ...owned]);
    for (const image of images) {
      image.close();
      check(image.width === 0 && image.height === 0, "Imported bitmap still live");
    }
    const exactlyOnce =
      [...counts.values()].every((n) => n === 1) && [...skeletons].every((s) => !s.boneTexture);
    check(exactlyOnce, "Resource was retained or disposed twice");
    return {
      observedDisposals: counts.size,
      skeletons: skeletons.size,
      closedBitmaps: images.size,
      exactlyOnce,
    };
  }
  return { meshes, release, skeletons };
}

function vertices(meshes) {
  const points = [];
  for (const mesh of meshes) {
    const g = mesh.geometry;
    const indices = g.index
      ? new Set(g.index.array)
      : Array.from({ length: g.attributes.position.count }, (_, k) => k);
    for (const i of indices)
      points.push(mesh.localToWorld(mesh.getVertexPosition(i, new T.Vector3())));
  }
  return points;
}
function animate(gltf, meshes, mixer, ground) {
  const root = gltf.scene.getObjectByName("root");
  check(root && meshes.every((m) => m.isSkinnedMesh), "Missing rig or skin");
  return gltf.animations.map((clip) => {
    const action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.reset().play();
    let first,
      rootError = 0,
      maxVertexDelta = 0;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      mixer.setTime(clip.duration * t);
      gltf.scene.updateMatrixWorld(true);
      rootError = Math.max(
        rootError,
        ...root.matrix.elements.map((n, i) => Math.abs(n - identity[i])),
      );
      const points = vertices(meshes);
      first ??= points;
      for (let j = 0; j < points.length; j++)
        maxVertexDelta = Math.max(maxVertexDelta, first[j].distanceTo(points[j]));
    }
    check(
      maxVertexDelta > 1e-6 && Number.isFinite(maxVertexDelta) && rootError < 1e-6,
      "Invalid or inert clip " + clip.name,
    );
    // Interrupt a fresh playback. Many clips already end on their neutral pose.
    action.reset().play();
    mixer.setTime(clip.duration / 2);
    action.stop();
    gltf.scene.updateMatrixWorld(true);
    const stoppedSoleY = new T.Box3().setFromPoints(vertices(meshes)).min.y;
    check(Math.abs(stoppedSoleY - ground) < 1e-5, "Lost contact after stopping " + clip.name);
    return { name: clip.name, duration: clip.duration, maxVertexDelta, rootError, stoppedSoleY };
  });
}

export async function runPose({ files, heroDigest, required, solid, at, support, label }) {
  const canvas = document.querySelector("canvas"),
    sim = new Sim({ kind: "save-v2", initial: null, blocked: null, save() { throw Error("Asset probe must not write a save"); } }),
    world = new World(canvas, { random: () => 0.5, artKits: courseArtKits });
  const { renderer, hero } = world;
  const gl = renderer.getContext(),
    ext = gl.getExtension("WEBGL_debug_renderer_info");
  const graphics = ext
    ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    : gl.getParameter(gl.RENDERER);
  let original;
  const memory = () => ({ ...renderer.info.memory });
  const resources = () => ({ ...memory(), programs: renderer.info.programs.length });
  const frame = async () => {
    world.render(sim);
    const raw = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    check(
      gl.getError() === gl.NO_ERROR && !gl.isContextLost(),
      "WebGL error while sampling the frame",
    );
    return sha(raw);
  };
  const nativeVisible = () =>
    hero.visible &&
    hero.children.length === original.length &&
    original.some(([, v]) => v) &&
    original.every(([o, v]) => o.visible === v && o.parent === hero);
  try {
    sim.mode = "play";
    sim.load("meadow", false);
    const [x, y, z] = at,
      ground = solid.max[1];
    Object.assign(sim.player.pos, { x, y, z });
    Object.assign(sim.player.vel, { x: 0, y: 0, z: 0 });
    Object.assign(sim.player, { grounded: true, support, action: "idle", yaw: 0, invuln: 0 });
    Object.assign(sim, { camYaw: 0, moveYaw: 0, camPitch: 0.32, snapCam: true, shake: 0 });
    const before = JSON.stringify(sim.replayState());
    world.load(sim);
    const deadline = performance.now() + 30000;
    while (world.pip?.pending && performance.now() < deadline) {
      await new Promise(requestAnimationFrame);
    }
    check(canvas.dataset.pipModel === "production" && canvas.dataset.pipDigest === heroDigest,
      "Missing or unverified production Pip");
    world.sync(sim, 1);
    original = hero.children.map((child) => [child, child.visible]);
    check(
      equal(sim.solids[support].min, solid.min) && equal(sim.solids[support].max, solid.max),
      "Different integrated course support",
    );
    check(
      before === JSON.stringify(sim.replayState()) && Math.abs(ground + 0.58 - y) < 1e-6,
      "Simulation or contact changed",
    );
    check(
      world.camera.fov === 52 &&
        Math.abs(hero.rotation.y - Math.PI) < 1e-7 &&
        hero.position.distanceTo(new T.Vector3(x, y, z)) < 1e-6,
      "Incorrect pose, yaw or camera",
    );
    // The illustrated kit paints its material maps over multiple frames.
    // Compare pixels only after that queue and the first shadow pass drain.
    do {
      world.render(sim);
      await new Promise(requestAnimationFrame);
      check(performance.now() < deadline, "Illustrated renderer did not settle");
    } while (world.initialPaint.finish.length || world.firstFrame || world.releaseShadows);
    // Meadow links the three residents sequentially after the course is
    // playable. A partially populated frame is not a stable reference.
    while (!["gran", "handsel", "burr"].every(who => world.standing(who))) {
      check(performance.now() < deadline, "Meadow residents did not arrive");
      await new Promise(requestAnimationFrame);
    }
    world.render(sim);
    const originalFrame = await frame(),
      state = cameraPose(world, sim);
    check(nativeVisible() && (await frame()) === originalFrame, "Original hero hidden or unstable");
    const baseline = {
      sha256: originalFrame,
      heroDigest: canvas.dataset.pipDigest,
      fov: world.camera.fov,
      stats: world.renderCounts(),
      snapshot: sim.snapshot(),
      camera: world.cameraDebug(),
      stateSha256: await sha(new TextEncoder().encode(state)),
    };
    const assertUnchanged = () =>
      check(cameraPose(world, sim) === state, "World, lights, camera or simulation changed");
    async function attempt(file, signal) {
      const meta = files[file];
      let gltf,
        owned,
        mixer,
        result,
        phase = "http";
      try {
        const response = await fetch("/" + file, { cache: "no-store" });
        if (!response.ok) throw Error("HTTP " + response.status);
        const bytes = await response.arrayBuffer();
        phase = "hash";
        check(
          (await sha(bytes)) === (meta.expectedSha256 ?? meta.sha256),
          "Fixture changed in transit",
        );
        phase = "decode";
        gltf = await new GLTFLoader().parseAsync(bytes, "");
        owned = collect(gltf.scene);
        // Parsing can finish after a course change. Release the decoded resources
        // without ever attaching a cancelled import or hiding the fallback.
        signal?.throwIfAborted();
        const { meshes, skeletons } = owned;
        phase = "clips";
        check(
          gltf.animations.length === required.length &&
            required.every((n) => gltf.animations.some((a) => a.name === n)),
          "Incomplete clip set",
        );
        phase = "place";
        check(
          meshes.length && meshes.every((o) => o.material.map?.colorSpace === T.SRGBColorSpace),
          "Missing sRGB color atlas",
        );
        hero.add(gltf.scene);
        for (const [obj] of original) obj.visible = false;
        const imported = await frame();
        const during = world.renderCounts();
        const bounds = new T.Box3().setFromPoints(vertices(meshes));
        check(
          Math.abs(bounds.min.y - ground) < 0.0001,
          "Bad world sole " + bounds.min.y + " at " + label,
        );
        check(imported !== originalFrame, "Import was never visible");
        assertUnchanged();
        const stats = {
          file,
          imported,
          worldSoleY: bounds.min.y,
          bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() },
          skins: skeletons.size,
          clips: gltf.animations.length,
          during,
        };
        phase = "animate";
        mixer = new T.AnimationMixer(gltf.scene);
        stats.tracks = animate(gltf, meshes, mixer, ground);
        const skin = [...skeletons][0];
        stats.form = skin.bones.some((b) => b.name === "root") ? "unweighted-joint" : "ancestor";
        stats.joints = skin.bones.length;
        check(stats.form === meta.form, "Unexpected exporter form");
        result = stats;
      } catch (error) {
        const cancelled = signal?.aborted && error === signal.reason;
        if (!cancelled && phase !== meta.expectedFailure)
          throw Error(file + " / " + phase + " / " + error.message);
        result = {
          file,
          reason: cancelled ? "cancelled" : phase,
          error: error.message,
          accepted: false,
          attached: Boolean(gltf?.scene.parent),
        };
      } finally {
        if (mixer) {
          mixer.stopAllAction();
          mixer.uncacheRoot(gltf.scene);
          check(
            mixer.stats.actions.total === 0 && mixer.stats.bindings.total === 0,
            "Mixer bindings remain",
          );
        }
        if (gltf) gltf.scene.removeFromParent();
        if (owned) {
          const released = owned.release();
          if (result) result.released = released;
        }
        for (const [obj, visible] of original) obj.visible = visible;
      }
      const restored = await frame();
      check(
        restored === originalFrame && nativeVisible(),
        "Original hero or scene failed to recover after " + file,
      );
      assertUnchanged();
      const expectedFailure = signal?.aborted ? "cancelled" : meta.expectedFailure;
      if (expectedFailure) {
        check(result.reason === expectedFailure, "Unexpected loader success");
        return {
          ...result,
          after: restored,
          fallbackVisible: nativeVisible(),
          resources: resources(),
        };
      }
      return { ...result, restored, after: resources() };
    }
    const warmup = await attempt("ancestor.glb");
    const warm = resources();
    const failedLoads = [],
      cycles = [];
    for (const file of Object.keys(files).filter((k) => files[k].expectedFailure)) {
      const failure = await attempt(file);
      check(equal(failure.resources, warm), "Resource growth after " + file);
      failedLoads.push(failure);
    }
    const cancelledLoads = [];
    for (const file of ["ancestor.glb", "unweighted.glb"]) {
      const controller = new AbortController();
      const pending = attempt(file, controller.signal);
      controller.abort();
      const cancelled = await pending;
      check(!cancelled.attached && equal(cancelled.resources, warm), "Stale import retained");
      cancelledLoads.push(cancelled);
    }
    for (const file of [
      ...Object.keys(files).filter((k) => files[k].form),
      "ancestor.glb",
      "unweighted.glb",
      "reordered.glb",
    ]) {
      const cycle = await attempt(file);
      check(
        equal(cycle.after, warm),
        "Resource growth after " + file + " " + JSON.stringify([cycle.after, warm]),
      );
      cycles.push(cycle);
    }
    assertUnchanged();
    world.dispose();
    const afterDispose = memory();
    check(
      afterDispose.textures === 0 && afterDispose.geometries === 0,
      "World teardown incomplete",
    );
    return {
      label,
      support,
      at,
      ground,
      graphics,
      three: T.REVISION,
      viewport: [canvas.width, canvas.height],
      baseline,
      warmup,
      warm,
      failedLoads,
      cancelledLoads,
      cycles,
      afterDispose,
    };
  } finally {
    world.dispose();
    renderer.forceContextLoss();
  }
}
