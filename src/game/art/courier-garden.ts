import { SchoolBrush } from "./courier-kit";
import { turn, type Point } from "./inlay";
import { seedStream } from "../presentation";
import { ivy } from "./skykeep-castle";

const dark = 0x365529, green = 0x88b537, light = 0xcadf45;
const { sin, cos } = Math;

function daisy(b: SchoolBrush, x: number, y: number, z: number, r: number) {
  b.at("front", x, y, z);
  for (let j = 0; j < 8; j++) {
    const p = (i: number, length: number, depth: number): Point => {
      const a = (i + j) * turn / 8;
      return [r * cos(a) * length, r * sin(a) * length, r * (depth - sin(a) * length * 0.39)];
    };
    b.quad(p(-0.5, 0.18, 0), p(-0.33, 0.81, 0.2), p(0, 1, 0.14), p(0.33, 0.81, 0.2),
      0xffe0a7, 0xfffef4);
  }
  b.stud(0, 0, r * 0.12, r * 0.33);
}

function bud(b: SchoolBrush, x: number, y: number, z: number, scale: number, s: number) {
  b.at("front", x, y, z);
  const p = (j: number, h: number, r: number): Point => {
    const a = turn * j / 8;
    return [scale * (r * sin(a) + s * h * 0.53), -scale * (h - r * cos(a) * 0.35), scale * (r * cos(a) + h * 0.27)];
  };
  for (let j = 0; j < 8; j++) {
    const c = j % 2 ? 0xa3b1ff : 0x6573df;
    b.tri(p(0, 0, 0), p(j, 0.53, 0.39), p(j + 1, 0.53, 0.39), 0x44448c, c, c);
    b.quad(p(j, 0.53, 0.39), p(j + 1, 0.53, 0.39), p(j + 1, 0.97, 0.56), p(j, 0.97, 0.56), c, 0xcfd4ff);
    b.tri(p(j, 0.97, 0.56), p(j + 1, 0.97, 0.56), p(j + 0.5, 1.17, 0.48), 0xd8ddff, 0x8ea9ff, 0xf1efff);
    b.tri(p(j, 0.97, 0.56), p(j + 1, 0.97, 0.56), p(j, 0.61, 0), 0x3947be, 0x6673e9, 0x241c6b);
  }
}

export function garden() {
  const b = new SchoolBrush(), rand = seedStream(718);
  for (const side of [-1, 1]) {
    const x = 1.041 * side;
    b.at("top", x, 0.012, -0.116);
    b.rim(0, 0, 0, 0.282, 0, 0x304217, 12, 0, turn, -0.008, 0x6a8026);
    for (let j = 0; j < 32; j++) {
      const a = j * 2.4, d = 0.19 + rand() * 0.266, h = 0.175 + rand() * 0.443;
      const u = side * (x * side + 0.03 * rand()), z = 0.48 * rand() - 0.33;
      b.at("front", u, 0, z);
      const p = (t: number, w: number, y: number): Point =>
        [d * cos(a) * t - w * sin(a), y * h, d * sin(a) * t + w * cos(a)];
      const l = p(0.55, 0.079, 0.76), r = p(0.55, -0.079, 0.76);
      const k = p(0.55, 0, 0.94), tip = p(1, 0, 0.68), foot = p(0, 0, 0);
      b.tri(foot, k, l, dark, green, dark);
      b.tri(foot, r, k, dark, green, light);
      b.tri(l, k, tip, dark, green, light);
      b.tri(k, r, tip, light, green, light);
    }
    for (const [dx, y, z, scale] of [[0.023, 1.047, -0.04, 0.15], [0.095, 0.82, 0.031, 0.168],
      [-0.043, 0.723, 0.153, 0.096], [0.14, 0.601, -0.085, 0.159], [-0.452, 0.437, 0.121, 0.116]]) {
      const s = dx < 0 ? -side : side, u = x + dx * side;
      b.at("front", u, y, z);
      const p = (t: number, w: number): Point => [s * -0.074 * (1 - t) + w, -y * (1 - t) ** 2 + 0.117 * t * (1 - t), 0];
      for (let j = 0; j < 4; j++) {
        const a = j / 4, c = a + 0.25;
        b.quad(p(a, -0.009), p(a, 0.009), p(c, 0.009), p(c, -0.009), j ? green : dark, light);
      }
      bud(b, u, y, z, scale, s);
    }
    daisy(b, x + 0.078 * side, 0.33, 0.204, 0.096);
    daisy(b, x + 0.208 * side, 0.238, 0.165, 0.08);
    daisy(b, x - 0.49 * side, 0.205, 0.209, 0.082);
  }
  return b.geometry();
}

export function wallFlowers() {
  const b = new SchoolBrush(), rand = seedStream(713);
  for (const [x, y] of [[18.98, 5.61], [23.62, 5.54], [27.3, 5.58], [31.6, 5.57], [35.74, 5.63], [40.85, 5.57]]) {
    ivy(b, "front", x, 5.82, -8.4, 1.75, rand);
    daisy(b, x - 0.23, y, -8.056, 0.134);
    daisy(b, x + 0.19, y - 0.23, -8.035, 0.103);
    bud(b, x, y - 0.44, -8.07, 0.21, -1);
    bud(b, x + 0.16, y - 0.65, -8.043, 0.178, 1);
  }
  return b.geometry();
}
