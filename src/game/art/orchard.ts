import * as T from "three";
import { Inlay, turn, type Point } from "@/game/art/inlay";
import type { Level } from "../levels";
import { seedStream } from "@/game/presentation";

export function wheat(b: Inlay, x: number, y: number, z: number, r: number, a: number, ink: number, light: number) {
  const site = (u: number, v: number): Point =>
    [x + (Math.cos(a) * u - Math.sin(a) * v) * r, y + (Math.sin(a) * u + Math.cos(a) * v) * r, z];
  const foot = site(0, 0), tip = site(1, 0), rib = site(0.49, -0.02);
  b.quad(foot, site(0.32, -0.17), site(0.67, -0.135), tip, ink);
  b.tri(foot, tip, site(0.45, 0.169), light, light, ink);
  b.tri([rib[0], rib[1], z + 0.002], site(0.24, 0.079), tip, light, ink, light);
}

export function summit(b: Inlay, level: Level) {
  const goal = level.stars.find(s => s.id === "meadow-summit");
  const base = level.returnPortal && level.solids[level.returnPortal.supportIndex];
  if (!goal || !base) return;
  // A wreath mown into the existing turf, leaving the way home open.
  b.at("top", goal.x, base.max[1], goal.z);
  for (const side of [-1, 1]) {
    const root = side < 0 ? Math.PI : 0;
    b.rim(0, 0, 1.122, 1.164, 0.006, 0x42692e, 18, root - 1.09, 2.18);
    for (let i = 0; i < 11; i++) {
      const a = root + side * (i - 5.08) * 0.205;
      for (const out of [-1, 1]) {
        wheat(b, Math.cos(a) * 1.14, Math.sin(a) * 1.14, 0.008,
          out < 0 ? 0.262 : 0.325, a + side * (Math.PI / 2 - out * 0.826),
          out < 0 ? 0x5e8232 : 0x497330, out < 0 ? 0xb4ca49 : 0xe4d565);
      }
    }
  }
}

export function meadowStripes(b: Inlay, level: Level) {
  for (const mark of level.props) {
    if (mark.k !== "marker" || mark.kind !== "stripe") continue;
    // Never widen a takeoff cue along the axis of travel.
    b.at("top", mark.x, mark.y, mark.z);
    b.rect(0, 0, 1.7, 0.12, 0.011, 0x2e2b35);
    b.rect(0, 0, 1.658, 0.085, 0.013, 0xffeda5);
    for (const s of [-1, 1]) {
      b.rect(s * 0.44, 0, 0.54, 0.038, 0.015, 0x216368);
      b.jewel(s * 0.767, 0, 0.043, 0.033, 0.015, 0x4c351d, 0x4c351d);
      b.quad([0, -0.019, 0.017], [s * 0.114, -0.038, 0.017], [s * 0.096, 0, 0.017],
        [0, 0.041, 0.017], 0x162f3a);
    }
  }
}

// Fold the top few blades of the grass kit into clumps on the verge.
// The large shadows, collection lines and the Timber catch stay open.
export function fringe(level: Level, light: boolean) {
  const random = seedStream(431);
  const b = new Inlay();
  for (let i = 0; i < 9; ++i) {
    const a = i * 2.41;
    const c = Math.cos(a), s = Math.sin(a), d = i / 9;
    const site = (u: number, v: number, w: number): Point => [u * c - w * s, v, u * s + w * c];
    const base = site(0.029, 0, 0), elbow = site(0.037 + 0.098 * d, 0.13 - 0.066 * d, 0);
    const left = site(0.052 + 0.088 * d, 0.093 - 0.04 * d, -0.037);
    const right = site(0.046 + 0.089 * d, 0.11 - 0.059 * d, 0.027);
    const end = site(0.084 + 0.146 * d, 0.194 - d * 0.135, 0.047);
    const lit = i % 3 ? 0xb9d95e : 0xf4da64;
    b.tri(base, left, elbow, 0x2c502c, 0x7ca134, 0x8ab64a);
    b.tri(left, end, elbow, 0x80a527, lit, 0x98c537);
    b.tri(base, elbow, right, 0x30592f, 0x749a35, 0x668e39);
    b.tri(elbow, end, right, 0x759c38, lit, 0x67932e);
  }
  const matrix = new T.Object3D();
  const points: T.Matrix4[] = [];
  const grass = level.solids.filter(s => s.mat === "grass" && !s.move);
  for (const { min, max } of grass) {
    if (min[0] >= 12) continue;
    for (let side = 0; side < 4; ++side) {
      const xLine = side % 2 === 0;
      const index = xLine ? 0 : 2;
      const length = max[index] - min[index];
      for (let i = 0.48; i < length - 0.38; i += 0.45 + random() * 1.26) {
        if (light && random() < 0.53) continue;
        const border = 0.32 + random() ** 2 * 0.45;
        const x = xLine ? min[0] + i : side === 1 ? min[0] + border : max[0] - border;
        const z = !xLine ? min[2] + i : side === 0 ? min[2] + border : max[2] - border;
        if ((Math.abs(x) < 1.8 && z > -19) || (x > 8.8 && x < 10.5) || x > 11.4) continue;
        if (grass.some(other => other.max[1] > max[1] && other.min[0] <= x && other.max[0] >= x &&
          other.min[2] <= z && other.max[2] >= z)) continue;
        matrix.position.set(x, max[1] + 0.002, z);
        matrix.rotation.y = random() * turn;
        matrix.scale.setScalar(0.59 + 0.64 * random());
        matrix.updateMatrix();
        points.push(matrix.matrix.clone());
      }
    }
  }
  const mesh = new T.InstancedMesh(b.geometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), points.length);
  points.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.name = "turf-fringe";
  return mesh;
}
