import * as T from "three";
import type { Solid } from "@/game/levels";
import { Inlay, type Point, turn } from "@/game/art/inlay";
import { edges } from "@/game/art/terraces";
import { starChart } from "@/game/art/star-chart";

const { min, abs, max } = Math;
const tiers = [0, 0.154, 0.224, 0.421, 0.665, 0.798, 1];
const shuttle = [0, 0.216, 0.319, 0.461, 0.739, 0.862, 1];
const arris = (moving: boolean) => moving ? 0.905 : 0.866;
const cool = [0x9ebcce, 0x405373, 0x647d9f, 0x415878, 0x263d5e, 0x394967, 0x182b4b];
const ice = [0xaccdd2, 0x485775, 0x758caa, 0x536680, 0x294265, 0x3d5c79, 0x1f3053];
const blue = [0xe6b478, 0x355c66, 0x244965, 0x1b566b, 0x253657, 0x41637c, 0x1a2a4a];

// Stone and relief share a profile. Each painted band stays on a planar
// course. Only the middle arrises are clipped. The closing plate shares
// every outer segment with the sides, including the four corner seams.
export function flank(s: Solid, index: number, face: number) {
  const w = s.max[0] - s.min[0], d = s.max[2] - s.min[2], h = s.max[1] - s.min[1];
  const a = face % 2 ? d : w, b = face % 2 ? w : d;
  const middle = s.move ? 0.076 : index === 3 ? 0.094 : index === 8 ? 0.256 : index % 2 ? 0.192 : 0.155;
  const base = s.move ? 0.41 : index === 3 ? 0.487 : index === 8 ? 0.823 : index % 2 ? 0.678 : 0.592;
  const cut = min(w, d) * (s.move ? 0.026 : 0.048);
  const edge = arris(!!s.move);
  const start = s.move ? 0.319 : 0.224, end = s.move ? 0.739 : 0.665;
  return ([x, y, z]: Point): Point => {
    const t = -y / h;
    const rise = T.MathUtils.clamp((t - start) / (end - start), 0, 1);
    const tail = T.MathUtils.clamp((t - end) / (1 - end), 0, 1);
    const radius = middle * rise + (base - middle) * tail;
    const facet = max(0, abs(x) * 2 / a - edge) * cut * (rise - tail) / (1 - edge);
    return [x * (1 - radius) - Math.sign(x) * facet, y, z - radius * b / 2 - facet];
  };
}

// Leave every flat tile, seam, atlas island and brass strip byte-for-byte
// as charted. The existing four panels by six courses become a hanging
// vault. Keep both geometry buffers for instant comparison in flight.
export function hangingStone(source: T.BufferGeometry, solids: readonly Solid[], moving: boolean) {
  const g = source.clone();
  const { position: p, color, normal, uv, tread } = g.attributes;
  const palette = [cool, ice, blue].map(row => row.map(c => new T.Color(c)));
  const cap: number[] = [], base: number[] = [], chart: number[] = [];
  const tint = new T.Color();
  let cursor = 0;
  solids.forEach((s, index) => {
    if (Boolean(s.move) !== moving) return;
    while (cursor < p.count && normal.getY(cursor) > 0.9999) cursor += 6;
    const w = s.max[0] - s.min[0], d = s.max[2] - s.min[2], h = s.max[1] - s.min[1];
    const x = (s.min[0] + s.max[0]) / 2, z = (s.min[2] + s.max[2]) / 2;
    const row = moving ? shuttle : tiers;
    const shades = palette[moving ? 2 : index % 2];
    const plate: Point[] = [];
    for (let face = 0; face < 4; face++) {
      const span = face % 2 ? d : w;
      const bend = flank(s, index, face);
      const point = (u: number, fraction: number): Point => {
        const [a, b, c] = bend([span * 0.5 * u, -fraction * h, 0]);
        const top = s.max[1] + b;
        if (face === 0) return [x + a, top, s.max[2] + c];
        if (face === 1) return [s.max[0] + c, top, z - a];
        if (face === 2) return [x - a, top, s.min[2] - c];
        return [s.min[0] - c, top, z + a];
      };
      const cuts = [-1, -arris(moving), 0, arris(moving), 1];
      for (let i = 0; i < 4; i++) plate.push(point(cuts[i], 1));
      for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) {
        const lower = row[j + 1], upper = row[j];
        const panel = [point(cuts[i], lower), point(cuts[i + 1], lower),
          point(cuts[i + 1], upper), point(cuts[i], upper)];
        const tile = (i + j + face + index) % 3;
        for (const v of [0, 1, 2, 0, 2, 3]) {
          const shade = i === 0 || i === 3 ? 0.82 : 1;
          tint.copy(shades[j]).multiplyScalar(shade * (v < 2 ? 0.72 : 1.013) * (tile * 0.075 + 0.898));
          p.setXYZ(cursor, ...panel[v]);
          color.setXYZ(cursor, tint.r, tint.g, tint.b);
          uv.setXY(cursor, (tile + (v === 0 || v === 3 ? 0.024 : 0.976)) / 4, v < 2 ? 0.017 : 0.478);
          cursor++;
        }
      }
    }
    if (normal.getY(cursor) > -0.99) throw Error("Ring vault needs the original underside plate");
    const center: Point = [x, s.min[1], z], c = shades[6];
    for (let i = 0; i < plate.length; ++i) {
      for (const point of [center, plate[(i + 1) % plate.length], plate[i]]) {
        if (i < 2) {
          p.setXYZ(cursor, ...point);
          uv.setXY(cursor, 0.875, 0.25);
          color.setXYZ(cursor++, c.r, c.g, c.b);
        } else {
          cap.push(...point);
          base.push(c.r, c.g, c.b);
          chart.push(0.875, 0.25);
        }
      }
    }
  });
  if (cursor !== p.count) throw Error("Unexpected Ring masonry layout");
  g.setAttribute("position", new T.Float32BufferAttribute([...p.array, ...cap], 3));
  g.setAttribute("color", new T.Float32BufferAttribute([...color.array, ...base], 3));
  g.setAttribute("uv", new T.Float32BufferAttribute([...uv.array, ...chart], 2));
  // The new plates face down, so cloud shade never falls on them. They still
  // need a mark each: Firefox and Safari draw nothing if one buffer is short.
  g.setAttribute("tread", new T.Uint8BufferAttribute([...tread.array, ...new Uint8Array(cap.length / 3)], 1, true));
  g.deleteAttribute("normal");
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

const ink = 0x192f4c, line = 0x405a77, gleam = 0x90c3c7, copper = 0xb5774a, gold = 0xeec77e;
function buttress(b: Inlay, w: number, h: number, index: number, orbit: boolean) {
  const n = min(5, max(2, Math.round(w / 2.46)));
  const unit = w / n;
  for (let j = 0; j <= n; j++) {
    const x = (j - n / 2) * unit;
    const width = unit * 0.011;
    if (j > 0 && j < n) {
      b.rect(x, -0.552 * h, width, 0.206 * h, 0, ink, line);
      b.tri([x + width, -.445 * h, 0], [x, -.654 * h, 0], [x + 3 * width, -.621 * h, 0],
        0x698398, 0x547292, line);
    }
    if (j === n) continue;
    b.rect(x + unit / 2, -0.419 * h, unit - 0.008, 0.024, 0, 0x8193ac, ink);
    const u = x + unit * (.461 + .147 * Math.sin(index * 17 + j * 3));
    b.rect(u, -0.32 * h, width, 0.178 * h, 0, line, ink);
    b.quad([u + width * .5, -.412 * h, 0], [u + 2.47 * width, -.382 * h, 0],
      [u + 1.347 * width, -.242 * h, 0], [u + width * .5, -.227 * h, 0], line, 0x89a8be);
    b.tri([u, -.228 * h, 0], [u + .493, -.224 * h, 0], [u + .045, -.269 * h, 0], ink, line, 0x547292);
  }
  b.rect(0, -0.65 * h, w * 0.964, 0.049, 0, ink, line);
  for (const sign of [-1, 1]) {
    const x = w * 0.378 * sign;
    for (const offset of [-1, 1]) {
      const u = x + offset * 0.138;
      b.quad([u - 0.05, -0.66 * h, 0], [u + 0.055, -0.66 * h, 0],
        [x + offset * 0.223, -0.225 * h, 0], [x + offset * 0.223 - 0.147, -0.225 * h, 0],
        0x354161, offset > 0 ? 0x879eb9 : 0x697998);
    }
    b.quad([x - 0.123, -0.659 * h, 0], [x + 0.123, -0.659 * h, 0],
      [x + 0.19, -0.226 * h, 0], [x - 0.19, -0.226 * h, 0], ink, line);
    b.jewel(x, -0.356 * h, 0.111, 0.121 * h, 0, gold, copper);
    b.jewel(x, -0.363 * h, 0.051, 0.053 * h, 0, 0xfbffec, gleam);
    b.rect(x, -0.563 * h, 0.038, 0.129 * h, 0, 0x5e81a3, gleam);
    b.tri([x - 0.16, -0.668 * h, 0], [x + 0.16, -0.668 * h, 0],
      [x, -0.887 * h, 0], 0x96b3c6, line, ink);
  }
  // The larger instruments have three arcs. They stay part of the stone,
  // with a broken rather than a coin-shaped continuous ring.
  if (!orbit) return;
  const y = -0.447 * h, r = h * 0.201;
  for (let j = 0; j < 3; j++) {
    const a = j * turn / 3 + index * 0.379;
    b.rim(0, y, r - 0.039, r, 0, gleam, 5, a, 1.67, 0, 0x587692);
    b.jewel(r * Math.cos(a), y + r * Math.sin(a), 0.043, 0.043, 0, gold, copper);
  }
}

function slidingFrame(b: Inlay, w: number, h: number, face: number) {
  // Recessed turquoise runners, a brass carriage clock and two end shoes.
  // The shuttle keeps the original pair of opposed arrows on its floor.
  b.rect(0, -h * 0.545, w * 0.82, 0.507, 0, 0x165975, 0x183451);
  for (const q of [-1, 1]) {
    const l = q * w / 2;
    const x = 0.752 * l;
    b.rect(x, -h * 0.52, 0.54, h * 0.389, 0, ink, 0x30667a);
    for (let i = 0; i < 4; i++) {
      b.rect(x, -h * (0.387 + i * 0.08), 0.331, 0.064, 0, 0x419192, 0xcaf2d0);
    }
    b.rect(x, -0.254, 0.61, 0.207, 0, copper, gold);
    b.rect(x, -h * 0.763, 0.612, 0.064, 0, 0x896049, gold);
    b.quad([l * 0.56, -0.327 * h, 0], [l * 0.69, -0.327 * h, 0],
      [l * 0.62, -0.728 * h, 0], [l * 0.527, -0.728 * h, 0], 0x603d38, gold);
    for (let j = 0; j < 3; j++) {
      const u = (0.417 + j * 0.25) * q;
      const y = -0.522 * h;
      for (const k of [-1, 1]) {
        b.quad([u, y, 0], [u + 0.141 * q, y, 0], [u - 0.044 * q, y + 0.166 * k, 0],
          [u - 0.18 * q, y + 0.166 * k, 0], face % 2 ? gold : 0xfffae4, 0x7acbd2);
      }
    }
  }
  b.rim(0, -0.683, 0, 0.262, 0, ink, 16);
  b.rim(0, -0.683, 0.181, 0.215, 0, gold, 16);
  b.jewel(0, -0.683, 0.151, 0.134, 0, 0xfff8df, 0x70cacf);
  b.rect(0, -0.809 * h, w * 0.853, 0.041, 0, 0x2b7388, 0x84d3ce);
}

export function skyRib(
  b: Inlay, s: Solid, index: number, wave: (b: Inlay, w: number, h: number, cuts: number) => void,
  medallion: (b: Inlay, x: number, y: number, length: number, scale: number) => void,
) {
  edges(b, s, (brush, w, h, face) => {
    brush.project(flank(s, index, face));
    brush.rect(0, -0.149 * h / 2, w, 0.149 * h, 0, ink, 0x517086);
    brush.rect(0, -0.089, w, 0.121, 0, s.move ? 0xe7a645 : copper, gold);
    brush.rect(0, -0.031, w, 0.045, 0, gold, 0xf7f6d8);
    brush.rect(0, -0.135 * h, w, 0.048, 0, ink, s.move ? 0x93f1ea : gleam);
    if (s.move) slidingFrame(brush, w, h, face);
    else {
      const orbit = index < 3;
      buttress(brush, w, h, index + face, orbit);
      wave(brush, w, h, 4);
      if (orbit) medallion(brush, 0, -h * 0.447, min(w * 0.30, 2.76), min(0.93, h * 0.381));
      else starChart(brush, index, w, h);
    }
  });
}
