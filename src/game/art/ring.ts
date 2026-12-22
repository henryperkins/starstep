import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Level, Solid } from "@/game/levels";
import { seedStream } from "@/game/presentation";
import { disposeOwned } from "@/game/resources";

type Point = [number, number, number];
type Offset = { ox: number; oy: number; oz: number };

const stone = ["#e6eee9", "#d7e5e3", "#edf0e4", "#dce8e6", "#e5eae2", "#d5e2df"];
const seams = new THREE.Color("#95aeb8");
const slate = ["#405876", "#53738b", "#67889c", "#49647e", "#7793a2", "#b2c7ca"].map(c => new THREE.Color(c));

class CarvedStone {
  private readonly xyz: number[] = [];
  private readonly rgb: number[] = [];
  private readonly walked: number[] = [];
  /** Set while the tiles of a fixed island are laid. Cloud shade falls on
   * those alone, not on the brass lip, a cut side or the shuttle. */
  tiling = false;

  quad(a: Point, b: Point, c: Point, d: Point, light: THREE.Color, shade = light) {
    this.xyz.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.rgb.push(...light.toArray(), ...shade.toArray(), ...shade.toArray(),
      ...light.toArray(), ...shade.toArray(), ...light.toArray());
    for (let i = 0; i < 6; i++) this.walked.push(this.tiling ? 255 : 0);
  }

  plate(x0: number, x1: number, y: number, z0: number, z1: number, color: THREE.Color, shade = color) {
    this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], color, shade);
  }

  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(this.xyz, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(this.rgb, 3));
    geometry.setAttribute("tread", new THREE.Uint8BufferAttribute(this.walked, 1, true));
    geometry.computeVertexNormals();
    return geometry;
  }
}

function carve(batch: CarvedStone, solid: Solid, index: number) {
  const { min: [x0, floor, z0], max: [x1, top, z1], move } = solid;
  const random = seedStream(0x52494e47 + index);
  const w = x1 - x0, d = z1 - z0, h = top - floor;
  const rim = Math.min(move ? 0.18 : 0.12, w / 2, d / 2);
  const edge = Math.min(0.045, rim);
  const dark = new THREE.Color("#405d68");
  const gold = new THREE.Color(move ? "#dcb270" : "#bc9a6b");
  const patina = new THREE.Color(move ? "#a27545" : "#947d5c");
  for (const [inset, width, color, shade] of [[0, edge, dark, dark], [edge, rim - edge, gold, patina]] as const) {
    if (width <= 0) continue;
    batch.plate(x0 + inset, x1 - inset, top, z0 + inset, z0 + inset + width, color, shade);
    batch.plate(x0 + inset, x1 - inset, top, z1 - inset - width, z1 - inset, shade, color);
    if (z1 - inset - width > z0 + inset + width) {
      batch.plate(x0 + inset, x0 + inset + width, top, z0 + inset + width, z1 - inset - width, shade, color);
      batch.plate(x1 - inset - width, x1 - inset, top, z0 + inset + width, z1 - inset - width, color, shade);
    }
  }

  // Each tile, seam and inlay meets the next at the collision height.
  const innerW = w - 2 * rim, innerD = d - 2 * rim;
  batch.tiling = !move;
  if (innerW > 0 && innerD > 0) {
    const rows = Math.max(1, Math.ceil(innerD / 1.9)), columns = Math.max(1, Math.ceil(innerW / 2.05));
    const dw = innerW / columns, dd = innerD / rows;
    const seam = 0.024;
    for (let row = 0; row < rows; row++) {
      const z = z0 + rim + dd * row;
      const zEnd = row === rows - 1 ? z1 - rim : z + dd;
      const zTile = row === 0 ? z : Math.min(zEnd, z + seam);
      if (row > 0 && zTile > z) batch.plate(x0 + rim, x1 - rim, top, z, zTile, seams);
      for (let col = 0; col < columns; col++) {
        const x = x0 + rim + dw * col;
        const xEnd = col === columns - 1 ? x1 - rim : x + dw;
        const xTile = col === 0 ? x : Math.min(xEnd, x + seam);
        const color = new THREE.Color(stone[Math.floor(random() * stone.length)]);
        if (col > 0 && xTile > x) batch.plate(x, xTile, top, zTile, zEnd, seams);
        if (xEnd > xTile && zEnd > zTile) batch.plate(xTile, xEnd, top, zTile, zEnd, color, color.clone().multiplyScalar(0.92));
      }
    }
  }

  batch.tiling = false;

  const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const strata = [0, 0.12, 0.36, 0.52, 0.73, 0.87, 1];
  for (let face = 0; face < corners.length; face++) {
    const [x, z] = corners[face], [nx, nz] = corners[(face + 1) % corners.length];
    const cuts = [0, 0.19, 0.46, 0.72, 1];
    const ledge = cuts.map((t) => t === 0 || t === 1 ? 0 : (random() - 0.5) * 0.12);
    const point = (i: number, j: number): Point => {
      const f = strata[j] + (j > 1 && j < 5 ? ledge[i] : 0);
      return [THREE.MathUtils.lerp(x, nx, cuts[i]), floor + h * f, THREE.MathUtils.lerp(z, nz, cuts[i])];
    };
    for (let j = 0; j < strata.length - 1; j++) {
      for (let i = 0; i < cuts.length - 1; i++) {
        const color = slate[j].clone().multiplyScalar(0.94 + 0.12 * random());
        batch.quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), color, slate[j]);
      }
    }
  }
  batch.quad([x0, floor, z0], [x1, floor, z0], [x1, floor, z1], [x0, floor, z1], slate[0]);
}

function cloudField(killY: number) {
  const pieces: THREE.BufferGeometry[] = [];
  const centers = [
    [-12, -2.8, 5, 5], [13, -3.4, -4, 7], [-19, -4, -15, 8], [18, -4, -26, 7],
    [-32, -3.5, -33, 7], [24, -3.2, -44, 8], [-25, -3.4, -51, 8], [20, -3.6, -58, 5],
    [-7, -5.8, -66, 8], [6, -6, -26, 6],
  ];
  const pale = new THREE.Color("#c4dbe7"), blue = new THREE.Color("#a6c2d9");
  const tint = new THREE.Color();
  for (const [x, y, z, size] of centers) {
    for (const [dx, dy, dz, width, height, depth] of [
      [-0.6, 0, 0, 0.73, 0.10, 0.45], [0.05, 0.32, -0.17, 0.62, 0.16, 0.51],
      [0.61, -0.17, 0.06, 0.51, 0.085, 0.31],
    ]) {
      const geometry = new THREE.SphereGeometry(1, 10, 6);
      const positions = geometry.getAttribute("position"), colors: number[] = [];
      for (let i = 0; i < positions.count; i++) {
        tint.copy(blue).lerp(pale, 0.5 + 0.5 * positions.getY(i));
        colors.push(tint.r, tint.g, tint.b);
      }
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      geometry.scale(size * width, size * height, size * depth).translate(x + dx * size, killY + y + dy, z + dz * size);
      pieces.push(geometry);
    }
  }
  const geometry = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  if (!geometry) throw new Error("Could not batch Ring Isles wisps");
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
}

export function buildRingArt(level: Level, ramp: THREE.Texture) {
  if (level.id !== "clouds") throw new Error("Ring Isles artwork requires the Ring Isles level");
  const root = new THREE.Group();
  root.name = "ring-isles-art";
  const material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  const surface = (batch: CarvedStone, name: string) => {
    const mesh = new THREE.Mesh(batch.geometry(), material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const ground = new CarvedStone();
  const movers: { index: number; mesh: THREE.Mesh }[] = [];
  level.solids.forEach((solid, index) => {
    const batch = solid.move ? new CarvedStone() : ground;
    carve(batch, solid, index);
    if (solid.move) movers.push({ index, mesh: surface(batch, `ring-shuttle-${index}`) });
  });
  const supports = [surface(ground, "ring-cloudstone"), ...movers.map(({ mesh }) => mesh)];
  const wisps = cloudField(level.killY);
  wisps.name = "ring-wisps";
  root.add(wisps);

  let disposed = false;
  return {
    root,
    supports,
    sync(solids: readonly Offset[], time: number, wind: boolean) {
      for (const { index, mesh } of movers) {
        const { ox, oy, oz } = solids[index];
        mesh.position.set(ox, oy, oz);
      }
      wisps.position.x = wind ? 0.66 * Math.sin(time * 0.37) : 0;
      wisps.position.z = wind ? 0.34 * Math.sin(time * 0.23) : 0;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      disposeOwned([...supports.map(mesh => mesh.geometry), material, wisps.geometry, wisps.material]);
    },
  };
}
