import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import basinURL from "./assets/basin.glb?url";
import grassURL from "./assets/greensward.webp?url";
import stoneURL from "./assets/stonework.webp?url";
// The small packed-earth tile travels with the game script.
import earthURL from "./assets/packed-earth.webp?inline";
import courierURL from "./assets/courier.webp?url";
import valleyURL from "./assets/blue-valley.webp?url";
import plantingURL from "./assets/post-garden.webp?url";
import { limestone } from "./skykeep-paint";
import { prepareScene } from "./prepare-scene";
import { produced } from "../production";
import type { Disposable } from "../resources";
import { addPaving, lawnGeometry, shadeLawn, shadeTurf } from "./skykeep-paving";
import { grassWash } from "@/game/art/grass-wash";
import { addSpring } from "./skykeep-spring";
import { earthFromPaint, earthFromTile, paintYard, yardChoice } from "./yard-study";

const finishes = ["BasinStone", "BasinMetal", "BasinEnamel"];

// Keep at most one validated opening per World. Retain source data only.
// Each attachment stages fresh objects. World can reuse resident terrain
// maps after the handoff, once abandoning the stage is no longer possible.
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
      map: part.name === "BasinStone" ? limestone(undefined, ramp) : null,
    });
    original.dispose();
    part.castShadow = part.receiveShadow = true;
  }
}

async function painting(url: string, signal: AbortSignal, panoramic = false) {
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
  if (image.naturalWidth < 800 || image.naturalWidth !== image.naturalHeight * (panoramic ? 3 : 1))
    throw Error("Incomplete surface painting");
  return image;
}

// Fetch while Pip is greeting the player. Each request has exactly one
// owner, initially the title and then the mounted keep. A failed request
// still takes the normal fallback path when that keep consumes it.
function fetchOpening(cached?: Opening) {
  const controller = new AbortController();
  const { signal } = controller;
  const bytes = cached ? Promise.resolve(cached.bytes) : fetchBasin(signal);
  const grass = cached ? Promise.resolve(cached.grass) : painting(grassURL, signal);
  const stone = cached ? Promise.resolve(cached.stone) : painting(stoneURL, signal);
  const paint = Promise.all([grass, stone, bytes]);
  void paint.catch(() => {});
  return { controller, bytes, paint };
}

// Start the network requests alongside the terrain brushes. Nothing here
// owns a scene, creates a GPU object or modifies the fallback.
const query = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
const yard = yardChoice(query);
let first = query && query.get("p4-load") !== "before" &&
  produced("garden") ? fetchOpening() : undefined;

function prepareBasin({ controller, bytes, paint }: ReturnType<typeof fetchOpening>) {
  const scene = bytes.then(data => loadBasin(data, controller.signal));
  return { controller, ...prepareScene(scene, paint, discard) };
}
const approaching = new WeakMap<T.Texture, ReturnType<typeof prepareBasin>>();

export function approachSkykeep(ramp: T.Texture) {
  // A direct start may have installed the court without taking the title's
  // preload. Prefer that World's decoded paintings on the way home.
  const cached = openings.get(ramp);
  const next = prepareBasin(cached || !first ? fetchOpening(cached) : first);
  first = undefined;
  approaching.set(ramp, next);
  return () => {
    if (approaching.get(ramp) === next) {
      approaching.delete(ramp);
      next.controller.abort();
      next.discard();
    }
  };
}

// Once the court has been painted, prepare it for the way back. A portal
// draws it in the same frame.
export function approachAgain(ramp: T.Texture) {
  return openings.has(ramp) ? approachSkykeep(ramp) : undefined;
}

function surface(root: T.Group, name: string): T.Mesh<T.BufferGeometry, T.MeshToonMaterial> {
  const mesh = root.getObjectByName(name);
  if (!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshToonMaterial))
    throw Error("Missing " + name);
  return mesh;
}

// One upload source per decoded image. Meadow can tile the lawn
// independently of the courtyard.
// A lost 2D context invalidates only the copy, never the original image.
const prepared = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
function uploadSource(image: HTMLImageElement) {
  const ready = prepared.get(image);
  if (ready) return ready;
  const paper = document.createElement("canvas");
  paper.width = image.naturalWidth;
  paper.height = image.naturalHeight;
  try {
    // Chrome uploads a canvas faster from ordinary memory than from the card.
    const pen = paper.getContext("2d", { willReadFrequently: true });
    if (!pen) return image;
    pen.drawImage(image, 0, 0);
    if (pen.isContextLost?.()) return image;
    paper.addEventListener?.("contextlost", () => prepared.delete(image), { once: true });
    prepared.set(image, paper);
    return paper;
  } catch { return image; }
}

// Load these after the game script, alongside painting the courtyard. Head
// preloads would compete with the code that starts the renderer. Keep white
// fallback paper for the sign and transparent paper for the new foliage.
const prints = { courier: courierURL, valley: valleyURL, planting: plantingURL };
type Print = keyof typeof prints;
type Sheet = HTMLImageElement | HTMLCanvasElement;
const originals = new WeakMap<T.Texture, Partial<Record<Print, Sheet>>>();

function blankSheet(print: Print) {
  const paper = document.createElement("canvas");
  paper.width = paper.height = 1;
  const brush = paper.getContext("2d", { willReadFrequently: true });
  if (brush && print === "courier") {
    brush.fillStyle = "#fff";
    brush.fillRect(0, 0, 1, 1);
  }
  return paper;
}

export function courierMap(ramp: T.Texture, print: Print) {
  // A graphics reset needs a new texture immediately. Reuse the very same
  // CPU copy as the upload, unless that canvas lost its own context.
  const sheets = originals.get(ramp) ?? {};
  originals.set(ramp, sheets);
  const saved = sheets[print];
  const map = new T.Texture<Sheet>(saved ?? blankSheet(print));
  map.name = print + "-prints";
  map.anisotropy = print === "valley" ? 1 : 4;
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  if (saved) return map;
  const load = new AbortController();
  const cancel = () => load.abort();
  map.addEventListener("dispose", cancel);
  void painting(prints[print], load.signal, print === "valley").then(image => {
    if (load.signal.aborted) return;
    const source = uploadSource(image);
    sheets[print] = map.image = source;
    source.addEventListener?.("contextlost", () => {
      if (sheets[print] === source) delete sheets[print];
    }, { once: true });
    map.needsUpdate = true;
  }).catch((err: unknown) => {
    if (!load.signal.aborted) console.warn("School print unavailable", print, err);
  }).finally(() => map.removeEventListener("dispose", cancel));
  return map;
}

function paintingMap(image: HTMLImageElement) {
  const map = new T.Texture(uploadSource(image));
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

// The lawn's finished shaders. The title links the same ones early, while the
// images are in flight. The castle's extra grass is a second, plainer one.
export function finishLawn(contacts: T.Texture, lawn: T.MeshToonMaterial, turf?: T.MeshToonMaterial) {
  shadeLawn(lawn, contacts, !!turf);
  if (turf) shadeTurf(turf);
  const washes = [grassWash(lawn, true), ...(turf ? [grassWash(turf, false)] : [])];
  return (worn: boolean) => { for (const wash of washes) wash(worn); };
}

// A course switch reuses the same levelRoot. Abort the previous owner before
// any asynchronous result can mutate the new course or its readiness marker.
export function mountOpening(
  root: T.Group,
  ramp: T.Texture,
  canvas: HTMLCanvasElement,
  registerCover?: (parts: T.Object3D[]) => void,
  onIllustrated?: (retired: T.Object3D[], ...grounds: T.MeshToonMaterial[]) => void,
  onFallback?: () => void,
  castle = false,
) {
  const cached = openings.get(ramp);
  const next = approaching.get(ramp) ?? prepareBasin(fetchOpening(cached));
  approaching.delete(ramp);
  const { controller } = next;
  const { signal } = controller;
  canvas.dataset.skykeep = "loading";
  let disposed = false;
  let pending: T.Group | undefined;
  const staged: Disposable[] = [];
  let showLeaf: ((show: boolean, worn: boolean) => void) | undefined;
  let shadeWalk: ReturnType<typeof finishLawn> | undefined;
  let contacts: T.Texture | undefined;
  let spring: ReturnType<typeof addSpring> | undefined;

  function stage<R extends Disposable>(resource: R): R {
    staged.push(resource);
    return resource;
  }

  function abandon() {
    controller.abort();
    next.discard();
    if (pending) discard(pending, staged);
    pending = undefined;
    staged.length = 0;
  }

  // If decoding finished during the greeting, install the final lawn on
  // the very first draw. A later reply uses the same code and ownership.
  next.take((scene, [grass, stone, data]) => {
    if (signal.aborted) return discard(scene);
    pending = scene;
    const lawn = surface(root, "terrain-courtyard");
    const turf = castle ? surface(root, "terrain-turf") : undefined;
    const wall = surface(root, "terrain-masonry");
    finishBasin(scene, ramp);
    const grassMap = stage(paintingMap(grass));
    const stoneMap = stage(paintingMap(stone));
    grassMap.name = "opening-lawn";
    stoneMap.name = "opening-stone";
    const tint = new T.Color(0xf3f5fa);
    const geometry = stage(lawnGeometry(castle));
    const paving = addPaving(scene, ramp, stoneMap);
    const shade = stage(paving.shade);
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
    if (turf) {
      replaced.push(turf.material.map);
      turf.material.map = grassMap;
    }
    shadeWalk = finishLawn(shade, lawn.material, turf?.material);
    lawn.geometry = geometry;
    lawn.castShadow = false;
    for (const layer of fallback) {
      if (layer) layer.visible = false;
    }
    contacts = shade;
    showLeaf = paving.showLeaf;
    spring = animate;
    pending = undefined;
    staged.length = 0;
    canvas.dataset.skykeep = "illustrated";
    if (!cached) openings.set(ramp, { grass, stone, bytes: data });
    release(replaced);
    if (castle && yard && !signal.aborted) {
      void paintYard(root, ramp, yard, signal, () => {
        if (yard === "code") return earthFromPaint(grass, stone);
        return painting(earthURL, signal).then(earthFromTile);
      }).catch((err: unknown) => {
        if (!signal.aborted) console.warn("Yard painting unavailable, keeping sand", err);
      });
    }
    if (!signal.aborted) onIllustrated?.(fallback.filter(layer => layer !== undefined), lawn.material, ...(turf ? [turf.material] : []));
  }, (err: unknown) => {
    if (signal.aborted) return;
    abandon();
    canvas.dataset.skykeep = "fallback";
    console.warn("Using the fallback courtyard", err);
    onFallback?.();
  });
  return {
    sync(time: number, glow = 0, leaf = false) {
      const worn = produced("westWalk");
      shadeWalk?.(worn);
      showLeaf?.(leaf, worn);
      spring?.(time, glow);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      abandon();
      if (contacts) release([contacts]);
      spring = undefined;
      showLeaf = undefined;
      delete canvas.dataset.skykeep;
    },
  };
}
