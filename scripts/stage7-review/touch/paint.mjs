// Read exact portable textures, including the stamp baked by the reference Chromium.
// A phone never has to reproduce a particular browser's 2D canvas rasterization.
import * as T from "three";
import { prepare, requireThat as check } from "./original.mjs";
import { pins } from "./session.mjs";
import { sha } from "./digest.mjs";

const base64 = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};

async function load(name) {
  const res = await fetch("assets/" + name);
  check(res.ok, "Cannot load " + name);
  const bytes = new Uint8Array(await res.arrayBuffer());
  check((await sha(bytes)) === pins.assets[name], "Digest mismatch for " + name);
  if (name.endsWith(".glb")) return base64(bytes);
  const img = new Image();
  img.src = "data:image/png;base64," + base64(bytes);
  await img.decode();
  return img;
}

export async function assets() {
  const entries = await Promise.all(
    Object.keys(pins.assets).map(async (n) => [n.split(".")[0], await load(n)]),
  );
  const { Pip, Orchard, gold, ...tiles } = Object.fromEntries(entries);
  return { pipBytes: Pip, orchardBytes: Orchard, tiles, gold };
}

export async function dress(world, sim, data) {
  const sky = world.scene.children.find((o) => o.material === world.skyMat);
  const art = await prepare(world, sim, data);
  const map = new T.Texture(data.gold);
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  const gold = new T.MeshToonMaterial({ map, gradientMap: world.grad, emissive: 0x39210a });
  const flat = world.coins.material;
  const pieces = world.levelRoot.children.filter(
    (o) =>
      o.isMesh &&
      o.position.x === 0 &&
      o.position.z === 16.2 &&
      ["CylinderGeometry", "BoxGeometry"].includes(o.geometry.type),
  );
  const heights = pieces.map((o) => o.position.y);
  check(pieces.length === 2 && heights[0] === 0.45 && heights[1] === 0.92, "Signed post");
  const foliage = world.scene.children.filter((o) => o.isInstancedMesh).map((batch) => ({ batch }));
  check(
    art.anchors.filter((p) => p.support === null).length === 2 &&
      foliage.reduce((n, o) => n + o.batch.count, 0) === 8,
    "Tree selection",
  );
  const select = (mode) => {
    check(mode === "A" || mode === "graybox", "Unknown presentation");
    art.select(mode);
    const a = mode === "A",
      k = a ? 0.58 / 0.96 : 1;
    pieces.forEach((o, i) => {
      o.position.y = heights[i] * k;
      o.scale.y = k;
    });
    world.coins.material = a ? gold : flat;
    check(sky.material === world.skyMat && sky.visible, "Sky drift");
  };
  return {
    ...art,
    select,
    instances: foliage,
    extra: [],
    dispose() {
      select("graybox");
      gold.dispose();
      map.dispose();
      art.dispose();
    },
  };
}
