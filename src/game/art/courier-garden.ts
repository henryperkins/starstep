import { POST } from "./courier-post";
import { SchoolBrush } from "./courier-kit";
import { turn, type Point } from "./inlay";
import { seedStream } from "../presentation";
import { ivy } from "./skykeep-castle";

const dark = 0x365529, green = 0x88b537, light = 0xcadf45;
const { sin, cos } = Math;

function daisy(b: SchoolBrush, x: number, y: number, z: number, r: number, face: "front" | "left" = "front") {
  b.at(face, x, y, z);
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

function bud(b: SchoolBrush, x: number, y: number, z: number, scale: number, s: number, face: "front" | "left" = "front") {
  b.at(face, x, y, z);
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
    // A small second tuft on the inner side of each foot. Bend the
    // blades away from the dressed stone so its little arch reads.
    for (let j = 0; j < 50; j++) {
      const inner = j >= 32, a = j * 2.4;
      const spread = inner ? 0.24 : 0.37;
      const away = cos(a) * side * (inner ? -1 : 1) > 0;
      const d = spread * (0.52 + rand() * 0.61) * (away ? 1 : 0.29);
      const h = 0.17 + rand() * (inner ? 0.25 : 0.48);
      const u = side * ((inner ? 0.53 : 1.12) + 0.036 * rand()), z = 0.33 * rand() - 0.19;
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
    for (const [dx, y, z, scale] of [[0.015, 1.017, 0.023, 0.203], [0.069, 0.814, 0.081, 0.196],
      [0.013, 0.667, 0.163, 0.142], [0.151, 0.61, 0.018, 0.183], [-0.507, 0.505, 0.14, 0.172]]) {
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
    daisy(b, x - 0.57 * side, 0.232, 0.181, 0.094);
    daisy(b, x - 0.496 * side, 0.16, 0.202, 0.069);
  }
  const start = b.indexCount;
  // Low blades break the square corner where the lawn meets the earth.
  // Neither the painted ground nor the open path needs another layer.
  b.at("top", 24 - POST.x, 0.014, 23 - POST.z);
  for (let t = -31.4; t < 22.4; t += .047 + rand() * .154) {
    const len = (.039 + .098 * rand()) * (1 + .37 * cos(t * 6.5) + .35 * sin(t * 2.93));
    const z = 0.011 + 0.033 * rand(), root = 0.03 + 0.107 * rand();
    const p = (u: number, v: number, y: number): Point =>
      t < 0 ? [v, -t + u, y] : [t + u, v, y];
    for (const s of [-1, 1]) {
      b.tri(p(-.089, -root, 0), p(.083, -.029, 0), p(s * rand() * .138, len * (s < 0 ? .72 : 1), z),
        0x789839, 0x8da83d, s < 0 ? 0x9cb143 : 0xb4bb56);
    }
    if (rand() < 0.29) for (const s of [-1, 0, 1]) {
      b.tri(p(-0.032, -0.042, 0), p(0.032, 0.005, 0), p(s * 0.079, rand() * len, len * 0.77),
        dark, green, light);
    }
  }
  return { geometry: b.geometry(), start, count: b.indexCount - start };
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
  const start = b.indexCount;
  // A carved vine just below the coping, clear of the lattice top and
  // the kick faces. Leave daylight between alternating leaves.
  b.at("front", 0, 5.964, -8.32);
  for (const [from, to] of [[22.77, 27.98], [31.02, 41.49]]) {
    const n = Math.round((to - from) / 0.235), step = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const x = from + i * step, y = 0.056 * sin(i * 0.99), next = 0.056 * sin((i + 1) * 0.99);
      b.quad([x, y - 0.019, 0], [x + step, next - 0.019, 0], [x + step, next + 0.019, 0],
        [x, y + 0.019, 0], 0x816535, 0x41705a);
      const s = i % 2 ? 1 : -1;
      b.quad([x, y, 0.003], [x + 0.083, y + s * 0.075, 0.016], [x + 0.19, s * 0.15, 0.005],
        [x + 0.072, s * 0.152, 0.015], 0x285752, 0x57926c);
    }
  }
  const count = b.indexCount - start;
  // Trail down the existing ivy between the east wall's pilasters.
  ivy(b, "left", 46.4, 2.08, 8.78, 2.34, rand);
  ivy(b, "left", 46.4, 0.72, 8.96, 0.68, rand);
  for (const [z, y, side] of [[8.19, 2.61, -1], [8.64, 2.22, -1], [8.98, 1.66, 1], [8.72, 1.38, -1]]) {
    bud(b, 46.09, y, z, 0.29, side, "left");
  }
  for (const [z, y] of [[8.46, 0.56], [8.12, 0.34], [9.4, 0.54], [9.7, 0.38]]) {
    daisy(b, 46.04, y, z, 0.184, "left");
  }
  return { geometry: b.geometry(), start, count };
}
