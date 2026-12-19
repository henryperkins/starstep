import { CHASE_CAMERA } from "@/game/camera-lens";
import { isAttached } from "@/game/climb";
import { TUNE, type Aabb, type Sim } from "@/game/sim";
import { cameraFrame, clipView, landingSurface, sightlineClear, type CameraFrustum, type Vec3 } from "@/game/view-clip";

type View = {
  yaw: number; pitch: number; distance: number; eye: Vec3; lens: CameraFrustum;
  clear: boolean; room: boolean;
};
type ChaseSubject = Readonly<Pick<Sim, "camYaw" | "camPitch" | "snapCam" | "camManual" | "cameraMode">> & {
  player: Readonly<Pick<Sim["player"], "pos" | "vel" | "grounded"> & Partial<Pick<Sim["player"], "action">>>;
  colliders: readonly Aabb[];
};
const arc = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const separation = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const minDistance = 3.35;
const maxTilt = 1.52; // Preserve an unambiguous up vector at the top of a wall.
const step = (angle: number, limit: number) => Math.max(-limit, Math.min(limit, angle));

function orbit(look: Vec3, yaw: number, pitch: number, distance: number) {
  const horizontal = distance * Math.cos(pitch);
  return {
    x: look.x + horizontal * Math.sin(yaw),
    y: look.y + distance * Math.sin(pitch),
    z: look.z + horizontal * Math.cos(yaw),
  };
}

/** Aim and feet are separate. A crate can hide both boots while the centre ray is clear. */
export function pipInView(eye: Vec3, look: Vec3, body: Vec3, boxes: readonly Aabb[], lens: CameraFrustum) {
  const distance = separation(eye, look);
  if (distance < 1) return false;
  const sin = (eye.y - look.y) / distance;
  const cos = Math.sqrt(Math.max(0, 1 - sin * sin));
  const halfHeight = Math.tan(lens.fovDeg * Math.PI / 360);
  for (const offset of [0.56, 0, -0.51]) {
    const y = body.y + offset;
    const depth = distance - (y - look.y) * sin;
    if (depth <= lens.near || Math.abs(y - look.y) * cos > depth * halfHeight * 0.84 ||
      depth * halfHeight * lens.aspect < 0.51) return false;
    if (sightlineClear(eye, { x: body.x, y, z: body.z }, boxes)) continue;
    if (offset === 0 || cos < 0.01) return false;
    // At the underside of a shelf, check the face as well as the hat.
    // A covered brim alone shouldn't swing the camera underneath Pip.
    if (offset > 0 && sightlineClear(eye, { ...body, y: body.y + 0.26 }, boxes)) continue;
    // On a ledge, the very tip of a boot or brim can already intersect the
    // lip. Check the far edge of that same boot/brim before swinging overhead.
    const inset = 0.18 / (distance * cos);
    if (!sightlineClear(eye, {
      x: body.x - (eye.x - look.x) * inset, y, z: body.z - (eye.z - look.z) * inset,
    }, boxes)) return false;
  }
  return true;
}

type Proposal = (yaw: number, pitch: number, radius?: number) => View;

// A clear centre ray can still leave the front of a boot or hat behind a
// shelf. Prefer a view with room for the model's depth at both ends.
function hasRoom(eye: Vec3, body: Vec3, boxes: readonly Aabb[]) {
  const scale = 0.26 / Math.max(0.01, Math.hypot(eye.x - body.x, eye.z - body.z));
  const x = body.x + (eye.x - body.x) * scale;
  const z = body.z + (eye.z - body.z) * scale;
  return sightlineClear(eye, { x, y: body.y + 0.63, z }, boxes) &&
    sightlineClear(eye, { x, y: body.y - 0.47, z }, boxes);
}

// A short stair can lead across the screen before a run is long enough to
// turn the camera. Fit a boot-width patch inside the nearest higher landing.
// This affects only the boom length. It never picks a heading for the player.
function stairReach(body: Vec3, yaw: number, lens: CameraFrustum, boxes: readonly Aabb[]) {
  const normal = CHASE_CAMERA.distance;
  if (lens.aspect >= 0.8) return normal;
  const right = Math.cos(yaw), back = Math.sin(yaw);
  const halfWidth = Math.tan(lens.fovDeg * Math.PI / 360) * lens.aspect;
  const inset = TUNE.halfX * 2;
  let reach = normal;
  for (const box of boxes) {
    const rise = box.maxY - (body.y - TUNE.halfY);
    if (rise <= TUNE.step || rise > 1.25 || box.maxX - box.minX < 2 * inset || box.maxZ - box.minZ < 2 * inset) continue;
    const x = Math.min(box.maxX - inset, Math.max(box.minX + inset, body.x)) - body.x;
    const z = Math.min(box.maxZ - inset, Math.max(box.minZ + inset, body.z)) - body.z;
    const depth = -x * back - z * right;
    if (depth < -0.3 || x * x + z * z > 2.4 * 2.4) continue;
    const across = Math.abs(x * right - z * back);
    reach = Math.max(reach, across / (halfWidth * 0.88) - depth);
  }
  return Math.min(normal * 1.48, reach);
}

// All attempted views use the same body, live geometry and lens for this frame.
function proposals(body: Vec3, look: Vec3, boxes: readonly Aabb[], lens: CameraFrustum,
  last: View | null, ease: number, reach: number): Proposal {
  const previous = last?.lens.fovDeg ?? lens.fovDeg;
  const resting = previous - lens.fovDeg > 0.05
    ? { ...lens, fovDeg: previous + (lens.fovDeg - previous) * ease } : lens;
  return (turn, tilt, radius = reach) => {
    const desired = orbit(look, turn, tilt, radius);
    let active = resting;
    let eye = clipView(look, desired, boxes, active);
    const distance = separation(eye, look);
    // In a narrow tunnel a low ceiling prevents lifting the boom. On a
    // portrait screen, widen just enough to fit Pip between the walls.
    if (distance < minDistance && lens.aspect < 0.9) {
      const width = Math.max(0.1, distance - 0.19) * lens.aspect;
      const fovDeg = Math.min(90, Math.atan(0.56 / width) * 360 / Math.PI);
      if (fovDeg > active.fovDeg) {
        active = { ...lens, fovDeg };
        eye = clipView(look, desired, boxes, active);
      }
    }
    const clear = pipInView(eye, look, body, boxes, active);
    return {
      yaw: turn, pitch: tilt, eye, distance: separation(eye, look),
      clear, room: clear && hasRoom(eye, body, boxes), lens: active,
    };
  };
}

function clearView(propose: Proposal, yaw: number, pitch: number, aim: number, angle: number,
  manual: boolean, last: View | null) {
  // Leave room to see past a wall before it closes in. Let a manual
  // turn get closer so an obstacle cannot pin the requested yaw.
  const preferred = manual ? minDistance : CHASE_CAMERA.distance * 0.8;
  let best = propose(aim, angle);
  if (best.room && best.distance >= preferred) return best;
  // Prefer small lifts on the requested side. Under an overhang, duck
  // below the lip. Preserve a usable view as long as the way back is blocked.
  const cost = (view: View) => {
    const short = Math.max(0, preferred - view.distance);
    const delta = Math.abs(arc(view.yaw - aim)) + Math.abs(view.pitch - angle);
    const overhead = Math.max(0, view.pitch - 1.2) + (!manual && view.pitch > 1.46 ? 0.65 : 0);
    const duck = manual && pitch > 0.15 && view.pitch < 0.15 ? 5 : 0;
    return (view.room ? 0 : view.clear ? 2 : 100) + short * (manual ? 5 : 2) + duck + overhead * 2 +
      Math.max(0, CHASE_CAMERA.distance - view.distance) * 0.1 +
      Math.abs(arc(view.yaw - yaw)) + Math.abs(view.pitch - pitch) + delta * 3;
  };
  let score = cost(best);
  const tryView = (turn: number, tilt: number) => {
    const view = propose(turn, tilt);
    const value = cost(view);
    if (value < score) { best = view; score = value; }
  };
  if (last) tryView(aim, last.pitch);
  for (const tilt of [0.08, 0.12, 0.15, 0.2, 0.46, 0.6, 0.75, 0.9, 1.05, 1.18, 1.3, 1.4, 1.48, maxTilt,
    0, -0.13, -0.25, -0.4, -0.55, -0.7, -0.85]) {
    tryView(aim, tilt);
  }
  if (!best.clear || best.distance < 1.25 || (!manual && (!best.room || best.distance < preferred || Math.abs(best.pitch - angle) > 0.35))) {
    if (last && !manual) tryView(last.yaw, last.pitch);
    for (const delta of [0.18, 0.38, 0.64, 0.94, 1.25, Math.PI / 2, 1.95, 2.45, Math.PI]) {
      for (const side of [-1, 1]) {
        const turn = aim + side * delta;
        tryView(turn, angle);
        tryView(turn, 0.75);
        tryView(turn, 0);
      }
      if (best.clear && best.distance >= preferred && score < (delta + 0.15) * 2) break;
    }
  }
  return best;
}

function approach(propose: Proposal, last: View, goal: View, pan: number, rise: number) {
  const turn = arc(goal.yaw - last.yaw);
  const tilt = goal.pitch - last.pitch;
  if (Math.abs(turn) <= pan && Math.abs(tilt) <= rise && goal.distance >= last.distance - 0.4) return goal;
  // When the closest side view changes, travel over the wall rather
  // than cutting instantly to the opposite side. Validate every step.
  const at = last.yaw + step(turn, pan);
  const up = last.pitch + step(tilt, rise);
  const floor = Math.max(last.distance - 0.36, Math.min(2.5, last.distance, goal.distance));
  const options = [
    [at, up],
    [last.yaw + (at - last.yaw) * 0.5, up],
    [last.yaw + (at - last.yaw) * 0.2, up],
    [last.yaw, up],
  ];
  if (Math.abs(tilt) > rise) options.push([last.yaw + pan, up], [last.yaw - pan, up]);
  for (const [y, p] of options) {
    if (y === last.yaw && p === last.pitch) continue;
    const view = propose(y, p);
    if (view.clear && view.distance >= floor) {
      return view;
    }
  }
  // A shelf may sit across the vertical arc. Slide around its nearer
  // end until there is room to raise or lower the camera safely.
  if (Math.abs(tilt) > 2 * rise) {
    for (const offset of [0.2, -0.2, 0.4, -0.4, 0.7, -0.7, 1, -1, 1.4, -1.4]) {
      const gap = propose(last.yaw + offset, up);
      if (!gap.clear || gap.distance < floor) continue;
      // Descend on the side connected to the requested view. Landing
      // behind the next shelf would require a second abrupt reversal.
      if (tilt < 0) {
        const back = propose(last.yaw + (offset + turn) * 0.5, goal.pitch);
        if (!back.clear || back.distance < 2.5) continue;
      }
      const side = last.yaw + step(offset, pan);
      let next = propose(side, last.pitch);
      if (!next.clear || next.distance < floor) next = propose(side, last.pitch - step(tilt, rise * 0.5));
      if (!next.clear || next.distance < floor) continue;
      return next;
    }
  }
  if (turn !== 0) {
    const next = propose(at, last.pitch);
    if (next.clear && next.distance >= floor) return next;
  }
  if (goal.distance < floor) {
    // Ease around a corner as the boom retracts. A full-length detour
    // would just defer the abrupt zoom until the next frame.
    for (const offset of [-0.5, 0.5, -1, 1]) {
      const side = propose(last.yaw + pan * offset, up, floor);
      if (side.clear && side.distance >= floor - 0.001) return side;
    }
    const nearer = propose(last.yaw, last.pitch, floor);
    if (nearer.clear && nearer.distance >= floor - 0.001) return nearer;
  }
  return goal;
}

// On descent, a ledge can pass between the camera and Pip's boots in just
// a few ticks. Estimate the next eighth of a second of travel. Stop at the
// near edge, and leave the view alone when Pip will land safely on top.
function descendingBoot(body: Vec3, velocity: Vec3, boxes: readonly Aabb[]) {
  const advance = 0.125;
  const ahead = {
    x: body.x + velocity.x * advance,
    y: body.y - 0.47 + Math.max(-0.85, velocity.y * advance),
    z: body.z + velocity.z * advance,
  };
  const over = (p: Vec3, box: Aabb) => p.x >= box.minX - TUNE.halfX && p.x <= box.maxX + TUNE.halfX &&
    p.z >= box.minZ - TUNE.halfX && p.z <= box.maxZ + TUNE.halfX;
  const entry = (x: number, speed: number, min: number, max: number) =>
    speed === 0 ? 0 : ((speed > 0 ? min - TUNE.halfX : max + TUNE.halfX) - x) / speed;
  for (const box of boxes) {
    if (ahead.y > box.maxY || body.y < box.maxY - 0.3) continue;
    if (over(body, box)) return null;
    if (!over(ahead, box)) continue;
    const t = Math.max(0, entry(body.x, velocity.x, box.minX, box.maxX),
      entry(body.z, velocity.z, box.minZ, box.maxZ));
    const foot = body.y - 0.51 + t * velocity.y - TUNE.gFall * t * t / 2;
    if (foot > box.maxY - 0.25) return null;
    return {
      x: body.x + velocity.x * t, y: Math.max(foot, box.maxY - 0.36), z: body.z + velocity.z * t,
    };
  }
  return ahead;
}

/**
 * Resolve the boom in orbit space. Interpolating Cartesian eye positions cuts
 * through Pip on a half turn. Every proposal, including recovery and shake,
 * goes through the same live body/cap and near-plane checks.
 */
export class ChaseView {
  private last: View | null = null;
  private requestedYaw = 0;
  private requestedPitch = 0;
  private held = false;
  private reach = CHASE_CAMERA.distance;
  private pivot: Vec3 | null = null;
  private lift = 0;
  private groundY = 0;

  frame(subject: ChaseSubject, boxes: readonly Aabb[], lens: CameraFrustum, shake: Vec3, dt: number) {
    const { camYaw: yaw, camPitch: pitch, player: { pos: body, grounded, vel } } = subject;
    const settled = grounded || isAttached(subject.player.action ?? "");
    const last = subject.snapCam ? null : this.last;
    if (settled || !last) this.groundY = body.y;
    // Follow part of the jump, leaving the launch surface and landing in view.
    const lift = Math.min(0.73, Math.max(0, body.y - this.groundY) * 0.5);
    this.lift = last ? this.lift + (lift - this.lift) * (1 - Math.exp(-14 * dt)) : 0;
    const look = { x: body.x, y: body.y + CHASE_CAMERA.targetOffsetY - this.lift, z: body.z };
    const ease = 1 - Math.exp(-CHASE_CAMERA.followResponse * dt);
    // Absorb the contact correction when Pip steps onto a lip. Never let the
    // pivot lag below the boots or add a second rotation during that step.
    const ceiling = last && this.pivot ? this.pivot.y + 28 * dt : look.y;
    const steppingUp = look.y > ceiling;
    if (steppingUp) look.y = Math.max(body.y - 0.48, ceiling);
    const moving = this.pivot && separation(look, this.pivot) > 0.001;
    this.pivot = look;
    // The post-drag hold suspends follow in Sim. While Pip runs, avoidance
    // still needs to anticipate a shelf. At rest keep the chosen view.
    const changed = !last || yaw !== this.requestedYaw || pitch !== this.requestedPitch;
    const manual = changed ? subject.camManual > 0 : !moving && this.held;
    this.held = manual;
    if (!last) this.reach = CHASE_CAMERA.distance;
    if (settled && !manual) {
      const distance = subject.cameraMode === "smart" ? stairReach(body, yaw, lens, boxes) : CHASE_CAMERA.distance;
      this.reach += (distance - this.reach) * ease;
    }
    const propose = proposals(body, look, boxes, lens, last, ease, this.reach);
    const ahead = last && !manual && !settled && vel.y < 0 ? descendingBoot(body, vel, boxes) : null;
    const retain = last && moving && !manual ? (steppingUp ? 1 : 1 - ease) : 0;
    // Player input is never rate limited. Only constrain the *additional*
    // movement needed to navigate around an obstacle.
    const pan = Math.abs(arc(yaw - this.requestedYaw)) + dt * 4.8;
    const rise = Math.abs(pitch - this.requestedPitch) + dt * (ahead ? 5.6 : 4.2);
    const aim = last ? yaw + arc(last.yaw - this.requestedYaw) * retain : yaw;
    const angle = last ? pitch + (last.pitch - this.requestedPitch) * retain : pitch;
    this.requestedYaw = yaw;
    this.requestedPitch = pitch;
    let goal = clearView(propose, yaw, pitch, aim, angle, manual, last);
    // Anticipation can lift a clear view, never turn it sideways.
    if (ahead && goal.clear && !sightlineClear(goal.eye, ahead, boxes)) {
      for (let tilt = goal.pitch + 0.1; tilt < 1.35; tilt += 0.1) {
        const higher = propose(goal.yaw, tilt);
        if (higher.room && higher.distance >= minDistance && sightlineClear(higher.eye, ahead, boxes)) {
          goal = higher;
          break;
        }
      }
    }
    // When stepping off a deck, the boots can stay visible while the deck
    // hides the entire landing. Lift gradually on the same heading until
    // there is a clear ray to the real lower support. Leave open jumps alone.
    if (last && !manual && !settled && vel.y < 0 && body.y < this.groundY && goal.clear) {
      const hit = landingSurface(body, TUNE.halfY, subject.colliders, 3);
      if (hit && this.groundY - TUNE.halfY - hit.y > TUNE.step) {
        const marker = { x: body.x, y: hit.y + 0.04, z: body.z };
        // Hold the lift through contact instead of dipping behind the lip
        // each time the marker just clears it.
        const blocked = !sightlineClear(goal.eye, marker, boxes);
        const tilt = Math.min(CHASE_CAMERA.maxPitch, last.pitch + (blocked ? 3.6 * dt : 0));
        if (tilt > goal.pitch) {
          const higher = propose(goal.yaw, tilt);
          if (higher.room && higher.distance >= minDistance) goal = higher;
        }
      }
    }
    let best = last ? approach(propose, last, goal, pan, rise) : goal;
    if (last && best.distance > last.distance + 0.025) {
      const next = propose(best.yaw, best.pitch, last.distance + (best.distance - last.distance) * ease);
      if (next.clear) best = next;
    }
    this.last = best;
    const frame = cameraFrame(look, best.eye, shake, boxes, best.lens);
    // Drop a transient offset if it alone would obscure Pip.
    if ((shake.x || shake.y || shake.z) &&
      (separation(frame.shown, frame.base) > Math.hypot(shake.x, shake.y, shake.z) + 0.01 ||
        !pipInView(frame.shown, look, body, boxes, best.lens))) frame.shown = frame.base;
    return { look, ...frame, lens: best.lens };
  }
}
