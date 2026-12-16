import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import basinURL from "./assets/basin.glb?url";
import grassURL from "./assets/greensward.webp?url";
import stoneURL from "./assets/stonework.webp?url";
import { limestone } from "./skykeep-paint";
import type { Disposable } from "../resources";
import { addPaving, lawnGeometry, shadeLawn } from "./skykeep-paving";
import { addSpring } from "./skykeep-spring";

const finishes = ["BasinStone", "BasinMetal", "BasinEnamel"];

// Keep at most one validated opening per World. Retain source data only.
// Every visit still owns its own Three objects and abort controller.
type Opening = { bytes: ArrayBuffer; grass: HTMLImageElement; stone: HTMLImageElement };
const openings = new WeakMap<T.Texture, Opening>();

// Reuse the decoded lawn on the terraces. Only a fully installed opening
// enters this cache. Early exits and failed loads keep Meadow's own paint.
export function meadowGrass(ramp: T.Texture) {
  const opening = openings.get(ramp);
  if (!opening) return;
  const map = paintingMap(opening.grass);
  map.name = "meadow-grass";
  map.repeat.setScalar(11.4 / 7.4);
  return map;
}

async function fetchBasin(signal: AbortSignal) {
  const response = await fetch(basinURL, { signal });
  if (!response.ok) throw Error("Basin request " + response.status);
  return response.arrayBuffer();
}

async function loadBasin(bytes: ArrayBuffer, signal: AbortSignal) {
  signal.throwIfAborted();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(bytes, "");
  return scene;
}

function finishBasin(scene: T.Group, ramp: T.Texture) {
  const roles = new Set(finishes);
  const parts = scene.children.map((mesh) => {
    if (
      !(mesh instanceof T.Mesh) ||
      !roles.delete(mesh.name) ||
      mesh.material.name !== mesh.name ||
      !mesh.geometry.hasAttribute("uv") ||
      !mesh.geometry.hasAttribute("color") ||
      !mesh.geometry.hasAttribute("normal") ||
      mesh.position.distanceTo(new T.Vector3(0, 1, 10)) > 0.001
    )
      throw Error("Unexpected basin part " + mesh.name);
    return mesh;
  });
  const bounds = new T.Box3().setFromObject(scene, true);
  if (
    roles.size ||
    bounds.min.distanceTo(new T.Vector3(-1.7, 0, 8.3)) > 0.001 ||
    bounds.max.distanceTo(new T.Vector3(1.7, 1, 11.7)) > 0.001
  )
    throw Error("K03 support mismatch");
  scene.name = "skykeep-spring";
  for (const part of parts) {
    const original = part.material;
    part.material = new T.MeshToonMaterial({
      name: part.name,
      gradientMap: ramp,
      vertexColors: true,
      map: part.name === "BasinStone" ? limestone() : null,
    });
    original.dispose();
    part.castShadow = part.receiveShadow = true;
  }
}

async function painting(url: string, signal: AbortSignal) {
  const image = new Image();
  const cancel = () => {
    image.src = "";
  };
  signal.addEventListener("abort", cancel);
  try {
    image.src = url;
    await image.decode();
  } finally {
    signal.removeEventListener("abort", cancel);
  }
  if (image.naturalWidth < 800 || image.naturalWidth !== image.naturalHeight)
    throw Error("Incomplete surface painting");
  return image;
}

function surface(root: T.Group, name: string): T.Mesh<T.BufferGeometry, T.MeshToonMaterial> {
  const mesh = root.getObjectByName(name);
  if (!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshToonMaterial))
    throw Error("Missing " + name);
  return mesh;
}

function paintingMap(image: HTMLImageElement) {
  const map = new T.Texture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

// Disposing a Three resource invokes listeners. One bad listener must not
// strand the other resources or turn a completed install back into a fallback.
function release(resources: Iterable<Disposable | null>) {
  for (const resource of new Set(resources)) {
    try {
      resource?.dispose();
    } catch (error) {
      console.warn("Skykeep resource cleanup failed", error);
    }
  }
}

// Until the handoff, World.disposeTree cannot see the detached basin or
// the new surfaces. Paving shares the wall map and water shares one disk.
// Only collect owned maps, never the world's toon ramp.
function discard(scene: T.Group, staged: Disposable[] = []) {
  scene.removeFromParent();
  scene.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    staged.push(object.geometry);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      staged.push(material);
      if (material.map instanceof T.Texture) staged.push(material.map);
    }
  });
  release(staged);
}

// A course switch reuses the same levelRoot. Abort the previous owner before
// any asynchronous result can mutate the new course or its readiness marker.
export function mountOpening(
  root: T.Group,
  ramp: T.Texture,
  canvas: HTMLCanvasElement,
  registerCover?: (parts: T.Object3D[]) => void,
  onIllustrated?: () => void,
  onFallback?: () => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  canvas.dataset.skykeep = "loading";
  let disposed = false;
  let pending: T.Group | undefined;
  const staged: Disposable[] = [];
  let contacts: T.Texture | undefined;
  let spring: ReturnType<typeof addSpring> | undefined;

  function stage<R extends Disposable>(resource: R): R {
    staged.push(resource);
    return resource;
  }

  function abandon() {
    controller.abort();
    if (pending) discard(pending, staged);
    pending = undefined;
    staged.length = 0;
  }

  // Parsing itself is not abortable. Take ownership when it completes,
  // even if a painting already rejected or is still waiting to decode.
  const cached = openings.get(ramp);
  const bytes = cached ? Promise.resolve(cached.bytes) : fetchBasin(signal);
  const basin = bytes.then((data) => loadBasin(data, signal)).then((scene) => {
    if (signal.aborted) return discard(scene);
    pending = scene;
    return scene;
  });

  void Promise.all([basin, cached?.grass ?? painting(grassURL, signal), cached?.stone ?? painting(stoneURL, signal), bytes])
    .then(([scene, grass, stone, data]) => {
      if (!scene || signal.aborted) return;
      const lawn = surface(root, "terrain-courtyard");
      const wall = surface(root, "terrain-masonry");
      finishBasin(scene, ramp);
      const grassMap = stage(paintingMap(grass));
      const stoneMap = stage(paintingMap(stone));
      const tint = new T.Color(0xf3f5fa);
      const geometry = stage(lawnGeometry());
      const shade = stage(addPaving(scene, ramp, stoneMap));
      const animate = addSpring(scene, ramp);
      const fallback = ["basin-fallback", "fountain-inlay", "fountain-ripples"].map((name) =>
        root.getObjectByName(name),
      );

      // add() fires synchronous listeners after parenting. They can fail or
      // change course. Keep the entire fallback alive until they return.
      root.add(scene);
      if (signal.aborted) return;
      if (scene.parent !== root) throw Error("Opening was not attached");
      registerCover?.(
        scene.children.filter(({ name }) => name.startsWith("Basin") || name.startsWith("spring-")),
      );

      // Preserve material IDs and the wall's existing camera-cover variant.
      // Cloning changes Three's draw order at the arch and wall seams.
      const replaced = [lawn.material.map, wall.material.map, lawn.geometry];
      lawn.material.map = grassMap;
      wall.material.map = stoneMap;
      wall.material.color.copy(tint);
      shadeLawn(lawn.material, shade);
      lawn.geometry = geometry;
      lawn.castShadow = false;
      for (const layer of fallback) {
        if (layer) layer.visible = false;
      }
      contacts = shade;
      spring = animate;
      pending = undefined;
      staged.length = 0;
      canvas.dataset.skykeep = "illustrated";
      if (!cached) openings.set(ramp, { grass, stone, bytes: data });
      release(replaced);
      if (!signal.aborted) onIllustrated?.();
    })
    .catch((err: unknown) => {
      if (signal.aborted) return;
      abandon();
      canvas.dataset.skykeep = "fallback";
      console.warn("Using the fallback courtyard", err);
      onFallback?.();
    });
  return {
    sync(time: number, glow = 0) {
      spring?.(time, glow);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      abandon();
      if (contacts) release([contacts]);
      spring = undefined;
      delete canvas.dataset.skykeep;
    },
  };
}
