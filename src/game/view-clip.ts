import type { Aabb } from "@/game/sim";

export type Vec3 = { x: number; y: number; z: number };

/** Pull a chase camera in front of the first solid between the subject and the desired point. */
export function clipView(from: Vec3, to: Vec3, boxes: Aabb[]): Vec3 {
  if (boxes.some((box) => contains(from, box))) return escapeOrigin(from, to, boxes);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return { ...to };
  const inv = 1 / len;
  const dir = { x: dx * inv, y: dy * inv, z: dz * inv };
  let best = len;
  for (const box of boxes) {
    const t = rayAabb(from, dir, box, best);
    if (t !== null && t > 1e-3 && t < best) best = t;
  }
  if (best >= len - 1e-4) return { ...to };
  const margin = 0.28;
  let place = best - margin;
  if (place < 0.05) place = Math.min(best * 0.35, Math.max(0, best - 0.02));
  if (!(place < best)) place = Math.max(0, best - 0.02);
  place = Math.min(place, len);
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

// Keep the smoothed base independent of transient presentation offsets.
export function cameraFrame(from: Vec3, base: Vec3, offset: Vec3, boxes: Aabb[]) {
  const safe = clipView(from, base, boxes);
  const shown = clipView(from, { x: safe.x + offset.x, y: safe.y + offset.y, z: safe.z + offset.z }, boxes);
  return { base: safe, shown };
}

function contains(point: Vec3, box: Aabb) {
  return point.x >= box.minX && point.x <= box.maxX &&
    point.y >= box.minY && point.y <= box.maxY &&
    point.z >= box.minZ && point.z <= box.maxZ;
}

// When the look target is inside geometry, a normal near-side ray clip is
// undefined. Find the closest clear axial exit, including overlapping boxes.
// This is a conservative recovery position, not a guarantee of target visibility.
function escapeOrigin(from: Vec3, desired: Vec3, boxes: Aabb[]): Vec3 {
  const margin = 0.28;
  const directions = [
    { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
    { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
  ];
  let result = from;
  let closest = Infinity;
  let desiredDistance = Infinity;
  for (const dir of directions) {
    const ranges = [];
    for (const box of boxes) {
      const enter = rayAabb(from, dir, box, Infinity);
      if (enter === null) continue;
      // The reverse distance is not needed: the far slab in this axial direction
      // is the exact exit coordinate because the two other coordinates are fixed.
      const exit = dir.x > 0 ? box.maxX - from.x : dir.x < 0 ? from.x - box.minX :
        dir.y > 0 ? box.maxY - from.y : dir.y < 0 ? from.y - box.minY :
        dir.z > 0 ? box.maxZ - from.z : from.z - box.minZ;
      if (exit >= 0) ranges.push({ enter, exit });
    }
    ranges.sort((a, b) => a.enter - b.enter);
    let distance = margin;
    for (const range of ranges) {
      if (range.enter > distance) break;
      distance = Math.max(distance, range.exit + margin);
    }
    const point = { x: from.x + dir.x * distance, y: from.y + dir.y * distance, z: from.z + dir.z * distance };
    if (boxes.some((box) => contains(point, box))) continue;
    const toDesired = Math.hypot(point.x - desired.x, point.y - desired.y, point.z - desired.z);
    if (distance < closest - 1e-6 || (Math.abs(distance - closest) < 1e-6 && toDesired < desiredDistance)) {
      closest = distance;
      desiredDistance = toDesired;
      result = point;
    }
  }
  return result;
}
