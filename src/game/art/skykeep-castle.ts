import * as T from "three";
import { castleSupport, type CastlePiece } from "@/game/content/castle";
import type { Level, Solid } from "@/game/levels";
import { CastleBrush } from "@/game/art/skykeep-craft";
import { towerDepth } from "@/game/art/skykeep-terraces";
import { Inlay, type Point } from "@/game/art/inlay";
import { courseBlock, strap } from "@/game/art/relief";
import { edges } from "@/game/art/terraces";
import type { CoverParts } from "@/game/camera-cover";
import { seedStream } from "@/game/presentation";

// The castle's finish, over the stone that terrain.ts draws. Its towers are the
// title screen's: teal over the great tower and the turret to its right, red over
// the rest. None of this can be stood on. Only the boxes in castle.ts can.
type Side = "front" | "right" | "back" | "left";
type Glaze = readonly [shade: number, tile: number, light: number];
type Lean = [vertex: number, amount: number][];
const sides: readonly Side[] = ["front", "right", "back", "left"];
const teal: Glaze = [0x073253, 0x0098a8, 0x1ce4e3], red: Glaze = [0x892535, 0xd23c24, 0xff8241];
const royal: Glaze = [0x063269, 0x006ea6, 0x0acbe6];
const gold = 0xf6b54a, cream = 0xffefc4, copper = 0xc08051, umber = 0x6b4230;
const dusk = 0x6f8fa6, chalk = 0xfff0d2, sand = 0xdcbf93, bed = 0x9b7152;
const oak = 0x9d5939, bark = 0x5c3327, iron = 0x34474f, navy = 0x1d4650, silk = 0x2a7f80;
const { cos, sin, PI, max, min, round, sqrt } = Math;

type Roof = {
  glaze: Glaze;
  /** Height of the soffit, the point of the tiles, and the flagstaff. */
  eave: number; tip: number; pole: number;
  /** How far the skirt hangs clear of the wall. */
  reach: readonly [x: number, z: number];
  facets: number;
  drum?: boolean;
  great?: boolean;
};
// The royal tower and twin turrets carry a glazed storey above the eaves.
const roofs: readonly (readonly [CastlePiece, Roof])[] = [
  [56, { glaze: royal, eave: 15.15, tip: 24.74, pole: 26, reach: [0.8, 0.5], facets: 24, drum: true, great: true }],
  [57, { glaze: red, eave: 13.6, tip: 18.08, pole: 19.25, reach: [0.5, 0.5], facets: 16, drum: true }],
  [58, { glaze: teal, eave: 13.6, tip: 18.08, pole: 19.25, reach: [0.5, 0.5], facets: 16, drum: true }],
  [40, { glaze: red, eave: 10.55, tip: 14.78, pole: 15.58, reach: [0.55, 0.55], facets: 16 }],
  [35, { glaze: red, eave: 5.45, tip: 9.7, pole: 10.8, reach: [0.45, 0.45], facets: 12 }],
  [36, { glaze: red, eave: 5.45, tip: 9.7, pole: 10.8, reach: [0.45, 0.45], facets: 12 }],
];

function crown({ min: a, max: z }: Solid, { reach }: Roof) {
  const w = (z[0] - a[0]) / 2 + 0.04, d = (z[2] - a[2]) / 2 + 0.04;
  return { x: (a[0] + z[0]) / 2, z: (a[2] + z[2]) / 2, top: z[1] + 0.04, w, d, rx: w + reach[0], rz: d + reach[1] };
}

// The shadow only needs a cap over the four corners and a cone inside the tilework.
function underlay(b: Inlay, tower: Solid, roof: Roof) {
  const { x, z, top, w, d } = crown(tower, roof);
  b.at("top", x, top, z).rect(0, 0, 2 * w, 2 * d, 0, roof.glaze[0]);
  b.at("front", x, top, z);
  const edge = (k: number): Point => [0.8 * w * sin(k * PI / 4), 0, 0.8 * d * cos(k * PI / 4)];
  for (let i = 0; i < 8; i++) b.tri(edge(i), edge(i + 1), [0, roof.tip - top - 0.32, 0], roof.glaze[0]);
}

function vane(b: Inlay, { pole, tip, great }: Roof, lean: Lean) {
  const radius = great ? 0.24 : 0.16, ferrule = great ? 0.36 : 0.23;
  const p = (k: number, y: number, r: number): Point => [r * sin(k * PI / 3), y, r * cos(k * PI / 3)];
  for (let i = 0; i < 6; i++) {
    b.quad(p(i, tip - 0.21, ferrule), p(i + 1, tip - 0.21, ferrule), p(i + 1, tip + 0.15, 0.08), p(i, tip + 0.15, 0.08), gold, cream);
    b.quad(p(i, tip, 0.075), p(i + 1, tip, 0.075), p(i + 1, pole, 0.06), p(i, pole, 0.06), copper, gold);
    for (const s of [-1, 1]) b.tri(p(i, pole, radius), p(i + 1, pole, radius), [0, pole + s * radius, 0], gold, gold, s > 0 ? cream : copper);
  }
  // The warm fold at the staff opens out into one curling ribbon of silk.
  const cloth = (u: number, v: number): Point => [
    0.045 + u * (great ? 3.82 : 2.34) - v * u * 0.16,
    pole - 0.18 - v * (great ? 1.32 : 0.89) * (1 - 0.47 * u) + 0.143 * sin(6.65 * u) - 0.17 * u,
    1.02 * u + 0.39 * sin(7 * u),
  ];
  for (let i = 0; i < 7; i++) {
    const l = i / 7, r = (i + 1) / 7, first = b.vertexCount;
    b.quad(cloth(l, 1), cloth(r, 1), cloth(r, 0), cloth(l, 0),
      i === 0 ? copper : i === 3 ? 0xab2622 : 0xe3311d, i === 0 ? cream : i === 3 ? 0xf85529 : 0xff9128);
    [l, r, r, l].forEach((u, k) => lean.push([first + k, 3.4 * u ** 1.4]));
  }
}

/** A narrow arched window on a facet of a round drum. */
function slit(b: CastleBrush, p: (u: number, v: number) => Point, w: number, low: number, spring: number) {
  b.quad(p(-w, low), p(w, low), p(w, spring), p(-w, spring), 0xfff0d9, 0xffffff);
  b.wash(260, 70, 108, 161);
  const at = (a: number) => p(w * cos(a), spring + w * sin(a));
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 4;
    b.tri(p(0, spring), at(a), at(a + PI / 4), 0xffffff);
    b.rose(a, a + PI / 4);
  }
}

function spire(b: CastleBrush, tower: Solid, roof: Roof, rand: () => number, lean: Lean) {
  const { x, z, top, w, d, rx, rz } = crown(tower, roof);
  const { glaze: [shade, tile, light], eave, tip, facets: n, drum, great } = roof;
  const shoulder = top + (great ? 2.06 : drum ? 1.46 : 0.24);
  b.at("front", x, 0, z);
  // The base fits the square landing, then the tile courses turn round.
  // An ellipse on the wider great tower keeps the eave behind the stars.
  const ring = (y: number, a: number, h: number, square = 0) => (j: number): Point => {
    const angle = 2 * PI * j / n, u = sin(angle), v = cos(angle);
    const k = 1 + square * (1 / max(Math.abs(u), Math.abs(v)) - 1);
    return [a * u * k, y, h * v * k];
  };
  type Rim = ReturnType<typeof ring>;
  const course = (lo: Rim, hi: Rim, low: number, high: number, shingle = false) => {
    for (let i = 0; i < n; i++) {
      const k = shingle ? rand() : 0.5;
      b.quad(lo(i), lo(i + 1), hi(i + 1), hi(i), k < 0.19 ? tile : low, k > 0.85 ? tile : high);
      if (shingle) b.wash(8 + i % 2 * 112, 8, 112, 24);
    }
  };
  const hip = great ? 0.59 : 0.71;
  const skirt = ring(eave, rx, rz, hip);
  course(ring(eave, w - 0.08, d - 0.08, 1), skirt, great ? shade : 0x54414a, great ? tile : 0x967964);
  const corners = ring(top + 0.04, w + 0.08, d + 0.08, 1);
  const line = ring(eave + 0.18, rx - 0.014, rz - 0.014, hip);
  course(skirt, line, 0xe98825, 0xfff0a0);
  if (great) {
    const ledge = ring(top - 0.21, w + 0.19, d + 0.14, 0.92);
    for (let j = 0; j < n; j++) {
      b.quad(line(j), line(j + 1), ledge(j + 1), ledge(j), 0xf4f4ec, 0xffffff);
      // Each adjoining pair shares a whole lozenge across its seam.
      b.wash(8 + j % 2 * 112, 128, 112, 56);
    }
    course(ledge, corners, shade, tile);
  } else {
    course(line, corners, tile, shade, true);
  }

  if (drum) {
    const innerX = great ? w - 0.16 : w, innerZ = great ? d - 0.1 : d;
    // Centre a full window on the axis of the gate, even on an ellipse.
    const wall = (height: number) => {
      const hoop = ring(height, innerX, innerZ);
      return (j: number) => hoop(j - 0.5);
    };
    const base = wall(top + 0.19);
    course(corners, base, shade, light);
    const lintel = wall(shoulder - 0.16);
    for (let j = 0; j < n; j++) {
      b.quad(base(j), base(j + 1), lintel(j + 1), lintel(j), 0xffefd6, 0xf4d3b4);
      b.wash(388 + j % 2 * 32, 142, 32, 52);
    }
    // These small lancets turn with the arcade on the round upper storey.
    for (let j = 0; j < n; j += great ? 3 : 2) {
      const [x, , z] = base(j), [endX, , endZ] = base(j + 1);
      const length = Math.hypot(endX - x, endZ - z);
      const ux = (endX - x) / length, uz = (endZ - z) / length;
      const p = (u: number, v: number): Point => [
        (x + endX) * 0.5 + u * ux - 0.015 * uz, top + v, (z + endZ) * 0.5 + u * uz + 0.015 * ux,
      ];
      slit(b, p, great ? Math.min(0.421, length * 0.45) : 0.298, 0.29, great ? 1.34 : 0.96);
    }
    const rim = ring(shoulder - 0.135, rx, rz);
    course(lintel, rim, great ? shade : 0x4b5e6a, great ? tile : 0x97afb4);
    course(rim, ring(shoulder, rx, rz), light, tile);
  } else {
    course(corners, ring(shoulder, rx, rz), shade, light);
  }

  // Slightly flared lower edge, then a long tapered crown. Paint the
  // smaller courses in the same draw as the silhouette. An extra hoop is
  // only needed where it changes that silhouette.
  const radius = (u: number) => 0.031 + 0.969 * (1 - u) ** (great ? 1.07 : 1.33);
  const at = (u: number, lip = 0) =>
    ring(shoulder + (tip - shoulder) * u, rx * radius(u) + lip, rz * radius(u) + lip);
  const count = drum ? 5 : 3;
  for (let i = 0; i < count; i++) {
    const u = i / count, next = (i + 1) / count;
    const l = at(u), h = at(next);
    for (let j = 0; j < n; j++) {
      const lit = rand();
      b.quad(l(j), l(j + 1), h(j + 1), h(j), lit < 0.15 ? tile : light, lit > 0.8 ? light : tile);
      const span = i >= count - 2 ? 28 : 56;
      b.wash(8 + j * span % 224, 8 + (i % 2) * 48, span, 48);
    }
    if (great ? i === 1 || i === 3 : (!drum && i === 0) || i === 2) {
      const lip = great ? 0.084 : 0.055, band = great ? 0.204 : 0.127;
      course(at(u, lip), at(u + band / (tip - shoulder), 0.003), 0xf19b20, 0xfff294);
    }
  }
  if (great) {
    // The gilded seams follow the taper from the first hoop to the cap.
    for (let j = 0; j < n; j += 3) {
      const a = j * 2 * PI / n, left = cos(a) * 0.056, depth = -sin(a) * 0.056;
      const edge = (i: number, side: number): Point => {
        const [x, y, z] = at(i / count, 0.025)(j);
        return [x + left * side, y, z + depth * side];
      };
      for (let i = 1; i < count; i++) {
        b.quad(edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1), 0xe49b49, 0xfffbd8);
      }
    }
  }
  vane(b, roof, lean);
}

/** The five faces of a box that stands on y. */
function block(b: Inlay, x: number, y: number, z: number, w: number, h: number, d: number, side: number, light: number) {
  sides.forEach((face, s) => {
    const a = s % 2 ? d : w, out = s % 2 ? w : d;
    b.at(face, x, y, z).quad([-a, 0, out], [a, 0, out], [a, h, out], [-a, h, out], side, light);
  });
  b.at("top", x, y + h, z).quad([-w, -d, 0], [w, -d, 0], [w, d, 0], [-w, d, 0], light);
}

// Low teeth along the walls' edges. Nothing solid, so a planned drop to the court
// still works, and at ankle height they never hide Pip. `back` points at the walk.
type Edge = readonly [y: number, from: readonly [number, number], to: readonly [number, number], back: -1 | 1];
const wallEdges = (south: Solid): readonly Edge[] => [
  [6.4, [-25, -10.2], [-25, 2.4], -1], [6.4, [-28, -10.4], [-28, 5], 1], [6.4, [-24.8, -10.4], [-21.8, -10.4], -1],
  [6.4, [-17.6, -13], [-13.2, -13], -1], [3.2, [-28, 5], [-28, 26.4], 1],
  [3.2, [-25, 30.4], [-5.4, 30.4], -1],
  [south.max[1], [south.min[0], south.max[2]], [south.max[0], south.max[2]], -1],
  [7.4, [-5.4, 26.8], [-2, 26.8], 1], [7.4, [-2, 27.2], [2, 27.2], 1], [7.4, [2, 26.8], [5.4, 26.8], 1],
  [7.4, [-5.4, 30.4], [-2, 30.4], -1], [7.4, [-2, 30], [2, 30], -1], [7.4, [2, 30.4], [5.4, 30.4], -1],
  [11, [-14, -20], [14, -20], -1], [11, [14, -36], [14, -20], -1], [11, [-14, -36], [-14, -20], 1],
  // The belfry has a flat deck and two pennant sockets in the school kit.
];
function teeth(b: CastleBrush, [y, [x0, z0], [x1, z1], back]: Edge, trim = false) {
  const n = max(1, round(Math.hypot(x1 - x0, z1 - z0) / 4.4)), flat = z0 === z1;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    const cx = flat ? x : x + back * 0.2, cz = flat ? z + back * 0.2 : z;
    b.at(flat ? "front" : "right", cx, y, cz);
    const course = (w: number, h: number, d: number): Point[] =>
      [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]];
    const foot = course(0.713, 0, 0.164), lip = course(0.75, 0.294, 0.184), cap = course(0.673, 0.384, 0.129);
    if (!trim) {
      // The squared core doubles as the shadow caster.
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        b.quad(foot[k], foot[j], lip[j], lip[k], 0xb79a85, 0xfff9ec);
        b.wash(8, 128, k % 2 ? 52 : 224, 56);
      }
      b.quad(lip[0], lip[1], lip[2], lip[3], chalk);
      continue;
    }
    // A pitched weathering returns along all four sides. Leave the gaps
    // between the stones open, including at the corner of a landing.
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      b.quad(lip[k], lip[j], cap[j], cap[k], k % 2 ? sand : 0xefc289, chalk);
    }
    b.quad(cap[0], cap[1], cap[2], cap[3], 0xffefd0, chalk);
    b.wash(8, 200, 224, 48);
    b.at("top", cx, y + 0.023, cz);
    b.rect(0, 0, flat ? 1.55 : 0.387, flat ? 0.387 : 1.55, 0, 0x966b4c, 0xb58c61);
  }
}

// The gate wall's band again: enamel between two pale lines, with a gold stud every stride.
function band(face: Inlay, w: number, y: number) {
  face.rect(0, y + 0.135, w, 0.06, 0.08, sand, chalk);
  face.rect(0, y, w, 0.21, 0.05, 0x2e3c48, 0x16595c);
  face.rect(0, y - 0.135, w, 0.06, 0.07, copper, gold);
  const n = max(1, round(w / 1.3));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w;
    face.quad([x, y - 0.09, 0.06], [x + 0.1, y, 0.06], [x, y + 0.09, 0.06], [x - 0.1, y, 0.06], copper, cream);
  }
}

function coping(face: Inlay, w: number) {
  face.rect(0, -0.29, w, 0.12, 0.05, bed, chalk);
  face.rect(0, -0.39, w, 0.08, 0.02, umber, bed);
}

/** Long and short stones up a wall's edge, between two heights. */
function quoins(face: CastleBrush, edge: number, into: number, from: number, to: number, odd: boolean, dressed: boolean) {
  const n = max(1, round((to - from) / 0.74)), h = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const w = i % 2 === Number(odd) ? 0.44 : 0.78, x = edge + into * w / 2, y = from + (i + 0.5) * h;
    const depth = dressed ? 0.063 : 0.016;
    const base = y - h / 2 + 0.036, cap = y + h / 2 - 0.014;
    face.rect(x, (base + cap) / 2, w, cap - base, depth, i % 3 ? sand : 0xe1b780, chalk);
    face.wash(388 + i % 2 * 32, 142, 32, 26);
    if (dressed) {
      // Return the stone to the jamb. Both sides are visible from the passage.
      for (const u of [edge, edge + into * w]) {
        face.quad([u, base, 0], [u, base, depth], [u, cap, depth], [u, cap, 0], bed, sand);
      }
    }
  }
}

/** A flat buttress on a court wall, from the ground to its coping. */
function pier(b: Inlay, side: Side, x: number, z: number, h: number) {
  b.at(side, x, 0, z);
  for (const s of [-1, 1]) b.quad([s * 0.33, 0, 0], [s * 0.33, 0, 0.1], [s * 0.33, h - 0.45, 0.1], [s * 0.33, h - 0.45, 0], bed, sand);
  b.rect(0, h / 2 - 0.2, 0.66, h - 0.4, 0.1, sand, chalk);
  for (let y = 1.3; y < h - 0.9; y += 0.8) b.rect(0, y, 0.66, 0.05, 0.106, bed);
  b.rect(0, 0.3, 0.92, 0.6, 0.15, bed, sand);
  b.rect(0, h - 0.56, 0.86, 0.3, 0.15, bed, chalk);
}

/** The side jambs project a little beyond the arch. A real sill gives
 * the window thickness at the oblique angles seen from a neighbouring roof. */
function casement(b: CastleBrush, side: Side, x: number, y: number, z: number, w: number, h: number, relief = 1, sunburst = false) {
  const r = w / 2 + min(0.19, w * 0.18), spring = h - w / 2;
  b.at(side, x, y, z);
  if (relief !== 1) b.project(([u, v, d]) => [u, v, d * relief]);
  b.rect(0, spring / 2, 2 * r, spring, 0.075, 0xfff4db, 0xfffbef);
  b.wash(260, 70, 108, 161);
  const hood = (a: number): Point => [r * cos(a), spring + r * sin(a), 0.075];
  for (let i = 0; i < 8; i++) {
    const l = i * PI / 8, t = (i + 1) * PI / 8;
    b.tri([0, spring, 0.075], hood(l), hood(t), 0xfffbef);
    b.rose(l, t);
  }
  // Fine brass rays meet the diamond in the four east-facing lights
  // which overlook the star chart. Keep the other window designs intact.
  if (sunburst) {
    const hub = spring * (1 - 16 / 161);
    for (const a of [1, 2, 4, 5]) {
      const u = r * 0.63 * cos(a * PI / 6), v = spring + r * 0.63 * sin(a * PI / 6);
      b.tri([-0.036, hub, 0.087], [0.036, hub, 0.087], [u, v, 0.087], gold, cream, gold);
    }
  }
  for (const s of [-1, 1]) {
    b.quad([s * r, 0, 0.014], [s * r, 0, 0.075], [s * r, spring, 0.075], [s * r, spring, 0.014], bed, sand);
  }
  b.quad([-0.084, h - 0.034, 0.09], [0.084, h - 0.034, 0.09], [0.14, h + 0.215, 0.14], [-0.14, h + 0.215, 0.14], copper, 0xffe698);
  b.quad([-r - 0.05, -0.16, 0.014], [r + 0.05, -0.16, 0.014], [r + 0.09, 0, 0.18], [-r - 0.09, 0, 0.18], bed, cream);
  b.rect(0, 0, 2 * r + 0.18, 0.058, 0.184, copper, gold);
}

// Two long standards sewn with the courier's wings. The posts attach to
// the outside of the gallery, leaving the full walk and the upper door clear.
function standard(b: Inlay, x: number) {
  // Two wall brackets and a mast continue behind the fabric.
  for (const y of [10.31, 10.86]) {
    b.at("right", x, y, -20).rect(-0.16, 0, 0.34, 0.13, 0, umber, gold);
  }
  block(b, x, 10.26, -19.79, 0.065, 1.87, 0.058, umber, gold);
  block(b, x, 11.9, -19.73, 1.46, 0.13, 0.061, copper, cream);
  b.at("front", x, 11.96, -19.8);
  b.jewel(0, 0.22, 0.18, 0.2, 0.065, cream, gold, 0.1);
  for (const s of [-1, 1]) {
    b.jewel(1.46 * s, 0, 0.13, 0.14, 0.053, cream, gold, 0.08);
    const fold = (u: number, v: number, bias = 0): Point => [u * s, v, 0.095 + (1.24 - u) * 0.079 + bias];
    const hem = fold(1.24, -3.58), notch = fold(0, -2.85), edge = fold(1.1, -3.29);
    b.quad(fold(0, 0), fold(1.1, 0), edge, fold(0, -2.66),
      s > 0 ? 0x047274 : 0x129590, s > 0 ? 0x073248 : 0x095459);
    b.quad(fold(1.1, 0), fold(1.24, 0), hem, edge, 0xffdf76, 0xd3882f);
    b.quad(fold(0, -2.66), edge, hem, notch, gold, cream);
    // The lining shows above the parapet. Hem it round the mast and
    // echo the courier's wings on the side seen from the terrace.
    const stitch = (u: number, v: number) => fold(u, v, -0.012);
    b.quad(stitch(0.09, -0.13), stitch(1.08, -0.13), stitch(1.08, -0.06), stitch(0.09, -0.06), copper, gold);
    for (const y of [-0.35, -0.59]) {
      b.quad(stitch(0.15, y - 0.21), stitch(0.81, y + 0.078), stitch(0.68, y - 0.08), stitch(0.15, y - 0.33), cream, gold);
    }
    for (let j = 0; j < 3; j++) {
      const v = -1.17 - j * 0.235, u = 0.85 - j * 0.16;
      b.quad([0.045 * s, v, 0.205], [u * s, v + 0.43 - j * 0.09, 0.15],
        [u * 0.79 * s, v + 0.11 - j * 0.064, 0.16], [0.045 * s, v - 0.205, 0.205], cream, gold);
    }
  }
  b.jewel(0, -1.9, 0.14, 0.26, 0.215, cream, gold, 0.04);
}

// Slender carved finials on the outside of the north wall. Their corbels
// grow out of the masonry over open sky. No platform or flat ledge reaches
// past the back edge of the walk, even where the two colours change.
function pinnacle(b: CastleBrush, side: number) {
  const [, body, sun] = side < 0 ? red : teal;
  b.at("front", side * 9.64, 0, -38);
  const n = 12;
  const hoop = (y: number, radius: number, inset = 1.77) => (j: number): Point => {
    const a = j * 2 * PI / n;
    return [radius * sin(a), y, radius * cos(a) - inset];
  };
  let start = hoop(4.4, 0.16, 0);
  const sweep = (to: ReturnType<typeof hoop>, low: number, high: number) => {
    for (let i = 0; i < n; i++) b.quad(start(i), start(i + 1), to(i + 1), to(i), low, high);
    start = to;
  };
  sweep(hoop(9.4, 1.36, 1.32), bed, sand);
  sweep(hoop(10.46, 1.55, 1.48), sand, cream);
  sweep(hoop(10.89, 1.33), copper, chalk);
  const lintel = hoop(13.94, 1.42);
  for (let i = 0; i < n; i++) {
    b.quad(start(i), start(i + 1), lintel(i + 1), lintel(i), 0xe9bc86, 0xffedc0);
    b.wash(388 + i % 2 * 32, 142, 32, 104);
  }
  start = lintel;
  sweep(hoop(14.19, 1.67), umber, gold);
  sweep(hoop(14.32, 1.62), copper, cream);
  const tiles = (to: ReturnType<typeof hoop>, rows: number) => {
    for (let i = 0; i < n; i++) {
      b.quad(start(i), start(i + 1), to(i + 1), to(i), i % 3 ? sun : body, body);
      b.wash(8 + i % 4 * 56, 8, 56, rows * 24);
    }
    start = to;
  };
  tiles(hoop(15.52, 0.91), 3);
  sweep(hoop(15.65, 0.88), 0xdb8129, cream);
  tiles(hoop(16.92, 0.43), 3);
  tiles(hoop(17.87, 0.15), 2);

  sweep(hoop(18.1, 0.24), copper, 0xffd44e);
  for (let i = 0; i < n; i++) b.tri(start(i), start(i + 1), [0, 18.94, -1.77], gold, gold, cream);
  for (let i = 0; i < n; i += 2) {
    const a = (i + 0.5) * 2 * PI / n;
    const windowPoint = (u: number, v: number): Point => {
      // Follow the taper and the flat of the twelve-sided drum. A
      // constant radial offset leaves the jamb floating at the sill.
      const radius = 1.33 + (v - 10.89) * (1.42 - 1.33) / (13.94 - 10.89);
      const h = radius * cos(PI / n) + 0.011;
      return [h * sin(a) + u * cos(a), v, h * cos(a) - u * sin(a) - 1.77];
    };
    slit(b, windowPoint, 0.29, 12.01, 13.22);
  }
}

function gallery(b: CastleBrush) {
  for (const s of [-1, 1]) {
    standard(b, 5.34 * s);
    pinnacle(b, s);
  }
  // A continuous row of recessed arches in lighter ashlar ties the flag
  // towers to the gate wall. The opening to the right stays boarded.
  b.at("front", 0, 8, -20);
  for (const [x, width] of [[-3, 20], [11.5, 3]]) {
    b.rect(x, 1.21, width, 2.39, 0.013, 0xe6bf82, 0xffedc9);
    b.rect(x, 2.25, width, 0.27, 0.016, 0xf1ce96, 0x986544);
    b.rect(x, 0.16, width, 0.25, 0.045, bed, chalk);
    b.rect(x, 0.33, width, 0.075, 0.052, copper, gold);
  }
  for (const x of [-12, -10.1, -8.2, -2.9, 0, 2.9, 11.65]) {
    casement(b, "front", x, 8.54, -19.98, x ? 0.99 : 1.72, x ? 1.52 : 1.7);
  }
  // Broad curved front of the keep, with a fine shadow beneath the two
  // cornices. Facing stones stay within the overhang of the great eave.
  b.at("front", 0, 11, -33);
  for (let i = -4; i < 4; i++) {
    const a = i * 1.125, c = a + 1.125;
    const course = (y: number, h: number, d: number, ink: number, light: number) =>
      b.quad([a, y, towerDepth(a) + d], [c, y, towerDepth(c) + d], [c, y + h, towerDepth(c) + d], [a, y + h, towerDepth(a) + d], ink, light);
    course(0, 4.18, 0, 0xd2985b, 0xe1b477);
    course(0, 0.38, 0.024, bed, chalk);
    course(1.12, 0.23, 0.032, 0xa06c46, cream);
    course(1.34, 0.095, 0.04, copper, gold);
    course(3.8, 0.36, 0.048, 0xf8d593, 0x93603f);
  }
  // Close the curved skin at the square corners. Continue its plinth
  // and string course along the sides and under the rear windows.
  for (const s of [-1, 1]) {
    const x = s * 4.5;
    b.at("front", x, 11, -33);
    b.quad([0, 0, 0.079], [s * 0.044, 0, -0.18], [s * 0.044, 4.18, -0.18], [0, 4.18, 0.079], bed, cream);
    b.at(s > 0 ? "right" : "left", x, 11, -36);
    b.rect(0, 0.19, 6.14, 0.38, 0.058, bed, chalk);
    b.rect(0, 1.23, 6.1, 0.22, 0.049, bed, cream);
    b.rect(0, 1.382, 6.12, 0.088, 0.059, copper, gold);
    b.rect(0, 3.95, 6.12, 0.36, 0.058, sand, umber);
  }
  b.at("back", 0, 11, -39);
  b.rect(0, 0.19, 9.1, 0.38, 0.058, bed, chalk);
  b.rect(0, 0.97, 9.1, 0.22, 0.049, bed, cream);
  b.rect(0, 1.115, 9.1, 0.09, 0.059, copper, gold);
  b.rect(0, 3.95, 9.1, 0.36, 0.058, sand, umber);

  // Fluted shafts catch the light between windows, from the plinth to
  // the eaves. Their capitals stay well inside the tiled overhang.
  for (const x of [-4.29, -1.38, 1.38, 4.29]) {
    b.at("front", x, 11, -33 + towerDepth(x) + 0.012);
    for (const s of [-1, 1]) {
      b.quad([s * 0.127, 0.37, 0], [0, 0.37, 0.092], [0, 3.86, 0.092], [s * 0.127, 3.86, 0], s < 0 ? sand : bed, s < 0 ? chalk : sand);
    }
    for (const y of [0.42, 1.32, 3.79]) {
      b.rect(0, y, 0.355, 0.19, 0.098, bed, chalk);
      b.rect(0, y + 0.08, 0.361, 0.061, 0.104, copper, cream);
    }
  }
  for (const x of [-2.7, 0, 2.7]) {
    casement(b, "front", x, 12.76, -33 + towerDepth(x) + (x ? 0.025 : 0), 1.12, 2.05, 0.68);
  }
}

type Arch = readonly [half: number, spring: number, rise: number];
/** A point on an arch, `grown` outward from its opening. */
const curve = ([half, spring, rise]: Arch, t: number, z = 0, grown = 0): Point =>
  [-(half + grown) * cos(t * PI), spring + (rise + grown) * sin(t * PI), z];

/** Stone between an arch and the flat head of the opening it stands in, with a ring of wedges round it. */
function archway(face: CastleBrush, arch: Arch, head: number, ring: number, stones: number) {
  for (let i = 0; i < stones; i++) {
    const l = i / stones, r = (i + 1) / stones, a = curve(arch, l, 0.012), c = curve(arch, r, 0.012);
    const key = i === (stones - 1) / 2, k = key ? ring * 1.3 : ring, z = key ? 0.14 : 0.08;
    face.quad(a, c, [c[0], head, 0.012], [a[0], head, 0.012], bed, sand);
    face.quad(curve(arch, l, z), curve(arch, r, z), curve(arch, r, z, k), curve(arch, l, z, k), i % 2 ? 0xcda679 : sand, i % 2 && !key ? 0xecd0a3 : chalk);
    face.wash(388 + i % 2 * 32, 142, 32, 26);
    face.quad(curve(arch, l, 0), curve(arch, r, 0), curve(arch, r, z), curve(arch, l, z), umber, bed);
    face.quad(curve(arch, l, 0, k), curve(arch, r, 0, k), curve(arch, r, z, k), curve(arch, l, z, k), chalk);
  }
}

/** An arch through a wall: a ring on both faces, and the vault between them. */
function passage(b: CastleBrush, x: number, arch: Arch, near: number, far: number) {
  const head = arch[1] + arch[2];
  archway(b.at("front", x, 0, far), arch, head, 0.4, 11);
  archway(b.at("back", x, 0, near), arch, head, 0.4, 11);
  b.at("front", x, 0, 0);
  for (let i = 0; i < 11; i++) {
    b.quad(curve(arch, i / 11, near), curve(arch, (i + 1) / 11, near), curve(arch, (i + 1) / 11, far), curve(arch, i / 11, far), bed, sand);
    b.wash(388 + i % 2 * 32, 142, 32, 104);
  }
}

/** Boards with two iron straps, filling an arch or, where it has no rise, a plain frame. */
function boards(face: CastleBrush, [half, spring, rise]: Arch, n: number, rand: () => number) {
  // A little outside the arch, so the ring covers their ends.
  const head = (u: number) => spring + rise * 1.02 * sqrt(max(0, 1 - 0.87 * u * u));
  for (let i = 0; i < n; i++) {
    const l = 2 * i / n - 1, r = 2 * (i + 1) / n - 1, k = rand();
    face.quad([l * half, 0, 0.012], [r * half, 0, 0.012], [r * half, head(r), 0.012], [l * half, head(l), 0.012], bark);
    face.quad([l * half + 0.02, 0, 0.02], [r * half - 0.02, 0, 0.02], [r * half - 0.02, head(r), 0.02], [l * half + 0.02, head(l), 0.02],
      k > 0.5 ? 0x7b4329 : 0x8a4c2e, k > 0.35 ? 0xd48a48 : 0xc17a43);
    face.wash(i % 3 === 1 ? 462 : 482, k > 0.5 ? 142 : 214, 20, k > 0.5 ? 72 : -72);
  }
  for (const y of [spring * 0.24, spring * 0.86]) {
    face.rect(0, y, half * 1.9, 0.2, 0.045, iron, 0x596f76);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * 2 * half;
      face.quad([x, y - 0.06, 0.05], [x + 0.06, y, 0.05], [x, y + 0.06, 0.05], [x - 0.06, y, 0.05], copper, cream);
    }
  }
}

/** A lantern on a bracket, half a metre out from a wall that faces along z. */
function lantern(b: Inlay, x: number, y: number, z: number, out: -1 | 1) {
  b.at("right", x, y, z);
  strap(b, 0, 0.22, -out * 0.62, 0.42, 0.08, 0, iron, dusk);
  strap(b, 0, -0.22, -out * 0.55, 0.37, 0.06, 0, iron, dusk);
  for (const face of sides) {
    b.at(face, x, y, z + out * 0.55);
    for (const [low, r, high, r1, ink, light] of [[-0.62, 0.12, -0.52, 0.2, iron, iron], [-0.52, 0.19, 0, 0.25, 0xffc451, 0xfff2ae], [-0.02, 0.33, 0.2, 0.07, iron, dusk]])
      b.quad([-r, low, r], [r, low, r], [r1, high, r1], [-r1, high, r1], ink, light);
    for (const s of [-1, 1]) strap(b, s * 0.19, -0.52, s * 0.25, 0, 0.045, 0.255, iron, dusk);
  }
}

/** One of the title gate's banners: sea silk with a gold hem and the band's gold stud. */
function banner(b: Inlay, side: Side, x: number, y: number, z: number) {
  b.at(side, x, y, z);
  b.rect(0, 0.04, 1.16, 0.1, 0.09, copper, gold);
  for (const [w, h, d, ink, light] of [[0.47, 2.1, 0.05, copper, gold], [0.41, 2.02, 0.056, navy, silk]]) {
    b.quad([-w, -h + 0.4, d], [w, -h + 0.4, d], [w, 0, d], [-w, 0, d], ink, light);
    b.tri([-w, -h + 0.4, d], [0, -h, d], [w, -h + 0.4, d], ink);
  }
  b.jewel(0, -0.8, 0.17, 0.3, 0.062, cream, gold, 0.03);
}

/** Ivy hanging from a joint in the wall, each leaf folded along its rib. */
export function ivy(b: Inlay, side: Side, x: number, y: number, z: number, length: number, rand: () => number, lean?: Lean) {
  const greens = [0xb9cf3e, 0x9ab738, 0x789d32, 0x578637, 0x648b2c];
  b.at(side, x, y, z);
  for (let i = -2; i <= 2; i++) {
    const run = length * (1 - Math.abs(i) * 0.24) * (0.8 + rand() * 0.35), n = Math.ceil(run / 0.33), drift = rand() * 0.5 - 0.25;
    for (let j = 0; j < n; j++) {
      const t = j / n, size = 0.56 * (1.1 - 0.5 * t) * (0.85 + rand() * 0.3), a = (j % 2 ? 1 : -1) * (0.35 + rand() * 0.8);
      const u = i * 0.42 + drift * t + sin(8 * t) * 0.14, d = 0.08 + rand() * 0.06, ink = greens[min(4, Math.floor(rand() * 5))];
      const p = (s: number, l: number, h: number): Point =>
        [u + size * (cos(a) * s + sin(a) * l), -t * run + size * (sin(a) * s - cos(a) * l), d + size * h];
      for (const s of [-1, 1]) {
        const first = b.vertexCount;
        b.tri(p(0, 0, 0), p(s * 0.46, 0.37, 0.15), p(0, 1, 0.03),
          0x35582f, s < 0 ? 0xbcd83e : ink, ink);
        lean?.push([first + 1, 0.3], [first + 2, 1]);
      }
    }
  }
}

/** A continuous flush ribbon from the promenade, under the arch and on to
 * the lawn. Neighbouring slabs share a cut even on the sharpest bend. */
function trail(b: CastleBrush) {
  const way = new T.CatmullRomCurve3([[56, 27.5], [56, 10], [56, -10], [52, -20], [42, -22.6], [30, -22.4], [23, -19.6], [21.1, -14], [21.1, -7]]
    .map(([x, z]) => new T.Vector3(x, 0, z)));
  const n = round(way.getLength() / 1.5);
  const section = (i: number) => {
    const { x, z } = way.getPointAt(i / n), { x: dx, z: dz } = way.getTangentAt(i / n);
    return (across: number, h = 0.023, along = 0): Point =>
      [x - dz * across + dx * along, -z - dx * across - dz * along, h];
  };
  b.at("top", 0, 0, 0);
  let start = section(0);
  for (let i = 1; i <= n; i++) {
    const end = section(i);
    b.quad(start(-1.08), start(1.08), end(1.08), end(-1.08), i % 3 ? 0xfff9ec : 0xf7eadd, 0xfff8ee);
    b.wash(388, 16, 112, 112);
    start = end;
    if (i % 4 !== 3) continue;
    const at = section(i - 0.5);
    for (const s of [-1, 1]) for (const [k, ink, h] of [[0.1, gold, 0.03], [0.045, navy, 0.036]]) {
      const edge = s * (0.48 + k);
      b.quad(at(0, h, 0.3 + k), at(edge, h, -0.18 + k), at(edge, h, -0.23 - k), at(0, h, 0.12 - k), ink);
    }
  }
}

function draw(level: Level) {
  const b = new CastleBrush(), rand = seedStream(1604), lean: Lean = [], ends: number[] = [];
  const at = (piece: CastlePiece) => level.solids[castleSupport(piece)];
  for (const [piece, roof] of roofs) { underlay(b, at(piece), roof); ends.push(b.vertexCount); }
  const battlements = wallEdges(at(30));
  for (const edge of battlements) teeth(b, edge);
  const standing = b.indexCount;
  ends.push(b.vertexCount);
  for (const [piece, roof] of roofs) { spire(b, at(piece), roof, rand, lean); ends.push(b.vertexCount); }

  for (const edge of battlements) teeth(b, edge, true);
  for (const piece of [25, 26, 27, 29, 30, 31, 32, 33, 34, 44, 45, 79, 92, 93, 94]) edges(b, at(piece), coping);
  for (const piece of [37, 38, 41, 42, 43, 55, 82]) edges(b, at(piece), (face, w) => band(face, w, -0.42));
  edges(b, at(39), (face, w, _h, side) => { if (side % 2 === 0) band(face, w, -0.42); });
  for (const [piece, from, to, ...faces] of [
    [56, 11, 15, 1, 2, 3], [57, 11, 13.5, 0, 1, 3], [58, 11, 13.5, 0, 1, 3], [40, 6.4, 10.4, 0, 1, 2],
    [35, 3.2, 5.3, 1, 2], [36, 3.2, 5.3, 2, 3], [55, 8, 10.4, 0], [37, 0, 6.8, 0, 2], [38, 0, 6.8, 0, 2], [79, 0, 7.4, 1, 2],
  ]) edges(b, at(piece), (_, w, _h, side) => {
    if (!faces.includes(side)) return;
    for (const s of [-1, 1]) quoins(b, s * w / 2, -s, from - at(piece).max[1], to - at(piece).max[1], (side % 2 === 0) === s > 0, piece === 37 || piece === 38);
  });
  for (const [side, x, z, h] of [
    ["right", -25, -6.6, 6.4], ["right", -25, -0.8, 6.4], ["right", -25, 9, 3.2], ["right", -25, 15, 3.2], ["right", -25, 21, 3.2],
    ["back", -19.5, 27.4, 3.2], ["back", -12.5, 27.4, 3.2], ["back", 12, 27.4, 3.2], ["back", 19, 27.4, 3.2],
    ["back", 26, 27.4, 3.2], ["back", 33, 27.4, 3.2], ["back", 40, 27.4, 3.2],
    ["left", 46.4, -2, 3.2], ["left", 46.4, 5, 3.2], ["left", 46.4, 12, 3.2], ["left", 46.4, 19, 3.2],
  ] as const) pier(b, side, x, z, h);

  for (const [side, x, y, z, w, h, sunburst] of [
    ["right", 4.5, 13.1, -36, 0.95, 1.7], ["left", -4.5, 13.1, -36, 0.95, 1.7],
    ["left", -14, 7.5, -23.2, 1.2, 2],
    ["right", 14, 4, -23.6, 1.4, 3.8, true], ["right", 14, 4, -29, 1.4, 3.8, true], ["right", 14, 4, -34.2, 1.4, 3.8, true],
    ["front", -14, 11.8, -35.5, 0.7, 1.3], ["left", -16, 11.8, -37.5, 0.7, 1.3],
    ["front", 14, 11.8, -35.5, 0.7, 1.3], ["right", 16, 11.8, -37.5, 0.7, 1.3], ["right", 16, 5, -37.5, 0.8, 1.8, true],
    ["front", -28.41, 7.43, -12.8, 0.99, 2.32], ["front", -26.39, 7.43, -12.8, 0.99, 2.32],
    ["front", 15.35, 6.95, -5.4, 0.86, 2.05], ["front", 16.88, 6.95, -5.4, 0.86, 2.05],
    ["right", 18.8, 7, -8, 1.04, 2.11], ["left", 13.6, 7, -8, 1.04, 2.11], ["back", 16.2, 7, -10.6, 1.04, 2.11],
    ["back", -14, 11.68, -39.5, 0.8, 1.41], ["back", 14, 11.68, -39.5, 0.8, 1.41],
    ["back", -2.65, 12.4, -39, 1.1, 2.18], ["back", 0, 12.4, -39, 1.1, 2.18], ["back", 2.65, 12.4, -39, 1.1, 2.18],
    ["right", -24.8, 7.7, -15.4, 0.95, 1.9], ["back", -27.4, 7.7, -18, 0.95, 1.9],
    ["back", -27, 3.7, 26.4, 0.65, 1.15], ["right", -25, 3.7, 28.4, 0.65, 1.15],
    ["back", 48, 3.7, 26.4, 0.65, 1.15], ["left", 46, 3.7, 28.4, 0.65, 1.15],
    ["back", -3.7, 4.5, 26.8, 0.75, 1.6], ["back", 3.7, 4.5, 26.8, 0.75, 1.6],
    ["front", -3.7, 4.5, 30.4, 0.75, 1.6], ["front", 3.7, 4.5, 30.4, 0.75, 1.6],
    ["right", 46.4, 3.4, -10.8, 0.9, 2], ["back", 44, 3.4, -13.2, 0.9, 2],
  ] as const) casement(b, side, x, y, z, w, h, 1, sunburst);
  gallery(b);
  for (const x of [-3.7, 3.7]) {
    banner(b, "back", x, 3.85, 26.8);
    banner(b, "front", x, 3.85, 30.4);
  }

  // The way into the hall. Plain boards and pale stone, so it never passes for a gate.
  // The lantern hangs high enough to show over the crates.
  const hall: Arch = [1.8, 2.75, 1.85];
  b.at("front", -19.6, 0, -13);
  boards(b, hall, 8, rand);
  archway(b, hall, 4.6, 0.46, 13);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) courseBlock(b, s * 2.03, 0.345 + i * 0.69, i % 2 ? 0.46 : 0.62, 0.67, 0.1, sand, bed, chalk);
  lantern(b, -19.6, 6.05, -13, 1);
  b.at("front", 8.5, 8, -20);
  boards(b, [1.5, 2.2, 0], 7, rand);
  for (const s of [-1, 1]) b.rect(s * 1.62, 1.15, 0.24, 2.3, 0.06, bed, chalk);
  b.rect(0, 2.27, 3.5, 0.22, 0.07, sand, chalk);

  passage(b, 0, [2, 3, 1.4], 27.2, 30);
  passage(b, 21.1, [1.5, 2.75, 1.25], -11.4, -8.4);
  lantern(b, 21.1, 5.6, -11.4, -1);
  trail(b);
  b.starChart(38.18, at(87).max[1], -28.96);
  // Stepped stone under the hall's back turrets, where they overhang the island.
  for (const s of [-1, 1]) for (const [y, x, z] of [[-0.3, 15.7, -39.3], [-0.9, 15.1, -38.9], [-1.5, 14.5, -38.4]]) {
    const w = x - 12, d = -35.5 - z;
    b.at(s > 0 ? "right" : "left", s * x, y, z + d / 2).rect(0, 0, d, 0.6, 0, bed, sand);
    b.at("back", s * (x - w / 2), y, z).rect(0, 0, w, 0.6, 0, bed, sand);
    b.at("bottom", s * (x - w / 2), y - 0.3, z + d / 2).rect(0, 0, w, d, 0, umber);
  }
  for (const x of [-1.84, 1.84]) for (const z of [30.65, 33.4, 36.2]) {
    block(b, x, 0, z, 0.1, 0.8, 0.1, bark, oak);
    block(b, x, 0.8, z, 0.13, 0.07, 0.13, copper, gold);
  }
  for (const [side, x, y, z, length] of [
    ["front", -15.9, 5.7, -13, 3], ["front", -23.4, 5.8, -10.4, 3.6], ["right", -25, 5.8, -3.8, 3.4], ["right", -25, 2.7, 12, 1.8],
    ["right", -25, 2.7, 24.4, 1.7], ["back", -16, 2.7, 27.4, 1.7], ["back", 4.9, 6.5, 26.8, 2.6], ["back", 15.6, 2.7, 27.4, 1.7],
    ["back", 36.5, 2.7, 27.4, 1.8], ["left", 46.4, 2.7, 8.5, 1.8], ["front", -12.9, 10.2, -20, 1.8], ["front", 12.6, 10.2, -20, 1.8],
  ] as const) ivy(b, side, x, y, z, length, rand, lean);

  // Back faces are seen up close from the recovery walk. Keep their
  // runners off the vault, window openings and level tops.
  const outer = seedStream(643);
  for (const [face, x, y, z, length] of [
    ["right", 49.4, 2.91, 24.6, 1.86], ["right", 49.4, 2.82, 16.1, 1.68],
    ["right", 49.4, 2.89, 2.35, 2.13], ["right", 49.4, 2.88, -5.3, 1.48],
    ["back", 23.81, 5.74, -11.4, 2.82], ["back", 37.7, 5.8, -11.4, 2.48],
    ["back", 45.52, 7.62, -13.2, 2.51], ["right", 14, 10.29, -26.54, 3.06],
    ["right", 14, 10.34, -31.3, 2.6], ["right", 16, 10.61, -37.63, 1.71],
  ] as const) ivy(b, face, x, y, z, length, outer, lean);

  const geometry = b.geometry(), flex = new Float32Array(b.vertexCount);
  for (const [vertex, amount] of lean) flex[vertex] = amount;
  geometry.setAttribute("ivyFlex", new T.BufferAttribute(flex, 1));
  // Six roofs, then the teeth, then the same six roofs' tiles.
  const part = new Uint8Array(b.vertexCount);
  ends.forEach((end, i) => part.fill(i < roofs.length ? i + 1 : i - roofs.length, i ? ends[i - 1] : 0, end));
  geometry.setAttribute("coverPart", new T.BufferAttribute(part, 1));
  const boxes = roofs.map(([piece, roof]) => {
    const { x, z, rx: w, rz: d } = crown(at(piece), roof);
    return new T.Box3(new T.Vector3(x - w, roof.eave, z - d), new T.Vector3(x + w, roof.tip, z + d));
  });
  return { geometry, standing, boxes };
}

// Drawn once, so coming home doesn't wait for it again.
const drawings = new WeakMap<Level, ReturnType<typeof draw>>();

export function castleArt(level: Level, ramp: T.Texture, map: T.Texture | null = null) {
  let drawing = drawings.get(level);
  if (!drawing) drawings.set(level, drawing = draw(level));
  const { geometry, standing, boxes } = drawing;
  const mesh = new T.Mesh(geometry, new T.MeshToonMaterial({ map, gradientMap: ramp, vertexColors: true, side: T.DoubleSide }));
  mesh.name = "skykeep-castle";
  mesh.castShadow = mesh.receiveShadow = true;
  const shown = { value: boxes.map(() => 1) };
  mesh.userData.coverParts = { boxes, shown } satisfies CoverParts;
  // Keep one shadow draw. Clip every vertex of a hidden roof's proxy together,
  // leaving bit zero (the battlements) clear. The index buffer stays untouched.
  const depth = new T.MeshDepthMaterial(), hiddenRoofs = { value: 0 };
  depth.customProgramCacheKey = () => "skykeep-roof-shadow";
  depth.onBeforeCompile = shader => {
    shader.uniforms.hiddenRoofs = hiddenRoofs;
    shader.vertexShader = "attribute float coverPart; uniform int hiddenRoofs;\n" +
      shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
        if ((hiddenRoofs & (1 << int(coverPart))) != 0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
  };
  mesh.customDepthMaterial = depth;
  mesh.material.addEventListener("dispose", () => depth.dispose());
  mesh.onBeforeShadow = () => {
    let mask = 0;
    for (let i = 0; i < shown.value.length; i++) if (shown.value[i] === 0) mask |= 1 << (i + 1);
    hiddenRoofs.value = mask;
    geometry.setDrawRange(0, standing);
  };
  mesh.onAfterShadow = () => geometry.setDrawRange(0, Infinity);
  return mesh;
}
