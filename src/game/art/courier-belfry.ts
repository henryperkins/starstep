import { Float32BufferAttribute } from "three";
import { BELL } from "../courier-school";
import { cuts } from "./courier-cuts";
import { bark, brass, bronze, honey, ink, SchoolBrush, shine, walnut } from "./courier-kit";
import { turn, type Point } from "./inlay";

export const PIVOT = 1.38;
const sockets = [41.36, 46.64], poleZ = -8.18;
const glow = 0xffce55, red = 0xc43626;

export function belfry() {
  const b = new SchoolBrush();
  const y = BELL.y + PIVOT;
  b.block(44, y, BELL.z, 4.55, 0.215, 0.54, bark, walnut, honey, 0.025);
  b.at("front", 44, y, BELL.z + 0.272).print(cuts.post, 0, 0.101, 4.53, 0.201, 0);
  for (const x of [42.68, 45.12]) {
    b.block(x, y - 0.033, BELL.z, 0.205, 0.252, 0.586, bronze, brass, shine, 0.014);
    b.at("front", x, y, BELL.z + 0.294).stud(0, 0.086, 0, 0.058);
  }
  for (const x of sockets) {
    b.lathe(x, 11.904, poleZ, 8, [[0, 0.161, bronze], [0.087, 0.16, brass], [0.124, 0.065, shine],
      [2.27, 0.045, brass], [2.313, 0.106, bronze], [2.425, 0.104, brass], [2.492, 0, shine]]);
  }
  return b.geometry();
}

export function bell() {
  const b = new SchoolBrush();
  const h = -PIVOT;
  b.lathe(0, 0, 0, 10, [[h - 0.198, 0.045, bronze], [h - 0.122, 0.129, brass],
    [h - 0.021, 0.123, shine], [h + 0.046, 0.048, bronze], [-0.041, 0.049, brass]]);
  b.lathe(0, h, 0, 20, [[0.61, 0.049, bark], [0.585, 0.281, 0x4b2418], [0.23, 0.46, 0x6b3217],
    [0, 0.632, bronze], [0, BELL.radius, shine], [0.048, BELL.radius, brass], [0.087, 0.663, shine],
    [0.126, 0.63, bronze], [0.153, 0.616, glow], [0.29, 0.55, brass], [0.638, 0.482, 0xffdc65],
    [0.728, 0.474, brass], [0.761, 0.48, shine], [0.796, 0.464, bronze], [0.958, 0.382, brass],
    [1.044, 0.217, shine], [1.058, 0.183, bronze], [1.109, 0.146, brass], [1.117, 0, shine]]);
  b.at("front", 0, h + 1.196, 0).rim(0, 0, 0.093, 0.147, 0, bronze, 12, 0, turn, 0.024, shine);
  b.at("left", 0, h + 1.304, 0).rim(0, 0, 0.081, 0.124, 0, bronze, 12, 0, turn, 0.027, brass);
  // A raised letter with a crimson seal on the waist of the bell.
  b.at("front", 0, h + 0.524, 0.532);
  b.rect(0, 0, 0.37, 0.245, 0, bronze, shine);
  b.tri([-0.185, 0.119, 0.007], [0, -0.058, 0.009], [0.185, 0.119, 0.007], shine, bronze, shine);
  b.rim(0, -0.004, 0, 0.074, 0.041, red, 12, 0, turn, 0.017, 0x8a231a);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = 0.036 - i * 0.066, x = 0.393 - i * 0.043;
    b.quad([s * 0.19, y - 0.04, -0.017], [s * (x - 0.037), y + 0.072, -0.086],
      [s * x, y + 0.166, -0.132], [s * 0.19, y + 0.03, -0.016], bronze, shine);
  }
  const g = b.geometry();
  const base = g.attributes.color, out = new Float32Array(base.count * 3);
  for (let i = 0; i < base.count; i++) {
    const x = g.attributes.position.getX(i), y = g.attributes.position.getY(i);
    const bounce = 1.14 + 0.7 * Math.exp(-(((x + 0.27) / 0.077) ** 2)) + 0.27 * (y + 0.6);
    out[3 * i] = base.getX(i) * bounce;
    out[3 * i + 1] = base.getY(i) * bounce * 0.94;
    out[3 * i + 2] = base.getZ(i) * bounce * 0.9;
  }
  g.setAttribute("color", new Float32BufferAttribute(out, 3));
  return g;
}

// Rise from the sockets as one pair. The fork and the silk undulate in
// depth so the pennants keep a silhouette from either side of the wall.
export function pennants() {
  const b = new SchoolBrush();
  for (const x of sockets) {
    b.at("front", x, 0, poleZ);
    const p = (u: number, v: number): Point => [u, v + 0.102 * Math.sin(2.9 * u), 0.178 * Math.sin(3.15 * u)];
    const [l, t, w, h] = cuts.wings;
    for (let j = 0; j < 8; j++) {
      const a = j / 4, c = (j + 1) / 4;
      b.quad(p(a, 0), p(c, 0), p(c, 0.86), p(a, 0.86), 0xf8e7c9, 0xffffff);
      b.paper([l + j * w / 8, t, w / 8, h]);
      for (const v of [0, 0.86]) b.quad(p(a, v - 0.028), p(c, v - 0.028), p(c, v + 0.028), p(a, v + 0.028), brass, shine);
    }
    b.tri(p(2, 0.02), p(2.84, 0.173), p(2, 0.432), ink);
    b.tri(p(2, 0.432), p(2.84, 1.021), p(2, 0.84), ink);
    b.quad(p(2, -0.028), p(2.84, 0.145), p(2.84, 0.185), p(2, 0.035), brass, shine);
    b.quad(p(2, 0.825), p(2.84, 1.005), p(2.84, 1.041), p(2, 0.888), brass, shine);
  }
  return b.geometry();
}

export function glints() {
  const b = new SchoolBrush();
  for (const [u, v, r] of [[0.18, 1.885, 0.077], [-0.034, 1.638, 0.105], [-0.187, 1.014, 0.062]]) {
    b.at("front", u, v, 0.062);
    for (let k = 0; k < 4; k++) {
      const x = Math.cos(k * turn / 4), y = Math.sin(k * turn / 4);
      b.tri([-y * r * 0.295, x * r * 0.295, 0], [y * r * 0.295, -x * r * 0.295, 0],
        [x * r, y * r * 1.52, 0], 0xffffff, 0xffffff, shine);
    }
  }
  return b.geometry();
}
