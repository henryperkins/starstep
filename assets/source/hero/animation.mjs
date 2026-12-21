// Hand-keyed action library for the STARSTEP courier. Poses are authored in
// radians and world units at normalized times. Durations are preview lengths.
// Runtime phase follows actual travel, launch type, velocity, contact and mode.
import { Quaternion, Euler } from "three";
import { rig, index } from "./skin.mjs";

const { PI, sin, cos } = Math;
const turn = 2 * PI;
const round = (x) => Math.round(x * 1e6) / 1e6;
const times = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const both = [1, -1];
const neutral = [0, 0, 0, 0];
const focused = (n = 1) => [0, n, 0, 0];
const joy = (n = 1) => [0, 0, 0, n];
const pain = (n = 1) => [0, 0, n, 0];

// The long toes roll onto their beveled front at toe-off. The engine refines
// this estimate against the deformed sole after blending two poses.
function height(hip, knee, foot) {
  const bend = hip + knee;
  const toe = Math.max(0.168 * sin(foot) - 0.009, 0.105 * sin(foot), -0.086 * sin(foot));
  return 0.155 * (1 - cos(hip)) - 0.018 * sin(hip)
    + 0.13 * (1 - cos(bend)) - 0.007 * sin(bend) + 0.09 * (1 - cos(foot)) - toe;
}

// Each arm uses pitch, spread and elbow curl. Leg pitch is measured at the
// hip, knee curl and absolute boot pitch. Positive side is Pip’s left.
function pose({ body, head, arms, legs, turn: spin, ears, tail, face, contact = false, lift = 0, breath = 0 }) {
  const frame = {};
  const rotate = (bone, [x = 0, y = 0, z = 0]) => {
    frame[bone] = new Quaternion().setFromEuler(new Euler(x, y, z, "YXZ")).toArray();
  };
  if (body) rotate("spine", body);
  if (head) rotate("head", head);
  if (spin) {
    rotate("pelvis", spin);
    // Turn around the body center. Rotating around the tail base would
    // swing the head through the floor near a shortened jump or dive.
    if (spin[0]) frame.height = [0, -0.18 * cos(spin[0]), -0.18 * sin(spin[0])];
  }
  if (breath) frame.breathe = [0, 0.195 + breath, 0];
  let rise = 1;
  for (const s of both) {
    const side = s > 0 ? ".L" : ".R";
    const [arm, spread, elbow = 0, yaw = 0] = typeof arms === "function" ? arms(s) : arms;
    const [hip, knee, foot = 0] = typeof legs === "function" ? legs(s) : legs;
    rotate("upperArm" + side, [arm, s * yaw, s * spread]);
    rotate("forearm" + side, [elbow]);
    rotate("thigh" + side, [hip]);
    rotate("shin" + side, [knee]);
    rotate("foot" + side, [foot - hip - knee]);
    if (ears) rotate("ear" + side, [ears[0], 0, s * ears[1] + (s === 1 ? ears[2] || 0 : 0)]);
    rise = Math.min(rise, height(hip, knee, foot));
  }
  if (tail) rotate("tail.01", tail);
  if (contact || lift) frame.height = [0, -0.18 + lift - (contact ? rise : 0), 0];
  if (face) frame.face = face;
  return frame;
}

const actions = [];
function clip(name, duration, schedule, draw) {
  const frames = schedule.map((p, i) => pose(draw(p, i)));
  const tracks = [];
  for (const key of new Set(frames.flatMap((frame) => Object.keys(frame)))) {
    const translation = key === "height" || key === "breathe";
    const path = key === "face" ? "weights" : translation ? "translation" : "rotation";
    const node = key === "face" ? rig.length + 1 : index(translation ? key === "height" ? "pelvis" : "spine" : key);
    const rest = key === "face" ? neutral : translation ? [0, key === "height" ? -0.18 : 0.195, 0] : [0, 0, 0, 1];
    const rows = frames.map(f => f[key] || rest);
    if (rows.every(v => v.every((x, j) => Math.abs(x - rest[j]) < 0.00001))) continue;
    const constant = rows.every(v => v.every((x, j) => Math.abs(x - rows[0][j]) < 0.00001));
    const keys = constant ? [rows[0]] : rows;
    // Preserve winding through full rotations. Consecutive quaternions
    // represent the short arc of each authored segment.
    if (path === "rotation") for (let i = 1; i < keys.length; i++) {
      if (keys[i].reduce((a, v, k) => a + v * keys[i - 1][k], 0) < 0)
        keys[i] = keys[i].map(x => -x);
    }
    tracks.push({ node, path, times: constant ? [0] : schedule.map(t => round(t * duration)), keys });
  }
  actions.push({ name, tracks, duration });
}

clip("idle", 2.4, [0, 0.13, 0.24, 0.35, 0.47, 0.57, 0.6, 0.634, 0.73, 0.86, 1], (u, i) => {
  const b = sin(turn * u), drift = cos(turn * u);
  return {
    body: [0.019 * b, 0.036 * drift], breath: b * 0.007,
    head: [-0.031 * b, 0.071 * b, -0.023 * drift],
    arms: s => [s * 0.032 * drift, 0.036 + b * 0.025, -0.103 - 0.046 * b], legs: [0, 0],
    ears: [b * 0.04, 0.017 * drift, i === 4 ? 0.24 : i === 5 ? -0.05 : 0],
    tail: [-0.07 * drift, 0.24 * b], face: i === 6 ? [1,0,0,0] : neutral,
  };
});

function gait(run) {
  // One foot traces contact, down, pass, toe release, flight and recovery.
  const stride = run
    ? [[-0.77,0.23,-0.29],[-0.54,0.70,0],[-0.15,0.58,0],[0.41,0.19,0.30],
       [0.62,0.44,0.83],[0.32,1.13,1.14],[-0.64,1.26,0.55],[-1.07,0.86,0.17]]
    : [[-0.43,0.14,-0.14],[-0.32,0.36,0],[-0.09,0.22,0],[0.21,0.1,0.09],
       [0.34,0.22,0.38],[0.18,0.69,0.49],[-0.34,0.75,0.17],[-0.54,0.39,-0.02]];
  return (u, i) => {
    const drive = cos(turn * u), bounce = sin(turn * 2 * u);
    return {
      body: [run ? 0.24 - bounce * 0.055 : 0.075, 0.167 * drive, 0.059 * sin(turn * u)],
      head: [run ? -0.193 + bounce * 0.025 : -0.065, -0.114 * drive, -0.035 * sin(turn * u)],
      arms: s => [0.11 + s * (run ? 0.97 : 0.53) * drive, 0.114 + 0.081 * Math.abs(drive),
        run ? -0.82 + s * drive * 0.36 : -0.26 + s * drive * 0.14],
      legs: s => stride[(i + (s > 0 ? 0 : 4)) % 8], contact: true,
      lift: run && i % 4 === 3 ? 0.034 : 0,
      tail: [run ? -0.21 + 0.084 * bounce : -0.045, -0.212 * drive],
    };
  };
}
clip("walk", 0.7, times(8), gait(false));
clip("run", 0.55, times(8), gait(true));

clip("jump_takeoff", 0.066667, [0, 0.36, 1], (_, i) => {
  const bend = [0.39, 0.57, 0.07][i];
  return {
    body: [bend * 0.49], head: [-0.23], arms: [bend * 1.73 - 0.13, 0.35, -0.36],
    legs: s => [-bend + s * 0.09, bend * 1.87, i === 2 ? 0.34 : 0],
    tail: [-0.15 + bend * 0.66], contact: i < 2, face: focused(),
  };
});

function leap(style) {
  return (u, i) => {
    const fall = Math.max(0, 2 * u - 1);
    const lift = sin(PI * u);
    const twist = style === 3 ? [0, 0.55, 1.82, PI, 4.85, 5.92, turn][i] : 0;
    const lead = style === 2 ? 1 : -1;
    return {
      turn: [0, twist], body: [0.14 - lift * 0.16, -lead * 0.16 * lift, 0.069 * lift],
      head: [-0.18 + 0.35 * u, 0.073 * lead * lift],
      arms: s => style === 3
        ? [-0.23, 0.49 + 0.82 * lift, -0.27]
        : [(s === lead ? 0.56 : style === 2 ? -1.9 : -1.22) * (1 - 0.81 * fall), 0.36 + u * 0.79, -0.31],
      legs: s => s === lead
        ? [-(0.63 + lift * 0.58) * (1 - 0.82 * fall), 0.46 + 0.47 * lift, 0.18 - u * 0.31]
        : [0.35 - 0.53 * fall, 0.28 + 0.98 * lift, 0.53 + 0.39 * lift - 0.61 * fall],
      tail: [-0.24 + 0.59 * u], face: focused(0.93 - 0.77 * u),
    };
  };
}
clip("jump_air", 0.72, [0, 0.23, 0.48, 0.68, 0.9, 1], leap(1));
clip("jump_chain_2", 0.833333, [0, 0.2, 0.43, 0.65, 0.84, 1], leap(2));
clip("jump_chain_3", 1, times(6), leap(3));

// No arrival event is manufactured by a clip. The runtime starts land only
// when a support is acquired, including a pound against the ground.
function settle(hit) {
  return (_, i) => {
    const bend = (hit ? [0.16, 0.62, 0.37, 0.12, 0] : [0.41, 0.32, 0.11, 0.035, 0])[i];
    return {
      body: [0.51 * bend], head: [0.12 * bend, 0, 0.05 * bend], contact: true,
      ears: [-0.36 * bend, 0.286 * bend],
      arms: [-0.13 + 1.21 * bend, 0.09 + 0.8 * bend, -0.23],
      legs: [-bend, bend * 1.93], tail: [0.68 * bend], face: focused(bend),
    };
  };
}
clip("land", 0.1, [0, 0.3, 0.54, 0.78, 1], settle(true));
clip("recover", 0.133333, times(4), settle(false));

clip("jump_long", 0.55, times(4), (u, i) => {
  const stream = [0.62, 0.97, 1, 0.65, 0.05][i];
  return {
    turn: [0.78 * stream], body: [0.17], head: [-0.55 * stream],
    arms: [0.48, 0.53 + 0.62 * stream, -0.24],
    legs: s => [-0.95 + 0.78 * stream + s * 0.13, 0.15 + 0.21 * u, 0.61 * stream - 0.17],
    tail: [-0.32], face: focused(0.8),
  };
});
clip("jump_backflip", 0.933333, times(8), (u, i) => {
  const tuck = [0.22, 0.38, 0.89, 1, 1, 0.85, 0.62, 0.35, 0][i];
  const spin = [0, 0.24, 0.99, 2.1, 3.33, 4.59, 5.65, 6.18, turn][i];
  return {
    turn: [-spin], body: [0.45 * tuck], head: [-0.18 + 0.37 * tuck],
    arms: [-1.07 + 0.68 * tuck, 0.9 - 0.46 * tuck, -0.23 - 0.63 * tuck],
    legs: [-0.19 - 1.13 * tuck, 0.19 + 1.02 * tuck, 0.39 * tuck],
    tail: [-tuck * 0.54], face: focused(0.87),
  };
});

// Canonical push with the left boot. Mirroring swaps limbs and reflects
// the quaternion around the sagittal plane at the real wall launch.
clip("wall_kick", 0.49, [0, 0.12, 0.3, 0.65, 1], (_, i) => {
  const push = [0.11, 0.88, 1, 0.56, 0][i];
  return {
    body: [0.19, 0.22 * push, 0.13 * push], head: [-0.13, -0.24 * push],
    arms: s => [s > 0 ? -1.25 : 0.54, 0.87 - 0.31 * push, -0.32],
    legs: s => s > 0 ? [0.92 * push - 0.22, 0.41 - 0.27 * push, 0.34 * push] : [-0.87, 0.95, 0.24],
    tail: [-0.16, 0.27 * push], face: focused(),
  };
});

clip("ground_pound", 0.35, [0, 0.2, 0.46, 0.65, 1], (_, i) => {
  const tuck = [0.48, 1.18, 0.81, 0.21, 0.16][i];
  return {
    body: [0.19 + 0.18 * tuck], head: [0.21 - 0.22 * tuck],
    arms: [-0.39, 1.52 - tuck * 0.57, -0.44], legs: [-tuck, 0.83 * tuck],
    tail: [0.13 + tuck * 0.41], face: focused(),
  };
});
clip("dive", 0.42, [0, 0.17, 0.45, 0.78, 1], (_, i) => {
  const reach = [0.25, 0.68, 1, 0.96, 0.85][i];
  return {
    turn: [reach * 1.12], body: [0.18], head: [-0.8 * reach],
    arms: [-0.98 - 1.81 * reach, 0.55 - 0.27 * reach, -0.43 + 0.39 * reach],
    legs: s => [0.17 * reach, 0.36 - 0.18 * reach + s * 0.13, 0.73 * reach],
    tail: [-0.83, 0.11], face: focused(),
  };
});
clip("slide", 0.55, [0, 0.17, 0.51, 0.8, 1], (_, i) => {
  const brace = [0.92, 1, 0.9, 0.68, 0.31][i];
  return {
    body: [-0.53 * brace], head: [0.66 * brace],
    arms: [0.2, 0.93 * brace, -0.41], legs: s => [-1.29 * brace + s * 0.08, 0.37, -0.67 * brace],
    contact: true, tail: [0.21, 0.52], face: focused(brace),
  };
});

function flinch(hit) {
  return (_, i) => {
    const force = [0.56, 1, 0.78, 0.37, 0][i];
    return {
      body: [-0.41 * force, 0, hit ? 0.21 * force : 0],
      head: [0.26 * force, hit ? 0.29 * force : 0, -0.11 * force],
      arms: [-0.71 * force, (hit ? 1.14 : 0.44) * force, -0.61 * force],
      legs: [-0.47 * force, 0.79 * force], ears: [-0.29 * force, -0.44 * force],
      tail: [-0.4 * force], face: pain(Math.min(1, 2 * force)),
    };
  };
}
clip("bonk", 0.22, [0, 0.22, 0.46, 0.73, 1], flinch(false));
clip("hurt", 0.32, [0, 0.18, 0.44, 0.76, 1], flinch(true));

clip("celebrate_crest", 1.15, [0, 0.12, 0.22, 0.34, 0.48, 0.61, 0.73, 0.87, 1], (_, i) => {
  const cheer = [0, -0.13, 0.65, 1, 0.86, 0.98, 0.72, 0.29, 0][i];
  const bend = [0, 0.64, 0.25, 0.06, 0.18, 0.11, 0.26, 0.18, 0][i];
  const reach = Math.max(0, cheer);
  return {
    body: [0.43 * bend - 0.17 * reach, -0.17 * reach, -0.15 * reach],
    head: [-0.21 * reach, 0.36 * reach, 0.28 * reach],
    arms: s => [-0.29 - 0.12 * reach, 0.26 + (s > 0 ? 2.11 : 1.12) * cheer, -0.19 - 0.52 * reach],
    legs: s => [-bend + (s > 0 ? 0.19 * reach : 0), 2 * bend + (s > 0 ? 0.98 * reach : 0), s > 0 ? reach * 0.58 : 0],
    contact: true, ears: [-0.21 * bend, 0.16 * reach], tail: [0.38 * cheer, -0.36 * reach],
    face: joy(Math.min(1, 1.4 * reach)),
  };
});

export { actions };
