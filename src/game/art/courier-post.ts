import { cuts } from "./courier-cuts";
import { bark, brass, bronze, deep, honey, ink, SchoolBrush, shine, walnut } from "./courier-kit";
import { turn, type Point } from "./inlay";

export const POST = { x: 22.8, z: 19.44 };
const { cos, sin, PI } = Math;
const pearl = 0xfff1c4, limestone = 0xeab87b, ochre = 0xb97b4a;
const white = 0xffffff;

// The plan fixes the plane of the nine impressions. Recessed faces sit
// behind it and the tall stone shoes keep the last row above Pip's cap.
export const wells = Array.from({ length: 9 }, (_, i) => ({
  x: ((i % 3) - 1) * 0.454, y: 1.985 - Math.floor(i / 3) * 0.455,
}));

function foot(b: SchoolBrush, x: number) {
  b.block(x, 0, -0.13, 0.44, 0.095, 0.54, ochre, limestone, pearl, 0.025);
  b.block(x, 0.095, -0.13, 0.355, 0.425, 0.44, ochre, limestone, pearl);
  b.around(x, 0.095, -0.13, 0.36, 0.445, len => b.print(cuts.foot, 0, 0.212, len, 0.424, 0));
  b.block(x, 0.52, -0.13, 0.381, 0.068, 0.46, limestone, pearl, pearl, 0.028);
  b.block(x, 0.588, -0.13, 0.205, 1.94, 0.263, bark, walnut, honey);
}

function sprig(b: SchoolBrush, x: number) {
  b.around(x, 0.588, -0.13, 0.209, 0.27, (len, side) => {
    b.print(cuts.post, 0, 0.97, len, 1.94, 0, 0xe4b598, white, true);
    b.rect(-len / 2 + 0.012, 0.97, 0.009, 1.94, 0.002, walnut, honey);
    if (side === "front") {
      // A climbing sprig in brass wire. Offset it from the banded ends.
      for (let i = 0; i < 12; i++) {
        const a = i * 0.1 + 0.307, u = 0.031 * sin(i), v = 0.031 * sin(i + 1);
        b.quad([u - 0.006, a, 0.011], [u + 0.006, a, 0.011], [v + 0.006, a + 0.1, 0.011], [v - 0.006, a + 0.1, 0.011], brass, shine);
        if (i % 2) continue;
        const s = sin(i + 1) < 0 ? 1 : -1;
        b.tri([v, a + 0.1, 0.012], [s * 0.043, a + 0.12, 0.024], [s * 0.07, a + 0.2, 0.013], bronze, brass, shine);
      }
    }
  });
  for (const y of [0.675, 2.205]) {
    b.block(x, y, -0.13, 0.241, 0.108, 0.325, bronze, brass, shine, 0.012);
    b.at("front", x, y, 0.032);
    for (const s of [-1, 1]) b.stud(s * 0.054, 0.05, 0, 0.031);
  }
}

function canopy(b: SchoolBrush) {
  // Parabolic ridge with a flare at the eaves. Tile by tile the front
  // edge drops into a rounded scallop over the nameplate.
  const rise = (x: number) => 2.742 + cos(x * PI / 1.25) * 0.238;
  b.at("front", 0, 0, 0);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = -1.09 + 2.18 * i / n, c = a + 2.18 / n;
    const l = rise(a), r = rise(c);
    b.quad([a, 2.21, -0.012], [c, 2.21, -0.012], [c, r, -0.012], [a, l, -0.012], 0xfff7d9, 0xd88a5f);
    b.paper(cuts.post, true);
    b.quad([c, 2.21, -0.258], [a, 2.21, -0.258], [a, l, -0.258], [c, r, -0.258], walnut, bark);
    b.quad([a, l - 0.052, 0.109], [c, r - 0.052, 0.109], [c, r, -0.134], [a, l, -0.134], 0xa2cdc4, white);
    const [tx, ty, tw, th] = cuts.tile;
    b.paper([tx + tw * (i % 4) / 4, ty, tw / 4, th]);
    b.quad([a, l, -0.134], [c, r, -0.134], [c, r - 0.052, -0.375], [a, l - 0.052, -0.375], white, 0xabe6df);
    b.paper([tx + tw * (i % 4) / 4, ty, tw / 4, th]);
    b.quad([a, l - 0.059, -0.375], [c, r - 0.059, -0.375], [c, r - 0.059, 0.109], [a, l - 0.059, 0.109], bark);
    b.quad([a, l - 0.031, 0.114], [c, r - 0.031, 0.114], [c, r, 0.1], [a, l, 0.1], brass, shine);
    b.quad([c, r - 0.087, -0.375], [a, l - 0.087, -0.375], [a, l - 0.052, -0.375], [c, r - 0.052, -0.375], bronze, brass);
  }
  const standing = b.indexCount;
  for (let i = 0; i < n; i++) {
    const a = -1.09 + 2.18 * i / n, c = a + 2.18 / n;
    const l = rise(a), r = rise(c);
    const x = (a + c) / 2, y = (l + r) / 2;
    for (let j = 0; j < 6; j++) {
      const p = (k: number, inset: number): Point => {
        const t = k * PI / 6, u = -(0.079 - inset) * cos(t);
        return [x + u, y + u * (r - l) / (c - a) - 0.072 - (0.064 - inset) * sin(t), 0.117];
      };
      b.tri([x, y - 0.032, 0.115], p(j, 0.009), p(j + 1, 0.009), ink, 0x0aa798, 0x13715e);
      b.quad(p(j, 0), p(j + 1, 0), p(j + 1, 0.009), p(j, 0.009), bronze, shine);
    }
  }
  for (const s of [-1, 1]) {
    b.at(s > 0 ? "right" : "left", 1.09 * s, 2.36, -0.135).rect(0, 0, 0.246, 0.30, 0, bark, walnut);
    b.lathe(s * 1.076, rise(1.09) - 0.03, 0.094, 12, [[0, 0.018, bronze], [0.042, 0.074, brass],
      [0.101, 0.051, shine], [0.124, 0, brass]]);
  }
  b.lathe(0, 2.943, -0.13, 10, [[0, 0.079, bronze], [0.045, 0.098, shine], [0.055, 0.057, bronze],
    [0.106, 0.071, brass], [0.144, 0.04, shine], [0.157, 0, brass]]);
  b.at("front", 0, 0, 0);
  const [sx, sy, sw] = cuts.sign;
  for (let i = 0; i < 16; i++) {
    const x = 1.526 * (i / 16 - 0.5), w = 1.526 / 16, lift = (u: number) => 0.071 - 0.118 * u * u;
    const l = lift(x), r = lift(x + w);
    b.quad([x, 2.211 + l, 0.03], [x + w, 2.211 + r, 0.03], [x + w, 2.506 + r, 0.03], [x, 2.506 + l, 0.03], bronze, shine);
    b.quad([x, 2.23 + l, 0.043], [x + w, 2.23 + r, 0.043], [x + w, 2.495 + r, 0.043], [x, 2.495 + l, 0.043], white);
    const arc = (j: number) => Math.min(30, (j / 16 - 0.5) ** 2 * 126);
    b.paper([sx + sw * i / 16, sy + arc(i), sw / 16, 101], false, arc(i + 1) - arc(i));
  }
  b.print(cuts.wings, 0, 2.709, 0.705, 0.269, 0.044);
  b.print(cuts.vine, 0, 2.239, 0.846, 0.086, 0.033);
  for (const s of [-1, 1]) {
    b.jewel(0.867 * s, 2.382, 0.062, 0.092, 0.043, shine, brass, 0.031);
    b.jewel(0.436 * s, 2.65, 0.059, 0.035, 0.042, shine, brass, 0.019);
  }
  return standing;
}

export function gardenPost() {
  const b = new SchoolBrush(), medals = new SchoolBrush();
  for (const x of [-0.812, 0.812]) foot(b, x);
  b.block(0, 0.728, -0.134, 1.43, 1.514, 0.17, deep, ink, deep);
  const standing = canopy(b);
  for (const x of [-0.812, 0.812]) sprig(b, x);
  b.at("back", 0, 1.508, -0.222);
  b.print(cuts.plank, 0, 0, 1.43, 1.49, 0, 0xb28267, 0xf2d1ae, true);
  b.print(cuts.wings, 0, 0.012, 0.98, 0.418, 0.004);
  for (const y of [0.654, 2.191]) {
    b.block(0, y, -0.124, 1.45, 0.125, 0.274, bark, walnut, honey, 0.011);
    b.at("front", 0, y, 0.018).print(cuts.post, 0, 0.06, 1.43, 0.117, 0);
    for (const x of [-0.65, 0.65]) {
      b.block(x, y - 0.014, -0.124, 0.097, 0.152, 0.316, bronze, brass, shine, 0.012);
      b.at("front", x, y, 0.035).stud(0, 0.053, 0, 0.028);
    }
  }
  b.at("front", 0, 0, 0);
  for (const [i, { x, y }] of wells.entries()) {
    b.rim(x, y, 0.176, 0.198, -0.043, deep, 24, 0, turn, 0.017, bronze);
    b.rim(x, y, 0.198, 0.216, 0.017, shine, 24, 0, turn, -0.045, brass);
    medals.disc(x, y, 0.19, i);
  }
  return { post: b.geometry(), medals: medals.geometry(), standing };
}
