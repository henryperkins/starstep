import { cuts } from "./courier-cuts";
import { bark, brass, bronze, deep, honey, ink, SchoolBrush, shine, walnut } from "./courier-kit";
import { turn, type Point } from "./inlay";

export { POST } from "./garden-beds";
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
  b.around(x, 0, -.13, .36, .449, len => {
    b.rect(0, .107, len, .026, .001, 0x99603c, limestone);
    b.rect(0, .513, len, .023, .001, limestone, ochre);
    b.rect(0, .064, len + .068, .012, .047, ochre, pearl);
  });
  b.around(x, 0.588, -0.13, 0.209, 0.27, (len, side) => {
    b.print(cuts.post, 0, 0.97, len, 1.94, 0, 0xe4b598, white, true);
    for (const sign of [-1, 1]) {
      b.rect(sign * (len / 2 - .014), .97, .017, 1.94, .002, bark, walnut);
      b.rect(sign * (len / 2 - .024), .97, .006, 1.94, .004, walnut, honey);
    }
    if (side === "front") {
      // A climbing sprig in brass wire. Offset it from the banded ends.
      for (let i = 0; i < 12; i++) {
        const a = i * 0.1 + 0.307, u = 0.031 * sin(i), v = 0.031 * sin(i + 1);
        b.quad([u - 0.006, a, 0.011], [u + 0.006, a, 0.011], [v + 0.006, a + 0.1, 0.011], [v - 0.006, a + 0.1, 0.011], brass, shine);
        if (i % 2) continue;
        const s = sin(i + 1) < 0 ? 1 : -1;
        b.tri([v, a + 0.1, 0.012], [s * 0.043, a + 0.12, 0.024], [s * 0.07, a + 0.2, 0.013], bronze, brass, shine);
        b.tri([v, a + .1, .012], [s * .026, a + .165, .014], [s * .07, a + .2, .013], bronze, 0x4fb98d, shine);
        b.jewel(-s * .038, a + .062, .011, .012, .011, shine, bronze, .006);
      }
    }
  });
  for (const y of [0.675, 2.205]) {
    b.block(x, y, -0.13, 0.241, 0.108, 0.325, bronze, brass, shine, 0.012);
    b.at("front", x, y, 0.032);
    for (const s of [-1, 1]) b.stud(s * 0.054, 0.05, 0, 0.031);
  }
}

// A hand-formed brass envelope on the school gable.
// The edges of each feather fold back into the walnut over the sign.
function seal(b: SchoolBrush) {
  b.at("front", 0, 2.704, .054);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const dx = .407 - k * k * .018, dy = .15 - k * .082 + k * k * .002;
      const top: Point = [s * dx, dy, -.024];
      const mid: Point = [s * (dx * .5 + .093), dy * .52 - .006, .036];
      const foot: Point = [s * .126, -.061 - k * .011, .018];
      const rim: Point = [s * (dx - .036), dy * .94 - .051, .002];
      b.tri(foot, top, mid, brass, shine, pearl);
      b.tri(top, rim, mid, shine, bronze, brass);
      b.tri(mid, rim, foot, brass, bronze, 0xc16718);
      b.tri(foot, mid, [s * .157, .071 - k * .048, .012], bronze, shine, brass);
    }
  }
  b.rect(0, -.017, .303, .205, .036, bronze, shine);
  b.rect(0, -.009, .282, .177, .044, brass, 0xd48117);
  for (const s of [-1, 1]) {
    b.tri([s * .139, -.091, .045], [0, .006, .048], [s * .146, -.073, .046], bronze, brass, brass);
    b.tri([s * .151, .084, .052], [0, -.061, .063], [0, .083, .055], shine, 0xe58b22, pearl);
    b.tri([s * .151, .084, .052], [0, -.061, .063], [0, -.069, .05], shine, brass, bronze);
  }
  b.rim(0, -.027, .041, .055, .091, 0xff5933, 12, 0, turn, .058, 0x792117);
  b.rim(0, -.027, 0, .042, .106, 0xff4735, 12, 0, turn, .087, 0xb61e1c);
  b.jewel(-.016, -.008, .009, .011, .105, white, 0xffca74);
  // Gilded curled brackets at both ends of the name board.
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x = 1.033 - .073 * k, y = -.187 - .049 * k;
    const point: Point = [s * x, y, .011], base: Point = [s * .768, -.422, .004];
    const rib: Point = [s * (x - .131), y - .074, .045];
    b.tri(base, rib, point, bronze, brass, shine);
    b.tri(base, point, [s * (x - .051), y - .106, .032], bronze, shine, brass);
  }
}

function bezel(b: SchoolBrush, x: number, y: number) {
  b.rim(x, y, .176, .195, -.043, deep, 24, 0, turn, .014, bronze);
  // Turn the brass through alternating light and reflection instead of
  // drawing a flat yellow ring. A narrow lip casts into the empty socket.
  for (let i = 0; i < 24; i++) {
    const t = i * turn / 24, hot = i === 8 || i === 9 || i === 21;
    const metal = hot ? white : i < 5 || i > 13 && i < 19 ? brass : shine;
    const edge = hot ? shine : i < 5 || i > 10 && i < 20 ? bronze : brass;
    b.rim(x, y, .195, .201, .014, edge, 1, t, turn / 24, .027, metal);
    b.rim(x, y, .201, .213, .027, metal, 1, t, turn / 24, .014, edge);
  }
  b.rim(x, y, .213, .22, .014, bronze, 24, 0, turn, -.044, bark);
  for (const k of [0, 1, 2, 3]) {
    b.jewel(x + .205 * cos(k * PI / 2), y + .205 * sin(k * PI / 2),
      .009, .011, .026, white, bronze, .009);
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
  seal(b);
  b.at("front", 0, 0, 0);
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
  b.print(cuts.inset, 0, 1.533, 1.427, 1.502, -.046);
  for (const side of [-1, 1]) {
    const edge = side * .694;
    b.rect(edge, 1.527, .012, 1.447, -.037, bronze, brass);
    for (const y of [1.303, 1.758]) {
      b.jewel(side * .227, y, .039, .046, -.005, shine, bronze, .012);
      b.jewel(edge - side * .025, y, .018, .064, -.017, brass, bronze, .014);
    }
  }
  for (const [i, { x, y }] of wells.entries()) {
    bezel(b, x, y);
    medals.disc(x, y, 0.19, i);
  }
  return { post: b.geometry(), medals: medals.geometry(), standing };
}
