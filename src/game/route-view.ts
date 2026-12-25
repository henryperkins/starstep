import { pipInView, type ChaseView } from "@/game/camera-visibility";
import { cameraFrame, sightlineClear, type Vec3 } from "@/game/view-clip";
import type { Aabb, Sim } from "@/game/sim";

type View = ReturnType<ChaseView["frame"]>;
type Course = Pick<Sim, "level" | "player" | "snapCam" | "camManual" | "camYaw" | "legacyCamera" | "reducedMotion">;
type Change = "courtyardView" | "ringView";

function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const distance = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// A new draw of the same simulation step must not roll another impact.
// Keep the first sample available while an earlier view is on screen.
export class ImpactSample {
  private at = -Infinity;
  private sample: Vec3 = { x: 0, y: 0, z: 0 };

  offset(at: number, amplitude: number, random: () => number, steady: boolean) {
    if (amplitude <= 0.01) {
      this.at = -Infinity;
      return { x: 0, y: 0, z: 0 };
    }
    if (steady && at === this.at) return this.sample;
    const value = { x: (random() - 0.5) * amplitude, y: (random() - 0.5) * amplitude, z: 0 };
    if (at !== this.at) {
      this.sample = value;
      this.at = at;
    }
    return value;
  }
}

// Short changes in elevation and distance, on the chosen heading. Use
// the fixed lane, never a moving shuttle, as the reference for the view.
export class RouteView {
  private zone = "";
  private amount = 0;
  private manual = false;
  private yaw = 0;

  frame(sim: Course, view: View, boxes: readonly Aabb[], dt: number, enabled: (key: Change) => boolean): View {
    const level = sim.level.id;
    const reset = sim.snapCam || this.zone !== level;
    this.zone = level;
    if (sim.legacyCamera || (level !== "keep" && level !== "clouds")) {
      this.amount = 0;
      return view;
    }
    const { look, shown, base, lens } = view;
    const { x, y, z } = sim.player.pos;
    const turn = sim.camYaw - this.yaw;
    const recenter = !reset && !sim.camManual && Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > 0.24;
    this.yaw = sim.camYaw;
    if (reset) this.manual = false;
    if (sim.camManual > 0 || recenter) this.manual = true;
    else if (Math.hypot(sim.player.vel.x, sim.player.vel.z) > 0.9) this.manual = false;

    const yaw = Math.atan2(base.x - look.x, base.z - look.z);
    const pitch = Math.atan2(base.y - look.y, Math.hypot(base.x - look.x, base.z - look.z));
    const reach = distance(look, base);
    const portrait = 1 - smooth(0.5, 1.05, lens.aspect);
    const court = level === "keep";
    const castle = court && sim.level.castle && !sim.reducedMotion;
    let weight = 0;
    // Put the near coin below the tablet and leave headroom for the gold
    // crown. Release well before the existing west turn on the far bank.
    if (court) {
      weight = smooth(8.8, 15.2, z) * smooth(6.8, 1.5, Math.abs(x)) *
        smooth(1.02, 0.3, Math.abs(yaw)) * smooth(4.2, 2.12, y);
    } else {
      const rail = sim.level.solids.find(s => s.move?.axis === "x");
      if (!rail?.move) return view;
      const dx = Math.abs(x - (rail.min[0] + rail.max[0]) / 2);
      weight = portrait * smooth(rail.move.amp + 3, rail.move.amp + 0.4, dx) *
        smooth(rail.max[2] + 14, rail.max[2] + 6, z) * smooth(rail.min[2] - 6.5, rail.min[2], z) *
        smooth(rail.max[1] - 2.1, rail.max[1], y);
    }
    const goal = this.manual ? 0 : weight * smooth(3.9, 5.3, reach) * smooth(0.03, 0.26, pitch);
    // Start in the intended view. Never animate out of a prior course.
    const response = this.manual ? 14 : sim.reducedMotion ? 6 : 8;
    this.amount = reset ? goal : this.amount + (goal - this.amount) * (1 - Math.exp(-dt * response));
    if (this.amount < 0.001 || !enabled(court ? "courtyardView" : "ringView")) return view;

    const pull = Math.max(0, (court ? 8.55 + 1.45 * portrait : 10.8) - reach);
    const tilt = court ? -0.027 : Math.max(0, 0.45 - pitch);
    const lift = court ? 0.79 : -0.24;
    const offset = { x: shown.x - base.x, y: shown.y - base.y, z: shown.z - base.z };
    // Do not extend a shortened boom into a wall or lose a clear boot ray.
    for (const fraction of [1, 0.75, 0.5, 0.25]) {
      const amount = this.amount * fraction;
      const angle = pitch + tilt * amount;
      const radius = reach + pull * amount;
      const pivot = { ...look, y: look.y + amount * lift };
      const h = Math.cos(angle) * radius;
      const eye = { x: pivot.x + h * Math.sin(yaw), y: pivot.y + radius * Math.sin(angle), z: pivot.z + h * Math.cos(yaw) };
      // The castle needs a wider picture and a higher aim. The eye stays where it was.
      const aim = castle ? { ...pivot, y: pivot.y + amount * mix(0.73, 0.15, portrait) } : pivot;
      const wide = castle ? { ...lens, fovDeg: mix(lens.fovDeg, mix(60, 68, portrait), amount) } : lens;
      const safe = cameraFrame(aim, eye, offset, boxes, wide);
      const clear = (from: Vec3) => pipInView(from, aim, sim.player.pos, boxes, wide) &&
        sightlineClear(from, look, boxes) && sightlineClear(from, { x, y: y - 0.51, z }, boxes);
      if (distance(safe.base, eye) > 0.01 || !clear(safe.base)) continue;
      if (distance(safe.shown, safe.base) > distance(base, shown) + 0.01 || !clear(safe.shown)) safe.shown = safe.base;
      return { ...safe, look: aim, lens: wide };
    }
    return view;
  }
}
