import { CHASE_CAMERA } from "@/game/camera-lens";
import { pipInView, type ChaseView } from "@/game/camera-visibility";
import type { Aabb, Sim } from "@/game/sim";
import { cameraFrame, clipView, nearPlaneRect, nearRectIntersectsAabb, sightlineClear, type Vec3 } from "@/game/view-clip";

type View = ReturnType<ChaseView["frame"]>;
type Subject = Pick<Sim, "player" | "cameraMode" | "camYaw" | "camPitch" | "camManual" | "snapCam" | "legacyCamera" | "reducedMotion">;
/** How far to swing round, and how far to move what it looks at: sideways, along the view, and back from it. */
type Composition = { turn: number; side: number; along: number; pull: number };
const rest: Composition = { turn: 0, side: 0, along: 0, pull: 0 };
/** `part` of the way from the game's own view to a composition. */
const share = ({ turn, side, along, pull }: Composition, part: number): Composition =>
  ({ turn: part * turn, side: part * side, along: part * along, pull: part * pull });
/** How far a composition is from the game's own view, in radians. Moving over counts as the turn that shifts the picture as much. */
const size = ({ turn, side, along, pull }: Composition) =>
  Math.max(Math.abs(turn), (Math.abs(side) + Math.abs(along) + pull) / CHASE_CAMERA.distance);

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
 * It turns the shorter way round, or the `longer` one if that's asked for.
 */
export function compose(
  yaw: number, pitch: number, reach: number, aperture: number, dx: number, dz: number, free: boolean, longer = false,
): Composition {
  const gap = Math.max(0.8, Math.hypot(dx, dz)), flat = reach * Math.cos(pitch);
  const at = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -(dx * Math.sin(yaw) + dz * Math.cos(yaw)));
  const need = Math.min(1.05, Math.asin(Math.min(1, apart * flat / gap / Math.hypot(1, apart))) + Math.atan(apart));
  // Somebody dead ahead goes on Pip's left.
  const turn = free || Math.abs(at) >= need ? 0 : (at > 0.12 === longer ? -need : need) - at;
  const narrow = 1 - smooth(0.23, 0.69, aperture);
  const right = gap * Math.sin(at + turn), ahead = gap * Math.cos(at + turn);
  const room = (Math.abs(right) / 2 + 0.62) / (0.9 * aperture) + Math.abs(ahead) / 2 * Math.cos(pitch);
  return {
    turn, side: narrow * right / 2, along: Math.min(0, ahead) / 2,
    pull: narrow * Math.max(0, Math.min(9.5, room) - reach),
  };
}

/** `dt` seconds on the way from one composition to another. The game's other views ease and turn at these rates. */
function ease(from: Composition, to: Composition, dt: number, reduced: boolean): Composition {
  const part = 1 - Math.exp(-dt * (reduced ? 6 : 8)), limit = 1.9 * dt;
  const toward = (key: keyof Composition) => from[key] + (to[key] - from[key]) * part;
  return {
    turn: from.turn + Math.max(-limit, Math.min(limit, (to.turn - from.turn) * part)),
    side: toward("side"), along: toward("along"), pull: toward("pull"),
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
    const offset = { x: shown.x - base.x, y: shown.y - base.y, z: shown.z - base.z };
    // With the camera low, looking up at the wall, stepping back would put it in the ground.
    const low = smooth(-0.15, 0.1, pitch);
    /** Where a composition puts the camera, and what it looks at. */
    const stand = (to: Composition) => {
      const heading = yaw + to.turn, sin = Math.sin(heading), cos = Math.cos(heading);
      const side = low * to.side, along = low * to.along;
      const aim = { x: look.x + side * cos - along * sin, y: look.y, z: look.z - side * sin - along * cos };
      const boom = reach + low * to.pull, flat = boom * Math.cos(pitch);
      return { aim, eye: { x: aim.x + flat * sin, y: aim.y + boom * Math.sin(pitch), z: aim.z + flat * cos } };
    };
    /** The picture with this composition, or null if something solid is in the way. */
    const come = (to: Composition): View | null => {
      const { aim, eye } = stand(to);
      const safe = cameraFrame(aim, eye, offset, boxes, lens);
      const clear = (from: Vec3) => pipInView(from, aim, pos, boxes, lens) &&
        sightlineClear(from, look, boxes) && sightlineClear(from, { ...pos, y: pos.y - 0.51 }, boxes);
      if (distance(safe.base, eye) > 0.01 || !clear(safe.base)) return null;
      if (distance(safe.shown, safe.base) > distance(base, shown) + 0.01 || !clear(safe.shown)) safe.shown = safe.base;
      return { look: aim, ...safe, lens };
    };
    /** The picture on the way past something solid. It goes behind it, or comes in closer where the camera would be inside it. */
    const pass = (to: Composition): View => {
      const { aim, eye } = stand(to), plane = nearPlaneRect(eye, aim, lens);
      if (!boxes.some(box => nearRectIntersectsAabb(plane, box))) return { look: aim, base: eye, shown: eye, lens };
      // Toward Pip's head, and looking less far aside, so Pip stays where they are in the picture.
      const near = clipView(look, eye, boxes, lens), part = distance(near, look) / distance(eye, look);
      const over = { x: look.x + part * (aim.x - look.x), y: look.y, z: look.z + part * (aim.z - look.z) };
      return { look: over, base: near, shown: near, lens };
    };
    /**
     * Follows both ways round before setting off, the shorter one first. Takes one that's
     * clear to the end and shows them. Failing that, it stops where the better one does.
     */
    const choose = ([x, y, z]: readonly [number, number, number]) => {
      const aperture = lens.aspect * Math.tan(lens.fovDeg * Math.PI / 360), steps = 40;
      let best = -1, choice = rest;
      for (const longer of [false, true]) {
        const goal = compose(yaw, pitch, reach, aperture, x - pos.x, z - pos.z, sim.cameraMode === "free", longer);
        let on = this.shown, from = view, step = 0;
        for (; step < steps; step++) {
          const next = ease(on, goal, 1 / 30, sim.reducedMotion), there = come(next);
          if (!there) break;
          on = next;
          from = there;
        }
        const sees = [0.35, 0.75].every(up => sightlineClear(from.shown, { x, y: y + up, z }, boxes));
        const score = step + (sees ? steps : 0);
        if (score > best) {
          best = score;
          choice = step < steps ? on : goal;
        }
        if (best === 2 * steps) break;
      }
      return choice;
    };
    let picture: View | null = null;
    if (dt > 0) {
      this.taken ||= this.framed && moved && sim.camManual > 0;
      if (Math.hypot(vel.x, vel.z) > CHASE_CAMERA.movingSpeedThreshold) this.held = null;
      else if (this.held) {
        this.held.heading += drag;
        this.asked = false;
      } else if (this.asked && this.person && !this.taken) {
        const want = choose(this.person);
        this.held = { ...want, heading: yaw + want.turn };
        this.asked = false;
        this.framed = true;
      }
      // The player can bring the game's own camera round to the other side of Pip. Let go before then.
      if (this.held && Math.abs(wrap(this.held.heading - yaw)) > 2.4) this.held = null;
      const goal = this.held ? { ...this.held, turn: wrap(this.held.heading - yaw) } : rest;
      const here = this.held ? { ...this.shown, turn: wrap(this.shown.turn - settling) } : this.shown;
      picture = come(this.shown = ease(here, goal, dt, sim.reducedMotion));
      // Something is in the way further on. Stay here, unless Pip is walking off.
      if (!picture && this.held) picture = come(this.shown = here);
      // It's in the way here too. Turn back toward the game's own view until it isn't, but no
      // faster than the hand and the game's own camera turn, or the picture would jump.
      const limit = 4.8 * dt + (this.held ? Math.abs(drag) + Math.abs(settling) : 0);
      for (let i = 1; i <= 4 && !picture; i++) picture = come(this.shown = share(here, Math.max(0, 1 - i / 4 * limit / size(here))));
      if (size(this.shown) < 0.002) this.shown = rest;
    }
    if (this.shown === rest) return view;
    return picture ?? come(this.shown) ?? pass(this.shown);
  }
}
