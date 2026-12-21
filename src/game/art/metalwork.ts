import type { Inlay, Point } from "@/game/art/inlay";
import { turn } from "@/game/art/inlay";
import type { Level } from "@/game/levels";
import { edges } from "@/game/art/terraces";
import * as T from "three";

const shadow = 0x281827, coal = 0x1b1828, soot = 0x472933, steel = 0x4b4256, iron = 0x625268;
const clay = 0x8c4638, bronze = 0xbd693b, copper = 0xe28f48, warm = 0xf9bc76;
const blush = 0xfd5b2f, edge = 0xffdf84, fire = 0xff9732, burnt = 0xa42522;
const { PI, sin, cos, min, max } = Math;

function stud(b: Inlay, x: number, y: number, r: number) {
  b.rim(x, y, 0, r * 1.29, 0, shadow, 6);
  b.rim(x, y + r * 0.13, 0, r, 0, warm, 6, 0, turn, 0, bronze);
}

function pipe(b: Inlay, x: number, y: number, h: number, r: number, hot: boolean) {
  b.rect(x, y, r * 2.5, h, 0, shadow, soot);
  b.rect(x, y, r * 2.08, h, 0, hot ? clay : steel, iron);
  b.rect(x - r * 0.33, y, r * 0.83, h, 0, hot ? bronze : iron, hot ? copper : 0x928094);
  b.rect(x + r * 0.72, y, r * 0.46, h, 0, soot, steel);
  for (const q of [-0.427, 0.042, 0.427]) {
    b.rect(x, y + q * h, r * 2.86, h * 0.119, 0, coal, steel);
    b.rect(x, y + q * h + 0.021 * h, r * 2.85, h * 0.037, 0, clay, warm);
  }
}

// An iron grille over firebox brick, with changes of colour below the bars.
// Every ember is part of the opening. No standalone light resembles a red.
function grille(b: Inlay, x: number, y: number, w: number, h: number, slots: number) {
  b.rect(x, y, w, h, 0, bronze, shadow);
  b.rect(x, y, w * 0.916, h * 0.872, 0, shadow, coal);
  for (let i = 0; i < slots; i++) {
    const at = x + (i + 0.5 - slots * 0.5) * w * 0.851 / slots;
    const r = 0.255 * w / slots, f = 0.16 * h * sin(i * 5.6 + x + y);
    b.rect(at, y, r * 2, h * 0.737, 0, fire, burnt);
    b.tri([at - r, y - h * 0.366, 0], [at + r, y - h * 0.366, 0],
      [at + r * 0.18, y + f, 0], fire, edge, blush);
  }
  b.rect(x, y + h * 0.319, w * 0.973, h * 0.097, 0, steel, 0x887587);
}

function arch(b: Inlay, x: number, y: number, width: number, fixed: boolean) {
  const r = width / 2;
  const p = (a: number, d: number): Point => [x + cos(a) * r * d, y + sin(a) * r * d, 0];
  // Smoke-blackened voussoirs around a copper-lined opening.
  b.rect(x, y - r * 0.432, 2 * r, 0.932 * r, 0, 0x6b3840, shadow);
  b.rim(x, y, 0, r, 0, shadow, 16, 0, PI, 0, soot);
  for (let i = 0; i < 9; i++) {
    const a = i * PI / 9 + 0.028, e = (i + 1) * PI / 9 - 0.03;
    const top = i === 4 ? 1.081 : 1.0;
    b.quad(p(a, 0.851), p(e, 0.851), p(e, top), p(a, top),
      i === 4 ? clay : 0x644246, i === 4 ? copper : i % 2 ? 0x8e4c3a : 0xa46044);
  }
  b.rim(x, y, 0.743 * r, 0.811 * r, 0, copper, 14, 0, PI, 0, clay);
  b.rim(x, y, 0, r * 0.681, 0, fire, 16, 0, PI, 0, burnt);
  b.rect(x, y - r * 0.332, r * 1.363, r * 0.687, 0, blush, fire);
  for (const s of [-1, 1]) {
    b.rect(x + s * 0.836 * r, y - 0.421 * r, 0.234 * r, 0.842 * r, 0, steel, iron);
    b.rect(x + s * 0.768 * r, y - 0.414 * r, 0.072 * r, 0.832 * r, 0, bronze, warm);
    b.tri([x, y - 0.601 * r, 0], [x + s * 0.636 * r, y - r * 0.487, 0],
      [x + s * 0.318 * r, y + r * (0.31 + 0.174 * s), 0], edge, fire, burnt);
  }
  if (fixed) {
    for (let k = -2; k <= 2; k++) {
      const height = r * (1.337 - 0.052 * k * k);
      b.rect(x + r * k * 0.247, y - r * 0.667 + height / 2, r * 0.131, height, 0, 0x623135, coal);
      b.rect(x + r * (k * 0.247 - 0.053), y - r * 0.667 + height / 2, r * 0.027, height, 0, bronze, clay);
    }
    b.rect(x, y - 0.071 * r, 1.36 * r, 0.108 * r, 0, shadow, steel);
  } else {
    for (const s of [-1, 1]) {
      b.rect(x + 0.341 * s * r, y - 0.247 * r, 0.609 * r, 0.718 * r, 0, soot, steel);
      for (let i = 0; i < 3; i++)
        b.rect(x + s * (0.18 + i * 0.133) * r, y - 0.204 * r, 0.062 * r, 0.382 * r, 0, fire, burnt);
      for (const q of [-0.055, -0.463]) {
        b.rect(x + s * 0.631 * r, y + q * r, r * 0.613, 0.127 * r, 0, shadow, 0x958075);
        stud(b, x + s * 0.767 * r, y + q * r, r * 0.052);
      }
    }
    b.rect(x, y + 0.127 * r, r * 1.366, 0.089 * r, 0, coal, iron);
    b.rect(x, y + 0.39 * r, r * 0.081, r * 0.573, 0, soot, iron);
  }
  b.rect(x, y - r * 0.764, r * 1.914, r * 0.156, 0, coal, iron);
  b.rect(x, y - r * 0.701, r * 1.917, r * 0.043, 0, copper, warm);
}

export function furnace(b: Inlay, w: number, h: number, index: number, facing: number) {
  const twin = index >= 17, school = index < 3;
  const low = -h + 0.671, y = -h * (twin ? 0.57 : 0.537);
  const span = min(w * 0.615, 2.626);
  const odd = (index + facing) % 2 === 1;
  if (!twin) {
    pipe(b, 0, -1.214, 1.414, 0.121 * span, true);
    b.rect(0, -1.892, span * 0.935, 0.23, 0, shadow, steel);
    b.rect(0, -1.821, span * 0.926, 0.053, 0, clay, copper);
    arch(b, 0, y, span, odd);
    if (!school) {
      for (const s of [-1, 1]) pipe(b, s * (w / 2 - 0.592), y + 0.125, h * 0.54, 0.121, false);
      grille(b, 0, low + 0.531, 1.808, 0.598, 8);
    } else grille(b, 0, low + 0.609, 1.11, 0.456, 5);
  } else {
    for (const s of [-1, 1]) {
      const x = s * 0.825;
      pipe(b, x, -h * 0.32, h * 0.43, 0.194, odd);
      arch(b, x, y, 1.562, true);
      grille(b, x, low + 0.512, 1.285, 0.616, 5);
    }
    b.rect(0, -1.315, 2.634, 0.102, 0, shadow, bronze);
  }
}

// Work only below the ivory tread. The shaft's back wall gets a pair of
// cold pipes at its edges, so there is no apparent third wall-kick cue.
export function dressedPiers(b: Inlay, w: number, top: number, index: number, face: number) {
  const gallery = index >= 10 && index <= 14;
  if (top < 1.98 || index === 13) return;
  const h = min(top - 0.715, 2.318);
  const beam = (at: number, size: number) => {
    b.rect(at, -0.42 - h / 2, size, h, 0, 0x77312c, shadow);
    b.rect(at, -0.42 - h / 2, size * 0.742, h, 0, steel, iron);
    b.rect(at - size * 0.266, -0.42 - h / 2, size * 0.137, h, 0, clay, copper);
    for (const t of [0.114, 0.823]) {
      b.rect(at, -0.42 - t * h, size * 1.32, 0.174, 0, shadow, iron);
      stud(b, at, -0.419 - t * h, 0.052);
    }
  };
  if (index === 9 && face === 0) {
    for (const s of [-1, 1]) pipe(b, s * 1.386, -3.361, 5.562, 0.14, false);
    return;
  }
  if (face === 2 || index === 6 || index === 16) return;
  const width = w * 0.5 - 0.735;
  const y = -0.559 - h * 0.421;
  for (const q of [-1, 1]) {
    beam(q * width, 0.335);
    const s = q * (width - 0.079);
    const x = s - q * min(0.812, w * 0.122);
    b.quad([s, -0.42, 0], [x, -0.42, 0], [x + q * 0.085, -0.529, 0],
      [s, -0.722 - h * 0.248, 0], shadow, gallery ? clay : steel);
  }
  if (w < 4.8 || (index + face) % 3 === 0) return;
  const n = w > 9 ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w - 2) / n;
    if (gallery && i !== 0) continue;
    grille(b, x, y, min(1.912, w * 0.293), min(0.701, h * 0.386), 6);
  }
}

export function heatStains(b: Inlay, level: Level) {
  level.solids.forEach((s, i) => {
    if (s.min[1] >= 0 || i === 6 || i === 16) return;
    edges(b, s, (wall, w, _, side) => {
      const base = 0.08 - s.max[1], n = Math.ceil(w * 1.4);
      // Narrow, irregular reflected line at the existing liquid surface.
      const corner = (j: number): Point => [
        w * (j / n - 0.5), base + 0.088 + sin(j * 2.04 + i + side) * 0.035, 0,
      ];
      for (let k = 0; k < n; k++) {
        const a = corner(k), e = corner(k + 1);
        wall.quad([a[0], base, 0], [e[0], base, 0], e, a, fire, 0x993231);
      }
    });
  });
}

// The narrow edges beside the shafts take the cool sky. Two broken
// bronze cheeks and a broad heel frame the horn of the worn anvil.
function smithsMark(b: Inlay, sign: number) {
  const q = (x: number, y: number): Point => [sign * x, y, 0];
  b.quad(q(-.174, -.126), q(.145, -.126), q(.097, -.067), q(-.126, -.067), shadow, iron);
  b.quad(q(-.085, -.068), q(.064, -.068), q(.042, .032), q(-.05, .032), coal, steel);
  b.quad(q(-.141, -.009), q(.117, -.009), q(.224, .084), q(-.155, .084), shadow, coal);
  b.quad(q(-.155, .063), q(.124, .063), q(.225, .087), q(-.155, .094), bronze, 0xdab779);
  b.tri(q(-.121, -.088), q(-.026, -.088), q(-.048, .02), clay, copper, bronze);
  b.tri(q(.073, .014), q(.083, .04), q(.15, .036), steel, iron);
}

function ironHead(b: Inlay, x: number, y: number, z: number) {
  b.at("top", x, y, z);
  for (const v of [.362, .65]) {
    b.rim(0, 0, .132, .176, v + .042, steel, 8, 0, turn, v + .034, copper);
    b.rim(0, 0, .176, .17, v + .034, warm, 8, 0, turn, v - .024, clay);
    b.rim(0, 0, .17, .124, v - .024, iron, 8, 0, turn, v - .043, shadow);
  }
  for (const side of ["front", "back"] as const) {
    const sign = side === "front" ? 1 : -1;
    b.at(side, x, y + .531, z + sign * .143);
    b.quad([-.227, -.126, -.02], [.226, -.126, -.02], [.253, .242, 0], [-.247, .242, 0], coal, steel);
    b.quad([-.168, -.173, -.01], [.174, -.173, -.01], [.226, -.125, -.02], [-.226, -.125, -.02], bronze, warm);
    for (const s of [-1, 1])
      b.tri([s * .231, .236, 0], [s * .065, .236, 0], [s * .193, -.092, 0], bronze, iron, clay);
    b.jewel(0, .046, .195, .181, .001, 0x936e56, 0xb99772);
    smithsMark(b, sign * (x < 0 ? 1 : -1));
    for (const s of [-1, 1]) {
      b.jewel(s * .183, .162, .028, .033, .002, warm, bronze);
      b.rect(s * .193, .377, .067, .062, .136, steel, copper);
    }
  }
  for (const s of [-1, 1]) {
    b.at(s < 0 ? "left" : "right", x, y + .531, z);
    b.quad([-.123, -.126, .226], [.123, -.126, .226], [.143, .242, .247], [-.143, .242, .247], shadow, iron);
    b.quad([-.134, -.103, .228], [.134, -.103, .228], [.139, -.066, .233], [-.139, -.066, .233], bronze, copper);
    b.jewel(0, .112, .074, .096, .249, steel, bronze);
  }
}

// The two iron posts are still the only uprights on support nine. All
// inlaid lugs around them are flush. Keep the ring, crest and exits free.
export function workingFace(b: Inlay, level: Level) {
  const gate = level.returnPortal!;
  const [x, y, z] = gate.base;
  const rear = level.solids[gate.supportIndex].min[2];
  b.at("top", x, y, (rear + z) / 2);
  // An octagonal cut with an open flank for the horn. Dark seams between
  // plates keep the floor distinct from the live return band.
  for (let i = 0; i < 8; ++i) {
    const a = (i - .5) * PI / 4;
    b.rim(0, 0, .47, .499, 0, iron, 2, a, PI / 4, 0, bronze);
    b.rim(0, 0, .502, .657, 0, 0xd4a977, 2, a + .01, PI / 4 - .02, 0, 0x9d7054);
  }
  b.rim(0, 0, 0, .493, 0, 0xf7ce96, 16, 0, turn, 0, 0xd2a97a);
  b.rect(-0.064, -0.308, 0.961, 0.167, 0, coal, iron);
  b.rect(-0.064, -0.254, 0.882, 0.046, 0, clay, copper);
  b.quad([-0.322, -0.218, 0], [0.228, -0.218, 0], [0.171, 0.009, 0], [-0.173, 0.009, 0], soot, steel);
  b.quad([-0.18, -0.193, 0], [-0.094, -0.193, 0], [-0.023, 0, 0], [-0.122, 0, 0], bronze, edge);
  b.quad([-0.537, -0.004, 0], [0.382, -0.004, 0], [0.77, 0.193, 0], [-0.537, 0.196, 0], coal, iron);
  b.rect(-0.068, 0.19, 0.972, 0.105, 0, clay, warm);
  b.tri([0.397, 0.138, 0], [0.83, 0.25, 0], [0.397, 0.244, 0], iron, edge, copper);
  b.tri([.383, .033, 0], [.524, .11, 0], [.826, .239, 0], coal, steel, iron);
  b.quad([-.557, .082, 0], [-.117, .071, 0], [-.072, .126, 0], [-.557, .132, 0],
    shadow, 0x8f8c91);
  b.tri([.332, -.371, 0], [.417, -.371, 0], [.313, -.212, 0], bronze, clay, iron);
  for (const u of [-0.42, -0.149, 0.244]) b.tri([u, 0.226, 0], [u + 0.057, 0.21, 0],
    [u + 0.017, 0.148, 0], 0x816767, warm, iron);
  for (const sign of [-1, 1]) {
    const shift = sign * 2.804;
    for (let j = 0; j < 4; j++) {
      const at = shift - sign * (0.421 + j * 0.315);
      b.rect(at, -0.157, 0.239, 0.059, 0, steel, clay);
    }
    for (const q of [-1, 1]) {
      const u = sign * (3.35 + q * 1.264);
      b.rect(u, -0.708, 0.092, 2.004, 0, bronze, iron);
      b.jewel(u, -1.821, 0.132, 0.25, 0, copper, shadow);
    }
  }
  for (const p of level.props) if (p.k === "post") {
    b.at("top", p.x, p.y, p.z);
    b.rim(0, 0, 0.377, 0.598, 0, steel, 8, PI / 8, turn, 0, bronze);
    b.rim(0, 0, 0.624, 0.681, 0, clay, 8, PI / 8, turn, 0, copper);
    for (const a of [0, 1, 2, 3]) b.jewel(0.481 * cos(a * PI / 2), 0.481 * sin(a * PI / 2), 0.064, 0.108, 0, warm, shadow);
    for (let i = 0; i < 8; i++) {
      const angle = (i - .5) * PI / 4;
      b.rim(0, 0, .69, .85, 0, i % 2 ? steel : 0x856050, 1, angle + .009, PI / 4 - .018, 0, bronze);
      b.rim(0, 0, .851, .896, 0, clay, 1, angle, PI / 4, 0, copper);
      const a = i * PI / 4;
      b.jewel(.712 * cos(a), .712 * sin(a), .049, .05, 0, 0xccc4a1, steel);
    }
    ironHead(b, p.x, p.y, p.z);
  }
}

// Use the level-local chart as a non-destructive palette. This is rebuilt
// only when a switch changes, before the camera borrows its material.
export function brickWash(mesh: T.Mesh, level?: Level) {
  const { position: p, normal, color } = mesh.geometry.attributes;
  const stone = Float32Array.from(color.array);
  const anchors = level ? [1, 2, 7, 8, 17, 18].map(i => level.solids[i]) : [];
  const cinder = level?.solids[13];
  const luma = new T.Color();
  const heat = new T.Color(0xff5429), shade = new T.Color(0x514478);
  let previous = -1;
  return (on: boolean, molten = false, smoke = false, violet = false) => {
    const key = +on + 2 * +molten + 4 * +smoke + 8 * +violet;
    if (key === previous) return;
    previous = key;
    for (let i = 0; i < p.count; i++) {
      if (normal.getY(i) > 0.5) continue;
      const y = p.getY(i), x = p.getX(i), z = p.getZ(i);
      if (y < 0) continue;
      luma.fromArray(stone, 3 * i);
      if (on && y === 0) {
        const strength = 0.6 + 0.21 * sin(x * 2.71 + z * 0.75) + 0.175 * cos(z * 2.57 - x);
        luma.setRGB(0.26 + 0.76 * strength, 0.031 + 0.078 * strength, 0.032 + 0.036 * strength);
      }
      if (molten && y < 1.452) {
        const t = 1 - T.MathUtils.smoothstep(y, 0.08, 1.45);
        const k = 0.79 + 0.125 * sin(3.54 * x + z) + 0.085 * cos(6.72 * z - x);
        luma.lerp(heat, t * k * (y === 0 ? 0.65 : 0.347));
        luma.r += t * k * (y === 0 ? 0.536 : 0.075);
        luma.g += 0.054 * t * k;
      }
      if (smoke && normal.getZ(i) !== 0) {
        for (const s of anchors) {
          const u = x - (s.min[0] + s.max[0]) * 0.5;
          if (x < s.min[0] || x > s.max[0] || y < s.min[1] + 0.19 || y > s.max[1] - 0.201 ||
            min(Math.abs(z - s.min[2]), Math.abs(z - s.max[2])) > 0.0002) continue;
          const near = Math.abs(u) / (s.max[0] - s.min[0]);
          const depth = s.max[1] - y;
          const warm = max(0, 1 - Math.abs(depth - 3.22) * 0.536);
          const plume = 1 - T.MathUtils.smoothstep(near + 0.077 * sin(u * 7 + y * 3), 0.19, 0.469);
          luma.multiplyScalar(1 - plume * (0.494 + 0.198 * cos(y * 2.65)));
          luma.r += warm * 0.259;
          luma.g += warm * 0.046;
        }
      }
      if (violet && cinder && normal.getX(i) < -0.98 && Math.abs(x - cinder.min[0]) < 0.0001 &&
        z >= cinder.min[2] && z <= cinder.max[2] && y > 4.6 && y < cinder.max[1] - 0.193) {
        const wash = T.MathUtils.smoothstep(y, 4.6, 7.18);
        luma.lerp(shade, 0.18 + 0.49 * wash);
      }
      color.setXYZ(i, luma.r, luma.g, luma.b);
    }
    color.needsUpdate = true;
  };
}
