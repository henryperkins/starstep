import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Sim } from "../sim";
import { produced } from "../production";
import { tailor } from "./tailor";
import { perform } from "./courier";
import { productionHero } from "./production-hero";

interface Actor {
  model: THREE.Group;
  verified?: string;
  paw?: THREE.Object3D;
  step: (sim: Sim, dt: number, time: number, gust: number, below: boolean) => void;
  shake?: () => void;
  dispose: () => void;
}

async function readActor(signal?: AbortSignal) {
  const file = productionHero;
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

// Fetch during hydration alongside the court. Keep just the checked bytes
// until the first mount, not a GPU resource or an actor shared by worlds.
let arrival = typeof document !== "undefined" && /^https?:$/.test(location.protocol)
  ? readActor() : undefined;
void arrival?.catch(() => { /* A mounted courier reports the load error. */ });

async function loadPip(ramp: THREE.Texture, signal: AbortSignal): Promise<Actor> {
  const prepared = arrival;
  arrival = undefined;
  const { file, bytes, verified } = await (prepared ?? readActor(signal));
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
  } catch (error) {
    dispose();
    throw error;
  }
}

export function mountPip(
  parent: THREE.Group, ramp: THREE.Texture,
  ready: (version: "production" | "procedural", digest?: string) => void,
) {
  const cancel = new AbortController();
  let actor: Actor | undefined;
  let pending = true;
  void loadPip(ramp, cancel.signal).then(loaded => {
    if (cancel.signal.aborted) { loaded.dispose(); return; }
    actor = loaded;
    parent.add(loaded.model);
    pending = false;
    ready("production", loaded.verified);
  }).catch((error: unknown) => {
    if (!cancel.signal.aborted) {
      pending = false;
      ready("procedural");
      console.warn("[STARSTEP] Using the fallback Pip.", error);
    }
  });
  return {
    get pending() { return pending; },
    get production() { return Boolean(actor); },
    get pose() { return actor?.model.userData.pose as string | undefined; },
    get paw() { return actor?.model.visible ? actor.paw : undefined; },
    sync(sim: Sim, dt: number, time = sim.time, gust = 0, below = false) {
      actor?.step(sim, dt, time, gust, below);
    },
    shake() { actor?.shake?.(); },
    dispose() {
      cancel.abort();
      actor?.model.removeFromParent();
      actor?.dispose();
      actor = undefined;
    },
  };
}
