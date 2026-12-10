import type { Aabb } from "@/game/sim";

export type Vec3 = { x: number; y: number; z: number };

/** Pull a chase camera in front of the first solid between the subject and the desired point. */
export function clipView(from: Vec3, to: Vec3, boxes: Aabb[]): Vec3 {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.2) return { ...to };
  const inv = 1 / len;
  const dir = { x: dx * inv, y: dy * inv, z: dz * inv };
  let best = len;
  for (const box of boxes) {
    const t = rayAabb(from, dir, box, best);
    if (t !== null && t > 0.2 && t < best) best = t;
  }
  if (best >= len) return { ...to };
  const place = Math.min(len, Math.max(0.2, best - 0.28));
  return { x: from.x + dir.x * place, y: from.y + dir.y * place, z: from.z + dir.z * place };
}

function rayAabb(origin: Vec3, dir: Vec3, box: Aabb, maxT: number) {
  let tmin = 0;
  let tmax = maxT;
  const o = [origin.x, origin.y, origin.z];
  const d = [dir.x, dir.y, dir.z];
  const mn = [box.minX, box.minY, box.minZ];
  const mx = [box.maxX, box.maxY, box.maxZ];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-6) {
      if (o[i] < mn[i] || o[i] > mx[i]) return null;
    } else {
      let t1 = (mn[i] - o[i]) / d[i];
      let t2 = (mx[i] - o[i]) / d[i];
      if (t1 > t2) {
        const s = t1;
        t1 = t2;
        t2 = s;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}
