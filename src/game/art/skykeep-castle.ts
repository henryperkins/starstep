import * as T from "three";
import { castleSupport, type CastlePiece } from "@/game/content/castle";
import type { Level, Solid } from "@/game/levels";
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
const teal: Glaze = [0x1f6176, 0x33899a, 0x5fb9b8], red: Glaze = [0xa53f2d, 0xd4573a, 0xf59a55];
const gold = 0xf6b54a, cream = 0xffefc4, copper = 0xc08051, umber = 0x6b4230;
const slate = 0x3d546d, dusk = 0x6f8fa6, chalk = 0xfff0d2, sand = 0xdcbf93, bed = 0x9b7152;
const oak = 0x9d5939, bark = 0x5c3327, iron = 0x34474f, navy = 0x1d4650, silk = 0x2a7f80;
const { cos, sin, PI, max, min, round, sqrt } = Math;

type Roof = {
  glaze: Glaze;
  /** Heights: where the skirt ends, the gilded lips above it, the tip and the top of the flagpole. */
  eave: number; lips: readonly number[]; tip: number; pole: number;
  /** How far the skirt hangs clear of the wall. */
  reach: readonly [x: number, z: number];
};
// The ending hangs its inner stars against the great tower. The skirt comes down
// behind them and the first lip sits above, so they shine on plain teal.
const roofs: readonly (readonly [CastlePiece, Roof])[] = [
  [56, { glaze: teal, eave: 15.15, lips: [18.3, 19.6, 20.6], tip: 21.4, pole: 22.15, reach: [0.8, 0.5] }],
  [57, { glaze: red, eave: 13.6, lips: [15.1, 16.5, 17.7], tip: 18.7, pole: 20, reach: [0.5, 0.5] }],
  [58, { glaze: teal, eave: 13.6, lips: [15.1, 16.5, 17.7], tip: 18.7, pole: 20, reach: [0.5, 0.5] }],
  [40, { glaze: red, eave: 10.55, lips: [12.2, 13.7, 15], tip: 16, pole: 17.4, reach: [0.55, 0.55] }],
  [35, { glaze: red, eave: 5.45, lips: [6.8, 8, 9], tip: 9.8, pole: 11, reach: [0.45, 0.45] }],
  [36, { glaze: red, eave: 5.45, lips: [6.8, 8, 9], tip: 9.8, pole: 11, reach: [0.45, 0.45] }],
];

/** A hipped roof's middle, and how far it stands out from there at any height. */
function hips({ min: a, max: z }: Solid, { eave, tip, reach }: Roof) {
  const top = z[1] + 0.04, half = [0, 2].map(i => (z[i] - a[i]) / 2 + 0.04);
  return {
    x: (a[0] + z[0]) / 2, z: (a[2] + z[2]) / 2, half, top,
    // Straight from the tower's corners to the tip, so its flat top never shows through.
    out: (y: number, axis: number) => y < top
      ? half[axis] + reach[axis] * (top - y) / (top - eave) : half[axis] * (tip - y) / (tip - top),
  };
}

/** The roof's plain shape, hidden just under the tiles. It throws their shadow for a tenth of the triangles. */
function underlay(b: Inlay, tower: Solid, roof: Roof) {
  const { x, z, top, out } = hips(tower, roof);
  sides.forEach((side, s) => {
    const p = (y: number, k: number): Point => [k * (out(y, s % 2) - 0.02), y, out(y, 1 - s % 2) - 0.02];
    b.at(side, x, -0.05, z);
    b.quad(p(roof.eave, -1), p(roof.eave, 1), p(top, 1), p(top, -1), umber);
    b.tri(p(top, -1), p(top, 1), [0, roof.tip, 0], umber);
  });
}

function spire(b: Inlay, tower: Solid, roof: Roof, rand: () => number, lean: Lean) {
  const { x, z, half, out } = hips(tower, roof), { glaze: [shade, tile, light], eave, lips, tip, pole } = roof;
  const steps = [eave, ...lips, tip], rows = [eave];
  for (let i = 1; i < steps.length; i++) {
    const n = max(1, round((steps[i] - steps[i - 1]) / 0.56));
    for (let j = 1; j <= n; j++) rows.push(steps[i - 1] + (steps[i] - steps[i - 1]) * j / n);
  }
  sides.forEach((side, s) => {
    const wide = (y: number) => out(y, s % 2), deep = (y: number) => out(y, 1 - s % 2);
    b.at(side, x, 0, z);
    for (let i = 1; i < rows.length; i++) {
      const low = rows[i - 1], high = rows[i], w = wide(low) + 0.07, d = deep(low) + 0.07;
      const n = max(1, round(w * 2 / 0.78));
      for (let j = 0; j < n; j++) {
        const l = 2 * j / n - 1, r = 2 * (j + 1) / n - 1, k = rand();
        b.quad([l * w, low - 0.05, d], [r * w, low - 0.05, d], [r * wide(high), high, deep(high)], [l * wide(high), high, deep(high)],
          k < 0.3 ? tile : light, k > 0.8 ? tile : shade);
      }
    }
    const rim = (tip - eave) * 0.035;
    for (const y of [eave, ...lips]) {
      const w = wide(y) + 0.13, d = deep(y) + 0.13;
      b.quad([-w, y - 0.1, d], [w, y - 0.1, d], [w, y - 0.1 + rim, d], [-w, y - 0.1 + rim, d], copper, gold);
      b.quad([-w, y - 0.1 + rim, d], [w, y - 0.1 + rim, d], [w - 0.14, y + rim, d - 0.14], [0.14 - w, y + rim, d - 0.14], cream);
    }
    // The soffit, seen from the court below.
    const w = wide(eave) + 0.12, d = deep(eave) + 0.12, h = half[s % 2], deepest = half[1 - s % 2];
    b.quad([-w, eave - 0.09, d], [w, eave - 0.09, d], [h, eave - 0.09, deepest], [-h, eave - 0.09, deepest], bark, umber);
  });
  b.at("front", x, 0, z);
  const spike = (y: number, r: number, h: number, low: number) => {
    const p = (k: number): Point => [r * cos(k * PI / 2), y, r * sin(k * PI / 2)];
    for (let i = 0; i < 4; i++) for (const [rise, ink] of [[-0.6, low], [1, cream]]) b.tri(p(i), p(i + 1), [0, y + h * rise, 0], low, low, ink);
  };
  const post = (k: number, y: number): Point => [0.06 * cos(k * PI / 2), y, 0.06 * sin(k * PI / 2)];
  for (let i = 0; i < 4; i++) b.quad(post(i, tip - 0.3), post(i + 1, tip - 0.3), post(i + 1, pole), post(i, pole), umber, oak);
  spike(tip + 0.02, 0.2, 0.32, copper);
  spike(pole - 0.05, 0.1, 0.18, gold);
  // A swallowtail in the title's colours, trailing the way the grass leans.
  const cloth = (u: number, v: number): Point => {
    const l = 1.95 * u * (v === 1 ? 0.8 : 1);
    return [0.05 + l * 0.89, pole - 0.13 - 0.42 * v - 0.13 * l, l * 0.45];
  };
  for (let i = 0; i < 6; i++) for (let v = 0; v < 2; v++) {
    const l = i / 6, r = (i + 1) / 6, first = b.vertexCount;
    b.quad(cloth(l, v + 1), cloth(r, v + 1), cloth(r, v), cloth(l, v),
      i === 1 ? cream : v ? 0xb53830 : 0xe2603f, i === 1 ? chalk : v ? 0xd84f37 : 0xfa8051);
    [l, r, r, l].forEach((u, k) => lean.push([first + k, 3.4 * u ** 1.4]));
  }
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
const battlements: readonly Edge[] = [
  [6.4, [-25, -10.2], [-25, 2.4], -1], [6.4, [-28, -10.4], [-28, 5], 1], [6.4, [-24.8, -10.4], [-21.8, -10.4], -1],
  [6.4, [-17.6, -13], [-13.2, -13], -1], [3.2, [-28, 5], [-28, 26.4], 1],
  [3.2, [-25, 30.4], [-5.4, 30.4], -1], [3.2, [5.4, 30.4], [46, 30.4], -1],
  [7.4, [-5.4, 26.8], [-2, 26.8], 1], [7.4, [-2, 27.2], [2, 27.2], 1], [7.4, [2, 26.8], [5.4, 26.8], 1],
  [7.4, [-5.4, 30.4], [-2, 30.4], -1], [7.4, [-2, 30], [2, 30], -1], [7.4, [2, 30.4], [5.4, 30.4], -1],
  [11, [-14, -20], [14, -20], -1], [11, [14, -36], [14, -20], -1], [11, [-14, -36], [-14, -20], 1],
  [11.9, [41.2, -8], [46.8, -8], -1], [11.9, [41.2, -13.6], [46.8, -13.6], 1],
  [11.9, [41.2, -13.6], [41.2, -8], 1], [11.9, [46.8, -13.6], [46.8, -8], -1],
];
function teeth(b: Inlay, [y, [x0, z0], [x1, z1], back]: Edge) {
  const n = max(1, round(Math.hypot(x1 - x0, z1 - z0) / 4.4)), flat = z0 === z1, inset = back * 0.2;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    block(b, flat ? x : x + inset, y, flat ? z + inset : z, flat ? 0.75 : 0.18, 0.36, flat ? 0.18 : 0.75, sand, chalk);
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
function quoins(face: Inlay, edge: number, into: number, from: number, to: number, odd: boolean, dressed: boolean) {
  const n = max(1, round((to - from) / 0.74)), h = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const w = i % 2 === Number(odd) ? 0.44 : 0.78, x = edge + into * w / 2, y = from + (i + 0.5) * h;
    if (dressed) { courseBlock(face, x, y, w, h - 0.02, 0.07, i % 3 ? sand : 0xd2ae80, bed, chalk); continue; }
    face.rect(x, y - 0.02, w + 0.03, h, 0.018, bed);
    face.rect(x, y + 0.01, w, h - 0.06, 0.035, i % 3 ? sand : 0xd2ae80, chalk);
  }
}

/** A flat buttress on a court wall, from the ground to its coping. */
function pier(b: Inlay, side: Side, x: number, z: number, h: number) {
  b.at(side, x, 0, z);
  for (const s of [-1, 1]) b.quad([s * 0.33, 0, 0], [s * 0.33, 0, 0.1], [s * 0.33, h - 0.45, 0.1], [s * 0.33, h - 0.45, 0], bed, sand);
  b.rect(0, h / 2 - 0.2, 0.66, h - 0.4, 0.1, sand, chalk);
  for (let y = 1.3; y < h - 0.9; y += 0.8) b.rect(0, y, 0.66, 0.05, 0.106, bed);
  courseBlock(b, 0, 0.3, 0.92, 0.6, 0.15, sand, bed, chalk);
  courseBlock(b, 0, h - 0.56, 0.86, 0.3, 0.15, sand, bed, chalk);
}

/** An arched window standing on its sill. */
function casement(b: Inlay, side: Side, x: number, y: number, z: number, w: number, h: number) {
  const r = w / 2, spring = h - r;
  b.at(side, x, y, z);
  b.rect(0, spring / 2, w, spring, 0.02, slate, dusk);
  b.rim(0, spring, 0, r, 0.02, dusk, 6, 0, PI);
  b.rect(0, h / 2, 0.06, h, 0.026, umber, copper);
  b.rect(0, spring, w, 0.06, 0.026, copper);
  b.rim(0, spring, r - 0.02, r + 0.13, 0.05, sand, 6, 0, PI, 0.05, chalk);
  for (const s of [-1, 1]) b.rect(s * (r + 0.055), spring / 2, 0.15, spring, 0.05, sand, chalk);
  b.quad([-r - 0.24, -0.16, 0.05], [r + 0.24, -0.16, 0.05], [r + 0.24, 0, 0.16], [-r - 0.24, 0, 0.16], bed, chalk);
}

type Arch = readonly [half: number, spring: number, rise: number];
/** A point on an arch, `grown` outward from its opening. */
const curve = ([half, spring, rise]: Arch, t: number, z = 0, grown = 0): Point =>
  [-(half + grown) * cos(t * PI), spring + (rise + grown) * sin(t * PI), z];

/** Stone between an arch and the flat head of the opening it stands in, with a ring of wedges round it. */
function archway(face: Inlay, arch: Arch, head: number, ring: number, stones: number) {
  for (let i = 0; i < stones; i++) {
    const l = i / stones, r = (i + 1) / stones, a = curve(arch, l, 0.012), c = curve(arch, r, 0.012);
    const key = i === (stones - 1) / 2, k = key ? ring * 1.3 : ring, z = key ? 0.14 : 0.08;
    face.quad(a, c, [c[0], head, 0.012], [a[0], head, 0.012], bed, sand);
    face.quad(curve(arch, l, z), curve(arch, r, z), curve(arch, r, z, k), curve(arch, l, z, k), i % 2 ? 0xcda679 : sand, i % 2 && !key ? 0xecd0a3 : chalk);
    face.quad(curve(arch, l, 0), curve(arch, r, 0), curve(arch, r, z), curve(arch, l, z), umber, bed);
    face.quad(curve(arch, l, 0, k), curve(arch, r, 0, k), curve(arch, r, z, k), curve(arch, l, z, k), chalk);
  }
}

/** An arch through a wall: a ring on both faces, and the vault between them. */
function passage(b: Inlay, x: number, arch: Arch, near: number, far: number) {
  const head = arch[1] + arch[2];
  archway(b.at("front", x, 0, far), arch, head, 0.4, 11);
  archway(b.at("back", x, 0, near), arch, head, 0.4, 11);
  b.at("front", x, 0, 0);
  for (let i = 0; i < 11; i++) b.quad(curve(arch, i / 11, near), curve(arch, (i + 1) / 11, near), curve(arch, (i + 1) / 11, far), curve(arch, i / 11, far), bed, sand);
}

/** Boards with two iron straps, filling an arch or, where it has no rise, a plain frame. */
function boards(face: Inlay, [half, spring, rise]: Arch, n: number, rand: () => number) {
  // A little outside the arch, so the ring covers their ends.
  const head = (u: number) => spring + rise * 1.02 * sqrt(max(0, 1 - 0.87 * u * u));
  for (let i = 0; i < n; i++) {
    const l = 2 * i / n - 1, r = 2 * (i + 1) / n - 1, k = rand();
    face.quad([l * half, 0, 0.012], [r * half, 0, 0.012], [r * half, head(r), 0.012], [l * half, head(l), 0.012], bark);
    face.quad([l * half + 0.02, 0, 0.02], [r * half - 0.02, 0, 0.02], [r * half - 0.02, head(r), 0.02], [l * half + 0.02, head(l), 0.02],
      k > 0.5 ? 0x7b4329 : 0x8a4c2e, k > 0.35 ? 0xb8713f : 0xa8643a);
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
function ivy(b: Inlay, side: Side, x: number, y: number, z: number, length: number, rand: () => number, lean: Lean) {
  const greens = [0xb9cf3e, 0x9ab738, 0x789d32, 0x578637, 0x648b2c];
  b.at(side, x, y, z);
  for (let i = -2; i <= 2; i++) {
    const run = length * (1 - Math.abs(i) * 0.24) * (0.8 + rand() * 0.35), n = Math.ceil(run / 0.33), drift = rand() * 0.5 - 0.25;
    for (let j = 0; j < n; j++) {
      const t = j / n, size = 0.56 * (1.1 - 0.5 * t) * (0.85 + rand() * 0.3), a = (j % 2 ? 1 : -1) * (0.35 + rand() * 0.8);
      const u = i * 0.42 + drift * t + sin(8 * t) * 0.14, d = 0.08 + rand() * 0.06, ink = greens[min(4, Math.floor(rand() * 5))];
      const p = (s: number, l: number, h: number): Point =>
        [u + size * (cos(a) * s + sin(a) * l), -t * run + size * (sin(a) * s - cos(a) * l), d + size * h];
      const outline = [[p(0, 0, 0), 0], [p(-0.4, 0.34, 0.05), 0.3], [p(0, 1, 0.05), 1], [p(0.4, 0.34, 0.05), 0.3]] as const;
      for (let k = 0; k < 4; k++) {
        const [from, sway] = outline[k], [to, next] = outline[(k + 1) % 4], first = b.vertexCount;
        b.tri(from, to, p(0, 0.42, 0.2), k ? ink : 0x35582f, k < 3 ? ink : 0x35582f, k > 1 ? 0xc5d65a : ink);
        lean.push([first, sway], [first + 1, next], [first + 2, 0.27]);
      }
    }
  }
}

/** Flagstones from the far end of the return walk to the arch and the lawn. Every fourth points the way. */
function trail(b: Inlay, rand: () => number) {
  const way = new T.CatmullRomCurve3([[56, 27.5], [56, 10], [56, -10], [52, -20], [42, -22.6], [30, -22.4], [23, -19.6], [21.1, -14], [21.1, -7]]
    .map(([x, z]) => new T.Vector3(x, 0, z)));
  const n = round(way.getLength() / 1.5);
  for (let i = 0; i <= n; i++) {
    const { x, z } = way.getPointAt(i / n), { x: ahead, z: down } = way.getTangentAt(i / n), arrow = i % 4 === 2;
    const side = arrow ? 0 : (i % 2 ? 0.2 : -0.2), turn = arrow ? 0 : (rand() - 0.5) * 0.25;
    b.at("top", x, 0, z);
    const p = (along: number, across: number, y: number): Point => {
      const u = along + across * turn, v = across - along * turn + side;
      return [ahead * u - down * v, -down * u - ahead * v, y];
    };
    const l = 0.42 + rand() * 0.12, w = 0.6 + rand() * 0.18, c = Array.from({ length: 8 }, () => 0.52 + rand() * 0.4);
    const [ink, light] = [[0xc79d7c, 0xdcb898], [0xbb8f70, 0xd3ab8b], [0xcfa988, 0xe6c7a6]][min(2, Math.floor(rand() * 3))];
    for (const [grow, h, low, body, high] of [[0.045, 0.012, 0x6f5748, 0x7d6353, 0x8a705e], [0, 0.026, ink, light, light]]) {
      const a = l + grow, d = w + grow;
      const at = ([[-1, -c[0]], [-c[1], -1], [c[2], -1], [1, -c[3]], [1, c[4]], [c[5], 1], [-c[6], 1], [-1, c[7]]]).map(([u, v]) => p(a * u, d * v, h));
      b.quad(at[1], at[2], at[3], at[0], low, body);
      b.quad(at[0], at[3], at[4], at[7], body);
      b.quad(at[7], at[4], at[5], at[6], body, high);
    }
    if (!arrow) continue;
    for (const s of [-1, 1]) for (const [k, ink, h] of [[0.1, gold, 0.03], [0.06, navy, 0.036]])
      b.quad(p(0.3 + k, 0, h), p(-0.22 + k * 0.5, s * (0.42 + k * 0.5), h), p(-0.22 - k, s * (0.42 + k * 0.5), h), p(0.12 - k, 0, h), ink);
  }
}

function draw(level: Level) {
  const b = new Inlay(), rand = seedStream(1604), lean: Lean = [], ends: number[] = [];
  const at = (piece: CastlePiece) => level.solids[castleSupport(piece)];
  for (const [piece, roof] of roofs) { underlay(b, at(piece), roof); ends.push(b.vertexCount); }
  for (const edge of battlements) teeth(b, edge);
  const standing = b.indexCount;
  ends.push(b.vertexCount);
  for (const [piece, roof] of roofs) { spire(b, at(piece), roof, rand, lean); ends.push(b.vertexCount); }

  for (const piece of [25, 26, 27, 29, 30, 31, 32, 33, 34, 44, 45, 79, 92, 93, 94]) edges(b, at(piece), coping);
  for (const piece of [37, 38, 41, 42, 43, 55, 82]) edges(b, at(piece), (face, w) => band(face, w, -0.42));
  edges(b, at(39), (face, w, _h, side) => { if (side % 2 === 0) band(face, w, -0.42); });
  for (const [piece, from, to, ...faces] of [
    [56, 11, 15, 0, 1, 3], [57, 11, 13.5, 0, 1, 3], [58, 11, 13.5, 0, 1, 3], [40, 6.4, 10.4, 0, 1, 2],
    [35, 3.2, 5.3, 1, 2], [36, 3.2, 5.3, 2, 3], [55, 8, 10.4, 0], [37, 0, 6.8, 0, 2], [38, 0, 6.8, 0, 2], [79, 0, 7.4, 1, 2],
  ]) edges(b, at(piece), (face, w, _h, side) => {
    if (!faces.includes(side)) return;
    for (const s of [-1, 1]) quoins(face, s * w / 2, -s, from - at(piece).max[1], to - at(piece).max[1], (side % 2 === 0) === s > 0, piece === 37 || piece === 38);
  });
  for (const [side, x, z, h] of [
    ["right", -25, -6.6, 6.4], ["right", -25, -0.8, 6.4], ["right", -25, 9, 3.2], ["right", -25, 15, 3.2], ["right", -25, 21, 3.2],
    ["back", -19.5, 27.4, 3.2], ["back", -12.5, 27.4, 3.2], ["back", 12, 27.4, 3.2], ["back", 19, 27.4, 3.2],
    ["back", 26, 27.4, 3.2], ["back", 33, 27.4, 3.2], ["back", 40, 27.4, 3.2],
    ["left", 46.4, -2, 3.2], ["left", 46.4, 5, 3.2], ["left", 46.4, 12, 3.2], ["left", 46.4, 19, 3.2],
  ] as const) pier(b, side, x, z, h);

  for (const [side, x, y, z, w, h] of [
    ["front", -2.7, 13.4, -33, 0.95, 1.45], ["front", 0, 13.4, -33, 0.95, 1.45], ["front", 2.7, 13.4, -33, 0.95, 1.45],
    ["right", 4.5, 13.1, -36, 0.95, 1.7], ["left", -4.5, 13.1, -36, 0.95, 1.7],
    ["front", -11, 8.95, -20, 0.8, 1.2], ["front", -7.3, 8.95, -20, 0.8, 1.2], ["front", -3.6, 8.95, -20, 0.8, 1.2],
    ["front", 0.1, 8.95, -20, 0.8, 1.2], ["front", 3.8, 8.95, -20, 0.8, 1.2], ["left", -14, 7.5, -23.2, 1.2, 2],
    ["right", 14, 4, -23.6, 1.4, 3.8], ["right", 14, 4, -29, 1.4, 3.8], ["right", 14, 4, -34.2, 1.4, 3.8],
    ["front", -14, 11.8, -35.5, 0.7, 1.3], ["left", -16, 11.8, -37.5, 0.7, 1.3],
    ["front", 14, 11.8, -35.5, 0.7, 1.3], ["right", 16, 11.8, -37.5, 0.7, 1.3], ["right", 16, 5, -37.5, 0.8, 1.8],
    ["front", -27.4, 7.7, -12.8, 0.95, 1.9], ["right", -24.8, 7.7, -15.4, 0.95, 1.9], ["back", -27.4, 7.7, -18, 0.95, 1.9],
    ["back", -27, 3.7, 26.4, 0.65, 1.15], ["right", -25, 3.7, 28.4, 0.65, 1.15],
    ["back", 48, 3.7, 26.4, 0.65, 1.15], ["left", 46, 3.7, 28.4, 0.65, 1.15],
    ["back", -3.7, 4.5, 26.8, 0.75, 1.6], ["back", 3.7, 4.5, 26.8, 0.75, 1.6],
    ["front", -3.7, 4.5, 30.4, 0.75, 1.6], ["front", 3.7, 4.5, 30.4, 0.75, 1.6],
    ["right", 46.4, 3.4, -10.8, 0.9, 2], ["back", 44, 3.4, -13.2, 0.9, 2],
  ] as const) casement(b, side, x, y, z, w, h);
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
  trail(b, rand);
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

  const geometry = b.geometry(), flex = new Float32Array(b.vertexCount);
  for (const [vertex, amount] of lean) flex[vertex] = amount;
  geometry.setAttribute("ivyFlex", new T.BufferAttribute(flex, 1));
  // Six roofs, then the teeth, then the same six roofs' tiles.
  const part = new Uint8Array(b.vertexCount);
  ends.forEach((end, i) => part.fill(i < roofs.length ? i + 1 : i - roofs.length, i ? ends[i - 1] : 0, end));
  geometry.setAttribute("coverPart", new T.BufferAttribute(part, 1));
  const boxes = roofs.map(([piece, roof]) => {
    const { x, z, out } = hips(at(piece), roof), w = out(roof.eave, 0), d = out(roof.eave, 1);
    return new T.Box3(new T.Vector3(x - w, roof.eave, z - d), new T.Vector3(x + w, roof.tip, z + d));
  });
  return { geometry, standing, boxes };
}

// Drawn once, so coming home doesn't wait for it again.
const drawings = new WeakMap<Level, ReturnType<typeof draw>>();

export function castleArt(level: Level, ramp: T.Texture) {
  let drawing = drawings.get(level);
  if (!drawing) drawings.set(level, drawing = draw(level));
  const { geometry, standing, boxes } = drawing;
  const mesh = new T.Mesh(geometry, new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, side: T.DoubleSide }));
  mesh.name = "skykeep-castle";
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.coverParts = { boxes, shown: { value: boxes.map(() => 1) } } satisfies CoverParts;
  // Only the roofs and teeth throw a shadow. The rest lies flat on its wall.
  mesh.onBeforeShadow = () => geometry.setDrawRange(0, standing);
  mesh.onAfterShadow = () => geometry.setDrawRange(0, Infinity);
  return mesh;
}
