import * as T from "three";
import type { Level, Solid } from "@/game/levels";
import type { Sim } from "@/game/sim";
import { models } from "../../../docs/preproduction/specimens/moss-study/carvings.mjs?terrain";
import { paints } from "@/game/art/terrain-paint";

type Role = keyof typeof paints;
type Batch = {
  position: number[];
  normal: number[];
  color: number[];
  uv: number[];
  index: number[];
};

// Only source pixels survive a course transition. All GPU resources are
// attached to the current world so its disposal path can reclaim them.
const sources = new WeakMap<T.Texture, Map<Role, HTMLCanvasElement>>();

function material(role: Role, ramp: T.Texture) {
  let images = sources.get(ramp);
  if (!images) sources.set(ramp, (images = new Map()));
  let image = images.get(role);
  if (!image) {
    image = paints[role]();
    images.set(role, image);
  }
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  if (role === "orchard") map.flipY = false;
  else map.wrapS = map.wrapT = T.RepeatWrapping;
  return new T.MeshToonMaterial({ map, gradientMap: ramp, vertexColors: true });
}

// BoxGeometry emits +/-X, +/-Y, +/-Z with separate vertices per side.
// Apply the Meadow A chart from stage7-arrival/look.mjs before batching.
function paintFor(mat: Solid["mat"], cap: boolean, face: number, keep: boolean): Role {
  if (mat === "grass") {
    if (!cap) return "bank";
    if (face !== 2) return "sod";
    return keep ? "courtyard" : "meadow";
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

export function terrainGeometry(course: Level["id"], solids: readonly Solid[], omitBasin = false) {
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
    for (const cap of mat === "crate" ? [false] : [false, true]) {
      // Preserve the recorded 1.012 Meadow cap, including its underside.
      // K02's square crown and K03's rim instead meet the exact collision bounds.
      const scale = cap && !keep ? 1.012 : 1;
      const w = width * scale,
        d = depth * scale;
      const h = mat === "crate" ? height : cap ? lip : height - lip;
      const box = new T.BoxGeometry(w, h, d);
      box.translate(
        (min[0] + max[0]) / 2,
        cap ? max[1] - h / 2 : min[1] + h / 2,
        (min[2] + max[2]) / 2,
      );
      const { position, normal, uv } = box.attributes;
      for (let face = 0; face < 6; face++) {
        const role = paintFor(mat, cap, face, keep);
        let batch = batches.get(role);
        if (!batch) {
          batch = { position: [], normal: [], uv: [], color: [], index: [] };
          batches.set(role, batch);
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
          if (keep && i === 7 && cap) tint.set(0xed9675);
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

export function addTerrain(root: T.Group, sim: Sim, ramp: T.Texture): T.Mesh | null {
  const keep = sim.level.id === "keep";
  for (const [role, geometry] of terrainGeometry(sim.level.id, sim.solids, keep)) {
    const mesh = new T.Mesh(geometry, material(role, ramp));
    mesh.name = "terrain-" + role;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  if (keep) {
    // Keep the complete K03 support visible until its model is ready. Splitting
    // it out here avoids cutting holes in the other batched stone surfaces.
    const fallback = new T.Group();
    fallback.name = "basin-fallback";
    for (const [role, geo] of terrainGeometry("keep", [sim.solids[3]])) {
      const mesh = new T.Mesh(geo, material(role, ramp));
      mesh.castShadow = mesh.receiveShadow = true;
      fallback.add(mesh);
    }
    root.add(fallback);
  }
  const anchors = orchardAnchors(sim.level);
  if (!anchors.length && !sim.enemies.length) return null;

  // The same source carvings that export Orchard.glb and MossCritter.glb
  // share one painted atlas, without a second download or async mount race.
  const atlas = material("orchard", ramp);
  const [critter, ...orchard] = models(atlas);
  for (const model of orchard) {
    const group = anchors.filter((p) => p.name === model.name);
    if (!group.length) {
      model.geometry.dispose();
      continue;
    }
    const mesh = new T.InstancedMesh(model.geometry, atlas, group.length);
    mesh.name = "orchard-" + model.name;
    group.forEach(({ x, y, z, scale }, i) => {
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(scale, scale, scale).setPosition(x, y, z));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  if (sim.enemies.length) return critter;
  critter.geometry.dispose();
  return null;
}
