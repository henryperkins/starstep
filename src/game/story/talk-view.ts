import { CHASE_CAMERA } from "@/game/camera-lens";
import { pipInView, type ChaseView } from "@/game/camera-visibility";
import type { Aabb, Sim } from "@/game/sim";
import { cameraFrame, sightlineClear, type Vec3 } from "@/game/view-clip";

type View = ReturnType<ChaseView["frame"]>;
type Subject = Pick<Sim, "player" | "cameraMode" | "camYaw" | "camPitch" | "camManual" | "snapCam" | "legacyCamera" | "reducedMotion">;
/** How far to swing round, and how far to move what it looks at: sideways, along the view, and back from it. */
type Composition = { turn: number; side: number; along: number; pull: number };
const rest: Composition = { turn: 0, side: 0, along: 0, pull: 0 };

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const distance = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const smooth = (from: number, to: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** How far apart the two should be across the picture. About ten degrees. */
const apart = 0.176;

/**
 * Look at the middle of the two, turn just enough that Pip doesn't hide the other,
 * and on a narrow screen step back just enough to fit both. The Free camera, which
 * reduced motion also uses, never turns by itself, so there it can only move over.
 * `aperture` is half the picture's width at a distance of one. `dx` and `dz` go from Pip to the other.
 */
export function compose(
  yaw: number, pitch: number, reach: number, aperture: number, dx: number, dz: number, free: boolean,
): Composition {
  const gap = Math.max(0.8, Math.hypot(dx, dz)), flat = reach * Math.cos(pitch);
  const at = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -(dx * Math.sin(yaw) + dz * Math.cos(yaw)));
  const need = Math.min(1.05, Math.asin(Math.min(1, apart * flat / gap / Math.hypot(1, apart))) + Math.atan(apart));
  // Dead ahead, put him on Pip's left. Here that turns the view toward the wall.
  const turn = free || Math.abs(at) >= need ? 0 : (at > 0.12 ? need : -need) - at;
  const narrow = 1 - smooth(0.23, 0.69, aperture);
  const right = gap * Math.sin(at + turn), ahead = gap * Math.cos(at + turn);
  const room = (Math.abs(right) / 2 + 0.62) / (0.9 * aperture) + Math.abs(ahead) / 2 * Math.cos(pitch);
  return {
    turn, side: narrow * right / 2, along: Math.min(0, ahead) / 2,
    pull: narrow * Math.max(0, Math.min(9.5, room) - reach),
  };
}

/**
 * Frames Pip and whoever Pip is talking to. Like RouteView, it changes the
 * picture alone. The simulation's camera, and so the way Pip runs, stays put.
 */
export class TalkView {
  private person: readonly [number, number, number] | null = null;
  /** A bubble has opened, and the view hasn't been worked out for it yet. */
  private asked = false;
  /** The two have been framed in this talk. */
  private framed = false;
  /** The player has moved the camera since then, so it's theirs until the talk ends. */
  private taken = false;
  /** Set while the two are being framed. Its heading is the way to look, whatever the game's own view does. */
  private held: (Composition & { heading: number }) | null = null;
  private shown = rest;
  /** Where the player's camera and the game's own view pointed a frame ago. */
  private yaw = 0;
  private pitch = 0;
  private own = 0;

  /** Call as each bubble opens, and with null when the talk is over. */
  face(at: readonly [number, number, number] | null) {
    this.person = at;
    this.asked = !!at;
    if (at) return;
    this.held = null;
    this.framed = this.taken = false;
  }

  /** The player has put the camera back behind Pip. It stays there for the rest of the talk. */
  reset() {
    this.held = null;
    this.shown = rest;
    this.taken = !!this.person;
  }

  /** `on` is off in the Before view, which must be today's picture straight away. */
  frame(sim: Subject, view: View, boxes: readonly Aabb[], dt: number, on: boolean): View {
    const { look, shown, base, lens } = view, { pos, vel } = sim.player;
    const yaw = Math.atan2(base.x - look.x, base.z - look.z);
    const pitch = Math.atan2(base.y - look.y, Math.hypot(base.x - look.x, base.z - look.z));
    const reach = distance(look, base);
    const drag = wrap(sim.camYaw - this.yaw), moved = drag !== 0 || sim.camPitch !== this.pitch;
    // The game's own view can turn by itself too. On a phone it lets go of its
    // framing near Pell as soon as the player touches the camera.
    const settling = wrap(yaw - this.own - drag);
    this.yaw = sim.camYaw;
    this.pitch = sim.camPitch;
    this.own = yaw;
    if (!on || sim.snapCam || sim.legacyCamera) {
      this.held = null;
      this.asked = false;
      this.shown = rest;
      return view;
    }
    if (dt > 0) {
      this.taken ||= this.framed && moved && sim.camManual > 0;
      if (Math.hypot(vel.x, vel.z) > CHASE_CAMERA.movingSpeedThreshold) this.held = null;
      else if (this.held) {
        this.held.heading += drag;
        this.asked = false;
      } else if (this.asked && this.person && !this.taken) {
        const aperture = lens.aspect * Math.tan(lens.fovDeg * Math.PI / 360);
        const want = compose(yaw, pitch, reach, aperture, this.person[0] - pos.x, this.person[2] - pos.z, sim.cameraMode === "free");
        this.held = { ...want, heading: yaw + want.turn };
        this.asked = false;
        this.framed = true;
      }
      const goal = this.held ? { ...this.held, turn: wrap(this.held.heading - yaw) } : rest;
      // The game's other views ease and turn at these rates.
      const ease = 1 - Math.exp(-dt * (sim.reducedMotion ? 6 : 8)), limit = 1.9 * dt;
      const now = this.shown, toward = (from: number, to: number) => from + (to - from) * ease;
      const turn = this.held ? wrap(now.turn - settling) : now.turn;
      this.shown = {
        turn: turn + Math.max(-limit, Math.min(limit, (goal.turn - turn) * ease)),
        side: toward(now.side, goal.side), along: toward(now.along, goal.along), pull: toward(now.pull, goal.pull),
      };
      const { side, along, pull } = this.shown;
      if (!this.held && Math.abs(this.shown.turn) + Math.abs(side) + Math.abs(along) + pull < 0.002) this.shown = rest;
    }
    if (this.shown === rest) return view;
    const offset = { x: shown.x - base.x, y: shown.y - base.y, z: shown.z - base.z };
    // With the camera low, looking up at the wall, stepping back would put it in the ground.
    const low = smooth(-0.15, 0.1, pitch);
    const come = (part: number): View | null => {
      const heading = yaw + part * this.shown.turn, sin = Math.sin(heading), cos = Math.cos(heading);
      const side = low * part * this.shown.side, along = low * part * this.shown.along;
      const aim = { x: look.x + side * cos - along * sin, y: look.y, z: look.z - side * sin - along * cos };
      const boom = reach + low * part * this.shown.pull, flat = boom * Math.cos(pitch);
      const eye = { x: aim.x + flat * sin, y: aim.y + boom * Math.sin(pitch), z: aim.z + flat * cos };
      const safe = cameraFrame(aim, eye, offset, boxes, lens);
      const clear = (from: Vec3) => pipInView(from, aim, pos, boxes, lens) &&
        sightlineClear(from, look, boxes) && sightlineClear(from, { ...pos, y: pos.y - 0.51 }, boxes);
      if (distance(safe.base, eye) > 0.01 || !clear(safe.base)) return null;
      if (distance(safe.shown, safe.base) > distance(base, shown) + 0.01 || !clear(safe.shown)) safe.shown = safe.base;
      return { look: aim, ...safe, lens };
    };
    const all = come(1);
    if (all) return all;
    // Something is in the way. Come as far as there's room for, so the picture slides past it instead of jumping.
    let best = view, open = 0, shut = 1;
    for (let i = 0; i < 7; i++) {
      const part = (open + shut) / 2, next = come(part);
      if (next) { best = next; open = part; } else shut = part;
    }
    return best;
  }
}
