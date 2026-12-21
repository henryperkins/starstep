import type { ChaseView } from "@/game/camera-visibility";
import { pipInView } from "@/game/camera-visibility";
import type { Aabb, Sim } from "@/game/sim";
import { cameraFrame, sightlineClear, type Vec3 } from "@/game/view-clip";

type Frame = ReturnType<ChaseView["frame"]>;
type Subject = Pick<
  Sim,
  | "level"
  | "player"
  | "cameraMode"
  | "camManual"
  | "camYaw"
  | "snapCam"
  | "legacyCamera"
  | "found"
  | "colliders"
  | "reducedMotion"
>;
type Zone = "west" | "ring" | "timber";
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n));
const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
const smooth = (from: number, to: number, n: number) => {
  const u = Math.max(0, Math.min(1, (n - from) / (to - from)));
  return u * u * (3 - 2 * u);
};
const length = (a: Vec3, b: Vec3) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const centerX = (b: Aabb) => (b.minX + b.maxX) / 2;

type Composition = { turn: number; tilt: number; pull: number; side: number };
const rest: Composition = { turn: 0, tilt: 0, pull: 0, side: 0 };

// A view-only experiment. Keep the steering basis, lens, collision geometry
// and timers of the underlying chase intact, including on a live A/B switch.
function compose(sim: Subject, zone: Zone, yaw: number, pitch: number, radius: number, aperture: number) {
  const { x, y, z } = sim.player.pos;
  const narrow = 1 - smooth(0.23, 0.69, aperture);
  if (zone === "west") {
    const gate = sim.level.doors.find((d) => d.course === "meadow");
    if (!gate || sim.cameraMode !== "smart" || sim.found.has("meadow-summit") || !narrow) return rest;
    const lane = smooth(-1.4, -6.3, x) * smooth(-11, -8, x) * smooth(15, 10, z) * smooth(-2, 4, z);
    const angle = wrap(yaw - Math.atan2(x - gate.x, z - gate.z));
    const amount = narrow * lane * smooth(1.43, 0.88, Math.abs(angle)) * smooth(2.9, 0.7, y);
    // A jump over the spring lands facing Ring. Glance towards Meadow
    // as Pip meets the far bank, then yield to the player's own orbit.
    const bank = smooth(8.5, 5.4, z) * smooth(0.25, 3.8, z) *
      smooth(2.2, 0.45, x) * smooth(-9, -6.3, x) * smooth(2.6, 0.95, y);
    const weight = bank * narrow * smooth(1.55, 1.06, Math.abs(angle));
    const aim = Math.min(0.38, Math.max(-0.62, -angle * 0.95));
    const normal = -Math.min(0.62, Math.max(0, angle - 0.12)) * amount;
    const turn = normal * (1 - weight) + aim * weight;
    return { ...rest, turn };
  }

  // Move the pivot and the eye together. Even an oblique jump in Free
  // keeps its requested yaw. Use the actual deck and the shuttle's swept
  // lane so a waiting player never pans back and forth with the mover.
  const rightX = Math.cos(yaw),
    rightZ = -Math.sin(yaw);
  const stage = (dx: number, dz: number, weight: number, lift: number, room: number, limit: number) => {
    const side = dx * rightX + dz * rightZ;
    const ahead = dx * rightZ - dz * rightX;
    const depth = Math.cos(lift) * ahead;
    const reach = Math.min(limit, Math.max(radius, (Math.abs(side) + room) / (1.58 * aperture) - depth * 0.48));
    const shift = clamp(side * 0.42, Math.max(0, reach * aperture - 0.85));
    return {
      turn: 0,
      tilt: Math.max(0, lift - pitch) * weight,
      pull: (reach - radius) * weight,
      side: shift * weight * narrow,
    };
  };
  if (zone === "timber") {
    const jump = sim.level.longJump;
    if (!jump) return rest;
    const from = sim.colliders[jump.fromSupport],
      to = sim.colliders[jump.toSupport];
    if (!from || !to) return rest;
    const lane = smooth(3.6, 1.7, Math.abs(x - centerX(from)));
    const approach = smooth(from.maxZ + 2.9, from.maxZ - 0.45, z) * smooth(to.minZ, to.maxZ, z);
    const gap = smooth(from.minZ + 1.5, from.minZ - 0.4, z) * smooth(to.maxZ - 1.4, to.maxZ, z);
    const edge = Math.max(0, z - to.maxZ);
    const cross = smooth(0.25, 0.9, Math.abs(rightZ));
    const dropping = smooth(from.maxY + 0.5, from.maxY - 0.9, y);
    const lift = 0.32 + 0.18 * Math.max(cross, narrow) + gap * (0.17 + dropping * 0.52);
    const weight = lane * approach * smooth(from.maxY - 1.55, from.maxY - 0.32, y);
    // Looking straight down the gap, Pip's hood can hide both boots
    // on the first grounded frame. Ease sideways as the jump falls
    // short. Moving the eye and aim together preserves the Free yaw.
    const catchWeight =
      lane * gap * (1 - cross) * smooth(0.47, 0.8, pitch) *
      smooth(from.maxY + 0.64, from.maxY, y) * smooth(to.maxZ, to.maxZ + 0.3, z);
    if (!weight && !catchWeight) return rest;
    const composition = stage(
      centerX(to) - x,
      -edge - 0.84 - 0.76 * cross,
      weight,
      lift,
      0.65 + 0.4 * cross,
      15.6,
    );
    // Centre up before going below the lip, while there is still room to
    // ease. The far side of a narrow deck must never swallow the pivot.
    composition.side *= smooth(0.3, 2.65, edge);
    composition.side += (0.64 + 0.86 * (1 - narrow)) * catchWeight;
    composition.tilt -= Math.max(0, pitch - 0.855) * catchWeight;
    const room = Math.min(6.02, 1.46 / aperture);
    composition.pull = Math.max(composition.pull, Math.max(0, room - radius) * catchWeight);
    return composition;
  }

  const rail = sim.level.solids.find((s) => s.move?.axis === "x");
  if (!rail?.move) return rest;
  const cx = (rail.min[0] + rail.max[0]) / 2,
    cz = (rail.min[2] + rail.max[2]) / 2;
  // Frame the approach across the whole 5-second shuttle cycle. When
  // riding it, the destination is the high island, not the rail centre.
  // Fade out along the line of travel, without chasing the mover or
  // swinging a manually placed camera round to face it.
  const dx = cx - x, distance = z - cz;
  const forward = dx * rightZ + distance * rightX;
  const lane = smooth(rail.move.amp + 2.4, rail.move.amp + 0.3, Math.abs(dx));
  const side = dx * rightX + distance * rightZ;
  const weight = narrow * lane * smooth(0.2, 1.65, Math.abs(side))
    * smooth(12.2, 7.2, Math.abs(distance)) * smooth(0.4, 4.7, forward)
    * smooth(0.45, 0.94, Math.abs(rightX)) * smooth(rail.max[1] - 2.1, rail.max[1], y);
  if (!weight) return rest;
  const near = rail.move.amp - (rail.max[0] - rail.min[0]) / 2;
  const lift = 0.32 + 0.16 * narrow;
  // Leave the middle of the runway clear. At either side keep at least
  // one full stride of the leading edge in view, with room for Pip.
  const reserve = Math.abs(side) + near + 1.65;
  const reach = Math.min(16.7, (reserve - Math.cos(lift) * forward * aperture * 0.86) / (1.85 * aperture));
  const pull = Math.max(0, reach - radius) * weight;
  const shift = clamp(side * 0.7 * weight, Math.max(0, (radius + pull) * aperture - 0.92));
  return { turn: 0, tilt: Math.max(0, lift - pitch) * weight, pull, side: shift };
}

export class CourseFraming {
  private current = rest;
  private zone: Zone | null = null;
  private manual = false;
  private yaw = 0;

  frame(
    sim: Subject, frame: Frame, boxes: readonly Aabb[], dt: number,
    enabled: (zone: Zone) => boolean, steady = false,
  ): Frame {
    const { look, base, shown, lens } = frame;
    const id = sim.level.id;
    const zone = id === "keep" ? "west" : id === "meadow" ? "timber" : id === "clouds" ? "ring" : null;
    const reset = sim.snapCam || this.zone !== zone;
    this.zone = zone;
    const speed = Math.hypot(sim.player.vel.x, sim.player.vel.z);
    const recenter = !reset && !sim.camManual && Math.abs(wrap(sim.camYaw - this.yaw)) > 0.24;
    this.yaw = sim.camYaw;
    if (reset) this.manual = false;
    if (sim.camManual > 0 || recenter) this.manual = true;
    else if (speed > 0.9) this.manual = false;
    if (!zone || sim.legacyCamera || reset || recenter) {
      this.current = rest;
      return frame;
    }
    const yaw = Math.atan2(base.x - look.x, base.z - look.z);
    const radius = length(look, base);
    const pitch = Math.atan2(base.y - look.y, Math.hypot(base.x - look.x, base.z - look.z));
    const aperture = lens.aspect * Math.tan((lens.fovDeg * Math.PI) / 360);
    const wanted =
      this.manual || radius < 4 || pitch < 0 ? rest : compose(sim, zone, yaw, pitch, radius, aperture);
    if (wanted === rest && this.current === rest) return frame;
    const prior = this.current;
    const ease = 1 - Math.exp(-dt * (this.manual ? 14 : sim.reducedMotion ? 7 : 9));
    const blend = (a: number, b: number, rate: number) => a + clamp((b - a) * ease, rate * dt);
    const turn = sim.cameraMode === "free" ? 0 : blend(prior.turn, wanted.turn, 1.9);
    // As the chase lifts to clear a dropping ledge, spend only the tilt
    // it still needs. Avoid stacking two steep overhead views.
    const tilt = Math.min(Math.max(0, 0.98 - pitch), blend(prior.tilt, wanted.tilt, 3.2));
    const pull = blend(prior.pull, wanted.pull, 24);
    const blended = blend(prior.side, wanted.side, 8);
    const deck = zone === "timber" && sim.level.longJump ? sim.colliders[sim.level.longJump.toSupport] : null;
    const side =
      deck && (!steady || dt > 0) && Math.abs(Math.sin(yaw)) > 0.58
        ? blended * smooth(0.32, 2.25, sim.player.pos.z - deck.maxZ)
        : blended;
    if (Math.abs(turn) + Math.abs(tilt) + Math.abs(pull) + Math.abs(side) < 0.001) {
      this.current = rest;
      return frame;
    }
    // Keep both views warm. Reversing the comparison mid-jump must
    // resume at the same framing as an uninterrupted After run.
    // A comparison redraw can show the old lateral falloff without
    // feeding it back into the next view of the same instant.
    if (dt > 0) this.current = { turn, tilt, pull, side };
    if (!enabled(zone)) return frame;
    // Test a smaller offset if a ledge blocks the composition. Returning
    // straight to the original boom would cause a cut on a short miss.
    for (const k of [1, 0.8, 0.6, 0.4, 0.2]) {
      const heading = yaw + k * turn;
      const angle = Math.max(Math.min(pitch, 0.855), Math.min(1.46, pitch + k * tilt));
      const depth = radius + k * pull;
      const across = clamp(k * side, Math.max(0, depth * aperture - 0.86));
      const sin = Math.sin(heading),
        cos = Math.cos(heading);
      const aim = {
        x: look.x + across * cos,
        y: look.y,
        z: look.z - across * sin,
      };
      const h = depth * Math.cos(angle);
      const eye = { x: aim.x + h * sin, y: aim.y + depth * Math.sin(angle), z: aim.z + h * cos };
      const offset = { x: shown.x - base.x, y: shown.y - base.y, z: shown.z - base.z };
      const safe = cameraFrame(aim, eye, offset, boxes, lens);
      const player = sim.player.pos;
      const clear = (from: Vec3) =>
        pipInView(from, aim, player, boxes, lens) &&
        sightlineClear(from, look, boxes) &&
        sightlineClear(from, { ...player, y: player.y - 0.51 }, boxes);
      if (length(eye, safe.base) > 0.01 || !clear(safe.base)) continue;
      if (!clear(safe.shown) || length(safe.base, safe.shown) > length(base, shown) + 0.01) safe.shown = safe.base;
      return { look: aim, ...safe, lens };
    }
    return frame;
  }
}
