import * as T from "three";
import type { Level, Solid } from "@/game/levels";
import type { Sim } from "@/game/sim";
import { models } from "../../../docs/preproduction/specimens/moss-study/carvings.mjs?terrain";
import type { BrushSources } from "./brush-queue";
import { mountGeometry } from "@/game/art/geometry-buffers";
import { paints } from "@/game/art/terrain-paint";
import { lawnPaint } from "@/game/art/skykeep-paving";

type Role = keyof typeof paints;
type Batch = {
  position: number[];
  normal: number[];
  color: number[];
  uv: number[];
  index: number[];
};

// These are CPU-side sources. World may also retain the completed Keep’s
// terrain textures. Meshes and paints in progress belong to each visit.
const sources = new WeakMap<T.Texture, Map<Role, HTMLCanvasElement>>();
const carvings = new WeakMap<T.Texture, { name: string; geometry: T.BufferGeometry }[]>();

export type { BrushSources } from "./brush-queue";
const sheets = new WeakMap<T.Texture, BrushSources>();
export function supplyBrushes(ramp: T.Texture, images: BrushSources) {
  sheets.set(ramp, images);
}
function takeBrush(role: Role, ramp: T.Texture) {
  const pending = sheets.get(ramp);
  const sheet = pending?.get(role);
  pending?.delete(role);
  if (!sheet) return;
  const pixels = "data" in sheet;
  if (!pixels && (!sheet.complete || sheet.naturalWidth !== 512 || sheet.naturalHeight !== 512)) return;
  const tile = document.createElement("canvas");
  tile.width = pixels ? sheet.width : 512;
  tile.height = pixels ? sheet.height : 512;
  const brush = tile.getContext("2d", pixels ? { willReadFrequently: true } : undefined);
  if (!brush) return;
  try {
    if (pixels) brush.putImageData(sheet, 0, 0);
    else brush.drawImage(sheet, 0, 0);
    return tile;
  } catch {
    return;
  }
}

function source(role: Role, ramp: T.Texture): HTMLCanvasElement {
  let images = sources.get(ramp);
  if (!images) sources.set(ramp, (images = new Map()));
  let image = images.get(role);
  if (!image) {
    image = takeBrush(role, ramp) ?? paints[role]((layer) => source(layer, ramp));
    images.set(role, image);
  }
  return image;
}

export { source as terrainPainting };

// WebGL2 texture storage is immutable after the first draw. Keep the
// selected filtering when a larger painting takes over from a wash.
function replaceWash(mat: T.MeshToonMaterial, wash: T.CanvasTexture, image: HTMLCanvasElement) {
  if (mat.map !== wash) return;
  const map = new T.CanvasTexture(image);
  map.colorSpace = wash.colorSpace;
  map.wrapS = wash.wrapS;
  map.wrapT = wash.wrapT;
  map.flipY = wash.flipY;
  map.anisotropy = wash.anisotropy;
  mat.map = map;
  wash.dispose();
}

export function finishFallback(root: T.Group, ramp: T.Texture) {
  for (const [name, role] of [["terrain-courtyard", "fullCourtyard"], ["terrain-turf", "meadow"]] as const) {
    const lawn = root.getObjectByName(name);
    if (lawn instanceof T.Mesh && lawn.material.map instanceof T.CanvasTexture) {
      replaceWash(lawn.material, lawn.material.map, source(role, ramp));
    }
  }
}

// The first title frame sees the courtyard, orchard and carved wall.
// Distant treads and crates get their local color, then the full grain
// and trim on the next render, before the player can use any of them.
const tints: Partial<Record<Role, string>> = {
  limestone: "#e8ddc1", lookout: "#e4d29d", timber: "#ce9656", grain: "#99582f",
  crate: "#b3804d", crateTop: "#daa665", pad: "#ca9458", padEnd: "#99582f",
};

function wash(ink: string, size = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Terrain paint requires Canvas 2D");
  g.fillStyle = ink;
  g.fillRect(0, 0, size, size);
  return canvas;
}

export type FirstPaint = { base: (() => void)[]; finish: (() => void)[] };

function material(role: Role, ramp: T.Texture, pending?: FirstPaint) {
  // Program linking only needs texture properties. Paint while the driver
  // works. Only promote this course's maps, never a replacement illustration.
  const map = new T.CanvasTexture(pending ? document.createElement("canvas") : source(role, ramp));
  const mat = new T.MeshToonMaterial({ map, gradientMap: ramp, vertexColors: true });
  if (pending) pending.base.push(() => {
    if (mat.map !== map) return;
    const tint = tints[role];
    const early = sheets.get(ramp)?.get(role);
    if (!(early && "data" in early) && (tint || role === "masonry" || role === "wallContact")) {
      map.image = tint ? wash(tint) : paints[role](() => wash("#e8ddc1", 512));
      pending.finish.push(() => {
        if (mat.map === map) replaceWash(mat, map, source(role, ramp));
      });
    } else {
      map.image = source(role, ramp);
    }
    map.needsUpdate = true;
  });
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  if (role === "orchard") map.flipY = false;
  else map.wrapS = map.wrapT = T.RepeatWrapping;
  return mat;
}

// BoxGeometry emits +/-X, +/-Y, +/-Z with separate vertices per side.
// Apply the Meadow A chart from the arrival study before batching.
function paintFor(
  mat: Solid["mat"],
  cap: boolean,
  face: number,
  keep: boolean,
  support: number,
): Role {
  if (keep) {
    if (mat === "crate") return face === 2 ? "crateTop" : face === 3 ? "timber" : "crate";
    // The castle's boards come after the original 17 pieces. Pad paint would make them look like a jump.
    if (mat === "wood" && support > 16) return "timber";
    if (mat === "wood") return face === 2 ? "pad" : face < 2 ? "padEnd" : "timber";
    if (cap && face === 2) {
      if (support === 7) return "roofTile";
      if (support >= 8 && support <= 10) return "lookout";
    }
    // Only the two inward faces carry the alternating wall-kick pattern.
    if (!cap && ((support === 13 && face === 0) || (support === 14 && face === 1)))
      return "wallContact";
  }
  if (mat === "grass") {
    if (!cap) return "bank";
    if (face !== 2) return "sod";
    return !keep ? "meadow" : support ? "turf" : "courtyard";
  }
  if (mat === "wood") return face < 2 ? "grain" : "timber";
  if (mat === "crate" || mat === "sand") return mat;
  return cap ? "limestone" : "masonry";
}

function chart(
  role: Role,
  u: number,
  v: number,
  x: number,
  z: number,
  across: number,
  down: number,
) {
  switch (role) {
    case "meadow":
      return [(x * 0.944 + z * 0.33) / 11.4, (x * 0.33 - z * 0.944) / 11.4];
    case "sod":
      return [(u * across) / 2.2, v];
    case "bank":
      return [(u * across) / 3, 1 - ((1 - v) * down) / 3];
    case "grain":
      return [(u * Math.round(across / 0.6)) / 4, v];
    case "timber":
      return [u, 1 - ((1 - v) * Math.max(1, Math.round(down / 0.6))) / 4];
    case "masonry":
      return [
        (u * Math.max(1, Math.round(across / 1.7))) / 3,
        1 - ((1 - v) * Math.max(1, Math.round(down / 0.8))) / 6,
      ];
    case "limestone":
      return [(u * across) / 2.4, (v * down) / 2.4];
    case "sand":
      return [(u * across) / 4, (v * down) / 4];
    default:
      return [u, v];
  }
}

// The castle's extra grass follows the painted lawn's own grid: every metre, and
// every half metre level with the spring. Their corners then meet along each join.
function layTurf(batch: Batch, [x0, , z0]: Solid["min"], [x1, y, z1]: Solid["max"]) {
  const lines = (from: number, to: number, spring: number) => {
    const at = [from];
    for (let v = Math.floor(from) + 1; v < to; v += v >= spring - 3 && v < spring + 3 ? 0.5 : 1) at.push(v);
    return [...at, to];
  };
  const xs = lines(x0, x1, 0), first = batch.position.length / 3;
  lines(z0, z1, 10).forEach((z, row) => xs.forEach((x, column) => {
    const { uv, color } = lawnPaint(x, z, true);
    batch.position.push(x, y, z);
    batch.normal.push(0, 1, 0);
    batch.uv.push(...uv);
    batch.color.push(...color);
    if (!row || !column) return;
    const at = first + row * xs.length + column, back = at - xs.length;
    batch.index.push(back - 1, at - 1, back, at - 1, at, back);
  }));
}

export function terrainGeometry(course: Level["id"], solids: readonly Solid[], omitBasin = false, fitted = false) {
  const batches = new Map<Role, Batch>();
  const geometry = new Map<Role, T.BufferGeometry>();
  const keep = course === "keep";
  if (!keep && course !== "meadow") return geometry;

  solids.forEach(({ min, max, mat, move }, i) => {
    if (move || (keep && omitBasin && i === 3)) return;
    const width = max[0] - min[0],
      height = max[1] - min[1],
      depth = max[2] - min[2];
    const lip = Math.min(0.22, height * 0.5);
    const single = mat === "crate" || (keep && mat === "wood");
    for (const cap of single ? [false] : [false, true]) {
      // Preserve the signed 1.012 Meadow cap in Before. The production
      // chart instead meets the exact bounds, including its underside.
      const scale = cap && !keep && !fitted ? 1.012 : 1;
      const w = width * scale,
        d = depth * scale;
      const h = single ? height : cap ? lip : height - lip;
      const box = new T.BoxGeometry(w, h, d);
      box.translate(
        (min[0] + max[0]) / 2,
        cap ? max[1] - h / 2 : min[1] + h / 2,
        (min[2] + max[2]) / 2,
      );
      const { position, normal, uv } = box.attributes;
      for (let face = 0; face < 6; face++) {
        const role = paintFor(mat, cap, face, keep, i);
        let batch = batches.get(role);
        if (!batch) {
          batch = { position: [], normal: [], uv: [], color: [], index: [] };
          batches.set(role, batch);
        }
        if (role === "turf") {
          layTurf(batch, min, max);
          continue;
        }
        const offset = batch.position.length / 3;
        const across = face < 2 ? d : w,
          down = face === 2 || face === 3 ? d : h;
        for (let j = face * 4; j < face * 4 + 4; j++) {
          const x = position.getX(j),
            z = position.getZ(j),
            v = uv.getY(j);
          batch.position.push(x, position.getY(j), z);
          batch.normal.push(normal.getX(j), normal.getY(j), normal.getZ(j));
          batch.uv.push(...chart(role, uv.getX(j), v, x, z, across, down));
          const tint = new T.Color(0xffffff);
          if (keep && i === 7 && cap && face !== 2) tint.set(0xed9675);
          else if (keep && (mat === "wood" || mat === "crate") && face === 3) tint.set(0x775563);
          else if (keep && mat === "wood" && face !== 2) tint.set(v ? 0xffe3c1 : 0x9c736c);
          else if (keep && (i === 13 || i === 14) && role !== "wallContact")
            tint.set(cap ? 0xfff4d4 : v ? 0xc5dbdc : 0x9fa8ad);
          else if (role === "masonry" && !v) tint.set(0xc6aea2);
          else if (role === "sand" && !cap) tint.set(0xe1ad85);
          batch.color.push(tint.r, tint.g, tint.b);
        }
        for (let j = face * 6; j < face * 6 + 6; j++)
          batch.index.push(offset + box.index!.getX(j) - face * 4);
      }
      box.dispose();
    }
  });
  for (const [role, batch] of batches) {
    const geo = new T.BufferGeometry();
    for (const key of ["position", "normal", "uv", "color"] as const) {
      geo.setAttribute(key, new T.Float32BufferAttribute(batch[key], key === "uv" ? 2 : 3));
    }
    geo.setIndex(batch.index);
    geometry.set(role, geo);
  }
  return geometry;
}

export function orchardAnchors(level: Level) {
  const trees = ["Tiered", "Low", "Narrow", "Tiered", "Narrow", "Low", "Tiered"];
  let index = 0;
  return level.props.flatMap((p) => {
    if (p.k !== "tree" && p.k !== "bush") return [];
    const name =
      p.k === "tree"
        ? trees[index++ % trees.length]
        : level.id === "meadow" && p.x === 8.5 && p.z === -4
          ? "Hedge"
          : "Shrub";
    // Keep the M03 edge anchor and withhold both unsupported M05 trees.
    if (
      !level.solids.some(
        ({ min, max }) =>
          p.x >= min[0] && p.x <= max[0] && p.z >= min[2] && p.z <= max[2] && p.y === max[1],
      )
    )
      return [];
    return [{ name, x: p.x, y: p.y, z: p.z, scale: p.s ?? 1 }];
  });
}

// Keep the shared trunk, crown and atlas. Fold small paired leaves out from
// the upper arcs of the carved canopy, in the very same instanced draw. Using
// the existing UV chart here also keeps camera fade and shadow ownership whole.
export function dressCanopy(geo: T.BufferGeometry, shrub: boolean) {
  const { position, normal, color, uv } = geo.attributes;
  const xyz = Array.from(position.array),
    norms = Array.from(normal.array);
  const colors = Array.from(color.array),
    tex = Array.from(uv.array),
    indices = Array.from(geo.index!.array);
  const up = new T.Vector3(0, 1, 0);
  let count = 0;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    // UV range of the lower, canopy region. Skip its duplicated seam.
    if (v < 0.67 || v > 0.91 || u > 0.98) continue;
    const dir = new T.Vector3().fromBufferAttribute(normal, i);
    if (dir.y < -0.5 || Math.abs(dir.y) > 0.96) continue;
    const right = new T.Vector3().crossVectors(up, dir).normalize();
    const branch = new T.Vector3().fromBufferAttribute(position, i);
    const size = (shrub ? 0.097 : 0.158) * (1 + 0.22 * Math.sin(13 * i));
    const shade = shrub ? 1 : 0.8 + 0.2 * branch.y;
    for (const side of [-1, 1]) {
      const axis = right
        .clone()
        .multiplyScalar(side * 0.8)
        .addScaledVector(up, 0.46 + 0.26 * Math.sin(i + side))
        .addScaledVector(dir, 0.57)
        .normalize();
      const cross = new T.Vector3().crossVectors(dir, axis).normalize();
      const base = xyz.length / 3;
      const part = (length: number, width: number, fold: number, light: number) => {
        const p = branch
          .clone()
          .addScaledVector(axis, size * length)
          .addScaledVector(cross, size * width)
          .addScaledVector(dir, size * fold);
        const n = dir
          .clone()
          .addScaledVector(cross, 0.94 * width)
          .addScaledVector(up, 0.36)
          .normalize();
        xyz.push(p.x, Math.min(shrub ? 0.55 : 1.85, p.y), p.z);
        norms.push(n.x, n.y, n.z);
        colors.push(
          light * shade * (side === 1 ? 1.17 : 0.89),
          light * shade * 1.18,
          light * shade * 0.77,
        );
        tex.push(0.19 + 0.65 * u + 0.13 * width, 0.89 - 0.18 * length);
      };
      part(-0.39, 0, -0.16, 0.47);
      part(0.3, -0.32, 0.13, 0.88);
      part(0.82, 0, 0.1, 1.21);
      part(0.3, 0.32, 0.13, 1.03);
      part(0.32, 0, 0.37, 1.27);
      indices.push(
        base,
        base + 1,
        base + 4,
        base + 1,
        base + 2,
        base + 4,
        base + 2,
        base + 3,
        base + 4,
        base + 3,
        base,
        base + 4,
      );
      count++;
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(norms, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  geo.setIndex(indices);
  geo.userData.leafCount = count;
}

// Runtime solids are recreated on each visit. Keep one unshaded template per
// castle, keyed by the ordered inputs used to batch its faces.
const grounds = new WeakMap<Level, {
  layout: string;
  floor: Map<Role, T.BufferGeometry>;
  basin: Map<Role, T.BufferGeometry>;
}>();

function castleGround({ level, solids }: Sim) {
  const layout = JSON.stringify(solids.map(({ min, max, mat, move }) => [min, max, mat, move]));
  let saved = grounds.get(level);
  if (saved?.layout !== layout) {
    saved = {
      layout,
      floor: terrainGeometry("keep", solids, true),
      basin: terrainGeometry("keep", [solids[3]]),
    };
    grounds.set(level, saved);
  }
  return saved;
}

export function addTerrain(root: T.Group, sim: Sim, ramp: T.Texture, pending?: FirstPaint, grass?: T.Texture): T.Mesh | null {
  const keep = sim.level.id === "keep";
  const fixed = keep && sim.level.castle && sim.context?.treatment === "illustrated" ? castleGround(sim) : undefined;
  for (const [role, geo] of fixed?.floor ?? terrainGeometry(sim.level.id, sim.solids, keep)) {
    const geometry = fixed ? mountGeometry(geo.attributes, geo.index) : geo;
    const surface = role === "meadow" && grass
      ? new T.MeshToonMaterial({ map: grass, gradientMap: ramp, vertexColors: true, color: 0xf4ffed })
      : material(role, ramp, pending);
    const mesh = new T.Mesh(geometry, surface);
    mesh.name = "terrain-" + role;
    // The castle's new ground lies flat, with nothing beneath it to shade.
    mesh.castShadow = !keep || (role !== "turf" && role !== "sand");
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  if (keep) {
    // Keep the complete K03 support visible until its model is ready. Splitting
    // it out here avoids cutting holes in the other batched stone surfaces.
    const fallback = new T.Group();
    fallback.name = "basin-fallback";
    for (const [role, geo] of fixed?.basin ?? terrainGeometry("keep", [sim.solids[3]])) {
      const geometry = fixed ? mountGeometry(geo.attributes, geo.index) : geo;
      const mesh = new T.Mesh(geometry, material(role, ramp, pending));
      mesh.castShadow = mesh.receiveShadow = true;
      fallback.add(mesh);
    }
    root.add(fallback);
  }
  const anchors = orchardAnchors(sim.level);
  if (!anchors.length && !sim.enemies.length) return null;

  // The same source carvings that export Orchard.glb and MossCritter.glb
  // share one painted atlas, without a second download or async mount race.
  const atlas = material("orchard", ramp, pending);
  let shapes = carvings.get(ramp);
  if (!shapes) {
    shapes = models(atlas).map(({ name, geometry }) => ({ name, geometry }));
    carvings.set(ramp, shapes);
  }
  const [critter, ...orchard] = shapes;
  for (const model of orchard) {
    const group = anchors.filter((p) => p.name === model.name);
    if (!group.length) continue;
    if (model.name !== "Hedge" && model.geometry.userData.leafCount === undefined)
      dressCanopy(model.geometry, model.name === "Shrub");
    // The contact shading pass writes vertex colours. Never shade a template.
    const mesh = new T.InstancedMesh(model.geometry.clone(), atlas, group.length);
    mesh.name = "orchard-" + model.name;
    group.forEach(({ x, y, z, scale }, i) => {
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(scale, scale, scale).setPosition(x, y, z));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  if (!sim.enemies.length) return null;
  const enemy = new T.Mesh(critter.geometry.clone(), atlas);
  enemy.name = critter.name;
  return enemy;
}
