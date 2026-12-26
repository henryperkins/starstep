import { castleSupport } from "@/game/content/castle";
import type { Level } from "@/game/levels";

type Point = [number, number, number];
type Tracer = { face: (ink: number, points: Point[], shade?: number[]) => void };

const joint = 0xa88c6e, honey = 0xd69c53, sea = 0x497a77, shell = 0xffe6b2;

// Dress the real slab tops. The cut stones borrow the garden's limestone
// wash, the narrow seams and enamel borders use its existing inlay draw.
export function terraceInlay(b: Tracer, level: Level, stone: Tracer) {
  const flags = [0xfffbf6, 0xfff3e4, 0xf7ecde, 0xffedcf, 0xfff8e9, 0xf6f4eb];
  const pier = [0xd9b18c, 0xe9c498, 0xefcda4];
  for (const piece of [1, 2, 25, 26, 27, 29, 30, 31, 33, 34, 35, 36, 37, 38, 39, 40, 46, 55, 56, 57, 58, 79, 82, 87, 88, 89]) {
    const { min, max } = level.solids[piece < 17 ? piece : castleSupport(piece)];
    const w = max[0] - min[0], d = max[2] - min[2], ground = piece >= 87;
    const alongX = ground || w > d || piece === 37 || piece === 38;
    const long = alongX ? w : d, wide = alongX ? d : w;
    const point = (u: number, v: number, h: number): Point =>
      [min[0] + (alongX ? u : v), max[1] + h, min[2] + (alongX ? v : u)];
    const tile = (x: number, y: number, end: number, far: number, ink: number, lift: number) =>
      b.face(ink, [point(x, y, lift), point(x, far, lift), point(end, far, lift), point(end, y, lift)]);

    // Course the three promenade slabs in the same direction. Leave a
    // warm band of smaller stones near the parapets and an open route home.
    const rows = Math.max(2, Math.round(wide / (ground ? 2.05 : 1.37))), span = wide / rows;
    const count = Math.max(2, Math.round(long / (ground ? 3.1 : 2.22))), step = long / count;
    // Leave the full stone threshold below the boarded high door clear.
    const first = piece === 1 ? 1 : 0;
    tile(0.012, first * span + 0.012, long - 0.012, wide - 0.012, joint, 0.004);
    for (let j = first; j < rows; j++) {
      const z = j * span, offset = j % 2 * 0.5;
      const side = piece === 87 || piece === 89 ? j === 0 : piece === 88 && j === rows - 1;
      for (let i = 0; i < count + offset; i++) {
        const x0 = Math.max(0, (i - offset) * step) + 0.021;
        const x1 = Math.min(long, (i + 1 - offset) * step) - 0.021;
        const points = [
          point(x0, z + 0.022, 0.009), point(x0, z + span - 0.022, 0.009),
          point(x1, z + span - 0.022, 0.009), point(x1, z + 0.022, 0.009),
        ];
        const outerEdge = side || (ground && piece !== 89 && i === count - 1 + j % 2);
        const tones = outerEdge ? pier : flags;
        const ink = tones[(j * 7 + i * 5 + i * j * 3 + piece + Math.floor(i / 3)) % tones.length];
        const light = (i + j * 3) % 5 === 0 ? 1.035 : 1.105;
        stone.face(ink, alongX ? points : points.reverse(), [0.942, 1.06, light, 0.986]);
      }
    }
    if (ground) continue;

    // Run the border along the walking direction. Let neighbouring
    // slabs meet without painting a threshold across the route.
    for (const edge of [0.33, wide - 0.33]) {
      const margin = edge > wide / 2 ? wide : 0;
      tile(0.02, Math.min(edge, margin), long - 0.02, Math.max(edge, margin), 0xd6b080, 0.011);
      tile(0.019, edge - 0.098, long - 0.019, edge + 0.098, honey, 0.013);
      tile(0.019, edge - 0.059, long - 0.019, edge + 0.059, sea, 0.016);
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * step, p = (u: number, v: number) => point(x + u, edge + v, 0.021);
        b.face(shell, [p(-0.17, 0), p(0, 0.11), p(0.17, 0), p(0, -0.11)], [0.72, 1.12, 0.9, 1.2]);
        if (i) tile(x - step / 2 - 0.015, Math.min(edge, margin) + 0.025, x - step / 2 + 0.015,
          Math.max(edge, margin) - 0.025, 0xad8261, 0.012);
      }
    }
    if (piece === 56 || piece === 40) {
      compass(b, stone, point(long / 2, wide / 2, 0), piece === 56 ? 2.12 : 1.37, piece === 56);
    } else if ([35, 36, 57, 58, 82].includes(piece)) {
      // Cut the corners of the smaller courts with a fan of short
      // brass and blue-green leaves. Leave the middle stone unmarked.
      for (const u of [-1, 1]) for (const v of [-1, 1]) {
        const p = (x: number, z: number) => point(u > 0 ? x : long - x, v > 0 ? z : wide - z, 0.018);
        b.face(sea, [p(0.31, 0.36), p(0.31, 1.28), p(0.22, 1.28), p(0.22, 0.36)]);
        for (let k = 0; k < 3; k++) {
          const a = (k + 1) * Math.PI / 8;
          const leaf = (u: number, d: number) => p(0.39 + Math.sin(a) * u + Math.cos(a) * d,
            0.43 + Math.cos(a) * u - Math.sin(a) * d);
          b.face(k === 1 ? sea : honey, [leaf(0.09, 0), leaf(0.47, -0.08), leaf(k === 1 ? 0.97 : 0.67, 0),
            leaf(0.47, 0.08)], [0.57, 1.32, 1, 0.75]);
        }
      }
    }
  }

  // Run one border against the inner faces of the three parapets. Never
  // put a stripe across an open join between slabs or the route home.
  const eastEdge = level.solids[castleSupport(93)].min[0];
  const southEdge = level.solids[castleSupport(94)].min[2];
  for (const piece of [92, 93, 94]) {
    const { min, max } = level.solids[castleSupport(piece)];
    const east = piece === 93, south = piece === 94;
    const length = east ? southEdge - min[2] : eastEdge - min[0];
    const at = (along: number, offset: number, y: number): Point => east
      ? [min[0] - offset, min[1] + y, min[2] + along]
      : [min[0] + along, min[1] + y, south ? min[2] - offset : max[2] + offset];
    // Mitre both eastern corners so the stonework meets without overlap.
    const strip = (inner: number, outer: number, lift: number, tint: number, shade?: number[]) =>
      b.face(tint, [at(east ? inner : 0, inner, lift), at(east ? outer : 0, outer, lift),
        at(length - outer, outer, lift), at(length - inner, inner, lift)], shade);
    strip(0, 0.51, 0.012, 0xe6d4b9, [0.48, 1.05, 1.05, 0.48]);
    strip(0.64, 0.94, 0.013, honey);
    strip(0.71, 0.87, 0.016, sea);
    // A shallow runoff channel, interrupted by small brass grilles.
    // Keep it inside the border and out of the homeward path.
    strip(1.27, 1.51, 0.012, 0xc09065, [1.25, 0.52, 0.52, 1.25]);
    strip(1.33, 1.46, 0.014, 0x927154);
    const drains = Math.round(length / 8.1);
    for (let i = 0; i < drains; i++) {
      const x = (i + 0.5) * length / drains;
      const grate = (pos: number, w: number, d: number, h: number, ink: number) =>
        b.face(ink, [at(pos - w, 1.4 - d, h), at(pos + w, 1.4 - d, h), at(pos + w, 1.4 + d, h),
          at(pos - w, 1.4 + d, h)], [0.61, 0.9, 1.24, 1]);
      grate(x, 0.43, 0.215, 0.017, 0xad7842);
      grate(x, 0.38, 0.16, 0.021, 0x37464a);
      for (let j = -2; j <= 2; j++) grate(x + j * 0.13, 0.025, 0.162, 0.025, honey);
    }
    const count = Math.round(length / 3.6);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * length / count;
      b.face(shell, [at(x - 0.28, 0.79, 0.02), at(x, 0.63, 0.02), at(x + 0.28, 0.79, 0.02),
        at(x, 0.95, 0.02)], [0.78, 1.13, 0.92, 1.2]);
    }
  }
  const hall = level.solids[castleSupport(55)];
  letter(b, stone, hall.max[1], hall.max[2] - 6.7);
}

// A stone wind rose, flat and matte. The long vanes point along the
// walls, echoing the feather shapes on the gallery's winged letter.
function compass(b: Tracer, stone: Tracer, [x, y, z]: Point, radius: number, great: boolean) {
  const p = (a: number, r: number, h: number): Point =>
    [x + Math.sin(a * Math.PI / 8) * r * radius, y + h, z + Math.cos(a * Math.PI / 8) * r * radius];
  const n = great ? 16 : 8, step = 16 / n;
  for (let i = 0; i < 16; i += step) {
    const j = i + step;
    stone.face(i % 2 ? 0xffe1b2 : 0xffefcf, [p(0, 0, 0.014), p(i, 0.89, 0.014), p(j, 0.89, 0.014)], [0.88, 1.06, 0.94]);
    b.face(i % 4 ? sea : 0x316661, [p(i, 0.89, 0.014), p(i, 1, 0.014), p(j, 1, 0.014), p(j, 0.89, 0.014)], [0.7, 1.18, 0.92, 1]);
    b.face(honey, [p(i, 1, 0.014), p(i, 1.037, 0.014), p(j, 1.037, 0.014), p(j, 1, 0.014)]);
  }
  for (let i = 0; i < 16; i += 2) {
    const major = i % 4 === 0;
    // Cut brass pointers into the blue rim. A second, finer course
    // joins the tips of the four short vanes on the larger landing.
    const rim = major ? 0.123 : 0.085;
    b.face(shell, [p(i - 0.19, 0.93, 0.022), p(i, 0.93 - rim, 0.022),
      p(i + 0.19, 0.93, 0.022), p(i, 0.93 + rim, 0.022)], [0.57, 1.12, 1.34, 0.88]);
    if (great) {
      for (let k = i; k < i + 2; k++) {
        b.face(0xb9783a, [p(k, 0.6, 0.017), p(k, 0.626, 0.017), p(k + 1, 0.626, 0.017), p(k + 1, 0.6, 0.017)]);
      }
    }
    b.face(i % 4 ? honey : 0xecbb66, [p(i, 0, 0.026), p(i, 0.16, 0.026), p(i + 2, 0.16, 0.026)], [1.41, 0.86, 1.04]);
    const head = p(i, major ? 0.89 : 0.61, 0.021), foot = p(i, 0.09, 0.021);
    for (const s of [-1, 1]) b.face(major ? sea : honey, [foot, p(i + s, 0.29, 0.021), head],
      s === 1 ? [1.24, 1.5, 0.99] : [0.46, 0.89, 0.6]);
  }
}

// Matte stone and blue-green tesserae. The winged letter is flush with the
// paving, without the glow or upright silhouette of a pickup or a gate.
function letter(b: Tracer, stone: Tracer, y: number, z: number) {
  const p = (x: number, v: number, lift = 0.026): Point => [x, y + lift, z + v];
  const at = (j: number, r: number) => p(Math.sin(j * Math.PI / 16) * r, Math.cos(j * Math.PI / 16) * r, 0.018);
  for (let i = 0; i < 32; i++) {
    stone.face(i % 2 ? 0xf4d09b : 0xffe7c3, [p(0, 0, 0.018), at(i, 2.72), at(i + 1, 2.72)], [0.98, 1.12, 1.03]);
    for (const [inset, rim, ink] of [[2.72, 2.82, honey], [2.82, 3.06, sea], [3.06, 3.14, honey]]) {
      b.face(ink, [at(i, inset), at(i, rim), at(i + 1, rim), at(i + 1, inset)], [1, 0.85, 1, 1.2]);
    }
  }
  const atRim = (j: number, r: number) => p(Math.sin(j * Math.PI / 16) * r, Math.cos(j * Math.PI / 16) * r, 0.023);
  for (let i = 0; i < 32; i += 2) {
    b.face(shell, [atRim(i - 0.31, 2.94), atRim(i, 2.8), atRim(i + 0.31, 2.94), atRim(i, 3.08)], [0.48, 1, 1.2, 1.07]);
  }
  b.face(0x90582f, [p(-1, -0.7), p(-1, 0.7), p(1, 0.7), p(1, -0.7)]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const v = i * 0.34;
      b.face(sea, [p(s * 1.09, v - 0.31), p(s * (2.43 - v), 1.6 * v - 1.02),
        p(s * (2.16 - v), 1.5 * v - 0.55), p(s * 1.09, v)], [0.64, 1.4, 1, 0.87]);
    }
    b.face(0xf7cd80, [p(s * 0.91, -0.47, 0.032), p(s * 0.91, 0.61, 0.032), p(0, 0.61, 0.032), p(0, 0.27, 0.032)]);
  }
  b.face(shell, [p(-0.89, -0.62, 0.032), p(0, 0.11, 0.032), p(0.89, -0.62, 0.032)]);
}

export const towerDepth = (x: number) => 0.079 + 0.108 * (1 - (x / 4.5) ** 2);

// A sloped water table under the long exposed walls. Everything returns
// into the vertical face, including the buttress caps. No flat ledges.
function foundations(stone: Tracer, level: Level) {
  for (const [id, east] of [[31, true], [34, false], [52, true], [58, true], [79, false]] as const) {
    const { min, max } = level.solids[castleSupport(id)];
    const length = east ? max[2] - (id === 52 ? level.solids[castleSupport(58)].max[2] : min[2]) : max[0] - min[0];
    const p = (u: number, v: number, d: number): Point => east ?
      [max[0] + d, v, max[2] - u] : [max[0] - u, v, min[2] - d];
    const block = (x: number, w: number, y: number, h: number, base: number, top: number,
      ink: number, sun: number[]) => {
      stone.face(ink, [p(x, y, base), p(x + w, y, base), p(x + w, y + h, top), p(x, y + h, top)], sun);
    };
    const n = Math.round(length / 1.46), w = length / n;
    for (let i = 0; i < n; i++) {
      block(w * i + 0.014, w - 0.028, 0, 0.48, 0.134, 0.106,
        i % 3 ? 0xe6c29c : 0xe3b686, [0.47, 0.57, 1.13, 1]);
      block(w * i + 0.008, w - 0.016, 0.48, 0.2, 0.146, 0.017, 0xffefce, [0.85, 0.94, 1.26, 1.12]);
    }
    if (id === 58 || id === 79) continue;
    const bays = Math.round(length / 5.4), stride = length / bays;
    for (let i = 0; i <= bays; i++) {
      const x = Math.min(length - 0.48, Math.max(0.48, i * stride));
      const head = id === 31 ? 2.94 : id === 52 ? 3.42 : 5.56;
      block(x - 0.46, 0.92, 0.042, 0.6, 0.181, 0.159, 0xefc49b, [0.47, 0.6, 0.92, 1]);
      block(x - 0.39, 0.78, 0.64, 0.18, 0.163, 0.121, shell, [0.7, 0.8, 1.27, 1.13]);
      const count = Math.round((head - 0.82) / 0.79);
      for (let j = 0; j < count; j++) {
        const h = (head - 0.82) / count;
        block(x - 0.32, 0.64, 0.82 + j * h, h - 0.023, 0.108, 0.127,
          j % 2 ? 0xffe6be : 0xffdda3, [0.74, 0.87, 1.17, 1.09]);
      }
      for (const s of [-1, 1]) {
        const a = x + s * 0.32;
        stone.face(0xac7e56, [p(a, 0.7, 0), p(a, 0.7, 0.13), p(a, head, 0.13), p(a, head, 0)]);
      }
      block(x - 0.4, 0.8, head - 0.27, 0.1, 0.151, 0.17, 0x448379, [0.57, 0.54, 1.2, 1.1]);
      block(x - 0.45, 0.9, head - 0.17, 0.19, 0.18, 0.024, shell, [0.81, 0.74, 1.3, 1.17]);
    }
  }
}

// A shallow cut in K01's east face. The two sides of each stroke catch
// different amounts of light, with the same grain as the other carvings.
function flights(stone: Tracer, wall: number) {
  for (const [z, y, scale] of [[-13.96, 5.34, 1], [-15.82, 4.01, 0.75], [-17.18, 2.89, 0.55]]) {
    let depth = 0.01;
    // A tapered chisel stroke along a quadratic curve, in the wall plane.
    const stroke = (u: number, v: number, a: number, b: number, x: number, h: number, width: number) => {
      depth += 0.002; // Keep the crossing cuts stable at the shoulder.
      const point = (x: number, h: number): Point => [wall + depth, y + h * scale, z - x * scale];
      const section = (t: number) => {
        const s = 1 - t, dx = s * (a - u) + t * (x - a), dy = s * (b - v) + t * (h - b);
        const d = width * (1 - t * t) / Math.hypot(dx, dy);
        const p = s * s * u + 2 * s * t * a + t * t * x, q = s * s * v + 2 * s * t * b + t * t * h;
        return [-1, 0, 1].map(k => point(p - k * dy * d, q + k * dx * d));
      };
      let start = section(0);
      const steps = width < 0.06 ? 6 : 3;
      for (let i = 1; i <= steps; i++) {
        const end = section(i / steps);
        for (const side of [0, 1]) {
          const face = [start[side], end[side], start[side + 1]];
          if (i !== steps) face.splice(2, 0, end[side + 1]);
          stone.face(side ? 0xb58a6b : 0xffebcf, face, side ? [0.94, 0.97, 1.11, 1.08] : [1.17, 1.21, 1.07, 1.01]);
        }
        start = end;
      }
    };
    stroke(0, 0, 0.58, 0.37, 1.79, 0.22, 0.135);
    stroke(0, 0, -0.27, -0.62, 0.16, -1.18, 0.126);
    stroke(0, 0, 0.43, -0.23, 0.94, -0.83, 0.138);
    stroke(0, 0, -0.11, 0.21, -0.48, 0.29, 0.119);
    stroke(0.09, -0.58, 0.41, -2.06, (18.57 + z) / scale, (1.55 - y) / scale, 0.049);
  }
}

// Limestone under the smooth enamel, laid one course at a time. On the
// convex front the pale blocks follow the same bow as the window reveals.
export function dressTerraces(stone: Tracer, level: Level) {
  foundations(stone, level);
  flights(stone, level.solids[1].max[0]);
  const stonework = (left: number, right: number, rows: number[], plane: (x: number) => number) => {
    const count = Math.round((right - left) / 1.32);
    const step = (right - left) / count;
    for (let j = 1; j < rows.length; j++) {
      const offset = j % 2 === 0 ? 0.5 : 0;
      for (let i = 0; i < count + offset; i++) {
        const a = Math.max(left, left + step * (i - offset)) + 0.018;
        const b = Math.min(right, left + step * (i + 1 - offset)) - 0.018;
        const low = rows[j - 1] + 0.02, high = rows[j] - 0.016;
        const ink = [0xffedc9, 0xffe9be, 0xfce7c3, 0xffefcb, 0xfce3b7][(i * 3 + j * 2) % 5];
        stone.face(ink, [[a, low, plane(a)], [b, low, plane(b)], [b, high, plane(b)], [a, high, plane(a)]],
          [0.84, 0.91, 1.12, 1.06]);
      }
    }
  };
  stonework(-4.5, 4.5, [11.38, 12.12, 12.43, 13.19, 13.95, 14.8], x => -33 + towerDepth(x) + 0.01);
  for (const [a, b] of [[-13, 7], [10, 13]]) {
    stonework(a, b, [8.37, 9.03, 9.69, 10.1], () => -19.973);
  }

  // Paired brackets below the coping break up the long faces of the
  // north wall, leaving the open arch, parapets and wall walk untouched.
  const { min, max } = level.solids[castleSupport(34)];
  for (const sign of [-1, 1]) {
    const z = sign > 0 ? max[2] : min[2];
    for (let j = 0; j < 6; j++) {
      const mid = min[0] + (j + 0.5) * (max[0] - min[0]) / 6;
      for (const x of [mid - 0.26, mid + 0.26]) {
        const p = (u: number, drop: number, relief: number): Point =>
          [x + u * sign, max[1] - drop, z + relief * sign];
        stone.face(0xe6bd83, [p(-0.11, 1.14, 0.035), p(0.11, 1.14, 0.035), p(0.17, 0.59, 0.18), p(-0.17, 0.59, 0.18)],
          [0.52, 0.64, 1.15, 1.08]);
        for (const s of [-1, 1]) {
          stone.face(0xb9804d, [p(s * 0.11, 1.14, 0.035), p(s * 0.17, 0.59, 0.18), p(s * 0.17, 0.59, 0), p(s * 0.11, 1.14, 0)]);
        }
      }
      stone.face(shell, [[mid - sign * 0.57, max[1] - 0.62, z + 0.184 * sign], [mid + sign * 0.57, max[1] - 0.62, z + 0.184 * sign],
        [mid + sign * 0.57, max[1] - 0.38, z + 0.016 * sign], [mid - sign * 0.57, max[1] - 0.38, z + 0.016 * sign]], [0.59, 0.62, 1.19, 1.14]);
    }
  }
}
