import type { Solid } from "@/game/levels";

export const CLIMB_TUNE = {
  grabMaxRise: 1.65,
  hangFeet: 1.4,
  grabMinDrop: 0.6,
  hangHoldSeconds: 0.18,
  mantleSeconds: 0.24,
  mantleRise: 0.6,
  standInset: 0.05,
  regripSeconds: 0.22,
  climbUp: 3,
  climbDown: 3.6,
  climbSide: 2.4,
  pushThreshold: 0.6,
  axisDeadband: 0.35,
  lowerReach: 0.6,
  minClimbHeight: 2.4,
  minClimbDepth: 0.7,
};

/** Face names are the direction of the outward normal. */
export type Face = "+x" | "-x" | "+z" | "-z";
export const FACES: readonly Face[] = ["+x", "-x", "+z", "-z"];
export type Moves = Readonly<{ ledgeGrab: boolean; climb: boolean }>;

export const isAttached = (action: string): boolean =>
  action === "climb" || action === "ledge" || action === "mantle" || action === "lower";
export type Body = Readonly<{ halfX: number; halfY: number; gap: number; lift: number }>;
export type Box = { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number };
export type Vec = { x: number; y: number; z: number };

export function faceOf(nx: number, nz: number): Face {
  return nx !== 0 ? (nx > 0 ? "+x" : "-x") : (nz > 0 ? "+z" : "-z");
}

export function normalOf(face: Face): { nx: number; nz: number } {
  switch (face) {
    case "+x": return { nx: 1, nz: 0 };
    case "-x": return { nx: -1, nz: 0 };
    case "+z": return { nx: 0, nz: 1 };
    case "-z": return { nx: 0, nz: -1 };
  }
}

export function climbs(solid: { climb?: readonly Face[] }, nx: number, nz: number): boolean {
  return solid.climb?.includes(faceOf(nx, nz)) ?? false;
}

function facePose(box: Box, nx: number, nz: number, along: number, y: number, outward: number): Vec {
  if (nx !== 0) return { x: (nx > 0 ? box.maxX : box.minX) + nx * outward, y, z: along };
  return { x: along, y, z: (nz > 0 ? box.maxZ : box.minZ) + nz * outward };
}

export function hangPose(box: Box, nx: number, nz: number, along: number, body: Body): Vec {
  return facePose(box, nx, nz, along, box.maxY - CLIMB_TUNE.hangFeet + body.halfY, body.halfX + body.gap);
}

export function standPose(box: Box, nx: number, nz: number, along: number, body: Body): Vec {
  return facePose(box, nx, nz, along, box.maxY + body.halfY + body.lift, -body.halfX - CLIMB_TUNE.standInset);
}

export function mantlePose(hang: Vec, stand: Vec, t: number): Vec {
  if (t <= 0) return { ...hang };
  if (t >= 1) return { ...stand };
  const rise = CLIMB_TUNE.mantleRise;
  if (t <= rise) return { ...hang, y: hang.y + (stand.y - hang.y) * (t / rise) };
  const across = (t - rise) / (1 - rise);
  return { x: hang.x + (stand.x - hang.x) * across, y: stand.y, z: hang.z + (stand.z - hang.z) * across };
}

function overlaps(a: Box, b: Box): boolean {
  return a.minX < b.maxX && a.maxX > b.minX &&
    a.minY < b.maxY && a.maxY > b.minY && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** A conservative swept box for the straight vertical or horizontal grip transitions. */
function sweptBody(start: Vec, end: Vec, body: Body): Box {
  return {
    minX: Math.min(start.x, end.x) - body.halfX,
    maxX: Math.max(start.x, end.x) + body.halfX,
    minY: Math.min(start.y, end.y) - body.halfY,
    maxY: Math.max(start.y, end.y) + body.halfY,
    minZ: Math.min(start.z, end.z) - body.halfX,
    maxZ: Math.max(start.z, end.z) + body.halfX,
  };
}

export function fits(at: Vec, boxes: readonly Box[], body: Body): boolean {
  const bounds = sweptBody(at, at, body);
  return !boxes.some((box) => overlaps(bounds, box));
}

/** Prefer undoing a squeezed carry. Otherwise separate by at most one body height. */
export function resolveClearPose(at: Vec, boxes: readonly Box[], body: Body, previous?: Vec): Vec | null {
  if (fits(at, boxes, body)) return at;
  if (previous && fits(previous, boxes, body)) return previous;
  const occupied = sweptBody(at, at, body);
  const blockers = boxes.filter((box) => overlaps(occupied, box));
  const axes = [
    { axis: "x", min: "minX", max: "maxX", half: body.halfX },
    { axis: "y", min: "minY", max: "maxY", half: body.halfY },
    { axis: "z", min: "minZ", max: "maxZ", half: body.halfX },
  ] as const;
  let best: Vec | null = null;
  let distance = Infinity;
  for (const { axis, min, max, half } of axes) {
    const exits = blockers.map((box) => {
      const low = box[min] - half - body.gap;
      const high = box[max] + half + body.gap;
      // Retain the original side where it is known, even after a large carry.
      if (previous && previous[axis] + half <= box[min]) return low;
      if (previous && previous[axis] - half >= box[max]) return high;
      return at[axis] - low <= high - at[axis] ? low : high;
    });
    let coordinate: number;
    if (exits.every((exit) => exit < at[axis])) coordinate = Math.min(...exits);
    else if (exits.every((exit) => exit > at[axis])) coordinate = Math.max(...exits);
    else continue; // Opposing blockers require an escape in another axis.
    const delta = Math.abs(coordinate - at[axis]);
    // Allow for rounding when subtracting world coordinates at the inclusive limit.
    if (delta > 2 * body.halfY + 1e-9) continue;
    const candidate = { ...at, [axis]: coordinate };
    if (delta >= distance || !fits(candidate, boxes, body)) continue;
    const path = sweptBody(at, candidate, body);
    // Depenetration must not pass through a different, previously clear obstacle.
    if (boxes.some((other) => !overlaps(occupied, other) && overlaps(path, other))) continue;
    best = candidate;
    distance = delta;
  }
  return best;
}

/** The highest surface supporting the centre of the finished pull-up pose. */
export function mantleSupport(boxes: readonly Box[], stand: Vec, body: Body): number {
  const feet = stand.y - body.halfY;
  let support = -1;
  let top = -Infinity;
  for (const [index, box] of boxes.entries()) {
    if (box.maxY > top && box.maxY <= feet && feet - box.maxY <= CLIMB_TUNE.standInset &&
      stand.x > box.minX && stand.x < box.maxX && stand.z > box.minZ && stand.z < box.maxZ) {
      support = index;
      top = box.maxY;
    }
  }
  return support;
}

export function canMantle(boxes: readonly Box[], hang: Vec, stand: Vec, body: Body): boolean {
  const raised = { ...hang, y: stand.y };
  const rise = sweptBody(hang, raised, body);
  const across = sweptBody(raised, stand, body);
  if (boxes.some((box) => overlaps(rise, box) || overlaps(across, box))) return false;
  return mantleSupport(boxes, stand, body) >= 0;
}

export function grabPose(
  box: Box, boxes: readonly Box[], nx: number, nz: number, at: Vec, minRise: number, body: Body,
): { hang: Vec; stand: Vec } | null {
  const rise = box.maxY - (at.y - body.halfY);
  if (rise <= minRise || rise > CLIMB_TUNE.grabMaxRise) return null;
  const along = nx !== 0 ? at.z : at.x;
  const hang = hangPose(box, nx, nz, along, body);
  const stand = standPose(box, nx, nz, along, body);
  if (!fits(hang, boxes, body)) return null;
  const air = sweptBody(hang, hang, body);
  air.maxY = air.minY;
  air.minY -= CLIMB_TUNE.grabMinDrop;
  if (boxes.some((other) => overlaps(air, other)) || !canMantle(boxes, hang, stand, body)) return null;
  return { hang, stand };
}

export function faceSpan(box: Box, nx: number, _nz: number, body: Body): { min: number; max: number } {
  const first = nx !== 0 ? box.minZ : box.minX;
  const last = nx !== 0 ? box.maxZ : box.maxX;
  if (last - first < 2 * body.halfX) {
    const centre = (first + last) / 2;
    return { min: centre, max: centre };
  }
  return { min: first + body.halfX, max: last - body.halfX };
}

export function climbFeet(box: Box): { min: number; max: number } {
  return { min: box.minY - CLIMB_TUNE.hangFeet, max: box.maxY - CLIMB_TUNE.hangFeet };
}

/** Height above the highest static obstruction in the strip Pip occupies in front of the face. */
export function exposedHeight(
  index: number, solids: readonly Pick<Solid, "min" | "max" | "move">[], face: Face, body: Body,
): number {
  const solid = solids[index];
  const axis = face.endsWith("x") ? 0 : 2;
  const tangent = 2 - axis;
  const positive = face.startsWith("+");
  const edge = positive ? solid.max[axis] : solid.min[axis];
  const width = 2 * body.halfX + body.gap;
  const stripMin = positive ? edge : edge - width;
  const stripMax = positive ? edge + width : edge;
  const top = solid.max[1];
  let bottom = solid.min[1];
  for (const [i, other] of solids.entries()) {
    if (i === index || other.move || other.min[1] >= top) continue;
    if (other.min[axis] < stripMax && other.max[axis] > stripMin &&
      other.min[tangent] < solid.max[tangent] && other.max[tangent] > solid.min[tangent]) {
      if (other.max[1] >= top) return 0;
      bottom = Math.max(bottom, other.max[1]);
    }
  }
  return top - bottom;
}
