import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import studyUrl from "../../../docs/preproduction/specimens/pip-craft/pip-craft.glb?url";
import type { Sim } from "../sim";
import { animatePip } from "./pip-motion";
import { PIP_SHA256, rigPip } from "./pip-rig";
import { produced, useProduction } from "../production";
import { reviewBuild } from "../comparison";
import { tailor } from "./tailor";
import { perform } from "./courier";
import { productionHero } from "./production-hero";

type Version = "production" | "craft";
interface Actor {
  model: THREE.Group | THREE.SkinnedMesh;
  verified?: string;
  paw?: THREE.Object3D;
  step: (sim: Sim, dt: number, time: number, gust: number, below: boolean) => void;
  shake?: () => void;
  dispose: () => void;
}

async function readActor(final: boolean, signal?: AbortSignal) {
  const file = final ? productionHero : { url: studyUrl, sha256: PIP_SHA256, bytes: 333756, width: 896 };
  const response = await fetch(file.url, { signal });
  if (!response.ok) throw new Error(`Pip model request returned ${response.status}`);
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== file.bytes) throw new Error("Unexpected Pip GLB length");
  let verified: string | undefined;
  if (globalThis.crypto?.subtle) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    verified = Array.from(digest, v => v.toString(16).padStart(2, "0")).join("");
    if (verified !== file.sha256) throw new Error("Unexpected Pip GLB revision");
  }
  return { file, bytes, verified };
}

// Claim the page's preload during hydration. Keep just the checked bytes
// until the first mount, not a GPU resource or an actor shared by worlds.
let arrival = reviewBuild && typeof document !== "undefined" && /^https?:$/.test(location.protocol) &&
  new URLSearchParams(location.search).get("p4-load") !== "before" && produced("courier")
  ? readActor(true) : undefined;
void arrival?.catch(() => { /* A mounted courier reports the load error. */ });

async function loadPip(version: Version, ramp: THREE.Texture, signal: AbortSignal): Promise<Actor> {
  const final = version === "production";
  const prepared = final ? arrival : undefined;
  if (prepared) arrival = undefined;
  const { file, bytes, verified } = await (prepared ?? readActor(final, signal));
  signal.throwIfAborted();
  const { scene, animations } = await new GLTFLoader().parseAsync(bytes, "");
  const owned = new Set<{ dispose: () => void }>();
  scene.traverse(part => {
    if (part instanceof THREE.Mesh) {
      owned.add(part.geometry);
      if (part instanceof THREE.SkinnedMesh) owned.add(part.skeleton);
      if (part.material instanceof THREE.Material) {
        owned.add(part.material);
        if ("map" in part.material && part.material.map instanceof THREE.Texture)
          owned.add(part.material.map);
      }
    }
  });
  const dispose = () => {
    for (const item of owned) {
      if (item instanceof THREE.Texture) {
        const image = item.image as ImageBitmap | undefined;
        image?.close?.();
      }
      item.dispose();
    }
    owned.clear();
  };
  try {
    signal.throwIfAborted();
    const source = scene.getObjectByName("Pip");
    if (!(source instanceof THREE.Mesh) || !(source.material instanceof THREE.MeshStandardMaterial))
      throw new Error("Pip mesh missing");
    const atlas = source.material.map;
    const image = atlas?.image as ImageBitmap | HTMLImageElement | undefined;
    if (!atlas || image?.width !== file.width || image.height !== file.width)
      throw new Error("Pip atlas missing");
    const material = new THREE.MeshToonMaterial({ map: atlas, gradientMap: ramp });
    owned.add(material);
    if (final) {
      const act = perform(scene, animations, material);
      const paint = tailor(material);
      return {
        model: scene, verified, dispose, paw: act.paw, shake: act.shake,
        step: (sim, dt, _time, gust, below) => {
          paint(produced("courierDetail"));
          act(sim, dt, gust, produced("greeting"), below, produced("turn"),
            produced("courierMotion"), produced("opening"), produced("palmRest"), produced("salute"), produced("story"));
        },
      };
    }
    const rig = rigPip(source.geometry, material);
    owned.add(rig.mesh.skeleton);
    const act = animatePip(rig, window.matchMedia?.("(prefers-reduced-motion: reduce)"));
    return { model: rig.mesh, verified, dispose, step: act };
  } catch (error) {
    dispose();
    throw error;
  }
}

export function mountPip(
  parent: THREE.Group, ramp: THREE.Texture,
  ready: (version: Version | "procedural", digest?: string) => void,
) {
  const cancel = new AbortController();
  const actors = new Map<Version, Actor>();
  const requested = new Set<Version>(), failed = new Set<Version>();
  let active: Version | undefined;
  const desired = (): Version => produced("courier") ? "production" : "craft";
  function show() {
    const version = desired();
    if (active === version || !actors.has(version) && !failed.has(version)) return;
    active = version;
    for (const [key, actor] of actors) actor.model.visible = key === version;
    const actor = actors.get(version);
    ready(actor ? version : "procedural", actor?.verified);
  }
  function prepare(version: Version) {
    if (requested.has(version)) return;
    requested.add(version);
    void loadPip(version, ramp, cancel.signal).then(actor => {
      if (cancel.signal.aborted) { actor.dispose(); return; }
      actors.set(version, actor);
      actor.model.visible = false;
      parent.add(actor.model);
      show();
    }).catch((error: unknown) => {
      if (!cancel.signal.aborted) {
        failed.add(version);
        show();
        console.warn("[STARSTEP] Using the fallback Pip.", error);
      }
    });
  }
  function update() {
    prepare(desired());
    if (reviewBuild && useProduction.getState().warm) {
      prepare("craft");
      prepare("production");
    }
    show();
  }
  // Fetch only the chosen model at boot. When a player opts into comparing,
  // keep both rigs in phase across swaps without a second world or save.
  update();
  const stop = reviewBuild ? useProduction.subscribe(update) : undefined;
  return {
    get pending() { return !active; },
    get production() { return active === "production" && actors.has(active); },
    get pose() { return active && actors.get(active)?.model.userData.pose as string | undefined; },
    // The production courier's left paw, while that courier is the one shown.
    get paw() {
      const actor = active && actors.get(active);
      return actor && actor.model.visible ? actor.paw : undefined;
    },
    sync(sim: Sim, dt: number, time = sim.time, gust = 0, below = false) {
      for (const actor of actors.values()) actor.step(sim, dt, time, gust, below);
    },
    /** Pip says no to somebody in the story. Only the production courier can. */
    shake() {
      for (const actor of actors.values()) actor.shake?.();
    },
    dispose() {
      stop?.();
      cancel.abort();
      for (const actor of actors.values()) {
        actor.model.removeFromParent();
        actor.dispose();
      }
      actors.clear();
    },
  };
}
