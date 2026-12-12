// The primary run keeps signed render buffers. Fit uses only the separate archived study.
export const GAME = "61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961";
export const ART = "91dd8e99ec6832765ca0ca5a8c212f3934c07d7e";
export const FREEZE = "7e2a8e7300d42bd709ac1f6d880debfcf3a3b969608959cabf751ec378f61704";
export const PIP = "86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81";
export const ROLES = {
  pip: ["hero.pip", 0.92],
  meadow: ["terrain.grass.crown", 0.72],
  sod: ["terrain.grass.crown", 0.8],
  bank: ["terrain.soil.skirt", 0.88],
  timber: ["terrain.wood.deck", 0.85],
  grain: ["terrain.wood.deck", 0.85],
  limestone: ["prop.keep.arch", 0.9],
  tablet: ["prop.keep.arch", 0.9],
};
export const MAPS = {
  meadow: ["meadow-pass", "tile-meadow.png"],
  sod: ["moss-study", "paint-sod.png"],
  bank: ["moss-study", "paint-bank.png"],
  timber: ["meadow-pass", "tile-timber.png"],
  grain: ["meadow-pass", "tile-grain.png"],
  limestone: ["meadow-pass", "tile-limestone.png"],
  tablet: ["field-study", "tile-tablet.png"],
};
export const PROFILES = {
  desktop: [1920, 1080, 1],
  portrait: [390, 844, 2],
  landscape: [844, 390, 2],
};
// World.frameCamera retains the complete lens and clip rules in every pose.
// The first five fixtures use the earlier Meadow pass's camera inputs.
export const CASES = {
  arrival: { label: "Meadow arrival", course: "meadow", support: 0, at: [0, 0.58, 18], hud: true },
  crown: {
    label: "First terrace",
    course: "meadow",
    support: 0,
    at: [0, 0.58, 5.4],
    yaw: 0.05,
    fit: true,
  },
  deck: {
    label: "M07 deck",
    course: "meadow",
    support: 7,
    at: [-8, 2.08, 14],
    yaw: 0.58,
    pitch: 0.67,
    fit: true,
  },
  wall: {
    label: "Wall contact",
    course: "meadow",
    support: 0,
    at: [-6.32, 0.58, -2],
    yaw: -Math.PI / 2,
  },
  gate: { label: "Skykeep G1", course: "keep", support: 0, at: [-8, 0.58, -6], fit: true },
  light: {
    label: "Pip against the sky",
    course: "meadow",
    support: 0,
    at: [3.7, 0.58, 19.6],
    yaw: Math.PI,
    pitch: 0.06,
  },
  approach: {
    label: "G1 approach",
    course: "keep",
    route: "m2SummitPortal",
    tick: 240,
    support: 0,
  },
  step: {
    label: "Entry in motion",
    course: "meadow",
    route: "m2SummitPortal",
    tick: 305,
    support: 0,
    hud: true,
  },
  air: {
    label: "Above the first step",
    course: "meadow",
    route: "m2SummitPortal",
    tick: 407,
    support: -1,
  },
  land: {
    label: "Touchdown on M01",
    course: "meadow",
    route: "m2SummitPortal",
    tick: 416,
    support: 1,
    hud: true,
  },
  dive: { label: "M07 approach", course: "meadow", route: "meadowRoute", tick: 2343, support: -1 },
  slide: {
    label: "First M07 contact",
    course: "meadow",
    route: "meadowRoute",
    tick: 2349,
    support: 7,
    hud: true,
  },
};
export const ORDER = ["A", "B", "B", "A"];
export const WINDOWS = [
  { id: "G1", course: "keep", route: "m2SummitPortal", start: 199, end: 258 },
  { id: "M00-M01", course: "meadow", route: "m2SummitPortal", start: 297, end: 416 },
  { id: "M07", course: "meadow", route: "meadowRoute", start: 2307, end: 2366 },
];

export function check(ok, label) {
  if (!ok) throw new Error(label);
}
export function summary(xs) {
  check(xs.length && xs.every((v) => Number.isFinite(v) && v >= 0), "Missing or invalid samples");
  const sorted = [...xs].sort((a, b) => a - b),
    n = sorted.length;
  const q = (p) => sorted[Math.ceil(p * n) - 1];
  const mean = xs.reduce((a, b) => a + b, 0) / n;
  return {
    n,
    p50: q(0.5),
    p95: q(0.95),
    p99: q(0.99),
    max: q(1),
    mean,
    sd: Math.sqrt(xs.reduce((s, v) => s + (v - mean) ** 2, 0) / n),
  };
}
export function keyOf(role, mode, mapId, vertexColors = false, tint = 0xffffff, emission = 0) {
  check(
    Object.hasOwn(ROLES, role) && ["A", "B"].includes(mode) && Number.isInteger(mapId),
    "Invalid material request",
  );
  return JSON.stringify([
    role,
    mode,
    mapId,
    !!vertexColors,
    tint,
    emission,
    mode === "A" ? "signed-ramp" : [ROLES[role][1], 0],
  ]);
}
export function confirmPair(a, b, again) {
  for (const k of [
    "camera",
    "lights",
    "scene",
    "support",
    "state",
    "pose",
    "contact",
    "profile",
    "draw",
    "samples",
    "subject",
    "input",
  ]) {
    check(
      a[k] !== undefined && JSON.stringify(a[k]) === JSON.stringify(b[k]),
      "A/B mismatch in " + k,
    );
  }
  check(a.mode === "A" && b.mode === "B" && a.roles.length > 0, "A/B order or coverage");
  check(JSON.stringify(a.roles) === JSON.stringify(b.roles), "Role or texture changed");
  check(a.color !== b.color, "Identical A/B pixels");
  check(again.mode === "A" || again.mode === "B", "Missing repeat");
  const original = again.mode === "A" ? a : b;
  check(
    original.color === again.color && original.scene === again.scene,
    "Repeat did not restore exact pixels",
  );
}
