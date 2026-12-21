import { MathUtils, type Vector3, type Vector4 } from "three";
import { CLIMB_TUNE } from "@/game/climb";
import { CONTACT_TUNE, TUNE, type Sim } from "@/game/sim";

const { smoothstep } = MathUtils;

// Reconstruct just the contact point in the vertical part of mantlePose.
// Never make a foreground obstacle opaque when looking back across the deck.
export function timberLip(out: Vector4, p: Sim["player"], eye: Vector3): Vector4 | undefined {
  if (p.action !== "ledge" && p.action !== "mantle" && p.action !== "lower") return;
  const t = p.actionT / CLIMB_TUNE.mantleSeconds;
  const phase = p.action === "ledge" ? 0 : p.action === "lower" ? 1 - t : t;
  if (phase >= .45) return;
  const offset = TUNE.halfX + CONTACT_TUNE.separation;
  const x = p.pos.x - p.wallX * offset, z = p.pos.z - p.wallZ * offset;
  const y = p.pos.y + CLIMB_TUNE.hangFeet - TUNE.halfY
    - (CLIMB_TUNE.hangFeet + CONTACT_TUNE.ledgeSeparation) * (phase / CLIMB_TUNE.mantleRise);
  const dx = eye.x - x, dz = eye.z - z;
  const distance = Math.max(.01, Math.hypot(dx, dz));
  const side = (dx * p.wallX + dz * p.wallZ) / distance;
  // In a steep overhead orbit the horizontal eye vector crosses the
  // lip itself. The deck then sits under the paws from either side.
  const slope = (eye.y - y) / distance;
  const strength = smoothstep(slope, .08, .35)
    * Math.max(smoothstep(side, -.52, -.12), smoothstep(slope, 1.3, 2.6))
    * (1 - smoothstep(phase, .27, .45));
  return out.set(x, y, z, strength);
}
