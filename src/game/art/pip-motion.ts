import { MathUtils } from "three";
import { CLIMB_TUNE, isAttached } from "@/game/climb";
import type { Sim } from "../sim";
import type { PipRig } from "./pip-rig";

const { smoothstep, clamp } = MathUtils;
const { sin, cos, max, min } = Math;

export type PipMotionInput = Pick<Sim, "mode" | "time" | "level" | "player" | "crestId" | "prefs">;
export type Pose = "idle" | "walk" | "run" | "jump_takeoff" | "jump_air" | "land" | "jump_chain_2"
  | "jump_chain_3" | "jump_long" | "jump_backflip" | "wall_kick" | "ground_pound" | "dive"
  | "slide" | "bonk" | "hurt" | "recover" | "celebrate_crest"
  | "ledge_hang" | "wall_climb" | "ledge_mantle";

export function selectPose(sim: PipMotionInput, contact: number, recovery: number, speed: number): Pose {
  const p = sim.player;
  if (sim.mode === "crest" && sim.crestId) return "celebrate_crest";
  if (p.action === "hurt") return "hurt";
  if (p.action === "bonk" && p.stun > 0) return "bonk";
  if (p.action === "slide") return "slide";
  if (p.action === "ledge") return "ledge_hang";
  if (p.action === "mantle" || p.action === "lower") return "ledge_mantle";
  if (p.action === "climb") return "wall_climb";
  if (recovery > 0 && p.action === "idle") return "recover";
  if (sim.mode === "title") return "idle";
  if (p.grounded) {
    if (contact > 0) return "land";
    if (speed < 0.35) return "idle";
    return speed < 3.6 ? "walk" : "run";
  }
  switch (p.action) {
    case "jump": return p.actionT < 0.06 && p.vel.y > 0 ? "jump_takeoff" : "jump_air";
    case "double": return "jump_chain_2";
    case "triple": return "jump_chain_3";
    case "long": return "jump_long";
    case "back": return "jump_backflip";
    case "wall": return "wall_kick";
    case "pound": return "ground_pound";
    case "dive": return "dive";
    default: return "jump_air";
  }
}

// Read the live action, speed and support on every frame. Only secondary
// motion and short contact accents have local clocks. Never move the Sim.
export function animatePip(rig: PipRig, systemMotion?: MediaQueryList) {
  const reachRest = rig.limbs.map(({ elbow, paw }) => ({
    elbow: elbow.position.clone(), paw: paw.position.clone(),
  }));
  let lastGrounded = false, contact = 0, recovery = 0, cheer = 0;
  let lastX = 0, lastY = 0, lastZ = 0;
  let course: string | undefined;
  let quiet = 0;
  return (sim: PipMotionInput, dt: number, time = sim.time, gust = 0) => {
    if (sim.mode === "pause") return;
    const p = sim.player;
    const moved = Math.hypot(p.pos.x - lastX, p.pos.y - lastY, p.pos.z - lastZ);
    const reset = course !== sim.level.id || moved > 2.5;
    if (reset) {
      recovery = 0.12;
      contact = 0;
    } else {
      recovery = max(0, recovery - dt);
      contact = !p.grounded ? 0 : lastGrounded ? max(0, contact - dt) : 0.09;
    }
    course = sim.level.id;
    lastGrounded = p.grounded;
    lastX = p.pos.x;
    lastY = p.pos.y;
    lastZ = p.pos.z;
    const speed = Math.hypot(p.vel.x, p.vel.z);
    const pose = selectPose(sim, contact, recovery, speed);
    rig.mesh.userData.pose = pose;
    const progress = clamp(p.actionT / CLIMB_TUNE.mantleSeconds, 0, 1);
    const mantle = p.action === "lower" ? 1 - progress : progress;
    const holdingLip = pose === "ledge_hang" ? 1 :
      pose === "ledge_mantle" ? 1 - smoothstep(mantle, 0, CLIMB_TUNE.mantleRise) : 0;
    // Pip has short arms and a large head. Lift the sculpt and extend the
    // reach through the hang, blending back to the ordinary standing rig.
    const gripLift = 0.48 * holdingLip;
    if (reset || p.grounded) rig.mesh.position.y = gripLift;
    else rig.mesh.position.y += (gripLift - rig.mesh.position.y) * (1 - Math.exp(-30 * dt));
    const reduce = sim.prefs.reducedMotion || systemMotion?.matches;
    const resting = !reduce && !reset && pose === "idle" && speed < 0.05 &&
      (sim.mode === "title" || (p.grounded && p.stun <= 0 && !p.crouch));
    quiet = resting ? (quiet + dt) % 7.8 : 0;
    const glance = smoothstep(quiet, 3.2, 3.65) * (1 - smoothstep(quiet, 4.4, 5));
    const twitch = smoothstep(quiet, 3.65, 3.75) * (1 - smoothstep(quiet, 3.75, 3.94));
    const wind = reduce ? 0 : gust;
    const stride = pose === "walk" || pose === "run" ? clamp(speed * 0.13, 0.16, 1) : 0;
    const phase = p.runPhase;
    const step = stride * sin(phase);
    const fall = smoothstep(-p.vel.y, -4, 4);
    const flutter = reduce ? 0 : sin(time * 7.8 + sin(time * 2.1));
    const breath = reduce ? 0 : sin(time * Math.PI);
    const lift = pose === "land" ? contact / 0.09 : pose === "recover" ? recovery / 0.12 : 0;
    const recoiling = pose === "hurt" || pose === "bonk";
    const diving = pose === "dive" || pose === "slide" || pose === "jump_long";
    const airborne = !p.grounded && sim.mode !== "title" && !isAttached(p.action);
    const celebrating = pose === "celebrate_crest";
    cheer = celebrating ? min(1.15, cheer + dt) : 0;
    const salute = reduce ? 0 : sin(Math.PI * smoothstep(cheer, 0.03, 0.58));
    const recoil = recoiling ? clamp(p.stun * 4, 0, 1) : 0;
    const lean = diving ? 0 : pose === "ground_pound" ? 0.38 : p.crouch && p.grounded ? 0.24 : 0.18 * stride;
    rig.spine.rotation.set(lean - recoil * 0.38 + lift * 0.16 + 0.018 * breath, step * 0.12, 0);
    rig.spine.position.y = 0.195 + 0.005 * breath;
    rig.head.rotation.set(diving ? -0.56 : -lean * 0.68 + 0.11 * recoil + 0.08 * lift - salute * 0.2,
      -step * 0.09 + breath * 0.04 + 0.24 * glance, -step * 0.046 - 0.052 * glance);
    // The renderer pitches the outer group for slides and dives. A grounded
    // slide brings the boot tips down to the deck without displacing the root.
    // Outsole bevel at (y=-0.575,z=0.202) under the 1.15-radian root pitch.
    rig.pelvis.position.z = pose === "slide" ? (0.58 - 0.575 * cos(1.15)) / sin(1.15) - 0.202 : 0;
    rig.collar.rotation.x = -0.02 * flutter;
    rig.clasp.rotation.x = -0.045 * flutter;
    const pulse = p.invuln <= 0 ? 0 : reduce ? 0.1 : 0.13 + 0.065 * sin(sim.time * 10);
    rig.mesh.material.emissive.setRGB(pulse, pulse * 0.18, pulse * 0.06);
    let supportLift = Infinity;
    for (const [index, limb] of rig.limbs.entries()) {
      const s = limb.sign;
      const swing = s * step;
      const pass = max(0, s * cos(phase)) * stride;
      let hip = -0.72 * swing - 0.43 * pass, knee = 0.86 * pass;
      let arm = 0.72 * swing, elbow = -0.07 - 0.47 * stride, spread = 0.05;
      let toe = 0;
      switch (pose) {
        case "idle":
          hip = p.crouch ? -0.5 : 0;
          knee = -hip * 2;
          arm = 0.025 * breath;
          break;
        case "run":
        case "walk":
          toe = pass * pass * 0.22;
          break;
        case "jump_takeoff":
          hip = -0.24 + 0.22 * s; knee = 0.46;
          arm = 0.48; spread = 0.39;
          break;
        case "jump_air":
        case "jump_chain_2":
        case "jump_chain_3": {
          const second = pose === "jump_chain_2";
          const spin = pose === "jump_chain_3";
          const lead = (second ? s : -s) > 0;
          hip = (lead ? -0.85 : 0.24) * (1 - 0.6 * fall);
          knee = (lead ? 0.54 : 0.8) * (1 - 0.65 * fall);
          arm = spin ? 0 : lead ? 0.35 : -1.1;
          spread = spin ? 1.24 : 0.37 + 0.6 * fall + (second ? 0.31 : 0);
          elbow = -0.28;
          break;
        }
        case "jump_long":
          hip = -fall * 0.24 + 0.06 * s; knee = 0.08 + 0.21 * fall;
          arm = 0.3; spread = 1.03;
          break;
        case "jump_backflip":
          hip = -0.18 - (1 - fall) * 0.9;
          knee = 0.23 + (1 - fall) * 0.8;
          arm = -0.72; elbow = -0.4; spread = 0.65 + 0.33 * fall;
          break;
        case "wall_kick": {
          const left = p.wallX * cos(p.yaw) - p.wallZ * sin(p.yaw) >= 0;
          const push = left === (s > 0);
          const release = smoothstep(p.actionT, 0, 0.24);
          hip = (push ? 0.79 : -0.99) * (1 - 0.56 * release);
          knee = push ? 0.12 : 0.91;
          arm = push ? -1.3 : 0.43; spread = 0.42 + 0.47 * release;
          break;
        }
        case "ledge_hang":
          arm = -2.35; elbow = -0.1; spread = 0.1; hip = 0.08; knee = 0.2;
          break;
        case "wall_climb": {
          const reach = s * sin(phase);
          arm = -2.1 - 0.5 * reach; elbow = -0.5 + 0.3 * reach; spread = 0.3;
          hip = -0.5 + 0.45 * reach; knee = 0.9 - 0.4 * reach;
          break;
        }
        case "ledge_mantle": {
          const tuck = sin(Math.PI * mantle);
          arm = -2.35 + 2.65 * mantle; elbow = -0.1 - 0.5 * tuck; spread = 0.1 + 0.2 * mantle;
          hip = -0.9 * tuck; knee = 1.1 * tuck;
          break;
        }
        case "ground_pound":
          hip = -1.04 + 0.81 * smoothstep(p.actionT, 0.02, 0.18);
          knee = -hip * 0.8; arm = -0.25; spread = 1.42; elbow = -0.53;
          break;
        case "dive":
          hip = 0.1; knee = 0.21; toe = 0.52;
          arm = -2.52; elbow = -0.09; spread = 0.4;
          break;
        case "slide":
          hip = 0; knee = 0; arm = -1.87; elbow = 0; spread = 0.6;
          break;
        case "hurt":
        case "bonk":
          hip = -0.42 - recoil * 0.26; knee = 0.46;
          arm = -0.51; elbow = -0.44; spread = pose === "hurt" ? 1.08 : 0.53;
          break;
        case "land":
        case "recover":
          hip = -0.42 * lift; knee = -2 * hip;
          arm = 0.48 * lift; spread = 0.46 * lift;
          break;
        case "celebrate_crest":
          hip = -0.22 * salute; knee = -2 * hip;
          arm = -0.18; spread = (s > 0 ? 2.27 : 0.99) + 0.35 * salute;
          elbow = -0.53;
          break;
      }
      limb.hip.rotation.x = hip;
      limb.knee.rotation.x = knee;
      limb.ankle.rotation.x = toe - hip - knee;
      limb.upper.rotation.set(arm, 0, s * spread);
      const extension = 1 + 0.5 * holdingLip;
      limb.elbow.position.copy(reachRest[index].elbow).multiplyScalar(extension);
      limb.paw.position.copy(reachRest[index].paw).multiplyScalar(extension);
      limb.elbow.rotation.x = elbow;
      limb.paw.rotation.z = s * spread * 0.16;
      limb.ear.rotation.z = s * (0.036 * flutter + 0.16 * lift - 0.32 * recoil) + (s > 0 ? 0.19 * twitch : 0);
      limb.scarf.rotation.z = 0.17 * wind;
      limb.tip.rotation.z = 0.23 * wind;
      limb.scarf.rotation.x = 0.12 * flutter + 0.35 * stride + (airborne ? 0.35 : 0);
      limb.tip.rotation.x = 0.21 * flutter + 0.18 * stride + 0.21 * wind;
      // Forward kinematics of the leg and boot. The low front edge of the
      // sole is 0.09 below and 0.168 ahead of the ankle in bind space.
      const ankle = hip + knee;
      const rise = 0.155 * (1 - cos(hip)) - 0.018 * sin(hip)
        + 0.13 * (1 - cos(ankle)) - 0.007 * sin(ankle)
        + 0.09 * (1 - cos(toe)) - 0.168 * sin(toe);
      supportLift = min(supportLift, rise);
    }
    rig.pelvis.position.y = -0.18 - (p.grounded ? supportLift : 0);
    for (let i = 0; i < rig.tail.length; i++) {
      const trail = rig.tail[i];
      const wave = reduce ? 0 : sin(time * 3.8 - 0.62 * i);
      trail.rotation.x = wave * 0.045 - stride * 0.065 - (airborne ? 0.09 : 0);
      trail.rotation.y = (step * 0.16 + wave * 0.14) * (1 - i * 0.13);
    }
  };
}
