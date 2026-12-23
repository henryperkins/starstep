import { Bone, Quaternion, MathUtils, Vector3 } from "three";
import type { Sim } from "@/game/sim";
import type { Pose } from "@/game/art/pip-motion";

const { sin, cos, exp, abs, PI } = Math;
const { clamp, smoothstep } = MathUtils;
const beat = (t: number, a: number, b: number, c: number, d: number) =>
  smoothstep(t, a, b) * (1 - smoothstep(t, c, d));

// Closed-form critically damped spring. A held presentation tick leaves
// both speed and position alone, including when B changes the treatment.
export function follow(rate: number) {
  let position = 0, speed = 0;
  return (target: number, dt: number, reset: boolean) => {
    if (reset) {
      position = target;
      speed = 0;
    } else if (dt > 0) {
      const offset = position - target;
      const carry = (speed + rate * offset) * dt;
      const remain = exp(-rate * dt);
      position = target + (offset + carry) * remain;
      speed = (speed - rate * carry) * remain;
    }
    return position;
  };
}

// One way, the other, a little back and to the front again, by .93 s.
const SHAKE = .93, DRAG = .08, UP = new Vector3(0, 1, 0);
const no = (t: number) => -.52 * smoothstep(t, 0, .18) + 1.04 * smoothstep(t, .18, .45)
  - .82 * smoothstep(t, .45, .69) + .3 * smoothstep(t, .69, SHAKE);

/** Pip's answer to somebody. It lies on top of whatever else he is doing, and moves only his head and ears. */
export function headShake(head: Bone, ears: readonly Bone[]) {
  const moving = [head, ...ears], under = moving.map(() => new Quaternion()), turn = new Quaternion();
  let t = Infinity, applied = false;
  return {
    start() { if (t >= SHAKE) t = 0; },
    /** Takes off the last frame's shake. Gives how much of a look around to leave in while he answers. */
    prepare(dt: number, stop: boolean) {
      if (applied) moving.forEach((bone, i) => bone.quaternion.copy(under[i]));
      applied = false;
      t = stop ? Infinity : t + dt;
      return 1 - beat(t, 0, .18, .69, SHAKE);
    },
    finish(reduced: boolean) {
      if (t >= SHAKE) return;
      moving.forEach((bone, i) => under[i].copy(bone.quaternion));
      applied = true;
      const angle = reduced ? -.21 * beat(t, 0, .25, .55, SHAKE) : no(t);
      head.quaternion.premultiply(turn.setFromAxisAngle(UP, angle));
      // Both ears trail behind the head, and swing past it as it turns back.
      if (!reduced) for (const ear of ears) ear.rotation.z += .6 * (angle - no(t - DRAG));
    },
  };
}

type Side = { ear: Bone; scarf: Bone; tip: Bone; paw: Bone; upper: Bone; elbow: Bone; sign: number };

export function followThrough(head: Bone, spine: Bone, collar: Bone, tail: Bone[], sides: Side[], face: number[]) {
  const moving = [head, spine, collar, ...tail, ...sides.flatMap(s => [s.ear, s.scarf, s.tip, s.paw, s.upper, s.elbow])];
  const originals = moving.map(() => new Quaternion()), expression = face.slice();
  let applied = false;
  const tip = follow(13), knot = follow(27), left = follow(11), forward = follow(11), rest = follow(19);
  let lift = 0, trail = 0, bank = 0, speed = 0;

  // Never blend a sampled alternate into the original clip. Restore only
  // the local joints we touched before snapshotting an interrupted pose.
  function prepare(p: Sim["player"], dt: number, warp: boolean) {
    if (applied) {
      for (let i = 0; i < moving.length; ++i) moving[i].quaternion.copy(originals[i]);
      for (let i = 0; i < face.length; ++i) face[i] = expression[i];
      applied = false;
    }
    const rise = clamp(p.vel.y / 9.8, -1, 1);
    const vx = left(p.vel.x, dt, warp), vz = forward(p.vel.z, dt, warp);
    bank = clamp((vx * cos(p.yaw) - vz * sin(p.yaw)) * .145, -1, 1);
    speed = rest(Math.min(Math.hypot(p.vel.x, p.vel.z) / 7, 1), dt, warp);
    lift = knot(rise, dt, warp);
    trail = tip(rise, dt, warp);
  }

  function finish(p: Sim["player"], pose: Pose, t: number, phase: number, elapsed: number, mirror: boolean, glance: number) {
    for (let i = 0; i < moving.length; i++) originals[i].copy(moving[i].quaternion);
    for (let i = 0; i < face.length; ++i) expression[i] = face[i];
    applied = true;
    const grab = pose === "ledge_hang" || pose === "ledge_mantle" || pose === "wall_climb";
    const grounded = pose === "land" || pose === "recover";
    const salute = pose === "celebrate_crest";
    const recoil = grounded ? sin(PI * phase) : 0;
    const kick = pose === "wall_kick" ? (mirror ? -1 : 1) * (1 - smoothstep(.08, .42, elapsed)) : 0;
    const spread = salute ? beat(phase, .07, .32, .59, .87) : 0;
    const beatTime = t * 6.1 + sin(t * 3.21);
    // Do not steer the arms during grip or mantle. The clasp, ears and
    // loose ends settle while the hands retain their authored reach.
    for (const { sign, ear, scarf, tip, paw, upper, elbow } of sides) {
      scarf.rotation.x += .168 * speed - .314 * lift - .167 * recoil + .085 * spread;
      scarf.rotation.z += .227 * bank + sign * (.096 * sin(beatTime) + .18 * speed);
      tip.rotation.x -= .372 * trail - .131 * sin(beatTime - 1.08);
      tip.rotation.z += .25 * bank + sign * (.13 * cos(beatTime - .74) + .14 * speed);
      ear.rotation.z += sign * (.23 * recoil - .122 * spread - .074 * abs(kick));
      ear.rotation.x += .087 * trail;
      if (!grab) {
        paw.rotation.z += sign * (.206 * spread - .12 * recoil);
        if (salute) {
          const flick = beat(phase, .265, .382, .466, .585);
          upper.rotation.z += sign * .209 * spread;
          elbow.rotation.z += sign * (.157 + .152 * sin(phase * 37 + sign)) * flick;
        } else if (grounded) {
          upper.rotation.z += sign * .117 * recoil;
        }
      }
    }
    collar.rotation.x += .057 * (lift - trail);
    const curl = (pose === "slide" ? .36 : pose === "hurt" ? -.256 : 0);
    for (let i = 0; i < tail.length; i++) {
      const drag = i / (tail.length - 1);
      tail[i].rotation.y += .196 * bank - .205 * kick + .078 * sin(beatTime - i * .92) * speed;
      tail[i].rotation.x += .119 * (drag * trail + (1 - drag) * lift) + .112 * recoil + .115 * spread + curl * .46;
    }
    if (pose === "idle" && !p.crouch) {
      // Vary the blink on a longer cycle than the original idle breath.
      const k = t % 8.96;
      face[0] = Math.max(beat(k, 1.81, 1.884, 1.901, 1.977), beat(k, 4.23, 4.295, 4.314, 4.387),
        .86 * beat(k, 4.53, 4.587, 4.614, 4.69), beat(k, 8.17, 8.235, 8.263, 8.34));
      const look = glance * beat(k, 1.48, 1.71, 2.421, 2.89);
      head.rotation.y -= .275 * look;
      head.rotation.x -= .069 * look;
      sides[1].ear.rotation.z -= .286 * glance * beat(k, 1.22, 1.35, 1.46, 1.78);
    } else if (grounded) {
      head.rotation.x += .086 * recoil;
      head.rotation.z += .102 * recoil;
    } else if (salute) {
      head.rotation.z += .104 * spread;
      spine.rotation.z -= .051 * spread;
    } else if (pose === "run" || pose === "walk") {
      head.rotation.y += .137 * bank;
      head.rotation.z += .083 * bank;
    }
  }
  return { prepare, finish };
}
