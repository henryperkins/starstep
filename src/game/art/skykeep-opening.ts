import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import basinURL from "./assets/basin.glb?url";
import grassURL from "./assets/greensward.webp?url";
import stoneURL from "./assets/stonework.webp?url";
import { limestone } from "./skykeep-paint";
import { addPaving, lawnGeometry } from "./skykeep-paving";
import { addSpring } from "./skykeep-spring";

const finishes = ["BasinStone", "BasinMetal", "BasinEnamel"];

async function loadBasin(signal: AbortSignal) {
  const response = await fetch(basinURL, { signal });
  if (!response.ok) throw Error("Basin request " + response.status);
  const bytes = await response.arrayBuffer();
  signal.throwIfAborted();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(bytes, "");
  signal.throwIfAborted();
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
  return { scene, parts };
}

async function painting(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  if (image.naturalWidth < 800 || image.naturalWidth !== image.naturalHeight)
    throw Error("Incomplete surface painting");
  return image;
}

function finishSurface(root: T.Group, name: string, image: HTMLImageElement) {
  const mesh = root.getObjectByName(name);
  if (!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshToonMaterial))
    throw Error("Missing " + name);
  const map = new T.Texture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  mesh.material.map?.dispose();
  mesh.material.map = map;
  return mesh;
}

// A course switch reuses the same levelRoot. Abort the previous owner before
// any asynchronous result can mutate the new course or its readiness marker.
export function mountOpening(root: T.Group, ramp: T.Texture, canvas: HTMLCanvasElement) {
  const controller = new AbortController();
  const { signal } = controller;
  canvas.dataset.skykeep = "loading";
  let contacts: T.Texture | undefined;
  let spring: ReturnType<typeof addSpring> | undefined;
  void Promise.all([loadBasin(signal), painting(grassURL), painting(stoneURL)])
    .then(([basin, grass, stone]) => {
      if (signal.aborted) return;
      const { scene, parts } = basin;
      scene.name = "skykeep-spring";
      const rock = limestone();
      for (const part of parts) {
        part.material.dispose();
        part.material = new T.MeshToonMaterial({
          name: part.name,
          gradientMap: ramp,
          vertexColors: true,
          map: part.name === "BasinStone" ? rock : null,
        });
        part.castShadow = part.receiveShadow = true;
      }
      const lawn = finishSurface(root, "terrain-courtyard", grass);
      const wall = finishSurface(root, "terrain-masonry", stone);
      wall.material.color.set(0xf3f5fa);
      lawn.geometry.dispose();
      lawn.geometry = lawnGeometry();
      lawn.castShadow = false;
      contacts = addPaving(scene, ramp, wall.material.map!, lawn.material);
      spring = addSpring(scene, ramp);
      for (const label of ["basin-fallback", "fountain-inlay", "fountain-ripples"]) {
        const fallback = root.getObjectByName(label);
        if (fallback) fallback.visible = false;
      }
      root.add(scene);
      canvas.dataset.skykeep = "illustrated";
    })
    .catch((err: unknown) => {
      if (signal.aborted) return;
      canvas.dataset.skykeep = "fallback";
      console.warn("Using the fallback courtyard", err);
    });
  return {
    sync(time: number) {
      spring?.(time);
    },
    dispose() {
      controller.abort();
      contacts?.dispose();
      delete canvas.dataset.skykeep;
    },
  };
}
