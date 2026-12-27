import { type BufferGeometry, Float32BufferAttribute, type Mesh, Sphere, Vector3 } from "three";
import { BELL } from "../courier-school";
import { cuts } from "./courier-cuts";
import { bark, brass, bronze, honey, ink, SchoolBrush, shine, walnut } from "./courier-kit";
import { turn, type Point } from "./inlay";

export const PIVOT = 1.38;
const sockets = [41.36, 46.64], poleZ = -8.18;
const glow = 0xffce55, red = 0xc43626;

// Shallow relief on the *inside* of the two stone walls. The open sides,
// shaft, touchdown platform and flat cap all retain their original profile.
function alcove(b: SchoolBrush, side: "front" | "left") {
  const center = side === "front";
  const x = center ? BELL.x : 45.8, z = center ? -12.6 : BELL.z - .1;
  const r = center ? 1.48 : 1.414;
  const ivory = 0xffe7ac, shadow = 0x86411d;
  b.at(side, x, 9.48, z);
  // The deep colour holds the bell silhouette from down in the yard.
  b.rect(0, -.727, r * 2, 1.468, .019, 0x092d3d, 0x16636b);
  b.rim(0, 0, 0, r, .019, 0x1a7073, 26, 0, Math.PI, .019, 0x073043);
  b.rim(0, 0, r - .113, r - .077, .029, 0xbb792a, 26, 0, Math.PI, .031, shine);
  for (const sign of [-1, 1]) {
    const edge = sign * r;
    b.rect(edge - sign * .095, -.716, .036, 1.46, .031, bronze, brass);
    b.rect(edge, -.713, .178, 1.479, .082, bronze, brass);
    b.rect(edge, -.713, .074, 1.479, .086, honey, ivory);
    b.rect(edge + sign * .144, -.757, .223, 1.39, .071, 0xbe7744, 0xf5be7a);
    b.rect(edge + sign * .11, -.041, .522, .164, .122, shadow, ivory);
    b.rect(edge + sign * .11, -1.336, .46, .207, .106, shadow, honey);
  }
  b.rim(0, 0, r - .024, r + .071, .086, shine, 26, 0, Math.PI, .101, bronze);
  b.rim(0, 0, r + .071, r + .274, .063, 0xf2bb79, 26, 0, Math.PI, .032, 0x9a5838);
  for (let i = 0; i < 13; i++) {
    const start = (i + .039) * Math.PI / 13;
    b.rim(0, 0, r + .072, r + (i === 6 ? .38 : .276), .104, i % 2 ? 0xc98753 : 0xd5995c,
      2, start, Math.PI * .922 / 13, .123, ivory);
  }
  b.jewel(0, r + .164, .109, .175, .134, shine, bronze, .056);

  // Narrow sun rays fan out behind the cast bronze. Keep the lower
  // panel plain so the player can still see the lip of the platform.
  const sun = .48, n = center ? 16 : 12;
  b.rim(0, sun, .42, .452, .041, 0xc98b38, 28, 0, turn, .04, shine);
  b.rim(0, sun, .638, .66, .045, 0x7c873e, 28, 0, turn, .04, brass);
  for (let i = 0; i < n; i++) {
    const a = turn * i / n, u = Math.cos(a), v = Math.sin(a);
    const tip = (i % 2 ? .72 : .89) * (1.13 - .22 * v);
    const p = (d: number, w: number): Point => [d * u - w * v, sun + d * v + w * u, .039];
    b.quad(p(.471, 0), p(.57, -.049), p(tip, 0), p(.57, .049), 0xf3b442, 0xc78c35);
  }
  b.rim(0, sun, 0, .38, .049, 0xf8c758, 22, 0, turn, .042, bronze);
  b.print(cuts.wings, 0, sun, .752, .303, .052);
  b.rect(0, -1.326, 2 * r - .3, .084, .042, bronze, shine);
  b.print(cuts.vine, 0, -1.03, 2 * r - .42, .314, .04);
}

export function belfry() {
  const b = new SchoolBrush();
  alcove(b, "front");
  alcove(b, "left");
  // Moulded lip of the existing flat lintel. Walnut at the underside,
  // a polished brass bead at the edge and small square corner shoes.
  b.around(44, 11.4, -10.8, 5.6, 5.6, len => {
    b.print(cuts.post, 0, .061, len, .118, .078, 0x995c3a, 0xfaeac2);
    b.rect(0, .127, len, .035, .085, bronze, shine);
    b.quad([-len / 2, -.022, .017], [len / 2, -.022, .017],
      [len / 2, .018, .083], [-len / 2, .018, .083], bronze, brass);
    for (const s of [-1, 1]) {
      const x = s * 2.617;
      b.rect(x, .23, .256, .42, .104, bronze, brass);
      b.rect(x, .21, .201, .314, .109, ink, 0x187876);
      b.jewel(x, .22, .095, .139, .116, shine, bronze, .048);
    }
  });
  for (const x of [42.34, 45.46]) {
    b.block(x, 11.272, -10.61, .182, .124, 4.68, bark, walnut, honey);
    b.at("bottom", x, 11.267, -10.61).print(cuts.post, 0, 0, .184, 4.69, 0, honey, 0xf2bb6b, true);
    for (const z of [-8.48, -10.4, -12.32]) {
      b.block(x, 11.236, z, .205, .155, .169, bronze, brass, shine, .015);
    }
  }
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
  b.lathe(0, 0, 0, 10, [[h - .238, .069, bronze], [h - .166, .143, brass],
    [h - .05, .144, shine], [h + 0.046, 0.048, bronze], [-0.041, 0.049, brass]]);
  b.lathe(0, h, 0, 24, [[0.61, 0.049, bark], [0.585, 0.281, 0x4b2418], [0.23, 0.46, 0x6b3217],
    [0, 0.632, bronze], [0, BELL.radius, shine], [0.048, BELL.radius, brass], [0.087, 0.663, shine],
    [0.126, 0.63, bronze], [0.153, 0.616, glow], [0.29, 0.575, brass], [0.638, 0.49, 0xffdc65],
    [0.728, 0.474, brass], [0.761, 0.48, shine], [0.796, 0.464, bronze], [0.958, 0.382, brass],
    [1.044, 0.217, shine], [1.058, 0.183, bronze], [1.109, 0.146, brass], [1.117, 0, shine]]);
  // Chased fillets and a tapered bead catch the key at the mouth. Keep
  // the clapper, waist and lip within the original contact radius.
  b.lathe(0, h, 0, 24, [[.174, .62, 0x713717], [.192, .621, 0xfa9725],
    [.217, .621, shine], [.239, .606, 0x984518]]);
  for (let j = 0; j < 18; j++) {
    const a = turn * j / 18;
    const p = (y: number, d: number, q: number): Point => [Math.sin(a + q) * d, y, Math.cos(a + q) * d];
    b.tri(p(.668, .498, -.136), p(.668, .498, .136), p(.612, .504, 0), 0x914015, 0xcc7119, shine);
    b.tri(p(.678, .499, -.134), p(.732, .492, 0), p(.678, .499, .134), 0xffd34a, shine, 0xe89619);
  }
  b.at("front", 0, h + 1.196, 0).rim(0, 0, 0.093, 0.147, 0, bronze, 12, 0, turn, 0.024, shine);
  b.at("left", 0, h + 1.304, 0).rim(0, 0, 0.081, 0.124, 0, bronze, 12, 0, turn, 0.027, brass);
  // A raised letter with a crimson seal on the waist of the bell.
  b.at("front", 0, h + 0.48, 0.564);
  b.rect(0, 0, 0.37, 0.245, 0, bronze, shine);
  b.tri([-0.185, 0.119, 0.007], [0, -0.058, 0.009], [0.185, 0.119, 0.007], shine, bronze, shine);
  b.rim(0, -.004, .073, .087, .039, shine, 14, 0, turn, .03, bronze);
  b.rim(0, -.004, 0, .073, .062, red, 14, 0, turn, .035, 0x7d1918);
  b.jewel(-.017, .014, .018, .024, .062, 0xffbf78, red);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = 0.036 - i * 0.066, x = 0.393 - i * 0.043;
    b.quad([s * 0.19, y - 0.04, -0.017], [s * (x - 0.037), y + 0.072, -0.086],
      [s * x, y + 0.166, -0.132], [s * 0.19, y + 0.03, -0.016], bronze, shine);
  }
  const g = b.geometry();
  const base = g.attributes.color, out = new Float32Array(base.count * 3);
  for (let i = 0; i < base.count; i++) {
    const x = g.attributes.position.getX(i), y = g.attributes.position.getY(i);
    const z = g.attributes.position.getZ(i);
    const across = x / Math.max(.1, Math.hypot(x, z));
    const glint = Math.exp(-(((across + .48) / .135) ** 2)) + .47 * Math.exp(-(((across - .86) / .105) ** 2));
    const shade = Math.exp(-(((across - .42) / .23) ** 2));
    const bounce = 1.31 + 1.24 * glint - .56 * shade + .21 * (y + .6);
    out[3 * i] = base.getX(i) * bounce;
    out[3 * i + 1] = base.getY(i) * bounce * (.92 - .17 * shade);
    out[3 * i + 2] = base.getZ(i) * bounce * (.82 + glint);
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

// Light catches the edges of the nine seals on the board and rises in
// two little showers from the flag sockets. Crossed points read in profile.
function gleam(b: SchoolBrush, r: number) {
  for (let k = 0; k < 4; k++) {
    const x = Math.cos(k * turn / 4), y = Math.sin(k * turn / 4);
    b.tri([-y * r * .295, x * r * .295, 0], [y * r * .295, -x * r * .295, 0],
      [x * r, y * r * 1.52, 0], 0xffffff, 0xffffff, brass);
  }
}

function luminous(b: SchoolBrush) {
  const g = b.geometry(), c = g.attributes.color;
  const out = new Float32Array(c.count * 3);
  for (let i = 0; i < c.count; i++) {
    out[3 * i] = c.getX(i) * 2.8;
    out[3 * i + 1] = c.getY(i) * 1.87;
    out[3 * i + 2] = c.getZ(i) * 1.37;
  }
  g.setAttribute("color", new Float32BufferAttribute(out, 3));
  return g;
}

export function glints() {
  const b = new SchoolBrush();
  b.at("front", 0, 1.56, .055);
  b.jewel(0, 0, .014, .625, 0, shine, brass, .009);
  for (const [u, v, r] of [[.18, 1.885, .077], [-.034, 1.638, .105], [-.187, 1.014, .062],
    [-.22, 2.096, .063], [.065, 1.161, .049], [.227, 1.429, .032], [-.121, 1.765, .03]]) {
    b.at("front", u, v, .074);
    gleam(b, r);
  }
  return luminous(b);
}

const sparks = sockets.flatMap((x, side) => Array.from({ length: 18 }, (_, i) => {
  const a = (i * .38197 + side * .43) * turn;
  return {
    x, vx: 2.28 * Math.cos(a) + .62, vz: 1.11 * Math.sin(a), vy: 1.68 + 1.85 * (i % 5) / 4,
    start: .07 + side * .123 + i * .037, radius: [.147, .082, .104, .052][i % 4],
  };
}));

export function festival() {
  const b = new SchoolBrush();
  for (const { radius } of sparks) {
    b.at("front", 0, 0, 0);
    gleam(b, radius);
    b.at("left", 0, 0, 0);
    gleam(b, radius * .84);
  }
  return luminous(b);
}

// Animate a small, fixed buffer only while the pennants rise. The drawing
// is shared between visits, so never move the template's own vertices.
export function hoist(mesh: Mesh, template: BufferGeometry) {
  const shape = template.attributes.position, stride = shape.count / sparks.length;
  const xyz = new Float32BufferAttribute(shape.array.slice(), 3);
  mesh.geometry.setAttribute("position", xyz);
  mesh.geometry.boundingSphere = new Sphere(new Vector3(44, 13.4, poleZ), 6.84);
  mesh.receiveShadow = mesh.visible = false;
  return (time: number) => {
    mesh.visible = time > .07 && time < 1.85;
    if (!mesh.visible) return;
    for (let i = 0; i < sparks.length; i++) {
      const p = sparks[i], t = Math.min(1, Math.max(0, time - p.start));
      const r = Math.sin(Math.PI * t) * (.88 + .31 * Math.sin(i + t * 18));
      const x = p.x + p.vx * t, y = 12.09 + p.vy * t * (2 - t) - t * t * .91, z = poleZ + p.vz * t;
      for (let j = i * stride; j < (i + 1) * stride; j++) {
        xyz.setXYZ(j, x + r * shape.getX(j), y + r * shape.getY(j), z + r * shape.getZ(j));
      }
    }
    xyz.needsUpdate = true;
  };
}
