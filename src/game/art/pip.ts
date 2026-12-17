import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import modelUrl from "../../../docs/preproduction/specimens/pip-craft/pip-craft.glb?url";
import type { Sim } from "../sim";
import { animatePip } from "./pip-motion";
import { PIP_SHA256, rigPip } from "./pip-rig";

async function loadPip(signal: AbortSignal) {
  const response = await fetch(modelUrl, { signal });
  if (!response.ok) throw new Error(`Pip model request returned ${response.status}`);
  const bytes = await response.arrayBuffer();
  // A different vertex order would invalidate the authored skin regions.
  if (bytes.byteLength !== 333756) throw new Error("Unexpected Pip GLB length");
  let verified: string | undefined;
  if (globalThis.crypto?.subtle) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const sha = Array.from(digest, (v) => v.toString(16).padStart(2, "0")).join("");
    if (sha !== PIP_SHA256) throw new Error("Unexpected Pip GLB revision");
    verified = sha;
  }
  signal.throwIfAborted();
  return { scene: (await new GLTFLoader().parseAsync(bytes, "")).scene, verified };
}

export function mountPip(parent: THREE.Group, ramp: THREE.Texture, ready: (digest?: string) => void) {
  const cancel = new AbortController();
  const { signal } = cancel;
  let pending = true;
  let animate: ReturnType<typeof animatePip> | undefined;
  const cleanup: Array<() => void> = [];
  const release = () => {
    animate = undefined;
    while (cleanup.length) cleanup.pop()?.();
  };

  // Fetch and parse once per World, not once per course. The fallback stays
  // visible until the mesh, its atlas and the entire rig are ready together.
  void loadPip(signal).then(({ scene, verified }) => {
    const source = scene.getObjectByName("Pip");
    if (!(source instanceof THREE.Mesh) || !(source.material instanceof THREE.MeshStandardMaterial)) {
      throw new Error("Pip mesh missing");
    }
    const atlas = source.material.map;
    const image = atlas?.image as ImageBitmap | HTMLImageElement | undefined;
    source.material.dispose();
    cleanup.push(() => {
      source.geometry.dispose();
      atlas?.dispose();
      if (image && "close" in image) image.close();
    });
    signal.throwIfAborted();
    if (!atlas || image?.width !== 896 || image.height !== 896) throw new Error("Pip atlas missing");

    const material = new THREE.MeshToonMaterial({ map: atlas, gradientMap: ramp });
    cleanup.push(() => material.dispose());
    const rig = rigPip(source.geometry, material);
    cleanup.push(() => {
      rig.mesh.removeFromParent();
      rig.mesh.skeleton.dispose();
    });
    animate = animatePip(rig, window.matchMedia?.("(prefers-reduced-motion: reduce)"));
    parent.add(rig.mesh);
    pending = false;
    ready(verified);
  }).catch((error: unknown) => {
    pending = false;
    release();
    if (!signal.aborted) console.warn("[STARSTEP] Using the fallback Pip.", error);
  });
  return {
    get pending() {
      return pending;
    },
    sync(sim: Sim, dt: number, time = sim.time, gust = 0) {
      animate?.(sim, dt, time, gust);
    },
    dispose() {
      cancel.abort();
      release();
    },
  };
}
