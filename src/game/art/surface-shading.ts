import * as T from "three";
import type { GraphicsPlan } from "@/game/graphics";
import type { Level } from "@/game/levels";
import { orchardAnchors } from "@/game/art/terrain";

// Each grass top has its own little chart. A taller step only darkens the
// ground it meets, never its own landing or geometry directly underneath.
export function meadowContactLayout(geometry: T.BufferGeometry, side = 192) {
  const { position } = geometry.attributes;
  const columns = 3;
  const rows = Math.max(1, Math.ceil(position.count / 12));
  const width = side * columns, height = side * rows;
  const uv: number[] = [];
  const charts: { left: number; right: number; near: number; far: number; y: number; x0: number; z0: number; sx: number; sz: number }[] = [];
  for (let i = 0; i < position.count; i += 4) {
    const left = position.getX(i), right = position.getX(i + 1);
    const near = position.getZ(i + 2), far = position.getZ(i);
    const y = position.getY(i);
    const x0 = (i / 4 % columns) * side + 3, z0 = Math.floor(i / 12) * side + 3;
    const sx = (side - 6) / (right - left), sz = (side - 6) / (near - far);
    charts.push({ left, right, near, far, y, x0, z0, sx, sz });
    for (let j = i; j < i + 4; j++) {
      uv.push((x0 + sx * (position.getX(j) - left)) / width,
        1 - (z0 + sz * (position.getZ(j) - far)) / height);
    }
  }
  return { width, height, uv, charts };
}

function meadowContacts(geometry: T.BufferGeometry, level: Level) {
  const side = 192;
  const layout = meadowContactLayout(geometry, side);
  const paper = document.createElement("canvas");
  paper.width = layout.width;
  paper.height = layout.height;
  const c = paper.getContext("2d");
  if (!c) return null;
  c.fillStyle = "white";
  c.fillRect(0, 0, paper.width, paper.height);
  const plants = orchardAnchors(level);
  for (const { left, right, near, far, y, x0, z0, sx, sz } of layout.charts) {
    c.save();
    c.translate(x0, z0);
    c.scale(sx, sz);
    c.translate(-left, -far);
    c.beginPath();
    c.rect(left, far, right - left, near - far);
    c.clip();
    for (const { min, max, move } of level.solids) {
      if (move || min[1] > y + 0.001 || max[1] < y + 0.01) continue;
      for (let n = 1; n <= 8; n++) {
        const r = 0.088 * n;
        c.fillStyle = "rgba(0,0,0," + 0.41 / n + ")";
        c.beginPath();
        c.roundRect(min[0] - r, min[2] - r, max[0] - min[0] + r * 2, max[2] - min[2] + r * 2, r);
        c.fill();
      }
    }
    for (const plant of plants) {
      if (Math.abs(y - plant.y) > 0.001) continue;
      const { x, z, scale } = plant;
      const r = (plant.name === "Shrub" ? 0.82 : 1.25) * scale;
      const wash = c.createRadialGradient(x, z, 0, x, z, r);
      wash.addColorStop(0, "#111");
      wash.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = wash;
      c.fillRect(x - r, z - r, 2 * r, 2 * r);
    }
    c.restore();
  }
  geometry.setAttribute("uv1", new T.Float32BufferAttribute(layout.uv, 2));
  const map = new T.CanvasTexture(paper);
  map.channel = 1;
  return map;
}

// The spring and paving attach after the lawn. Shade each buffer only once,
// even when a late painting causes a second pass over the courtyard.
const shaded = new WeakSet<T.BufferGeometry>();
const carved = new Set([
  "BasinStone", "BasinMetal", "skykeep-arches", "meadow-paving", "courtyard-plants", "orchard-Shrub",
  "terrain-courtyard", "terrain-turf", "terrain-bank", "terrain-sod", "terrain-grain", "terrain-timber",
]);

function relief(name: string, geometry: T.BufferGeometry) {
  const { color, position, normal } = geometry.attributes;
  if (!color || !normal || shaded.has(geometry)) return;
  shaded.add(geometry);
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), ny = normal.getY(i);
    let occlusion = 0;
    if (name === "BasinStone" || name === "BasinMetal") {
      // Spring vertices are local to the top of K03. Leave the flat lip
      // sunlit, picking out the thin reveal below it and the foot moulding.
      const lip = Math.exp(-(((y + 0.21) / 0.105) ** 2));
      occlusion = ny < -0.35 ? 0.46 : ny > 0.65 ? 0 : 0.33 * lip + 0.26 * Math.max(0, -y * 5 - 4);
    } else if (name === "skykeep-arches" || name.startsWith("gate-backing-")) {
      occlusion = 0.32 * (1 - Math.max(0, normal.getZ(i))) + 0.19 * Math.max(0, 1 - y * 1.7);
    } else if (name === "meadow-paving") {
      occlusion = y < 0.006 ? 0.43 : ny < 0.96 ? 0.1 : 0;
    } else if (name === "courtyard-plants" || name === "orchard-Shrub") {
      occlusion = 0.32 * Math.max(0, 1 - y * 3);
    } else if (name === "terrain-courtyard" || name === "terrain-turf") {
      // The lawn already has painted shadows. Deepen those washes only.
      occlusion = Math.max(0, 0.87 - color.getY(i)) * 0.42;
    } else if (name === "terrain-bank" || name === "terrain-sod" || name === "terrain-grain" || name === "terrain-timber") {
      // Terrain batches are unshared quads, with the lower two vertices last.
      occlusion = ny > 0.7 ? 0 : ny < -0.7 ? 0.36 : (i % 4 >= 2 ? 0.33 : 0.06);
    } else return;
    color.setXYZ(i,
      color.getX(i) * (1 - occlusion),
      color.getY(i) * (1 - 0.85 * occlusion),
      color.getZ(i) * (1 - 0.52 * occlusion));
  }
  color.needsUpdate = true;
}

export function filterSurface(material: T.MeshToonMaterial, filtering: number) {
  const { map } = material;
  if (map && map.anisotropy > 1 && map.anisotropy !== filtering) {
    map.anisotropy = filtering;
    map.needsUpdate = true;
  }
}

export function shadeSurfaces(root: T.Group, level: Level, plan: GraphicsPlan) {
  root.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    const material = part.material;
    if (!(material instanceof T.MeshToonMaterial)) return;
    filterSurface(material, plan.filtering);
    if (!plan.contacts) return;
    if (part.name === "terrain-meadow") {
      if (!material.aoMap) {
        const contacts = meadowContacts(part.geometry, level);
        if (contacts) {
          material.aoMap = contacts;
          material.needsUpdate = true;
        }
      }
    } else if (carved.has(part.name) || part.name.startsWith("gate-backing-")) {
      relief(part.name, part.geometry);
    }
  });
}
