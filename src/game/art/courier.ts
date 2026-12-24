import { Bone, Group, MathUtils, MeshToonMaterial, Quaternion, SkinnedMesh, Sphere, Vector3, type AnimationClip } from "three";
import { CLIMB_TUNE } from "@/game/climb";
import { MOVEMENT_RULES, TUNE, type Sim } from "@/game/sim";
import { selectPose, type Pose } from "@/game/art/pip-motion";
import { followThrough, headShake } from "@/game/art/courier-follow";
import { crestStill } from "@/game/art/crest-catch";

const { min, max, cos, sin, PI } = Math;
const { smoothstep, clamp } = MathUtils;
const loop = (v: number) => v - Math.floor(v);
const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  smoothstep(t, a, b) * (1 - smoothstep(t, c, d));
const ratio = (n: number) => clamp(n, 0, 1);
// The second lift of celebrate_crest, where the left paw is high and Pip still faces the camera.
const CREST_HOLD = 0.61;
// Facing the path instead, Pip holds this pose. crestStill() is fitted to it.
const CREST_STILL = 0.41;
const UP = new Vector3(0, 1, 0);
type Input = Pick<Sim, "player" | "mode" | "level" | "time" | "prefs" | "reducedMotion" | "effectEpoch" | "crestId" | "camYaw">;
type Limb = { upper: Bone; elbow: Bone; paw: Bone; hip: Bone; knee: Bone; ankle: Bone;
  ear: Bone; scarf: Bone; tip: Bone; sign: number };

function jointTable(body: SkinnedMesh) {
  const nodes = body.skeleton.bones;
  const byName = new Map(nodes.map(node => [node.userData.name ?? node.name, node]));
  function bone(name: string) {
    const b = byName.get(name);
    if (!b) throw new Error("Missing production Pip joint " + name);
    return b;
  }
  const limbs = [".L", ".R"].map((suffix, i): Limb => ({
    upper: bone("upperArm" + suffix), elbow: bone("forearm" + suffix), paw: bone("hand" + suffix),
    hip: bone("thigh" + suffix), knee: bone("shin" + suffix), ankle: bone("foot" + suffix),
    ear: bone("ear" + suffix), scarf: bone("scarf.back" + suffix + ".01"),
    tip: bone("scarf.back" + suffix + ".02"), sign: i ? -1 : 1,
  }));
  return { nodes, bone, limbs };
}

// Read core glTF LINEAR tracks in place. Each channel gets its own Three
// interpolant (slerp for rotations). The game chooses time, not the file's
// preview duration. Stopping an action never advances a dormant mixer.
function bindClips(model: Group, clips: AnimationClip[], face: number[]) {
  return new Map(clips.map(clip => {
    const channels = clip.tracks.map(track => {
      const split = track.name.lastIndexOf(".");
      const target = model.getObjectByName(track.name.slice(0, split));
      const path = track.name.slice(split + 1);
      const curve = track.InterpolantFactoryMethodLinear();
      if (target instanceof Bone && path === "quaternion")
        return (t: number) => { target.quaternion.fromArray(curve.evaluate(t)).normalize(); };
      if (target instanceof Bone && path === "position")
        return (t: number) => { target.position.fromArray(curve.evaluate(t)); };
      if (target?.name === "Expression" && path === "morphTargetInfluences")
        return (t: number) => {
          const values = curve.evaluate(t);
          for (let i = 0; i < face.length; i++) face[i] = values[i];
        };
      throw new Error("Unexpected production channel " + track.name);
    });
    return [clip.name, (phase: number) => {
      const t = ratio(phase) * clip.duration;
      for (const sample of channels) sample(t);
    }] as const;
  }));
}

// Query the actual sole and bevel vertices in ankle space, including the
// raised toes. Traverse just the two short leg chains after blending.
function contactSolver(body: SkinnedMesh, limbs: Limb[]) {
  const { position, skinIndex, skinWeight } = body.geometry.attributes;
  const work = new Vector3();
  const rotations = new Quaternion();
  const feet = limbs.map(({ ankle, hip, knee }) => {
    const sole = [];
    const id = body.skeleton.bones.indexOf(ankle);
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) === id && skinWeight.getX(i) === 1 && position.getY(i) <= -0.48)
        sole.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(body.skeleton.boneInverses[id]));
    }
    if (sole.length < 12) throw new Error("Incomplete Pip outsole");
    return { ankle, hip, knee, sole };
  });
  return () => {
    let bottom = Infinity;
    for (const { ankle, hip, knee, sole } of feet) {
      const y = work.copy(ankle.position).applyQuaternion(knee.quaternion).add(knee.position)
        .applyQuaternion(hip.quaternion).add(hip.position).y;
      rotations.copy(hip.quaternion).multiply(knee.quaternion).multiply(ankle.quaternion);
      for (const v of sole) bottom = min(bottom, y + work.copy(v).applyQuaternion(rotations).y);
    }
    return -TUNE.halfY - bottom;
  };
}

function trajectory(p: Input["player"], speed: number) {
  // Use velocity for rise and fall. A short tap and a collision with a low
  // roof both advance the pose immediately without a fixed airborne timer.
  return p.vel.y >= 0 ? 0.5 * ratio(1 - p.vel.y / speed)
    : 0.5 + 0.5 * ratio(-p.vel.y / (speed * Math.sqrt(TUNE.gFall / TUNE.gRise)));
}

function phaseOf(pose: Pose, p: Input["player"], elapsed: number, clock: number) {
  switch (pose) {
    case "idle": return loop(clock / 2.4);
    case "walk": case "run": return loop(p.runPhase / (2 * PI));
    case "jump_takeoff": return p.actionT * 15;
    case "jump_air": return trajectory(p, TUNE.jumpV);
    case "jump_chain_2": return trajectory(p, TUNE.doubleV);
    case "jump_chain_3": return trajectory(p, TUNE.tripleV);
    case "jump_backflip": return trajectory(p, TUNE.backV);
    case "jump_long": return trajectory(p, TUNE.longV);
    case "wall_kick": return p.actionT / 0.49;
    case "ground_pound": return p.actionT / 0.35;
    case "dive": return p.actionT / 0.42;
    case "slide": return 1 - p.slideT / MOVEMENT_RULES.slideSeconds;
    case "hurt": return 1 - p.stun / 0.32;
    case "bonk": return 1 - p.stun / MOVEMENT_RULES.diveBonkStun;
    case "land": return elapsed / 0.1;
    case "recover": return elapsed / (8 / 60);
    case "celebrate_crest": return elapsed / 1.15;
    default: return 0;
  }
}

// Additional M3 actions preserve the ledge grip and pull-up reach that sit
// outside the original 18-clip contract. No collision or mantle timing here.
function climb(limbs: Limb[], p: Input["player"], contactHands: boolean) {
  const move = ratio(p.actionT / CLIMB_TUNE.mantleSeconds);
  const t = p.action === "lower" ? 1 - move : p.action === "ledge" ? 0 : move;
  const hook = p.action === "climb" ? 0 : 1 - smoothstep(t, 0, CLIMB_TUNE.mantleRise);
  for (const { upper, elbow, paw, hip, knee, ankle, sign } of limbs) {
    const reach = sign * sin(p.runPhase);
    const tuck = sin(t * PI);
    if (p.action === "climb") {
      upper.rotation.set(-2.1 - 0.5 * reach, 0, sign * 0.3);
      elbow.rotation.x = -0.5 + 0.3 * reach;
      hip.rotation.x = -0.5 + 0.45 * reach;
      knee.rotation.x = 0.9 - 0.4 * reach;
    } else {
      upper.rotation.set(-2.35 + 2.65 * t, 0, sign * (0.1 + 0.2 * tuck));
      elbow.rotation.x = -0.1 - 0.5 * tuck;
      hip.rotation.x = -0.9 * tuck + 0.08 * hook;
      knee.rotation.x = 1.1 * tuck + 0.2 * hook;
      elbow.position.multiplyScalar(1 + 0.5 * hook);
      paw.position.multiplyScalar(1 + 0.5 * hook);
      // First 28% of the authored rise. Hook the fingertips, load the pad,
      // then lift the wrist clear. Lowering traces the same curve in reverse.
      if (contactHands && t < .49) {
        const roll = t * 3.6;
        const turn = min(1.2, roll);
        const grip = 1 - smoothstep(roll, 1, 1.75);
        const extend = 1 + .135 * max(0, 1 - 2.42 * roll) ** 2;
        elbow.position.multiplyScalar(extend);
        paw.position.multiplyScalar(extend);
        upper.rotation.x += (-.018 + .26 * turn + .25 * smoothstep(roll, .22, .97)) * grip;
        elbow.rotation.x += .1 * grip;
        paw.rotation.x += (-.19 + .6 * turn) * grip;
      }
    }
    ankle.rotation.x = -hip.rotation.x - knee.rotation.x;
  }
  return 0.48 * hook;
}

function greet(limbs: Limb[], head: Bone, spine: Bone, face: number[], time: number, below: boolean, welcome: boolean) {
  const t = time % 8.4;
  const hello = welcome ? pulse(t, .118, .582, 1.72, 2.23) : pulse(t, 0.24, 0.69, 1.9, 2.32);
  const invite = welcome ? pulse(t, 2.13, 2.675, 3.37, 4.24) : pulse(t, 2.15, 2.7, 3.57, 4.08);
  const smile = pulse(t, 0.64, 0.735, 1.26, 1.37);
  const sway = sin((t - 0.63) * 10.2);
  const [near, far] = limbs;
  // Look from the player to Start, then back. The boots stay planted.
  head.rotation.y += 0.31 + hello * 0.16 - (below ? 0 : 0.62) * invite;
  head.rotation.z += 0.11 * hello - 0.075 * invite;
  head.rotation.x += 0.081 * sin((t - 0.67) * 6.6) * hello + (below ? 0.34 : 0.086) * invite;
  spine.rotation.z -= hello * 0.08 - 0.05 * invite;
  spine.rotation.y += (below ? 0.22 : -0.17) * invite;
  near.upper.rotation.z += hello * (1.82 + 0.1 * sway);
  near.upper.rotation.x -= 0.34 * hello;
  near.elbow.rotation.z += hello * (0.26 + 0.31 * sway);
  near.elbow.rotation.x -= 0.43 * hello;
  near.paw.rotation.z += hello * (0.2 + 0.43 * sway);
  near.ear.rotation.z += 0.18 * pulse(t, 1.37, 1.46, 1.53, 1.77);
  far.upper.rotation.z -= 0.17 * hello;
  if (below) {
    // In portrait Start is below Pip. Open both paws and nod toward it.
    const nod = pulse(t, 2.56, 2.85, 2.9, 3.29);
    head.rotation.x += 0.11 * nod;
    spine.rotation.x += 0.075 * invite;
    for (const { upper, elbow, paw, sign } of limbs) {
      upper.rotation.z += sign * 0.46 * invite;
      upper.rotation.x -= (0.45 * invite - 0.19 * nod);
      elbow.rotation.x -= (0.45 * invite - 0.25 * nod);
      paw.rotation.y += sign * 0.55 * invite;
    }
  } else {
    far.upper.rotation.z -= 1.03 * invite;
    far.upper.rotation.x -= 0.32 * invite;
    far.elbow.rotation.x -= 0.61 * invite;
    far.paw.rotation.y -= 0.57 * invite;
  }
  if (t < 2.2) face[0] = 0;
  face[3] = smile;
  if (welcome) {
    // The ears notice the player, then the eyes lead the pointing paw.
    // The title has its own clock. No gesture gates Start.
    const glance = pulse(t, 1.832, 2.19, 2.38, 2.93);
    const back = pulse(t, 3.265, 3.625, 3.97, 4.34);
    const tip = pulse(t, .07, .24, .28, .505);
    head.rotation.y += below ? .063 * glance : -.333 * glance + .282 * back;
    head.rotation.x += (below ? .21 : .055) * (glance - back) - .073 * tip;
    head.rotation.z -= .138 * back;
    near.ear.rotation.z += .276 * tip;
    far.ear.rotation.z -= .246 * pulse(t, .185, .313, .434, .686);
    near.paw.rotation.z += hello * .14 * sin(t * 10.2 - .41);
    face[0] = Math.max(pulse(t, 1.79, 1.856, 1.875, 1.96), pulse(t, 4.39, 4.452, 4.482, 4.577),
      pulse(t, 7.255, 7.333, 7.365, 7.456));
    face[3] = Math.max(face[3], .28 * back, .153 * pulse(t, 4.81, 5.28, 6.4, 6.88));
  }
}

// One active clip and a snapshot of the actual interrupted pose. The
// authoritative root is never keyed or moved. Only the visual actor changes.
export function perform(model: Group, clips: AnimationClip[], material: MeshToonMaterial) {
  const body = model.getObjectByName("Pip"), expression = model.getObjectByName("Expression");
  if (!(body instanceof SkinnedMesh) || !(expression instanceof SkinnedMesh))
    throw new Error("Courier requires body and facial skin");
  const weights = expression.morphTargetInfluences;
  if (!weights || weights.length !== 4) throw new Error("Missing expression shapes");
  const { nodes, bone, limbs } = jointTable(body);
  const pelvis = bone("pelvis"), spine = bone("spine"), head = bone("head");
  const tail = [bone("tail.01"), bone("tail.02"), bone("tail.03")];
  const collar = bone("scarf.front.01"), pin = bone("scarf.front.02");
  const follow = followThrough(head, spine, collar, tail, limbs, weights);
  const answer = headShake(head, limbs.map(limb => limb.ear));
  for (const mesh of [body, expression]) {
    mesh.material = material;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.boundingSphere = new Sphere(new Vector3(), 1.45);
  }
  const samples = bindClips(model, clips, weights);
  if (samples.size !== 18 || nodes.length !== 27) throw new Error("Incomplete production Pip");
  const sole = contactSolver(body, limbs);
  const original = nodes.map(b => b.position.clone());
  const oldP = nodes.map(b => b.position.clone());
  const oldQ = nodes.map(b => b.quaternion.clone());
  const oldFace = weights.slice();
  const old = new Vector3(), swap = new Quaternion();
  let prior: Pose | undefined;
  let epoch = -1, grounded = false, clock = 0, elapsed = 0, contact = 0, recovery = 0;
  let easing = false;
  let previousCourse = "", lastKick = Infinity, mirror = false, lastTitle = false;
  const mirroredPairs = [
    [limbs[0].upper, limbs[1].upper], [limbs[0].elbow, limbs[1].elbow],
    [limbs[0].hip, limbs[1].hip], [limbs[0].knee, limbs[1].knee], [limbs[0].ankle, limbs[1].ankle],
  ];
  function reflect(q: Quaternion) { q.y *= -1; q.z *= -1; }
  const play = (sim: Input, dt: number, gust: number, greeting: boolean, below = false, turn = false,
    motion = false, opening = false, contactHands = false, hold = false, answers = false) => {
    if (sim.mode === "pause" && prior) return;
    const p = sim.player, title = sim.mode === "title", reduce = sim.reducedMotion;
    const distanceSq = (p.pos.x - old.x) ** 2 + (p.pos.y - old.y) ** 2 + (p.pos.z - old.z) ** 2;
    const warp = epoch !== sim.effectEpoch || previousCourse !== sim.level.id || title !== lastTitle || distanceSq > 6.25;
    const glance = answer.prepare(dt, warp || !answers);
    follow.prepare(p, dt, warp || reduce);
    if (warp) {
      recovery = !title && prior ? 8 / 60 : 0;
      contact = clock = 0;
      prior = undefined;
    } else {
      contact = !p.grounded ? 0 : grounded ? max(0, contact - dt) : 0.1;
      recovery = max(0, recovery - dt);
      clock += dt;
    }
    old.set(p.pos.x, p.pos.y, p.pos.z);
    previousCourse = sim.level.id;
    epoch = sim.effectEpoch;
    lastTitle = title;
    grounded = p.grounded;
    const speed = Math.hypot(p.vel.x, p.vel.z);
    const pose = title ? "idle" : selectPose(sim, contact, recovery, speed);
    const hanging = pose === "ledge_hang" || pose === "ledge_mantle" || pose === "wall_climb";
    const kick = pose === "wall_kick" && (prior !== pose || lastKick > p.actionT);
    const reset = kick || prior !== pose;
    if (kick) mirror = p.wallX * cos(p.yaw) - p.wallZ * sin(p.yaw) < 0;
    lastKick = p.actionT;
    const noBlend = !prior || hanging || pose === "land" || pose === "recover" || pose === "jump_takeoff"
      || pose === "hurt" || pose === "bonk" || pose === "slide" || kick;
    if (reset) {
      elapsed = 0;
      for (let i = 1; i < nodes.length; i++) {
        oldP[i].copy(nodes[i].position);
        oldQ[i].copy(nodes[i].quaternion);
      }
      for (let i = 0; i < weights.length; i++) oldFace[i] = weights[i];
      easing = !noBlend;
      model.userData.pose = pose;
    } else {
      elapsed += dt;
    }
    prior = pose;
    for (let i = 1; i < nodes.length; i++) {
      nodes[i].position.copy(original[i]);
      nodes[i].quaternion.identity();
    }
    weights.fill(0);
    model.position.y = 0;
    const raw = phaseOf(pose, p, elapsed, reduce ? 0 : clock);
    // A held crest stays up on the salute's second lift until the card
    // closes. The turn and the follow-through read the same held phase.
    // Pip faces the path with reduced motion or with the turn switched off.
    const ahead = reduce || !turn;
    const phase = hold && pose === "celebrate_crest" ? min(raw, ahead ? CREST_STILL : CREST_HOLD) : raw;
    // Turn with the raised heel, centered on the stance. Only the presentation
    // group turns. The body, clip root, camera, input yaw and reward clock
    // keep their original values. An interruption restores facing immediately.
    if (!ahead && pose === "celebrate_crest") {
      const arc = sim.camYaw - (p.yaw + PI) - 0.19;
      model.rotation.y = Math.atan2(sin(arc), cos(arc)) * pulse(phase, 0.073, 0.346, 0.713, 0.981);
    } else model.rotation.y = 0;
    if (hanging) {
      model.position.y = climb(limbs, p, contactHands);
      weights[1] = 0.9;
    } else {
      const sample = samples.get(pose);
      if (!sample) throw new Error("Missing Pip clip " + pose);
      sample(reduce && pose === "celebrate_crest" ? CREST_STILL : phase);
      // Without the turn, the arm brings the held crest out from behind the hat.
      if (ahead && hold && pose === "celebrate_crest")
        limbs[0].upper.quaternion.premultiply(swap.setFromAxisAngle(UP, crestStill(sim).swing));
    }
    if (pose === "wall_kick" && mirror) {
      reflect(head.quaternion);
      reflect(spine.quaternion);
      reflect(tail[0].quaternion);
      for (const [a, b] of mirroredPairs) {
        swap.copy(a.quaternion);
        a.quaternion.copy(b.quaternion);
        b.quaternion.copy(swap);
        reflect(a.quaternion);
        reflect(b.quaternion);
      }
    }
    // Discrete silhouettes retain the move cues without a full-screen roll.
    if (reduce && (pose === "jump_backflip" || pose === "jump_chain_3")) {
      pelvis.position.copy(original[1]);
      pelvis.rotation.set(pose === "jump_backflip" ? -0.34 : 0, 0, 0);
    }
    if (pose === "idle" && !title && p.crouch) {
      spine.rotation.x += 0.28;
      head.rotation.x -= 0.17;
      for (const { hip, knee, ankle } of limbs) {
        hip.rotation.x = -0.68;
        knee.rotation.x = 1.36;
        ankle.rotation.x = -0.68;
      }
    }
    if (!reduce) {
      if (title && greeting) greet(limbs, head, spine, weights, clock, below, opening);
      else if (pose === "idle" && !p.crouch) {
        const t = clock % 7.8;
        head.rotation.y += 0.33 * glance * pulse(t, 3.2, 3.66, 4.4, 5);
        limbs[0].ear.rotation.z += 0.28 * glance * pulse(t, 3.65, 3.77, 3.81, 4.01);
      }
      const pace = min(1, speed / TUNE.run);
      const air = !grounded && !title && !hanging;
      const breeze = sin(clock * 7.8 + sin(clock * 2.1));
      for (const { sign, scarf, tip } of limbs) {
        scarf.rotation.x = 0.33 * pace + (air ? 0.21 : 0) + 0.13 * breeze;
        scarf.rotation.z = 0.16 * gust + sign * 0.034 * breeze;
        tip.rotation.x = 0.22 * sin(clock * 7.8 - 0.57) + 0.2 * gust;
        tip.rotation.z = 0.19 * gust;
      }
      collar.rotation.x = -0.015 * breeze;
      pin.rotation.x = -0.04 * breeze;
      for (let i = 1; i < tail.length; i++) {
        const lag = sin(clock * 3.4 - i * 0.82);
        tail[i].rotation.y = 0.12 * lag + 0.13 * sin(p.runPhase - i * 0.6) * pace;
        tail[i].rotation.x = (air ? -0.11 : -0.03) + 0.085 * lag;
      }
    }
    if (easing && elapsed < 0.095) {
      const blend = 1 - smoothstep(elapsed + dt, 0, 0.095);
      for (let i = 1; i < nodes.length; i++) {
        nodes[i].position.lerp(oldP[i], blend);
        nodes[i].quaternion.slerp(oldQ[i], blend);
      }
      for (let i = 0; i < weights.length; i++) weights[i] += (oldFace[i] - weights[i]) * blend;
    }
    if (opening && title && greeting && reduce) {
      head.rotation.y += .31;
      head.rotation.z += .072;
      weights[3] = .135;
    }
    if (motion && !title && !reduce) follow.finish(p, pose, clock, ratio(phase), elapsed, mirror, glance);
    answer.finish(reduce);
    if (grounded || title) {
      // A cancelled flip cannot leak pitch or forward drift into contact.
      pelvis.quaternion.identity();
      pelvis.position.set(0, sole(), 0);
    }
    const glow = p.invuln <= 0 || title ? 0 : reduce ? 0.1 : 0.13 + 0.065 * sin(clock * 10);
    material.emissive.setRGB(glow, glow * 0.18, glow * 0.06);
    model.userData.phase = ratio(phase);
  };
  // A caught crest rides the left paw. Read it, never pose it.
  return Object.assign(play, { paw: limbs[0].paw, shake: answer.start });
}
