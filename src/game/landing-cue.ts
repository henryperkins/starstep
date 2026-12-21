import { CONTACT_TUNE, TUNE, type Sim } from "@/game/sim";

type LandingSubject = Pick<Sim, "level" | "colliders" | "player" | "time">;
const inset = (center: number, min: number, max: number) => Math.min(max - 0.5, Math.max(min + 0.5, center));

// The normal shadow follows the centre of the body. On a short descent
// a boot can reach a moving edge before that centre ever crosses it.
// Mark a patch on the *current* platform, never a ghost over empty space.
// A change in course or speed re-evaluates this estimate on the next frame.
export function receivingPatch({ level, colliders, player, time }: LandingSubject) {
  const { pos, vel } = player;
  if (!player.grounded && vel.y > 0) return null;
  const index =
    level.id === "meadow"
      ? level.longJump?.toSupport
      : level.id === "clouds"
        ? level.solids.findIndex((s) => s.move?.axis === "x")
        : undefined;
  if (index === undefined || index < 0) return null;
  const target = colliders[index];
  if (!target || (player.grounded && player.support !== index)) return null;
  const drop = pos.y - TUNE.halfY - target.maxY;
  if (drop > 2.3 || drop < -0.09) return null;
  const solid = level.solids[index];
  const motion = solid.move;
  const cushion = TUNE.halfX - 0.01;
  for (let tick = 0; tick <= 8; tick++) {
    const dt = tick / 60;
    const remaining = drop + vel.y * dt - (TUNE.gFall * tick * (tick + 1)) / 7200;
    if (remaining > CONTACT_TUNE.snapAirReach) continue;
    if (remaining < -0.09 && tick > 0) break;
    const delta = motion
      ? solid.min[0] -
        target.minX +
        Math.sin(((time + dt) / motion.period) * Math.PI * 2 + (motion.phase ?? 0)) * motion.amp
      : 0;
    const x = pos.x + vel.x * dt - delta;
    const z = pos.z + vel.z * dt;
    if (
      x < target.minX - cushion ||
      x > target.maxX + cushion ||
      z < target.minZ - cushion ||
      z > target.maxZ + cushion
    )
      continue;
    return { x: inset(x, target.minX, target.maxX), y: target.maxY, z: inset(z, target.minZ, target.maxZ) };
  }
  return null;
}
