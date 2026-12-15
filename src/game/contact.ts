import type { CourseId, Mat, Solid } from "@/game/levels";
import type { Vec3 } from "@/game/view-clip";

export type RuntimeSolid = Solid & { ox: number; oy: number; oz: number; px: number; py: number; pz: number };
export type Contact = {
  kind: "footstep" | "departure" | "impact";
  course: CourseId;
  support: number;
  surface: Mat;
  x: number;
  y: number;
  z: number;
  yaw: number;
  velocity: Vec3;
  relative: Vec3;
};

export const SPRING = {
  support: 3, x: 0, z: 10, illustrated: 1.2, fallback: 1.09,
} as const;

export function overWater(hit: Pick<Contact, "course" | "support" | "x" | "z">, radius: number) {
  return hit.course === "keep" && hit.support === SPRING.support && radius > 0 &&
    (hit.x - SPRING.x) ** 2 + (hit.z - SPRING.z) ** 2 <= radius * radius;
}

// The platform carries a grounded runner before movement is integrated.
// Its displacement must be included once in world speed and removed once
// from relative speed. An airborne impact has no such carry.
export function surfaceContact(
  kind: Contact["kind"], course: CourseId, support: number, solid: RuntimeSolid,
  x: number, z: number, yaw: number, motion: Vec3, dt: number,
): Contact {
  const rate = dt > 0 ? 1 / dt : 0;
  const vx = (solid.ox - solid.px) * rate;
  const vy = (solid.oy - solid.py) * rate;
  const vz = (solid.oz - solid.pz) * rate;
  const velocity = kind === "impact" ? { ...motion } :
    { x: motion.x + vx, y: motion.y + vy, z: motion.z + vz };
  return {
    kind, course, support, surface: solid.mat, yaw,
    x: Math.min(solid.max[0] + solid.ox, Math.max(solid.min[0] + solid.ox, x)),
    y: solid.max[1] + solid.oy,
    z: Math.min(solid.max[2] + solid.oz, Math.max(solid.min[2] + solid.oz, z)),
    velocity,
    relative: { x: velocity.x - vx, y: velocity.y - vy, z: velocity.z - vz },
  };
}
