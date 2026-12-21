import type { Inlay, Point } from "@/game/art/inlay";
import { turn } from "@/game/art/inlay";
import type { Ink } from "@/game/art/skyline";
import { panoramaBrush } from "@/game/art/hilltown";
import { seedStream } from "@/game/presentation";

const { sin, cos, max } = Math;

const mix = (p: Point, q: Point, t: number): Point =>
  [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])];

// Split the inward-facing stone along its grain. All four outer lines stay
// on the original face. The broken joint dips into the rock near the middle
// and tapers out at each end, so it cannot suggest a landing or a hot seam.
function joint(b: Inlay, l: Point, r: Point, u: Point, v: Point, low: number, high: number,
  seed: number, side: number, lit: boolean) {
  const edge = (i: number) => .452 + .15 * sin(seed * 2) + .088 * cos(seed + i % 5);
  const a = mix(l, u, edge(side)), c = mix(r, v, edge(side + 1));
  const t = .39 + .16 * sin(seed + 13 * side), w = mix(l, r, t), h = mix(u, v, t);
  const mid = edge(side) * .61 + edge(side + 1) * .39 + .082 * cos(seed * 3 + side);
  const base = mix(w, h, mid - .055), ridge = mix(w, h, mid);
  const lip = mix(w, h, mid + .039), chip = mix(u, v, .87);
  const shadow = lit ? 0x753b48 : 0x4d3346;
  const ash = lit ? 0xbe705a : 0x90515a;
  const clay = lit ? 0x9f504f : 0x694054;
  b.tri(l, r, base, low, shadow, clay);
  b.tri(l, base, a, low, clay, high);
  b.tri(r, c, base, shadow, clay, high);
  b.tri(a, base, ridge, clay, shadow, shadow);
  b.tri(ridge, base, c, shadow, shadow, low);
  b.tri(a, ridge, lip, high, ash, high);
  b.tri(ridge, c, lip, ash, clay, high);
  b.tri(a, lip, u, clay, high, high);
  b.tri(u, lip, chip, high, clay, ash);
  b.tri(lip, c, chip, clay, low, high);
  b.tri(c, v, chip, shadow, clay, high);
}

// Broken basalt jointed in five-sided columns. The top is an inclined
// fracture leading to a point, without the light honey edge of a tread.
function stack(b: Inlay, x: number, z: number, w: number, h: number, angle: number, hot: boolean, basinZ?: number) {
  const top: Point = [x + w * 0.283 * cos(angle), h, z + w * 0.37 * sin(angle)];
  const at = (i: number, j: number): Point => {
    const t = i % 5, a = angle + turn * t / 5;
    const d = w * [1.23, 0.781, 0.652][j] * (1 + 0.098 * cos(11 * t + x));
    const y = j === 2 ? h * (0.742 + 0.146 * sin(t * 2 + angle)) :
      j === 1 ? h * (0.214 + 0.126 * sin(6 * t + angle)) : -0.317;
    return [x + d * cos(a) + j * 0.127 * w * cos(angle), y, z + d * sin(a)];
  };
  for (let i = 0; i < 5; i++) {
    const a = at(i, 0), c = at(i + 1, 0), l = at(i, 1), r = at(i + 1, 1);
    const u = at(i, 2), v = at(i + 1, 2);
    const shade = sin(i * turn / 5 + angle + 0.6);
    const low = shade < 0 ? 0x623548 : 0x854348;
    const high = shade < 0 ? 0x70455a : 0xa65b58;
    b.quad(a, c, r, l, hot ? 0xe35936 : 0xaa4740, low);
    const facing = angle + (i + .5) * turn / 5;
    if (basinZ !== undefined && x * cos(facing) + (z - basinZ) * sin(facing) < -7.5 && h > 2.36) {
      joint(b, l, r, u, v, low, high, angle, i, shade > 0);
    } else {
      b.tri(l, r, u, low, 0x6f3546, high);
      b.tri(r, v, u, low, high, high);
    }
    b.tri(u, v, top, high, 0x9d5752, shade > 0 ? 0xc6775e : 0x854756);
    if (hot && i % 2) {
      const push = (p: Point): Point => [x + (p[0] - x) * 1.041, p[1], z + (p[2] - z) * 1.041];
      const p = push(mix(u, v, 0.663)), foot = push(mix(l, r, 0.26));
      b.tri(push(mix(a, c, 0.328)), push(mix(a, c, 0.445)), foot, 0xf4944d, 0xff6631, 0xb53938);
      b.tri(foot, push(mix(l, r, 0.34)), p, 0xb33736, 0xe65c34, high);
    }
  }
}

export function calderaColumns(b: Inlay, datum: number, light: boolean) {
  const rand = seedStream(85717);
  const count = light ? 39 : 59;
  for (let i = 0; i < count; i++) {
    const angle = turn * (i + 0.321 * rand()) / count;
    const x = sin(angle), z = cos(angle);
    const reach = max(Math.abs(x), Math.abs(z));
    // The court and Vault are close to the end of the lava painting.
    // Pull those banks back, especially directly behind Pip at spawn.
    const end = Math.abs(z) >= Math.abs(x);
    const r = (end ? 40.681 + rand() * 0.646 : 36.8 + rand() * 2.7) / reach;
    const height = 3.8 + 3.74 * rand() + 2.22 * sin(angle * 7);
    const hot = i % 4 === 2;
    stack(b, x * r, z * r + datum, end ? 1.94 + rand() * 0.741 : 2.326 + rand() * 2.735, height, angle * 8, hot,
      light ? undefined : datum);
    if (!end && i % 3 === 0) stack(b, x * (r - 3.835), z * (r - 3.835) + datum, 1.921, height * 0.64, 0.821, hot);
  }
}

// The high skyline remains on the old atmospheric cylinder. Each volcano
// has a dark outer slope, a fractured caldera and a fine, cooling channel.
export function vents(ink: Ink, rich: boolean) {
  const brush = panoramaBrush(ink, 77);
  const random = seedStream(41666);
  for (const a of [-0.427, 0.463, 1.31, 2.565, 3.243, 4.695, 5.02]) {
    const w = 0.222 + random() * 0.217, h = 0.124 + 0.097 * random();
    const foot = -0.105, y = foot + h;
    const mouth = 0.108 * w;
    for (const sign of [-1, 1]) {
      const lo = sign < 0 ? 0x784152 : 0x9b5053, hi = sign < 0 ? 0x9f5e5e : 0xcc7662;
      brush.quad([a + sign * w, foot], [a, foot], [a, y - 0.031],
        [a + sign * mouth, y], lo, hi, 0.044);
      for (let k = 0; k < (rich ? 12 : 6); k++) {
        const offset = w * sign * random();
        brush.tri([a + offset, foot], [a + offset + 0.019, foot],
          [a + sign * (mouth * random() + 0.221 * Math.abs(offset)), y - 0.081 * random()],
          sign < 0 ? 0x7e4253 : 0x9b5053, hi);
      }
      brush.tri([a, y - 0.024], [a + sign * mouth, y], [a, y - 0.011], 0xd97055, 0xffad68);
    }
    let x = a;
    for (let k = 0; k < 5; k++) {
      const next = x + 0.011 + 0.025 * cos(k * 5 + a), v = y - 0.023 - k * 0.021;
      brush.quad([x, v], [x + 0.003, v], [next + 0.004, v - 0.021], [next, v - 0.021],
        0xe07753, k > 2 ? 0xba5b4f : 0xfd9153);
      x = next;
    }
  }
}
