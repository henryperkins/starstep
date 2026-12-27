import * as T from "three";
import { dressTerraces, terraceInlay } from "@/game/art/skykeep-terraces";
import { LEVELS, type DoorDef, type Level } from "@/game/levels";
import { picture } from "@/game/art/skykeep-paint";
import { castleSupport } from "@/game/content/castle";
import { gardenBeds, POST } from "@/game/art/garden-beds";
import type { SealSurround } from "@/game/restoration";

type Point = [number, number, number];

// Small reliefs share one draw per finish. Independent face vertices keep the
// bevels crisp and allow shadows inside the carving even outside the sun map.
class Relief {
  private readonly palette = new Map<number, T.Color>();
  positions: number[] = [];
  colors: number[] = [];
  uvs: number[] = [];
  flex: number[] = [];

  face(tint: number, points: Point[], light?: number[], flex?: number[]) {
    let c = this.palette.get(tint);
    if (!c) this.palette.set(tint, c = new T.Color(tint));
    for (let i = 1; i < points.length - 1; i++) {
      for (let corner = 0; corner < 3; corner++) {
        const j = corner === 0 ? 0 : i + corner - 1;
        const [x, y, z] = points[j];
        const gain = light?.[j] ?? 1;
        this.positions.push(x, y, z);
        this.flex.push(flex?.[j] ?? 0);
        this.colors.push(c.r * gain, c.g * gain, c.b * gain);
        this.uvs.push((x + z * 0.5) / 1.35, (y - z * 0.2) / 1.35);
      }
    }
  }

  block(x: number, y: number, back: number, w: number, h: number, d: number, tint: number) {
    const b = Math.min(w * 0.14, h * 0.21, d * 0.4, 0.046);
    const rect = (z: number, inset: number): Point[] => {
      const dx = w / 2 - inset,
        dy = h / 2 - inset;
      return [
        [x - dx, y - dy, z],
        [x + dx, y - dy, z],
        [x + dx, y + dy, z],
        [x - dx, y + dy, z],
      ];
    };
    const base = rect(back, 0),
      shoulder = rect(back + d - b, 0),
      lip = rect(back + d, b);
    this.face(tint, lip, [0.77, 0.83, 1, 1.06]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const bevel = [0.58, 0.88, 1.32, 1.08][i];
      this.face(tint, [base[i], base[j], shoulder[j], shoulder[i]], [0.48, 0.48, 0.94, 0.94]);
      this.face(tint, [shoulder[i], shoulder[j], lip[j], lip[i]], [bevel, bevel, bevel, bevel]);
    }
  }

  geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    if (this.flex.some(Boolean)) geo.setAttribute("ivyFlex", new T.Float32BufferAttribute(this.flex, 1));
    geo.computeVertexNormals();
    return geo;
  }
}

const wall = LEVELS.keep.solids[1].max[2];
const chalk = 0xfff4e2,
  honey = 0xf9c158,
  umber = 0x82502e;

function masonry(stone: Relief, metal: Relief, frame?: SealSurround) {
  // The cornice and apron frame K01. Leave space for the projecting roof
  // lesson ledge at the west end and keep the seal rows fully exposed.
  for (let i = 0; i < 20; i++) {
    const x = (i - 9.5) * 1.3;
    stone.block(x, 0.32, wall, 1.29, 0.64, 0.11, i % 3 ? 0xcbbca2 : 0xe5d2b5);
    stone.block(x, 0.73, wall, 1.29, 0.18, 0.15, chalk);
    stone.block(x, 7.76, wall, 1.29, 0.36, 0.19, i % 3 ? chalk : 0xf4e0bc);
    stone.block(x, 7.43, wall, 1.29, 0.23, 0.11, 0xbba68a);
  }
  for (const side of [-1, 1]) {
    for (const pier of [frame?.pier ?? 4.25, 12.55]) {
      const x = side * pier;
      for (let j = 0; j < 9; j++) {
        stone.block(x, 1.12 + j * 0.72, wall, 0.76, 0.71, 0.2, j % 2 ? 0xfcebd2 : chalk);
      }
      stone.block(x, 0.44, wall, 0.89, 0.88, 0.23, 0xdac7b0);
      stone.block(x, 0.94, wall, 0.87, 0.14, 0.26, chalk);
      stone.block(x, 7.1, wall, 0.88, 0.42, 0.25, chalk);
      metal.block(x, 6.85, wall + 0.16, 0.77, 0.1, 0.055, honey);
      // Drop the carving into the face of the upright. Short facets and a
      // single bronze stud read as a capital without adding a usable ledge.
      for (const y of [1.48, 6.37]) {
        stone.block(x, y, wall + 0.19, 0.58, 0.61, 0.031, 0xc5a778);
        stone.block(x, y, wall + 0.217, 0.476, 0.506, 0.024, 0x927454);
        for (let j = 0; j < 4; j++) {
          const a = (j * Math.PI) / 2;
          const leaf = (r: number, v: number, d: number): Point => [
            x + Math.cos(a) * r - Math.sin(a) * v,
            y + Math.sin(a) * r + Math.cos(a) * v,
            wall + d,
          ];
          const tip = leaf(0.222, 0, 0.245),
            ridge = leaf(0.115, 0, 0.288);
          for (const k of [-1, 1])
            metal.face(k === 1 ? 0xf7db99 : 0xc08c48, [
              leaf(0.032, 0, 0.25),
              leaf(0.116, k * 0.075, 0.25),
              tip,
              ridge,
            ]);
        }
        metal.block(x, y, wall + 0.24, 0.08, 0.08, 0.057, honey);
      }
    }
    const span = frame ? (12.16 - frame.pier - 0.39) / 5 : 1.49;
    for (let j = 0; j < 5; j++) {
      const x = side * ((frame ? frame.pier + 0.39 + span / 2 : 5.38) + j * span);
      stone.block(x, 5.56, wall, span - 0.01, 0.18, 0.15, chalk);
      stone.block(x, 5.4, wall, span - 0.01, 0.14, 0.09, 0xb49c88);
    }
  }
  // Two equally long rows in the finale campaign. Only move applied relief.
  if (frame) {
    const { half, top, bottom } = frame;
    const mid = (top + bottom) / 2;
    stone.block(0, mid, wall, half * 2 + 0.28, top - bottom, 0.054, 0x82695b);
    for (const side of [-1, 1]) {
      stone.block(side * (half + 0.21), mid, wall, 0.16, top - bottom, 0.115, chalk);
    }
    for (const y of [top + 0.09, bottom - 0.09])
      stone.block(0, y, wall, half * 2 + 0.76, 0.18, 0.14, chalk);
    for (const y of [top - 0.04, mid - 0.04, bottom + 0.04])
      metal.block(0, y, wall + 0.05, half * 2 + 0.28, 0.048, 0.028, honey);
    return;
  }
  // A single stepped stone surround ties the existing restoration sockets
  // together. Its highest surface is behind all three live seal states.
  stone.block(0, 4.99, wall, 7.15, 1.27, 0.054, 0xa48d7a);
  stone.block(0, 3.84, wall, 6.05, 1.03, 0.054, 0xa48d7a);
  stone.block(0, 5.72, wall, 7.57, 0.2, 0.14, chalk);
  stone.block(0, 3.24, wall, 6.18, 0.18, 0.14, chalk);
  for (const side of [-1, 1]) {
    stone.block(side * 3.65, 4.99, wall, 0.16, 1.27, 0.115, chalk);
    stone.block(side * 3.1, 3.84, wall, 0.15, 1.03, 0.115, chalk);
    stone.block(side * 3.48, 4.27, wall, 0.61, 0.17, 0.115, chalk);
  }
  for (const [y, w] of [
    [5.6, 7.15],
    [4.44, 7.15],
    [3.35, 6.05],
  ]) {
    metal.block(0, y, wall + 0.05, w, 0.048, 0.028, honey);
  }
}

// A profiled stone hood wraps the outside of the west arch. Sweep the stepped
// section along an ellipse, then set a tapered brass clasp over its center.
function destinationHood(stone: Relief, metal: Relief, { x, z, course }: DoorDef, enamel: number) {
  // Radial offset, depth and color of the ledge leaving this point.
  const profile = [
    [0, -0.12, 0xb39b7c],
    [0, 0.16, 0xd4a86e],
    [0.025, 0.208, 0xffebbb],
    [0.061, 0.208, 0xa0744c],
    [0.081, 0.167, enamel],
    [0.127, 0.167, 0x8b663b],
    [0.16, 0.216, 0xfff2de],
    [0.207, 0.216, 0xfffada],
    [0.23, 0.177, 0xe3d4ba],
    [0.23, -0.12, 0xc5b193],
  ];
  const arc = (step: number, i: number): Point => {
    const [r, d] = profile[i];
    const a = (step * Math.PI) / 36;
    return [x + (1.256 + r) * Math.cos(a), 2.414 + (0.757 + r) * Math.sin(a), z + d];
  };
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;
    for (let a = 0; a < 36; a++) {
      const tone = profile[i][2];
      const lit = a % 4 === 0 ? 0.76 : 1;
      const batch = i > 0 && i < 6 ? metal : stone;
      batch.face(tone, [arc(a, i), arc(a, j), arc(a + 1, j), arc(a + 1, i)], [lit, lit, 1.1, 1]);
    }
  }
  for (const side of [-1, 1]) {
    const u = x + side * 1.265;
    stone.block(u, 2.411, z - 0.156, 0.486, 0.103, 0.369, chalk);
    metal.block(u, 2.359, z - 0.156, 0.456, 0.04, 0.385, honey);
    stone.block(u + side * 0.095, 1.3, z - 0.1, 0.157, 1.97, 0.227, 0xede2cc);
    stone.block(u + side * 0.095, 0.199, z - 0.16, 0.238, 0.397, 0.34, 0xe5d2b5);
    metal.block(u + side * 0.095, 0.407, z - 0.16, 0.242, 0.07, 0.367, honey);
  }
  const top = course === "clouds" ? 3.372 : 3.441;
  const front = (r: number, d: number): Point[] => [
    [x - 0.164 + r, 2.94 + r, z + d],
    [x + 0.164 - r, 2.94 + r, z + d],
    [x + 0.28 - r, top - r, z + d],
    [x - 0.28 + r, top - r, z + d],
  ];
  const base = front(0, -0.14),
    rim = front(0, 0.223),
    lip = front(0.036, 0.263);
  metal.face(umber, base);
  metal.face(0xf1ae48, lip, [0.48, 0.67, 1.16, 1.38]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    metal.face(0xad622b, [base[i], base[j], rim[j], rim[i]]);
    metal.face([0xa9622d, 0xd19240, 0xffefae, 0xffcd5d][i], [rim[i], rim[j], lip[j], lip[i]]);
  }
  metal.block(x, top + 0.014, z - 0.166, 0.594, 0.081, 0.437, honey);
  if (course === "clouds") {
    // A rolled brass setting, with the sky glass visible through its center.
    metal.block(x, 3.193, z + 0.261, 0.328, 0.351, 0.018, 0x234a70);
    const ring = (angle: number, r: number, depth: number): Point => [
      x + Math.cos(angle) * r,
      3.205 + Math.sin(angle) * r,
      z + depth,
    ];
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10,
        b = ((i + 1) * Math.PI) / 10;
      for (const [r, d, r2, d2, tint] of [
        [0.092, 0.278, 0.103, 0.324, 0x88511e],
        [0.103, 0.324, 0.143, 0.335, 0xffedac],
        [0.143, 0.335, 0.166, 0.28, 0xda9848],
      ]) {
        metal.face(
          tint,
          [ring(a, r, d), ring(a, r2, d2), ring(b, r2, d2), ring(b, r, d)],
          [0.85, 0.95, 1.15, 1],
        );
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const u = side * (1.16 + i * 0.074);
        const y = 2.72 - i * 0.136;
        const tip: Point = [x + u + side * (0.5 - i * 0.055), y + 0.092, z + 0.234];
        const fold: Point = [x + u + side * 0.18, y + 0.01, z + 0.305];
        metal.face(0xffedb0, [
          [x + u, y, z + 0.223],
          fold,
          tip,
          [x + u + side * 0.11, y + 0.086, z + 0.219],
        ]);
        metal.face(0xb6753f, [
          [x + u, y, z + 0.223],
          [x + u + side * 0.11, y - 0.059, z + 0.225],
          tip,
          fold,
        ]);
      }
    }
    return;
  }
  if (course === "ember") {
    metal.block(x, 3.193, z + 0.26, 0.32, 0.354, 0.025, 0x632e2c);
    for (const side of [-1, 1]) {
      for (const y of [3.087, 3.216]) {
        const edge: Point = [x + side * 0.135, y, z + 0.3],
          inner: Point = [x, y + 0.11, z + 0.335];
        metal.face(0xffea93, [
          edge,
          inner,
          [x, y + 0.038, z + 0.338],
          [x + side * 0.135, y - 0.07, z + 0.3],
        ]);
        metal.face(0xc36b25, [
          edge,
          [x + side * 0.135, y + 0.031, z + 0.284],
          [x, y + 0.129, z + 0.29],
          inner,
        ]);
      }
      for (let i = 0; i < 3; i++) {
        const u = x + side * (1.46 - i * 0.157),
          y = 2.54 + i * 0.162;
        metal.block(u, y, z + 0.031, 0.163, 0.22, 0.198, 0x6e382f);
        metal.block(u, y + 0.105, z + 0.03, 0.198, 0.052, 0.23, 0xf9af53);
      }
    }
    return;
  }
  // Embossed folded sprout with a long burnished leaf and a shorter one.
  for (const side of [-1, 1]) {
    const stem: Point = [x, 3.026, z + 0.277],
      vein: Point = [x + side * 0.061, 3.186, z + 0.327];
    const tip: Point = [x + side * 0.174, side < 0 ? 3.27 : 3.37, z + 0.268];
    metal.face(0xffefac, [stem, vein, tip, [x + side * 0.021, 3.244, z + 0.278]]);
    metal.face(0xb47023, [stem, [x + side * 0.137, 3.145, z + 0.271], tip, vein]);
  }
}

function fittings(stone: Relief, metal: Relief) {
  for (const door of LEVELS.keep.doors) {
    const { x, z, course } = door;
    const enamel = course === "meadow" ? 0x1e887b : course === "clouds" ? 0x42709a : 0xb34f3f;
    for (const side of [-1, 1]) {
      const u = x + side * 1.12;
      for (const y of [0.31, 2.23]) {
        metal.block(u, y, z - 0.143, 0.412, 0.125, 0.33, umber);
        metal.block(u, y, z + 0.176, 0.398, 0.092, 0.031, honey);
      }
      metal.block(u, 1.36, z + 0.136, 0.109, 1.68, 0.033, 0xb89665);
      metal.block(u, 1.36, z + 0.162, 0.084, 1.65, 0.017, enamel);
      for (const y of [0.63, 2.09]) {
        metal.block(u, y, z + 0.172, 0.061, 0.061, 0.019, honey);
      }
    }
    metal.block(x, 0.32, z + 0.109, 1.9, 0.07, 0.063, honey);
    // Filigree follows the ellipse of the carved arch. The folded brass
    // pendant clips over the raised keystone.
    for (let i = 0; i < 24; i++) {
      const point = (j: number, k: number): Point => {
        const a = (j * Math.PI) / 24;
        return [x + (0.966 + k) * Math.cos(a), 2.414 + (0.519 + k) * Math.sin(a), z + 0.159];
      };
      metal.face(
        honey,
        [point(i, 0), point(i, 0.035), point(i + 1, 0.035), point(i + 1, 0)],
        [0.64, 1.12, 1.12, 0.64],
      );
    }
    destinationHood(stone, metal, door, enamel);
  }
}

// Soft color beneath the plants. All stamped shadows use the same tiny brush.
function shadeBrush() {
  const positions: number[] = [], uvs: number[] = [], pigment: number[] = [];
  const corners = [0, 1, 2, 2, 3, 0];
  function spot(x: number, y: number, z: number, w: number, h: number, ground = false, weight = 1, a = 0) {
    const dx = Math.cos(a), dz = Math.sin(a);
    for (const i of corners) {
      const u = +(i === 1 || i === 2), v = +(i >= 2);
      const across = (u - .5) * w, rise = (v - .5) * h;
      positions.push(x + across * dx - (ground ? rise * dz : 0),
        y + (ground ? 0 : rise), z - across * dz - (ground ? rise * dx : 0));
      uvs.push(u, v);
      pigment.push(1, 1, 1, weight);
    }
  }

  // Stretch the centre of the same radial brush across each side, leaving
  // a quarter-circle at the corners. The middle lies under a solid.
  function contact(x0: number, z0: number, x1: number, z1: number, radius: number, weight: number, frontOnly = false) {
    const us = [x0 - radius, x0, x1, x1 + radius], vs = [z1 + radius, z1, z0, z0 - radius];
    const taps = [0, .5, .5, 1];
    for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) {
      if ((u === 1 && v === 1) || (frontOnly && v !== 2)) continue;
      for (const i of corners) {
        const column = u + +(i === 1 || i === 2), row = v + +(i >= 2);
        positions.push(us[column], .012, vs[row]);
        uvs.push(taps[column], taps[row]);
        pigment.push(.81, .86, 1, weight);
      }
    }
  }

  // Pull the centre of the same brush along the underside of a moulding,
  // or up from the ground. Keep the falloff on its own wall, even when
  // looking down behind the practice piers from the belfry.
  function crease(x: number, y: number, z: number, w: number, height: number, angle: number, weight: number) {
    const dx = Math.cos(angle), dz = Math.sin(angle);
    for (const i of corners) {
      const u = i === 1 || i === 2 ? .5 : -.5, v = +(i >= 2);
      const reach = height > 0 ? v : 1 - v;
      positions.push(x + u * w * dx + .011 * dz, y + height * reach, z - u * w * dz + .011 * dx);
      uvs.push(.5, .5 + reach * .5);
      pigment.push(.91, .76, 1, weight * (1 - reach));
    }
  }

  function geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    geo.setAttribute("color", new T.Float32BufferAttribute(pigment, 4));
    return geo;
  }
  return { spot, contact, crease, geometry };
}

function schoolShade({ spot, contact, crease }: ReturnType<typeof shadeBrush>, level: Level) {
  const { x, z } = POST;
  spot(x - .16, .013, z - .07, 3.85, 1.17, true, .52);
  for (const side of [-1, 1]) {
    const u = x + .812 * side;
    spot(u, .014, z - .094, 1.78, 1.06, true, .94);
    contact(u - .22, z - .40, u + .22, z + .14, .21, .61);
  }
  for (const piece of [30, 31, 32, 34, 41, 42, 72, 73, 74, 75, 76, 77, 78, 79, 83, 84, 85]) {
    const { min: lo, max: hi } = level.solids[castleSupport(piece)];
    if (lo[1] !== 0) continue;
    const small = piece === 75 || piece >= 83;
    // A penumbra under each step, with a short darker line at the join.
    contact(lo[0], lo[2], hi[0], hi[2], small ? .54 : 1.02, small ? .52 : .42, piece === 30);
    contact(lo[0], lo[2], hi[0], hi[2], .155, .52, piece === 30);
  }
  for (const k of [8, 9, 10, 11, 12, 13, 14]) {
    const { min: lo, max: hi } = level.solids[k];
    contact(lo[0], lo[2], hi[0], hi[2], .71, .51);
    contact(lo[0], lo[2], hi[0], hi[2], .13, .57);
  }
  const half = Math.PI / 2;
  for (const piece of [31, 34, 72, 74, 76, 77, 78, 79]) {
    const { min: [l, , a], max: [r, y, b] } = level.solids[castleSupport(piece)];
    function face(x: number, z: number, w: number, angle: number) {
      const low = piece === 72 || piece === 74 || piece === 76;
      const eave = low || piece === 77 || piece === 78 ? .662 : .453;
      crease(x, y - eave, z, w, -.535, angle, .48);
      crease(x, low ? .53 : .006, z, w, .826, angle, low ? .26 : .54);
    }
    if (piece !== 31) face((r + l) / 2, b, r - l, 0);
    if (piece !== 34) face(l, (a + b) / 2, b - a, -half);
    if (piece === 31 || piece === 34 || piece === 79) continue;
    face(r, (a + b) / 2, b - a, half);
    // Deepen the narrow joins against the north wall.
    for (const x of [l, r]) spot(x, y * .447, a + .012, 1.032, y * 1.14, false, .89);
  }
  crease(25.7, 2.726, 27.4, 40.6, -.51, Math.PI, .44);
  crease(25.7, .005, 27.4, 40.6, .93, Math.PI, .58);
  crease(43.988, 10.979, -12.6, 3.45, -1.195, 0, .71);
  gardenBeds((u, v, a, size) => {
    spot(u, .016, v, 2.94 * size, size * 1.97, true, .97, a);
    spot(u + .24 * Math.sin(a), .017, v + .24 * Math.cos(a), 2.3 * size, size, true, .52, a);
  }, (u, top, v, a, w, h) => {
    // Sit between the wall and the ivy. The light comes from the east.
    spot(u - .047 * Math.sin(a), top - h * .34, v - .047 * Math.cos(a), w * 1.43, h * .94, false, .76, a);
  });
}

// K02 has a square crown. Start the courses close to the full square, then
// soften the four hips toward the flag socket. The UVs retain one long chart
// so every rolled edge still lines up with its painted tile row.
export function towerTiles(halfWidth: number) {
  const profile: T.Vector2[] = [];
  const radius = (t: number) => 0.065 + (halfWidth - 0.085) * (1 - t) ** 1.15;
  for (let i = 0; i < 7; i++) {
    const y = i * 0.329,
      r = radius(i / 7);
    profile.push(
      new T.Vector2(r - 0.092, y),
      new T.Vector2(r, y + 0.025),
      new T.Vector2(r - 0.011, y + 0.079),
      new T.Vector2(radius((i + 1) / 7) - 0.062, y + 0.364),
    );
  }
  const tiles = new T.LatheGeometry(profile, 24);
  const { position } = tiles.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    const corner = Math.hypot(x, z) / Math.max(Math.abs(x), Math.abs(z));
    const k = 1 + (corner - 1) * Math.max(0, 1 - position.getY(i) / 2.3);
    position.setX(i, x * k);
    position.setZ(i, z * k);
  }
  tiles.computeVertexNormals();
  return tiles;
}

// Continue the horizontal stonework around K02, including the two faces only
// seen on the return journey. The roots hang from the two sun-facing corners.
function towerCoping(
  stone: Relief,
  growth: Relief,
  runner: (x: number, y: number, z: number, length: number, size: number, drift: number) => void,
) {
  const { min, max } = LEVELS.keep.solids[2];
  const cx = (min[0] + max[0]) / 2,
    cz = (min[2] + max[2]) / 2,
    r = (max[0] - min[0]) / 2;
  for (let face = 0; face < 4; face++) {
    const s = stone.positions.length,
      g = growth.positions.length;
    for (const y of [0.6, 5.34, 10.35]) {
      for (let j = 0; j < 4; j++) {
        const u = (j - 1.5) * (r / 2 + 0.067);
        stone.block(u, y, r - 0.01, r / 2 + 0.061, 0.288, 0.164, chalk);
        stone.block(u, y - 0.22, r - 0.01, r / 2 + 0.06, 0.144, 0.115, 0xdcc2a5);
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const width = i % 2 === 0 ? 0.43 : 0.28;
        const y = 0.98 + i * 0.779;
        if (Math.abs(y - 5.34) < 0.48) continue;
        stone.block(
          side * (r - width / 2 - 0.016),
          y,
          r - 0.012,
          width,
          0.743,
          0.077,
          i % 2 === 0 ? 0xefe2c6 : 0xd4bd92,
        );
      }
    }
    // Carved corbels below the two bands break the tall field of ashlar.
    // Keep the underside tapered into the wall and behind the ivy.
    for (const band of [5.03, 10.04]) {
      for (const u of [-1.79, -0.6, 0.6, 1.79]) {
        const depth = r + 0.095;
        const left: Point = [u - 0.25, band, depth],
          right: Point = [u + 0.25, band, depth];
        const toe: Point = [u, band - 0.62, r + 0.012],
          ridge: Point = [u, band - 0.35, depth + 0.037];
        stone.face(0xe7d8b4, [left, toe, ridge], [0.97, 0.46, 1.1]);
        stone.face(0xc7ad88, [ridge, toe, right], [0.92, 0.42, 0.65]);
        stone.face(0xc29971, [left, ridge, right], [0.7, 1, 0.84]);
        stone.block(u, band - 0.03, r - 0.008, 0.58, 0.15, 0.152, chalk);
      }
    }
    if (face === 0) {
      runner(-2.24, 5.56, r + 0.213, 1.64, 0.42, 0.23);
      runner(-1.93, 5.6, r + 0.25, 3.12, 0.48, 0.48);
      runner(-1.61, 5.59, r + 0.19, 2.45, 0.45, 0.39);
      runner(-1.14, 5.51, r + 0.209, 1.25, 0.45, 0.21);
      runner(-0.77, 5.51, r + 0.202, 0.67, 0.42, 0.11);
      runner(1.74, 10.47, r + 0.213, 3.7, 0.44, -0.36);
      runner(1.3, 10.47, r + 0.221, 2.7, 0.42, -0.63);
    } else if (face === 1) {
      runner(2.25, 5.51, r + 0.199, 2.04, 0.45, -0.17);
      runner(1.85, 5.61, r + 0.202, 1.41, 0.44, 0.21);
      runner(-0.87, 10.47, r + 0.248, 4.27, 0.48, -0.27);
    }
    const c = [1, 0, -1, 0][face],
      sin = [0, -1, 0, 1][face];
    function place(data: number[], start: number) {
      for (let i = start; i < data.length; i += 3) {
        const x = data[i],
          z = data[i + 2];
        data[i] = cx + c * x + sin * z;
        data[i + 2] = cz - sin * x + c * z;
      }
    }
    place(stone.positions, s);
    place(growth.positions, g);
  }
}

// Arcing palm blades are folded along a pale rib. Color variation and
// irregular notches give the older, outer leaves a weathered edge.
function palm(growth: Relief, x: number, z: number, side: number, scale: number) {
  const palette = [0x8daa42, 0x5b862f, 0x6e9639, 0x418337, 0x45773c, 0x90b34d, 0x95a93b];
  for (let i = 0; i < 7; i++) {
    const spread = [-0.31, 0.22, 0.49, 0.63, 0.17, 0.77, 0.04][i] * scale;
    const height = [0.59, 0.84, 0.6, 0.34, 0.4, 0.22, 0.22][i] * scale;
    const depth = [0.17, 0.09, 0.23, 0.14, 0.4, 0.36, 0.54][i] * scale;
    const arc = (t: number, width: number): Point => {
      const w = Math.sin(t * Math.PI) * (i === 1 ? 0.102 : 0.141) * width * scale;
      return [
        x + side * (spread * t + w * height),
        height * t + (height + depth) * 0.34 * Math.sin(t * Math.PI) - w * spread,
        z + depth * t - Math.abs(w) * 0.49,
      ];
    };
    for (let j = 0; j < 6; j++) {
      const t = j / 6,
        n = (j + 1) / 6;
      for (const s of [-1, 1]) {
        const bite = (j + i) % 4 === 0 ? 0.61 : 1;
        const ridge = s > 0 ? 1.06 : 0.79;
        if (j > 0)
          growth.face(
            palette[i],
            [arc(t, 0), arc(t, s * bite), arc(n, s)],
            [0.43 + 1.1 * t, ridge * 0.71, ridge],
          );
        if (j < 5)
          growth.face(
            palette[i],
            [arc(t, 0), arc(n, s), arc(n, 0)],
            [0.43 + 1.1 * t, ridge, 0.49 + 1.1 * n],
          );
      }
    }
  }
}

function ivy(stone: Relief, garden: Relief, curtain: Relief, shade: ReturnType<typeof shadeBrush>, frame?: SealSurround, castle = false) {
  let growth = curtain;
  let seed = 3945;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const colors = [0xb9cf3e, 0x9ab738, 0x789d32, 0x578637, 0x376f3a, 0x648b2c];
  // The bulging ridge bends towards the viewer. The young tips of each
  // runner are smaller, lighter and more yellow than the shaded older leaves.
  function leaf(
    x: number,
    y: number,
    z: number,
    angle: number,
    length: number,
    tint: number,
    bend = 0,
  ) {
    const sine = Math.sin(angle) * length,
      cosine = Math.cos(angle) * length;
    const p = (u: number, v: number, h: number): Point => [
      x + cosine * u + sine * v,
      y + sine * u - cosine * v,
      z + length * (h + bend * v * v),
    ];
    const base = p(0, 0, 0),
      ridge = p(0, 0.37, 0.23),
      end = p(0, 1, 0.06);
    for (const side of [-1, 1]) {
      const top = p(side * 0.22, -0.035, 0.08),
        edge = p(side * 0.38, 0.32, 0.13);
      const mid = p(side * 0.24, 0.68, 0.13);
      const rise = side === 1 ? 1 : 0.72;
      const points = [base, top, edge, mid, end];
      const flex = [0, 0, 0.24, 0.57, 1];
      const light = [0.23, 0.84, 1.02, 0.92, 1.33];
      for (let i = 0; i < 4; i++) {
        const j = side === 1 ? i + 1 : i,
          k = side === 1 ? i : i + 1;
        growth.face(
          tint,
          [points[j], points[k], ridge],
          [light[j] * rise, light[k] * rise, rise * 1.2],
          [flex[j], flex[k], 0.27],
        );
      }
    }
  }
  function runner(x: number, y: number, z: number, length: number, size: number, drift: number, surface = wall) {
    const count = Math.ceil(length / (size * 0.49));
    let prev = x,
      lastZ = z - 0.28;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const u = x + drift * t + Math.sin(8 * t) * size * 0.44,
        v = y - t * length;
      const depth = z + 0.033 * Math.cos(7 * t);
      const w = size * 0.032,
        top = v + (i ? length / count : 0.026);
      growth.face(0x6c7628, [
        [u - w, v, depth],
        [u + w, v, depth],
        [prev + w, top, lastZ],
        [prev - w, top, lastZ],
      ]);
      const color = i === count - 1 ? colors[0] : colors[Math.floor(random() * colors.length)];
      leaf(
        u,
        v,
        depth,
        (i % 2 ? 1 : -1) * (0.37 + random() * 0.84),
        size * (1.13 + random() * 0.42 - 0.65 * t),
        color,
      );
      prev = u;
      lastZ = depth;
      if (z < surface + 1 && i % 2 === 0)
        shade.spot(u, v - 0.13, surface + 0.008, size * 2.35, size * 2.45);
    }
  }
  function tuft(x: number, y: number, z: number, size: number) {
    shade.spot(x, 0.016, z + 0.045, size * 3.5, size * 1.25, true);
    for (let i = 0; i < 8; i++) {
      const a = (i - 3.5) * 0.37;
      leaf(
        x - Math.sin(a) * size * 0.14,
        y,
        z + random() * 0.04,
        Math.PI + a,
        size * (0.62 + random() * 0.54),
        colors[(i + 2) % 6],
        0.1 + Math.abs(a) * 0.24,
      );
    }
  }
  // Irregular clumps growing out of the mortar where the horizontal
  // limestone joints meet the ivy. Restrict them to the face of the wall.
  function moss(x: number, y: number, z: number, span: number) {
    for (let i = 0; i < 23; i++) {
      const u = x + (random() - 0.5) * span;
      const v = y + (random() - 0.5) * 0.09;
      const r = 0.02 + random() * 0.094;
      const d = z + i * 0.00031;
      growth.face(
        i % 3 ? 0x788836 : 0xa19838,
        [
          [u - r, v, d],
          [u - 0.4 * r, v - r, d],
          [u + 0.94 * r, v - 0.46 * r, d],
          [u + r * 0.61, v + 0.49 * r, d],
          [u - r * 0.42, v + r * 0.73, d],
        ],
        [0.71, 0.71, 0.89, 1.27, 1.12],
      );
    }
  }
  // Irregular wall cascades rooted in joints beneath the coping.
  for (const [x, y, length, span] of [
    [-10.6, 5.61, 2.1, 0.88],
    [-6.75, 5.61, 3.05, 1.16],
    [frame ? -frame.pier - 0.86 : -5.49, 5.61, 1.05, 0.54],
    [frame ? frame.pier + 1.16 : 6.05, 5.61, 2.1, 0.86],
    [10.69, 5.61, 3.4, 1.26],
    [-8.61, 7.7, 2.78, 1.24],
    [frame ? frame.pier - 0.3 : 3.87, 7.7, 1.6, 0.64],
    [11.66, 7.7, 1.38, 0.84],
  ]) {
    const depth = wall + (y > 7 ? 0.25 : 0.197);
    for (let i = -2; i <= 2; i++) {
      runner(
        x + span * i * 0.4,
        y + random() * 0.21,
        depth + random() * 0.07,
        length * (1 - Math.abs(i) * 0.27) * (0.8 + random() * 0.37),
        0.39,
        random() * 0.55 - 0.27,
      );
    }
  }
  // Keep the ground tufts, gate and tower independent of the K01 face.
  growth = garden;
  for (const x of [-11.28, -9.24, -5.68, -3.69, 2.67, 5.74, 9.83, 11.15]) {
    tuft(x, 0, wall + 0.29, 0.39 + random() * 0.31);
    tuft(x + 0.45, 0, wall + 0.38, 0.34);
    tuft(x - 0.23, 0, wall + 0.45, 0.24);
    moss(x, 0.17, wall + 0.119, 1.41);
    if (random() < 0.45) moss(x + 0.23, 0.68, wall + 0.157, 0.64);
  }
  if (castle) {
    // Keep the seed and outlines of the original wall and palms. New
    // runners hang close to the stone and use the existing patina atlas.
    const original = seed;
    seed = 2649;
    for (const [x, y, surface, length, size] of [
      [-12.93, 10.37, -19.969, 1.59, 0.37], [-7.23, 10.39, -19.969, 1.24, 0.33],
      [3.83, 10.39, -19.969, 1.46, 0.32], [12.81, 10.4, -19.969, 1.76, 0.43],
      [-27.04, 7.01, -12.8, 1.16, 0.35], [-25.13, 9.93, -12.8, 1.92, 0.38],
      [-24.55, 5.89, -10.4, 2.38, 0.42],
    ]) {
      for (const s of [-1, 0, 1]) {
        runner(x + s * size * 0.81, y, surface + 0.18 + random() * 0.074, length * (s ? 0.38 + random() * 0.39 : 1),
          size, s * 0.14 - 0.04, surface);
      }
    }
    // Short stems wrap around the coping behind the painted runners.
    // Stay inside the leaves and leave the whole ladder mouth clear.
    for (const [x, length] of [[23.4, 1.26], [27.2, .77], [31.61, 1.06], [35.88, 1.42], [40.83, 1.11]]) {
      runner(x, 5.94, -8.314, length, .213, -.112, -8.4);
      runner(x + .23, 5.94, -8.319, length * .61, .193, .04, -8.4);
    }
    seed = original;
  }
  // The low tufts have contact stamps and the moss hugs the stone. Keep
  // the sun shadows of the palms and the runners on the gate and tower.
  const shadowStart = garden.positions.length / 3;
  const { x, z } = LEVELS.keep.doors.find((d) => d.course === "meadow")!;
  for (const side of [-1, 1]) {
    const scale = side < 0 ? 1.12 : 0.77;
    palm(growth, x + side * 1.52, z + 0.085, side, scale);
    shade.spot(x + side * 1.65, 0.017, z + 0.33, 1.44 * scale, 0.81, true);
    tuft(x + side * 1.4, 0, z + 0.21, side < 0 ? 0.34 : 0.26);
    tuft(x + side * 1.2, 0, z + 0.26, 0.26);
  }
  runner(x - 1.19, 2.44, z + 0.224, 1.31, 0.232, -0.11);
  runner(x - 0.97, 2.93, z + 0.247, 0.67, 0.211, -0.24);
  runner(x + 1.19, 2.45, z + 0.231, 0.64, 0.209, 0.08);

  towerCoping(stone, growth, runner);
  return shadowStart;
}

function buildGarden(frame?: SealSurround, castle?: Level) {
  const stone = new Relief(),
    metal = new Relief(),
    growth = new Relief();
  masonry(stone, metal, frame);
  fittings(stone, metal);
  const shade = shadeBrush();
  const curtain = new Relief();
  const shadowStart = ivy(stone, growth, curtain, shade, frame, !!castle);
  if (castle) {
    schoolShade(shade, castle);
    dressTerraces(stone, castle);
    // The garden usually clads vertical walls. Project its horizontal
    // limestone at the same scale in both directions across each landing.
    const start = stone.positions.length;
    terraceInlay(metal, castle, stone);
    for (let i = start; i < stone.positions.length; i += 3) {
      stone.uvs[2 * i / 3] = stone.positions[i] / 2.3;
      stone.uvs[2 * i / 3 + 1] = stone.positions[i + 2] / 2.3;
    }
  }
  return {
    castle, frame: frame && { ...frame }, shadowStart,
    stone: stone.geometry(), metal: metal.geometry(), growth: growth.geometry(),
    curtain: curtain.geometry(), patina: shade.geometry(),
  };
}

// Keep one layout's vertex data per World. Leaving the Keep releases its
// GPU buffers. Each visit gets new meshes, wind bindings and a fresh texture.
const gardens = new WeakMap<T.Texture, ReturnType<typeof buildGarden>>();

export function addGateGarden(root: T.Group, ramp: T.Texture, frame?: SealSurround, castle?: Level) {
  let garden = gardens.get(ramp);
  const prior = garden?.frame;
  if (!garden || garden.castle !== castle || prior?.half !== frame?.half || prior?.pier !== frame?.pier ||
      prior?.top !== frame?.top || prior?.bottom !== frame?.bottom) {
    garden = buildGarden(frame, castle);
    gardens.set(ramp, garden);
  }
  const map = picture(ramp, "garden-patina", 64, 64, (c) => {
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "#33260b97");
    grad.addColorStop(0.48, "#4d491959");
    grad.addColorStop(1, "#61733100");
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
  });
  const patina = new T.Mesh(garden.patina, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true, map }));
  patina.name = "garden-patina";
  root.add(patina);

  function draw(geo: T.BufferGeometry, name: string, material: T.Material, shadowStart?: number) {
    const mesh = new T.Mesh(geo, material);
    // The wall, arches and tower cast their own shadows under the carved relief.
    mesh.receiveShadow = true;
    mesh.castShadow = shadowStart !== undefined;
    if (shadowStart) {
      geo.setDrawRange(0, Infinity);
      mesh.onBeforeShadow = () => geo.setDrawRange(shadowStart, Infinity);
      mesh.onAfterShadow = () => geo.setDrawRange(0, Infinity);
    }
    mesh.name = name;
    root.add(mesh);
    return mesh;
  }
  const arches = root.getObjectByName("skykeep-arches");
  const finish = arches instanceof T.Mesh ? arches.material : undefined;
  if (finish instanceof T.MeshToonMaterial) draw(garden.stone, "garden-coping", finish);
  const trim = new T.MeshToonMaterial({
    vertexColors: true,
    gradientMap: ramp,
    side: T.DoubleSide,
  });
  draw(garden.metal, "garden-inlay", trim);
  draw(garden.growth, "garden-ivy", trim, garden.shadowStart);
  return draw(garden.curtain, "garden-ivy-wall", trim, 0);
}
