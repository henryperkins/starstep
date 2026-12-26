import { castleSupport } from "@/game/content/castle";
import type { Level } from "@/game/levels";

type Point = [number, number, number];
type Tracer = { face: (ink: number, points: Point[], shade?: number[]) => void };

const joint = 0xc8ac88, honey = 0xd69c53, sea = 0x497a77, shell = 0xffe6b2;

// A shallow inlay in the existing limestone, borrowed by the garden's enamel
// batch. Make both the joints and border follow the real top of each run.
export function terraceInlay(b: Tracer, level: Level) {
  for (const piece of [1, 2, 25, 26, 27, 29, 30, 31, 33, 34, 35, 36, 37, 38, 39, 40, 46, 55, 56, 57, 58, 79, 82]) {
    const { min, max } = level.solids[piece < 17 ? piece : castleSupport(piece)];
    const w = max[0] - min[0], d = max[2] - min[2];
    const long = Math.max(w, d), wide = Math.min(w, d);
    const point = (u: number, v: number, h: number): Point =>
      [min[0] + (w > d ? u : v), max[1] + h, min[2] + (w > d ? v : u)];
    const tile = (x: number, y: number, end: number, far: number, ink: number, lift: number) =>
      b.face(ink, [point(x, y, lift), point(x, far, lift), point(end, far, lift), point(end, y, lift)]);
    const courses = Math.round(wide / 1.56), span = wide / courses;
    const count = Math.max(2, Math.round(long / 2.46)), step = long / count;
    for (let j = 0; j < courses; j++) {
      const z = j * span;
      if (j) tile(0, z - 0.017, long, z + 0.017, joint, 0.007);
      for (let k = 1; k < count + (j % 2); k++) {
        const x = (k - (j % 2) / 2) * step;
        tile(x - 0.019, z + 0.019, x + 0.019, z + span - 0.019, joint, 0.007);
      }
    }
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
