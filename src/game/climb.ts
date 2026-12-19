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

export function canMantle(boxes: readonly Box[], hang: Vec, stand: Vec, body: Body): boolean {
  const raised = { ...hang, y: stand.y };
  const rise = sweptBody(hang, raised, body);
  const across = sweptBody(raised, stand, body);
  if (boxes.some((box) => overlaps(rise, box) || overlaps(across, box))) return false;
  const feet = stand.y - body.halfY;
  return boxes.some((box) => box.maxY <= feet && feet - box.maxY <= CLIMB_TUNE.standInset &&
    stand.x > box.minX && stand.x < box.maxX && stand.z > box.minZ && stand.z < box.maxZ);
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
