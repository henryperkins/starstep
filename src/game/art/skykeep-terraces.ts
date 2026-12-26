import { castleSupport } from "@/game/content/castle";
import type { Level } from "@/game/levels";

type Point = [number, number, number];
type Tracer = { face: (ink: number, points: Point[], shade?: number[]) => void };

const joint = 0xc8ac88, honey = 0xd69c53, sea = 0x497a77, shell = 0xffe6b2;

// A shallow inlay in the existing limestone, borrowed by the garden's enamel
// batch. Make both the joints and border follow the real top of each run.
export function terraceInlay(b: Tracer, level: Level) {
  for (const piece of [1, 2, 25, 26, 27, 29, 30, 31, 33, 34, 35, 36, 37, 38, 39, 40, 46, 55, 56, 57, 58, 79, 82, 87, 88, 89]) {
    const { min, max } = level.solids[piece < 17 ? piece : castleSupport(piece)];
    const w = max[0] - min[0], d = max[2] - min[2];
    const long = Math.max(w, d), wide = Math.min(w, d);
    const point = (u: number, v: number, h: number): Point =>
      [min[0] + (w > d ? u : v), max[1] + h, min[2] + (w > d ? v : u)];
    const tile = (x: number, y: number, end: number, far: number, ink: number, lift: number) =>
      b.face(ink, [point(x, y, lift), point(x, far, lift), point(end, far, lift), point(end, y, lift)]);
    // Broader slabs on the return walk keep the original trail legible.
    const ground = piece >= 87;
    const courses = Math.round(wide / (ground ? 2.38 : 1.56)), span = wide / courses;
    const count = Math.max(2, Math.round(long / (ground ? 3.52 : 2.46))), step = long / count;
    for (let j = 0; j < courses; j++) {
      const z = j * span;
      if (j) tile(0, z - 0.017, long, z + 0.017, joint, 0.007);
      for (let k = 1; k < count + (j % 2); k++) {
        const x = (k - (j % 2) / 2) * step;
        tile(x - 0.019, z + 0.019, x + 0.019, z + span - 0.019, joint, 0.007);
      }
    }
    if (ground) continue;
    // The two long rules leave the ends of adjacent walls open to the eye.
    for (const edge of [0.3, wide - 0.3]) {
      tile(0.03, edge - 0.082, long - 0.03, edge + 0.082, honey, 0.013);
      tile(0.03, edge - 0.048, long - 0.03, edge + 0.048, sea, 0.016);
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * step, p = (u: number, v: number) => point(x + u, edge + v, 0.02);
        b.face(shell, [p(-0.18, 0), p(0, 0.102), p(0.18, 0), p(0, -0.102)], [0.76, 1.1, 0.9, 1.2]);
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
    strip(0, 0.51, 0.009, 0xe6d4b9, [0.48, 1.05, 1.05, 0.48]);
    strip(0.64, 0.94, 0.013, honey);
    strip(0.71, 0.87, 0.016, sea);
    const count = Math.round(length / 3.6);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * length / count;
      b.face(shell, [at(x - 0.28, 0.79, 0.02), at(x, 0.63, 0.02), at(x + 0.28, 0.79, 0.02),
        at(x, 0.95, 0.02)], [0.78, 1.13, 0.92, 1.2]);
    }
  }
  const hall = level.solids[castleSupport(55)];
  letter(b, hall.max[1], hall.max[2] - 6.7);
}

// Matte stone and blue-green tesserae. The winged letter is flush with the
// paving, without the glow or upright silhouette of a pickup or a gate.
function letter(b: Tracer, y: number, z: number) {
  const p = (x: number, v: number, lift = 0.026): Point => [x, y + lift, z + v];
  const at = (j: number, r: number) => p(Math.sin(j * Math.PI / 16) * r, Math.cos(j * Math.PI / 16) * r, 0.018);
  for (let i = 0; i < 32; i++) {
    b.face(i % 2 ? 0xe7c793 : 0xf0d3a2, [p(0, 0, 0.018), at(i, 2.72), at(i + 1, 2.72)]);
    for (const [inset, rim, ink] of [[2.72, 2.82, honey], [2.82, 3.06, sea], [3.06, 3.14, honey]]) {
      b.face(ink, [at(i, inset), at(i, rim), at(i + 1, rim), at(i + 1, inset)], [1, 0.85, 1, 1.2]);
    }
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

// Limestone under the smooth enamel, laid one course at a time. On the
// convex front the pale blocks follow the same bow as the window reveals.
export function dressTerraces(stone: Tracer, level: Level) {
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
