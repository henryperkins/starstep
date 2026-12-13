import type { Aabb } from "@/game/sim";

export type Vec3 = { x: number; y: number; z: number };

export type CameraFrustum = {
  fovDeg: number;
  aspect: number;
  near: number;
  pad?: number;
};

export type SolidLike = {
  min: [number, number, number];
  max: [number, number, number];
  move?: unknown;
  ox: number;
  oy: number;
  oz: number;
};

export type LandingHit = { y: number; drop: number };

export type NearRect = {
  center: Vec3;
  right: Vec3;
  up: Vec3;
  normal: Vec3;
  halfW: number;
  halfH: number;
  corners: [Vec3, Vec3, Vec3, Vec3];
};

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function normalize(v: Vec3, fallback: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-6) return { ...fallback };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cameraBasis(forward: Vec3, fallbackDir: Vec3 = { x: 0, y: 0, z: -1 }) {
  const f = normalize(forward, normalize(fallbackDir, { x: 0, y: 0, z: -1 }));
  const r = Math.abs(f.y) > 0.999
    ? { x: 1, y: 0, z: 0 }
    : normalize(cross(f, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 });
  const u = normalize(cross(r, f), { x: 0, y: 1, z: 0 });
  return { f, r, u };
}

/** Compute the camera near-plane rectangle in world space. */
export function nearPlaneRect(
  eye: Vec3,
  target: Vec3,
  frustum: CameraFrustum,
  fallbackDir: Vec3 = { x: 0, y: 0, z: -1 },
): NearRect {
  const pad = frustum.pad ?? 0.03;
  const hh0 = frustum.near * Math.tan((frustum.fovDeg * Math.PI) / 360);
  const hw0 = hh0 * Math.max(0.01, frustum.aspect);
  const halfH = hh0 + pad;
  const halfW = hw0 + pad;
  const { f, r, u } = cameraBasis(
    { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z },
    fallbackDir,
  );
  const center: Vec3 = {
    x: eye.x + f.x * frustum.near,
    y: eye.y + f.y * frustum.near,
    z: eye.z + f.z * frustum.near,
  };
  const corner = (sx: number, sy: number): Vec3 => ({
    x: center.x + r.x * sx * halfW + u.x * sy * halfH,
    y: center.y + r.y * sx * halfW + u.y * sy * halfH,
    z: center.z + r.z * sx * halfW + u.z * sy * halfH,
  });
  return {
    center,
    right: r,
    up: u,
    normal: f,
    halfW,
    halfH,
    corners: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
  };
}

export function nearPlaneCorners(
  eye: Vec3,
  target: Vec3,
  frustum: CameraFrustum,
  fallbackDir?: Vec3,
): [Vec3, Vec3, Vec3, Vec3] {
  return nearPlaneRect(eye, target, frustum, fallbackDir).corners;
}

/** Rebuild a NearRect from 4 ordered corners [BL, BR, TR, TL] (e.g. unprojected from Three.js NDC). */
export function nearRectFromCorners(corners: [Vec3, Vec3, Vec3, Vec3]): NearRect {
  const [c0, c1, c2, c3] = corners;
  const center: Vec3 = {
    x: (c0.x + c1.x + c2.x + c3.x) * 0.25,
    y: (c0.y + c1.y + c2.y + c3.y) * 0.25,
    z: (c0.z + c1.z + c2.z + c3.z) * 0.25,
  };
  const rightVec: Vec3 = {
    x: (c1.x - c0.x + (c2.x - c3.x)) * 0.25,
    y: (c1.y - c0.y + (c2.y - c3.y)) * 0.25,
    z: (c1.z - c0.z + (c2.z - c3.z)) * 0.25,
  };
  const upVec: Vec3 = {
    x: (c3.x - c0.x + (c2.x - c1.x)) * 0.25,
    y: (c3.y - c0.y + (c2.y - c1.y)) * 0.25,
    z: (c3.z - c0.z + (c2.z - c1.z)) * 0.25,
  };
  const halfW = Math.hypot(rightVec.x, rightVec.y, rightVec.z);
  const halfH = Math.hypot(upVec.x, upVec.y, upVec.z);
  const right = normalize(rightVec, { x: 1, y: 0, z: 0 });
  const up = normalize(upVec, { x: 0, y: 1, z: 0 });
  const normal = normalize(cross(up, right), { x: 0, y: 0, z: -1 });
  return { center, right, up, normal, halfW, halfH, corners };
}

/** Exact 10-axis SAT test between a 3D near-plane rectangle and an axis-aligned solid box. */
export function nearRectIntersectsAabb(rect: NearRect, box: Aabb): boolean {
  const bcx = (box.minX + box.maxX) * 0.5;
  const bcy = (box.minY + box.maxY) * 0.5;
  const bcz = (box.minZ + box.maxZ) * 0.5;
  const bex = (box.maxX - box.minX) * 0.5;
  const bey = (box.maxY - box.minY) * 0.5;
  const bez = (box.maxZ - box.minZ) * 0.5;
  const dx = rect.center.x - bcx;
  const dy = rect.center.y - bcy;
  const dz = rect.center.z - bcz;
  const hux = rect.right.x * rect.halfW;
  const huy = rect.right.y * rect.halfW;
  const huz = rect.right.z * rect.halfW;
  const hvx = rect.up.x * rect.halfH;
  const hvy = rect.up.y * rect.halfH;
  const hvz = rect.up.z * rect.halfH;

  const separated = (ax: number, ay: number, az: number) => {
    if (ax * ax + ay * ay + az * az < 1e-12) return false;
    const dist = Math.abs(dx * ax + dy * ay + dz * az);
    const rBox = bex * Math.abs(ax) + bey * Math.abs(ay) + bez * Math.abs(az);
    const rRect =
      Math.abs(hux * ax + huy * ay + huz * az) + Math.abs(hvx * ax + hvy * ay + hvz * az);
    return dist > rBox + rRect;
  };

  if (separated(1, 0, 0) || separated(0, 1, 0) || separated(0, 0, 1)) return false;
  if (separated(rect.normal.x, rect.normal.y, rect.normal.z)) return false;
  const { right: r, up: u } = rect;
  if (separated(0, -r.z, r.y) || separated(r.z, 0, -r.x) || separated(-r.y, r.x, 0)) return false;
  if (separated(0, -u.z, u.y) || separated(u.z, 0, -u.x) || separated(-u.y, u.x, 0)) return false;
  return true;
}

/** Build camera-clipping AABBs matching each solid body plus its 1.012x (static) / 1.02x (mover) rendered top cap. */
export function visualSolidBoxes(solids: readonly SolidLike[]): Aabb[] {
  const out: Aabb[] = [];
  for (const s of solids) {
    const minX = s.min[0] + s.ox;
    const minY = s.min[1] + s.oy;
    const minZ = s.min[2] + s.oz;
    const maxX = s.max[0] + s.ox;
    const maxY = s.max[1] + s.oy;
    const maxZ = s.max[2] + s.oz;
    out.push({ minX, minY, minZ, maxX, maxY, maxZ });
    const sx = s.max[0] - s.min[0];
    const sy = s.max[1] - s.min[1];
    const sz = s.max[2] - s.min[2];
    const topH = Math.min(0.22, sy * 0.5);
    const scale = s.move ? 1.02 : 1.012;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const hx = sx * scale * 0.5;
    const hz = sz * scale * 0.5;
    out.push({
      minX: cx - hx,
      minY: maxY - topH,
      minZ: cz - hz,
      maxX: cx + hx,
      maxY,
      maxZ: cz + hz,
    });
  }
  return out;
}

/** Find the highest safe physics collider directly beneath Pip's feet. */
export function landingSurface(
  pos: Vec3,
  halfY: number,
  boxes: readonly Aabb[],
  maxDrop = 18,
): LandingHit | null {
  const footY = pos.y - halfY;
  let bestY = -Infinity;
  for (const box of boxes) {
    if (pos.x < box.minX || pos.x > box.maxX || pos.z < box.minZ || pos.z > box.maxZ) continue;
    if (box.maxY > footY + 0.08) continue;
    if (footY - box.maxY > maxDrop) continue;
    if (box.maxY > bestY) bestY = box.maxY;
  }
  if (!Number.isFinite(bestY)) return null;
  return { y: bestY, drop: Math.max(0, footY - bestY) };
}

function expandBox(box: Aabb, minD: Vec3, maxD: Vec3, scale = 1): Aabb {
  return {
    minX: box.minX - maxD.x * scale,
    maxX: box.maxX - minD.x * scale,
    minY: box.minY - maxD.y * scale,
    maxY: box.maxY - minD.y * scale,
    minZ: box.minZ - maxD.z * scale,
    maxZ: box.maxZ - minD.z * scale,
  };
}

function maxScaleOutside(from: Vec3, box: Aabb, minD: Vec3, maxD: Vec3): number {
  let best = 0;
  if (from.x < box.minX && maxD.x > 1e-6) best = Math.max(best, (box.minX - from.x) / maxD.x);
  if (from.x > box.maxX && minD.x < -1e-6) best = Math.max(best, (from.x - box.maxX) / -minD.x);
  if (from.y < box.minY && maxD.y > 1e-6) best = Math.max(best, (box.minY - from.y) / maxD.y);
  if (from.y > box.maxY && minD.y < -1e-6) best = Math.max(best, (from.y - box.maxY) / -minD.y);
  if (from.z < box.minZ && maxD.z > 1e-6) best = Math.max(best, (box.minZ - from.z) / maxD.z);
  if (from.z > box.maxZ && minD.z < -1e-6) best = Math.max(best, (from.z - box.maxZ) / -minD.z);
  return Math.min(0.99, best * 0.95);
}

function wedgeBounds(dir: Vec3, frustum: CameraFrustum): { minD: Vec3; maxD: Vec3 } {
  const pad = frustum.pad ?? 0.03;
  const origin: Vec3 = { x: 0, y: 0, z: 0 };
  const rect = nearPlaneRect(origin, { x: -dir.x, y: -dir.y, z: -dir.z }, frustum);
  let minX = -pad;
  let maxX = pad;
  let minY = -pad;
  let maxY = pad;
  let minZ = -pad;
  let maxZ = pad;
  for (const c of rect.corners) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
    if (c.z < minZ) minZ = c.z;
    if (c.z > maxZ) maxZ = c.z;
  }
  return {
    minD: { x: minX, y: minY, z: minZ },
    maxD: { x: maxX, y: maxY, z: maxZ },
  };
}

function isCameraClear(
  eye: Vec3,
  from: Vec3,
  boxes: readonly Aabb[],
  frustum: CameraFrustum,
  fallbackDir: Vec3,
) {
  for (const box of boxes) {
    if (contains(eye, box)) return false;
  }
  const rect = nearPlaneRect(eye, from, frustum, fallbackDir);
  for (const box of boxes) {
    if (nearRectIntersectsAabb(rect, box)) return false;
  }
  return true;
}

export function sightlineClear(from: Vec3, eye: Vec3, boxes: readonly Aabb[]): boolean {
  const dx = eye.x - from.x;
  const dy = eye.y - from.y;
  const dz = eye.z - from.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-5) return true;
  const dir: Vec3 = { x: dx / len, y: dy / len, z: dz / len };
  for (const box of boxes) {
    const t = rayAabb(from, dir, box, len);
    if (t !== null && t >= 0 && t < len - 1e-4) return false;
  }
  return true;
}

function tryPushOut(
  candidate: Vec3,
  from: Vec3,
  boxes: readonly Aabb[],
  probeFrustum: CameraFrustum,
  exactFrustum: CameraFrustum,
  fallbackDir: Vec3,
  eps: number,
): Vec3 | null {
  let pos: Vec3 = { ...candidate };
  for (let iter = 0; iter < 6; iter++) {
    const rect = nearPlaneRect(pos, from, probeFrustum, fallbackDir);
    let blocker: Aabb | null = null;
    for (const box of boxes) {
      if (contains(pos, box) || nearRectIntersectsAabb(rect, box)) {
        blocker = box;
        break;
      }
    }
    if (!blocker) break;
    let rMinX = pos.x;
    let rMaxX = pos.x;
    let rMinY = pos.y;
    let rMaxY = pos.y;
    let rMinZ = pos.z;
    let rMaxZ = pos.z;
    for (const c of rect.corners) {
      if (c.x < rMinX) rMinX = c.x;
      if (c.x > rMaxX) rMaxX = c.x;
      if (c.y < rMinY) rMinY = c.y;
      if (c.y > rMaxY) rMaxY = c.y;
      if (c.z < rMinZ) rMinZ = c.z;
      if (c.z > rMaxZ) rMaxZ = c.z;
    }
    const moves: { delta: Vec3; dist: number }[] = [
      { delta: { x: -(rMaxX - blocker.minX + eps), y: 0, z: 0 }, dist: Math.max(0, rMaxX - blocker.minX + eps) },
      { delta: { x: blocker.maxX - rMinX + eps, y: 0, z: 0 }, dist: Math.max(0, blocker.maxX - rMinX + eps) },
      { delta: { x: 0, y: -(rMaxY - blocker.minY + eps), z: 0 }, dist: Math.max(0, rMaxY - blocker.minY + eps) },
      { delta: { x: 0, y: blocker.maxY - rMinY + eps, z: 0 }, dist: Math.max(0, blocker.maxY - rMinY + eps) },
      { delta: { x: 0, y: 0, z: -(rMaxZ - blocker.minZ + eps) }, dist: Math.max(0, rMaxZ - blocker.minZ + eps) },
      { delta: { x: 0, y: 0, z: blocker.maxZ - rMinZ + eps }, dist: Math.max(0, blocker.maxZ - rMinZ + eps) },
    ];
    moves.sort((a, b) => a.dist - b.dist);
    let moved = false;
    for (const move of moves) {
      if (move.dist <= 0) continue;
      const next: Vec3 = {
        x: pos.x + move.delta.x,
        y: pos.y + move.delta.y,
        z: pos.z + move.delta.z,
      };
      if (Math.hypot(next.x - from.x, next.y - from.y, next.z - from.z) < 1e-3) continue;
      if (boxes.some((b) => contains(next, b))) continue;
      if (!sightlineClear(from, next, boxes)) continue;
      pos = next;
      moved = true;
      break;
    }
    if (!moved) break;
  }
  if (
    Math.hypot(pos.x - from.x, pos.y - from.y, pos.z - from.z) >= 1e-3 &&
    isCameraClear(pos, from, boxes, exactFrustum, fallbackDir)
  ) {
    return pos;
  }
  return null;
}

/**
 * Fallback when no position along the chase ray clears a grazing solid (e.g., a parallel side wall
 * spanning the entire ray). Resolves axial push-outs away from blocking faces; retries with exact
 * frustum bounds in tight solvable gaps; if physically narrower than the near plane (an impossible
 * slit), returns the eye-safe ray position.
 */
function resolveNoClearRay(
  candidate: Vec3,
  from: Vec3,
  boxes: readonly Aabb[],
  frustum: CameraFrustum,
  exactFrustum: CameraFrustum,
  fallbackDir: Vec3,
): Vec3 {
  const pushFrustum: CameraFrustum = { ...frustum, pad: frustum.pad ?? 0.03 };
  const padded = tryPushOut(candidate, from, boxes, pushFrustum, exactFrustum, fallbackDir, 0.005);
  if (padded) return padded;
  const exact = tryPushOut(candidate, from, boxes, exactFrustum, exactFrustum, fallbackDir, 0.002);
  if (exact) return exact;
  if (!boxes.some((b) => contains(candidate, b))) return candidate;
  return escapeOrigin(from, candidate, boxes);
}

/** Pull a chase camera in front of the first solid between the subject and the desired point. */
export function clipView(
  from: Vec3,
  to: Vec3,
  boxes: readonly Aabb[],
  frustum?: CameraFrustum,
): Vec3 {
  if (boxes.some((box) => contains(from, box))) return escapeOrigin(from, to, boxes);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return { ...to };
  const inv = 1 / len;
  const dir: Vec3 = { x: dx * inv, y: dy * inv, z: dz * inv };
  let bestCenter = len;
  for (const box of boxes) {
    const t = rayAabb(from, dir, box, bestCenter);
    if (t !== null && t >= 0 && t < bestCenter) bestCenter = t;
  }
  if (bestCenter <= 1e-4) return escapeOrigin(from, to, boxes);

  let placeCenter = len;
  if (bestCenter < len - 1e-4) {
    const margin = 0.28;
    let place = bestCenter - margin;
    if (place < 0.05) place = Math.min(bestCenter * 0.35, Math.max(0, bestCenter - 0.02));
    if (!(place < bestCenter) || place <= 0) place = bestCenter * 0.5;
    placeCenter = Math.min(place, len);
  }

  const pointAt = (t: number): Vec3 => ({
    x: from.x + dir.x * t,
    y: from.y + dir.y * t,
    z: from.z + dir.z * t,
  });

  if (!frustum) return pointAt(placeCenter);

  const { minD, maxD } = wedgeBounds(dir, frustum);
  let bestExpanded = len;
  for (const box of boxes) {
    const expanded = expandBox(box, minD, maxD, 1);
    if (!contains(from, expanded)) {
      const t = rayAabb(from, dir, expanded, bestExpanded);
      if (t !== null && t > 1e-4 && t < bestExpanded) bestExpanded = t;
    } else {
      const scale = maxScaleOutside(from, box, minD, maxD);
      if (scale > 1e-4) {
        const reduced = expandBox(box, minD, maxD, scale);
        const t = rayAabb(from, dir, reduced, bestExpanded);
        if (t !== null && t > 1e-4 && t < bestExpanded) bestExpanded = t;
      }
    }
  }

  const maxSafeT = bestCenter < len - 1e-4 ? Math.max(bestCenter * 0.5, bestCenter - 0.005) : len;
  const minPlace = Math.min(len, 0.02, bestCenter * 0.5);
  let place = placeCenter;
  if (bestExpanded < len - 1e-4) {
    place = Math.min(place, Math.max(minPlace, bestExpanded - 0.01));
  }
  place = Math.max(minPlace, Math.min(place, maxSafeT));

  const exactFrustum: CameraFrustum = { ...frustum, pad: 0 };
  const fallbackDir: Vec3 = { x: -dir.x, y: -dir.y, z: -dir.z };
  const candidate = pointAt(place);
  if (isCameraClear(candidate, from, boxes, exactFrustum, fallbackDir)) return candidate;

  if (isCameraClear(pointAt(minPlace), from, boxes, exactFrustum, fallbackDir)) {
    let lo = minPlace;
    let hi = place;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) * 0.5;
      if (isCameraClear(pointAt(mid), from, boxes, exactFrustum, fallbackDir)) lo = mid;
      else hi = mid;
    }
    return pointAt(lo);
  }

  return resolveNoClearRay(candidate, from, boxes, frustum, exactFrustum, fallbackDir);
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
export function cameraFrame(
  from: Vec3,
  base: Vec3,
  offset: Vec3,
  boxes: readonly Aabb[],
  frustum?: CameraFrustum,
) {
  const safe = clipView(from, base, boxes, frustum);
  const shown =
    offset.x === 0 && offset.y === 0 && offset.z === 0
      ? { ...safe }
      : clipView(from, { x: safe.x + offset.x, y: safe.y + offset.y, z: safe.z + offset.z }, boxes, frustum);
  return { base: safe, shown };
}

function contains(point: Vec3, box: Aabb) {
  return (
    point.x >= box.minX &&
    point.x <= box.maxX &&
    point.y >= box.minY &&
    point.y <= box.maxY &&
    point.z >= box.minZ &&
    point.z <= box.maxZ
  );
}

// When the look target is inside geometry, a normal near-side ray clip is
// undefined. Find the closest clear axial exit, including overlapping boxes.
// This is a conservative recovery position, not a guarantee of target visibility.
function escapeOrigin(from: Vec3, desired: Vec3, boxes: readonly Aabb[]): Vec3 {
  const margin = 0.28;
  const directions = [
    { x: 1, y: 0, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: -1, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0, y: 0, z: -1 },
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
      const exit =
        dir.x > 0
          ? box.maxX - from.x
          : dir.x < 0
            ? from.x - box.minX
            : dir.y > 0
              ? box.maxY - from.y
              : dir.y < 0
                ? from.y - box.minY
                : dir.z > 0
                  ? box.maxZ - from.z
                  : from.z - box.minZ;
      if (exit >= 0) ranges.push({ enter, exit });
    }
    ranges.sort((a, b) => a.enter - b.enter);
    let distance = margin;
    for (const range of ranges) {
      if (range.enter > distance) break;
      distance = Math.max(distance, range.exit + margin);
    }
    const point = {
      x: from.x + dir.x * distance,
      y: from.y + dir.y * distance,
      z: from.z + dir.z * distance,
    };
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
