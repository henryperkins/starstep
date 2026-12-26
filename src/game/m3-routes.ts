// Section names limit a legal input sequence, never the loaded campaign.
export type SectionEnd = "ring" | "ember" | "crown";
import type { CrestReplayCommand } from "@/game/diagnostics";
import { CROWN } from "@/game/content/crown";
import type { Sim } from "@/game/sim";

// Legal 60 Hz inputs on the default smart camera. A menu command occupies one
// tick, with all keys released. Each independent trip begins at a fresh title.
export type SectionTick = { keys: string[]; command?: CrestReplayCommand };
export type SectionRoute = {
  stage: SectionEnd | "integrated";
  startSave: null;
  target: string;
  tickInputs: SectionTick[];
  /** The mounted tour begins with an authored prefix. The verifier binds
   * its phase-sensitive first clear separately from free-play revisits. */
  finish?: "sunwing-v1";
  expected: { course: "keep"; mode: "play"; health: 8; found: string[] };
};

type Run = readonly [number, ...string[]] | CrestReplayCommand;
const W = "KeyW", A = "KeyA", S = "KeyS", D = "KeyD", jump = "Space", crouch = "ShiftLeft";
const interact: Run = [1, "KeyG"];
const long: Run = [1, W, crouch, jump];
const back: Run[] = ["return", [25]];
const leaveReds: Run[] = ["return", "confirm", [25]];

// D15 segments, independent of how the player earned access. Begin at the
// title with Smart Follow, at the ordinary Keep spawn or on the crest card.
const toCrown: Run[] = [[25], [18, W], [213, W, D], [20, W, A], interact, [25]];
export const crownApproach = sectionTicks([1, "Enter"], ...toCrown);
export const revisitCrown = sectionTicks(...toCrown);
export const crownReturn = sectionTicks(...back);

export function sectionTicks(...runs: Run[]): SectionTick[] {
  return runs.flatMap<SectionTick>((run) => {
    if (typeof run === "string") return [{ keys: [], command: run }];
    const [ticks, ...keys] = run;
    return Array.from({ length: ticks }, () => ({ keys }));
  });
}

function route(stage: SectionRoute["stage"], runs: Run[], earned: string[]): SectionRoute {
  return {
    stage, startSave: null, target: earned[earned.length - 1], tickInputs: sectionTicks(...runs),
    expected: { course: "keep", mode: "play", health: 8, found: [...earned].sort() },
  };
}

const toMeadow: Run[] = [[25], [106, W, A], [160, W, D], interact, [25]];
const toRing: Run[] = [[25], [31, W], [40, W, jump], [165, W], interact, [25]];
const prerequisites: Run[] = [
  [1, "Enter"], ...toMeadow,
  [121, W], [42, W, jump], [16, W], [43, W, jump], [30, W], [44, W, jump], [26, W], [8, W, jump], "return",
  [25], [16, W], [100, A], "return",
  [25], [126, D], [19, D, jump], [18, jump], [4], [2, A], [21, A, jump], [23, jump], [3], [20, A, jump], "return",
];
const beforeRing = ["meadow-summit", "keep-courtyard", "keep-lookout"];
const toSecondStep: Run[] = [...toRing, [110, W], long, [74, W], long, [58, W]];
const toPlaza: Run[] = [...toSecondStep, long, [60, W], [25]];
const westBank: Run[] = [[54, A], [43, A, jump], [27, A], [44, A, jump], [20], [57, "KeyE"]];

const ringTrips: Record<string, Run[]> = {
  // Catch the shuttle approaching centre. Ride it through the right extreme
  // before jumping off on its return. Walk through the earned portal.
  "clouds-far": [[86], [39, W], long, [164], [16, W], long, [64, W], "continue", [18, W], [18], interact, [25]],
  "clouds-secret": [...westBank, [24, W], [47, W, jump], [12, W], [20], ...leaveReds],
  "clouds-reds": [
    ...westBank, [21, A, S], [18], [20, W, D], [18],
    [15, D], [44, D, jump], [20, D], [44, D, jump], [103, D], [43, D, jump], [17, D], [25], [60, "KeyQ"],
    [28, D, S], [18], [38, W], [18], [18, S], [20], [49, A], [42, A, jump], [45, A], [20], [26, A], [20],
    [12, jump], ...back,
  ],
  "clouds-mastery": [
    [54, D], [43, D, jump], [17, D], [25], [47, "KeyQ"], [29, W], long, [64, W], long, [70, W], ...leaveReds,
  ],
};

export const ringRoutes = Object.entries(ringTrips).map(([id, trip]) =>
  route("ring", [...prerequisites, ...toPlaza, ...trip], [...beforeRing, id]));

// Branch points shared by the failure, retry, return and revisit checks.
export const ringApproach = sectionTicks(...prerequisites, ...toPlaza);
export const ringChain = sectionTicks(...prerequisites, ...toSecondStep);
export const revisitRing = sectionTicks(...toPlaza);
export const ringRetry = route("ring", [
  ...prerequisites, ...toPlaza, [38, W], long, [120], // Miss the departing shuttle.
  [227], [39, W], long, [164], [16, W], long, [64, W], "continue", [18, W], [18], interact, [25],
], [...beforeRing, "clouds-far"]);

const toEmber: Run[] = [[25], [106, W, D], [160, W, A], interact, [25]];
const requiredIsles = ["clouds-far", "clouds-secret", "clouds-mastery"];
const beforeEmber = [...beforeRing, ...requiredIsles];
const enterEmber: Run[] = [
  ...prerequisites, ...requiredIsles.flatMap((id) => [...toPlaza, ...ringTrips[id]]), ...toEmber,
];
const firstStair: Run[] = [[108, W], [43, W, jump]];
const preVault: Run[] = [...firstStair, [41, W], [45, W, jump], [36, W], [45, W, jump], [35, W], [25]];
const toShaft: Run[] = [...preVault, [95, W], [25]];
const gallery: Run[] = [
  ...firstStair, [12, W], [20], [27, A], [43, A, jump], [27, A], [43, A, jump], [8, A], [25],
  [34, "KeyE"], [28, W], [44, W, jump],
];
const toChimneys: Run[] = [...preVault, [69, D], [43, D, jump], [18, D], [25], [57, "KeyQ"], [28, W]];

// Release once at each contact. Holding a single jump cannot rearm a kick.
function climb(first: string, opposite: string): Run[] {
  return [[7, first], [10, first, jump], [1, first], [25, opposite, jump], [1, opposite], [34, first, jump], [5, first], [20]];
}
function throughVault(first: string, opposite: string): Run[] {
  return [
    ...toShaft, ...climb(first, opposite), [73, W], [18], [37, opposite],
    "continue", [20], [21, W], [17], interact, [25],
  ];
}

const emberTrips: Record<string, Run[]> = {
  "ember-vault": throughVault(A, D),
  "ember-secret": [...gallery, [24, W], [20], [15, A], [20], ...leaveReds],
  "ember-reds": [
    ...gallery, [40, W], [46, W, jump], [26, W], [22], [37, D],
    [1, D, crouch, jump], [42, D], [20], [12, jump], ...back,
  ],
  "ember-mastery": [...toChimneys, long, [70, W], [25], ...climb(A, D), ...back],
};

export const emberRoutes = Object.entries(emberTrips).map(([id, trip]) =>
  route("ember", [...enterEmber, ...trip], [...beforeEmber, id]));
export const otherVaultExit = route("ember", [...enterEmber, ...throughVault(D, A)], [...beforeEmber, "ember-vault"]);
export const emberApproach = sectionTicks(...enterEmber);
export const revisitEmber = sectionTicks(...toEmber);
export const practiceClimb = sectionTicks(...climb(A, D));
export const chimneyApproach = sectionTicks(...toChimneys);

// The M3 Skykeep practice corner, from the title: pass south of the catch block, jump a little short of it and
// pull up, run north over it to the trellis, climb to the top, then lower back over the edge and climb down.
export const practiceCorner = sectionTicks(
  [1, "Enter"], [25], [52, S], [20], [185, A], [20],
  [40, D, jump], [269, D], [20], [110, S, crouch], [25],
);

// Complete section tours for desktop qualification. Keep the timed crossing
// first. Explore the flanks before depositing the reds so the return prompts
// agree with the independent trips. These extra climbs also use Smart Camera.
const roof: Run[] = [
  [25], [210, W, A], [41, W, D], [20], [9, "KeyE"], [32, W, jump], [10, jump], [15],
  [27, W, jump], [10, jump], [16], [20, W, D, jump], [22, jump], [15],
  [41, W, D, jump], [8, jump], [20], [14, jump], "return",
];
const timber: Run[] = [
  ...toMeadow, [142, D], [19, D, jump], [18, jump], [4], [21, A, jump], [23, jump],
  [3], [20, A, jump], [33, jump], [4], [8, A], [1, A, crouch, jump], [22, A, jump], "return",
];
const hedge: Run[] = [...toMeadow, [101, D], [20], [345, A], "return"];
const timberStep: Run[] = [[28, W, D, jump], [22, jump], [20]];
const meadowReds: Run[] = [
  ...toMeadow, [34, W], [17], [39, A], [28, A, jump], [17, jump], [20],
  [19, W, jump], [33, jump], [16], [25, W, D, jump], [28, jump], [25, "KeyE"],
  ...timberStep, ...timberStep, ...timberStep, [43, W, D, jump], [15, jump], [25],
  [10, S], [2, D, S], [1, S, crouch, jump], [32, S], [1, S, "KeyF"], [20, S], [20],
  [6, S], [63, A, S], [20], [15, jump], ...back,
];

export function sectionRoute(stage: SectionEnd | "integrated"): SectionRoute {
  if (!["ring", "ember", "crown", "integrated"].includes(stage)) throw new Error(`No legal route bound for ${stage}`);
  const isles = [...requiredIsles, "clouds-reds"];
  const runs: Run[] = [
    ...prerequisites, ...isles.flatMap((id) => [...toPlaza, ...ringTrips[id]]),
    ...roof, ...timber, ...hedge, ...meadowReds,
  ];
  const ids = [...beforeRing, ...isles, "keep-roof", "meadow-mastery", "meadow-secret", "meadow-reds"];
  if (stage !== "ring") {
    for (const id of ["ember-vault", "ember-secret", "ember-mastery", "ember-reds"]) {
      runs.push(...toEmber, ...emberTrips[id]);
      ids.push(id);
    }
  }
  if (stage === "crown" || stage === "integrated") {
    return { ...route(stage, runs, [...ids, "crown-finale"]), finish: "sunwing-v1" };
  }
  return route(stage, runs, ids);
}

export const journeys = ["mixed", "no-reds", "no-mastery", "completionist"] as const;
export type Journey = typeof journeys[number];

/** Each cut falls immediately after a real return to the keep. Retain the
 * authored 13,111-tick section as an independent compatibility check. */
export function campaignTrips(name: Journey) {
  const full = sectionRoute("ember").tickInputs;
  const cuts = [
    ["meadow-summit", 649], ["keep-courtyard", 791], ["keep-lookout", 1053],
    ["clouds-far", 2079], ["clouds-secret", 3071], ["clouds-mastery", 4066], ["clouds-reds", 5756],
    ["keep-roof", 6337], ["meadow-mastery", 6973], ["meadow-secret", 7757], ["meadow-reds", 8859],
    ["ember-vault", 9990], ["ember-secret", 10875], ["ember-mastery", 12035], ["ember-reds", 13086],
  ] as const;
  if (full.length !== 13111 || !journeys.includes(name)) throw Error("Unrecognized M3 input catalogue");
  const before: { id: string; frames: SectionTick[] }[] = [], after: typeof before = [];
  let start = 0;
  for (const [id, end] of cuts) {
    const frames = full.slice(start, end);
    start = end;
    if (name === "completionist" && id === "meadow-summit") {
      // Brake after the jump and take the Meadow ring. The extra 300
      // ticks cover exactly one shuttle period before entering Ring.
      frames.splice(-1, 1, ...sectionTicks("continue", [18, S], [20], [30, D], [18], interact, [213]));
    }
    const optional = name === "mixed" ? end > 9990 : name === "no-reds" ? id.endsWith("-reds")
      : name === "no-mastery" && id.endsWith("-mastery");
    (optional ? after : before).push({ id, frames });
  }
  return { before, after };
}

/** Inputs only. Wait for the two real moving platforms, since the player's
 * arrival phase depends on the rest of the campaign. Revisit starts at the
 * Crown spawn and takes the already-earned summit ring without a new card. */
export function* crownTraversal(
  sim: Sim, revisit = false, { miss = false, card = false } = {},
): Generator<SectionTick> {
  const player = sim.player;
  const frame = (...keys: string[]): SectionTick => ({ keys });
  const requireState = (valid: boolean, where: string) => {
    if (!valid) throw new Error(`Crown tour diverged at ${where}: ${JSON.stringify(sim.snapshot())}`);
  };
  function* until(ready: () => boolean, ...keys: string[]) {
    for (let i = 0; !ready() && i < 420; i++) yield frame(...keys);
    requireState(ready(), "waiting for " + (keys.join("+") || "a landing or platform"));
  }
  const stop = () => until(() => player.grounded && Math.hypot(player.vel.x, player.vel.z) < .01);
  const forward = (z: number) => until(() => player.pos.z <= z, W);
  function* leap(landing: number) {
    yield frame(W, jump);
    yield* until(() => player.grounded, W, jump);
    requireState(player.support === landing, "landing " + landing);
    yield frame(W);
  }
  if (!revisit) {
    requireState(sim.level.id === "keep" && sim.gateFor("crown").open, "G4");
    yield* stop();
    yield* forward(14.5);
    yield* until(() => player.pos.x >= 16.03, W, D);
    yield* until(() => sim.near?.course === "crown", W, A);
    yield* stop();
    requireState(sim.near?.course === "crown" && player.support === 0, "east tower");
    yield frame("KeyG");
    yield* until(() => player.grounded, "KeyG");
    yield frame();
  }
  requireState(sim.level.id === "crown" && player.support === CROWN.start && !sim.checkpointRank, "running start");
  yield* forward(4.1);
  yield* leap(CROWN.step);
  yield* forward(-.5);
  yield* leap(CROWN.leap);
  yield* forward(-5.4);
  yield* leap(CROWN.crossing);
  yield* forward(-12.4);
  yield* stop();
  requireState(sim.checkpointRank === 1, "crossing");
  if (miss) {
    // Run off the crossing. Release on damage and wait for a real respawn.
    const health = player.health;
    yield* until(() => player.health < health, D);
    yield* stop();
    requireState(sim.checkpointRank === 1 && player.support === CROWN.crossing, "crossing retry");
  }
  const west = sim.solids[CROWN.west];
  yield* until(() => west.px < -1.72 && west.ox >= -1.72);
  yield* forward(-16.05);
  yield* leap(CROWN.west);
  yield* forward(-21.25);
  yield* stop();
  yield* until(() => west.px > 2.1 && west.ox <= 2.1);
  yield* forward(-22.85);
  yield* leap(CROWN.east);
  yield* forward(-28.1);
  yield* stop();
  yield* until(() => Math.abs(player.pos.x) < .3);
  yield* forward(-29.25);
  yield* leap(CROWN.court);
  yield* forward(-35.7);
  yield* stop();
  requireState(sim.checkpointRank === 2, "court");
  yield* forward(-43.5);
  yield* stop();
  requireState(player.support === CROWN.shaft, "shaft");
  yield frame(A, jump);
  yield* until(() => player.wallT > 0, A, jump);
  for (const wall of [CROWN.left, CROWN.right, CROWN.left]) {
    requireState(sim.snapshot().wall === wall, "wall " + wall);
    const direction = wall === CROWN.left ? D : A;
    yield frame(direction);
    yield frame(direction, jump);
    requireState(player.action === "wall", "wall kick");
    yield* until(() => player.wallT > 0 || player.grounded, direction, jump);
  }
  requireState(player.support === CROWN.right, "rim");
  yield* stop();
  yield* forward(-48.45);
  yield* until(() => Math.abs(player.pos.x) < .54, W, A);
  requireState(sim.checkpointRank === 3 && player.support === CROWN.summit, "summit");
  if (!revisit) {
    yield* until(() => sim.mode === "crest", W);
    requireState(sim.crestId === "crown-finale", "beacon");
    if (card) {
      yield { keys: [], command: "return" };
      requireState(sim.level.id === "keep", "reward card");
      yield* stop();
      yield frame();
      return;
    }
    yield { keys: [], command: "continue" };
  } else {
    yield* forward(-53.2);
  }
  // Counter-steer the Smart Follow turn after the last wall kick.
  // Free Camera (also used for reduced motion) stays aligned with the ring.
  if (sim.cameraMode === "smart") yield* until(() => player.pos.z <= -56.8, W, D);
  else yield* forward(-56.8);
  yield* stop();
  const { anchor: [x, , z], radius } = sim.level.returnPortal!;
  requireState(Math.hypot(player.pos.x - x, player.pos.z - z) < radius, "ring approach");
  yield frame("KeyG");
  requireState(sim.level.id === "keep", "summit ring");
  yield* stop();
  yield frame();
}

// Courtyard drills, sampled at 60 Hz with the same input as campaign journeys.
export const wallPractice = sectionTicks([1, "Enter"],
  [25], [42, D], [102, W], [142, D], [34, W], [7, A], [9, A, jump],
  [1, A], [1, D, jump], [20, D], [1, A, jump]);
export const longPractice = sectionTicks([1, "Enter"],
  [25], [42, S], [180, D], [19, W], [21, W, jump], [20, jump], [4],
  [18, W], [1, W, crouch, jump], [22, W, jump], [30]);
