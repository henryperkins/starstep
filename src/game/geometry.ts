import type { Face } from "@/game/climb";
import type { LongJumpState, RankedCheckpointDef } from "@/game/course-rules";
import type { LessonId } from "@/game/lessons";
import type { Destination } from "@/game/progression";

export type CourseId = "keep" | "meadow" | "clouds" | "ember" | "crown";

export type Mat = "grass" | "stone" | "wood" | "cloud" | "brick" | "crate" | "sand" | "roof";

export type Move = { axis: "x" | "y" | "z"; amp: number; period: number; phase?: number };

export type Solid = {
  min: [number, number, number];
  max: [number, number, number];
  mat: Mat;
  move?: Move;
  climb?: readonly Face[];
};

export type CoinDef = { id: string; x: number; y: number; z: number; red?: boolean };
export type StarDef = {
  id: string; name: string; x: number; y: number; z: number; reds?: number;
  requiresMastery?: boolean; requiredSupportIndex?: number;
};
export type EnemyDef = {
  id: string;
  x: number;
  z: number;
  yTop: number;
  range: number;
  speed: number;
  axis: "x" | "z";
};
export type DoorDef = {
  course: Destination;
  x: number;
  y: number;
  z: number;
  need: number;
  label: string;
};
export type CheckpointDef = RankedCheckpointDef;
export type ReturnPortalDef = {
  anchor: [number, number, number];
  base: [number, number, number];
  requiredCrest: string;
  supportIndex: number;
  radius: number;
  verticalTol: number;
  destination: CourseId;
};
export type Cue = { id: string; x: number; z: number; r: number; requiredSupportIndex?: number } &
  ({ text: string; lesson?: never } | { lesson: LessonId; text?: never });
export type Spawn = { x: number; y: number; z: number; yaw: number };

export type Prop =
  | { k: "tree"; x: number; y: number; z: number; s?: number }
  | { k: "bush"; x: number; y: number; z: number; s?: number }
  | { k: "arch"; x: number; y: number; z: number; tint: string; label: string }
  | { k: "fountain"; x: number; y: number; z: number }
  | { k: "lava"; centerZ?: number }
  | { k: "tower"; x: number; y: number; z: number; h: number; r: number }
  | { k: "post"; x: number; y: number; z: number }
  | { k: "rock"; x: number; y: number; z: number; s?: number }
  | { k: "wisp"; x: number; y: number; z: number; s?: number }
  | { k: "halo"; x: number; y: number; z: number; r: number }
  | { k: "marker"; kind: "direction" | "stripe" | "jump-cue" | "wall-cue" | "crown"; x: number; y: number; z: number;
      walls?: readonly [number, number]; contactHeights?: readonly number[] };

export type Level = {
  id: CourseId;
  name: string;
  subtitle: string;
  tip: string;
  arrivalLesson?: LessonId;
  skyTop: string;
  skyBottom: string;
  fog: string;
  spawn: Spawn;
  killY: number;
  lava: boolean;
  /** A full return on contact instead of the original lava rebound. */
  lavaRecovery?: "checkpoint";
  longJump?: Omit<LongJumpState, "status">;
  wallPracticeSupports?: readonly [number, number];
  solids: Solid[];
  coins: CoinDef[];
  stars: StarDef[];
  enemies: EnemyDef[];
  doors: DoorDef[];
  checkpoints: CheckpointDef[];
  cues?: Cue[];
  returnPortal?: ReturnPortalDef;
  props: Prop[];
  /** Only the integrated Skykeep includes the castle after the original 17 solids. */
  castle?: true;
};

export function plat(
  x: number,
  top: number,
  z: number,
  sx: number,
  sz: number,
  sy: number,
  mat: Mat,
  move?: Move,
): Solid {
  return {
    min: [x - sx / 2, top - sy, z - sz / 2],
    max: [x + sx / 2, top, z + sz / 2],
    mat,
    move,
  };
}

export const courtyard: Level = {
  id: "keep",
  name: "Skykeep",
  subtitle: "The courtyard",
  tip: "",
  arrivalLesson: "move-look",
  skyTop: "#6eb6ef",
  skyBottom: "#e5f4c4",
  fog: "#d3ebbc",
  spawn: { x: 0, y: 2.1, z: 16, yaw: 0 },
  killY: -8,
  lava: false,
  longJump: { fromSupport: 11, toSupport: 12, retainAfterRecovery: false },
  wallPracticeSupports: [13, 14],
  solids: [
    plat(0, 0, 2, 48, 42, 4, "grass"),
    plat(0, 8, -16, 26, 8, 8, "stone"),
    plat(16.2, 11, -8, 5.2, 5.2, 11, "stone"),
    plat(0, 1, 10, 3.4, 3.4, 1, "stone"),
    plat(-16, 1.1, -5.5, 1.4, 1.4, 1.1, "crate"),
    plat(-16, 2.2, -6.4, 1.4, 1.4, 1.1, "crate"),
    plat(-15.1, 3.3, -7.5, 1.4, 1.4, 1.1, "crate"),
    plat(-12.2, 4.15, -11.05, 4.4, 2.9, 0.7, "stone"),
    plat(14, 0.75, 17, 3, 3, 0.75, "stone"),
    plat(14, 1.5, 13.8, 3, 3, 1.5, "stone"),
    plat(14, 2.25, 10.6, 3, 3, 2.25, "stone"),
    plat(19.5, 0.75, 17.5, 3.2, 3.2, 0.75, "wood"),
    plat(19.5, 0.75, 12.5, 3.2, 3.2, 0.75, "wood"),
    plat(18, 2.4, 1.5, 0.8, 4, 2.4, "stone"),
    plat(21.6, 2.4, 1.5, 0.8, 4, 2.4, "stone"),
  ],
  coins: [
    { id: "k1", x: -4, y: 1, z: 12 },
    { id: "k2", x: 4, y: 1, z: 12 },
    { id: "k3", x: 0, y: 1.9, z: 10 },
    { id: "k4", x: 6, y: 1, z: 4 },
    { id: "k5", x: -6, y: 1, z: 3 },
    { id: "k6", x: -16, y: 2.5, z: -5.5 },
    { id: "k7", x: -15.1, y: 4.1, z: -7.5 },
  ],
  stars: [
    { id: "keep-roof", name: "Over the Gate", x: -12.2, y: 5.7, z: -11 },
    { id: "keep-courtyard", name: "The Courtyard Trail", x: -9.5, y: 1.5, z: 14.5 },
    { id: "keep-lookout", name: "Lookout Lesson", x: 14, y: 3.55, z: 10.6 },
  ],
  enemies: [],
  doors: [
    { course: "meadow", x: -8, y: 1, z: -9.2, need: 0, label: "Meadow Rise" },
    { course: "clouds", x: 0, y: 1, z: -9.2, need: 3, label: "Ring Isles" },
    { course: "ember", x: 8, y: 1, z: -9.2, need: 6, label: "Ember Stair" },
  ],
  checkpoints: [],
  cues: [
    { id: "keep-meadow-dir", text: "Meadow Rise · follow the path left of the fountain.", x: 0, z: 13.6, r: 2.8 },
    { id: "keep-pad-long", lesson: "long-jump", x: 19.5, z: 17.5, r: 1.8 },
    { id: "keep-wall-kick", lesson: "wall-kick", x: 19.8, z: 4.1, r: 2.2 },
  ],
  props: [
    { k: "arch", x: -8, y: 0, z: -9.2, tint: "#2f8f62", label: "Meadow" },
    { k: "arch", x: 0, y: 0, z: -9.2, tint: "#79c6ef", label: "Isles" },
    { k: "arch", x: 8, y: 0, z: -9.2, tint: "#e15a45", label: "Ember" },
    { k: "fountain", x: 0, y: 1, z: 10 },
    { k: "tower", x: 16.2, y: 0, z: -8, h: 11, r: 2.55 },
    { k: "tree", x: -18, y: 0, z: 8, s: 1.2 },
    { k: "tree", x: -18, y: 0, z: 16, s: 1 },
    { k: "tree", x: 22.5, y: 0, z: 8, s: 1.15 },
    { k: "tree", x: 10, y: 0, z: 18, s: 0.9 },
    { k: "bush", x: -10, y: 0, z: 6, s: 1 },
    { k: "bush", x: 11, y: 0, z: 6, s: 0.8 },
    { k: "bush", x: -4, y: 0, z: 18, s: 0.7 },
    { k: "post", x: -12.2, y: 4.15, z: -11 },
    { k: "marker", kind: "direction", x: 0, y: 0.015, z: 13.6 },
    { k: "marker", kind: "stripe", x: 19.5, y: 0.765, z: 17 },
    { k: "marker", kind: "stripe", x: 19.5, y: 0.765, z: 15.84 },
    { k: "marker", kind: "stripe", x: 19.5, y: 0.765, z: 12 },
    { k: "marker", kind: "wall-cue", x: 19.8, y: 0.02, z: 4.1 },
  ],
};

export const meadow: Level = {
  id: "meadow",
  name: "Meadow Rise",
  subtitle: "Hills and hedges",
  tip: "",
  skyTop: "#67b4ee",
  skyBottom: "#d7f3b4",
  fog: "#c6e7a4",
  spawn: { x: 0, y: 2.2, z: 18, yaw: 0 },
  killY: -10,
  lava: false,
  longJump: { fromSupport: 19, toSupport: 20, retainAfterRecovery: true },
  solids: [
    plat(0, 0, 8, 24, 26, 4, "grass"),
    plat(0, 1.05, -2, 12, 8, 2.2, "grass"),
    plat(0, 2.15, -9, 10, 8, 2.6, "grass"),
    plat(0, 3.4, -16.6, 12, 8, 2.8, "grass"),
    plat(10.2, 0.15, -1.5, 6, 11, 1.4, "grass"),
    plat(11.2, 0.15, -11, 5, 10, 1.4, "grass"),
    plat(11.2, 0.45, -18.4, 5.2, 5.2, 1.5, "sand"),
    plat(-8, 1.5, 14, 2.4, 2.4, 0.4, "wood"),
    plat(-9.3, 2.4, 11.3, 2.3, 2.3, 0.4, "wood"),
    plat(-8.5, 3.2, 8.5, 2.3, 2.3, 0.4, "wood"),
    plat(-6.4, 3.9, 5.8, 2.2, 2.2, 0.4, "wood"),
    plat(-4, 4.55, 3.2, 2.2, 2.2, 0.4, "wood"),
    plat(-1.5, 5.05, 0.6, 2.2, 2.2, 0.4, "wood"),
    plat(1.5, 4.3, -2.2, 2.3, 2.3, 0.4, "wood"),
    plat(4.6, 2.2, 8, 2.4, 2.4, 0.4, "wood"),
    plat(14.75, 0, 12.5, 5.5, 17, 4, "grass"),
    plat(15.35, 0, 2, 4.3, 4, 4, "grass"),
    plat(15.3, 0.75, 18, 3, 3, 0.35, "wood"),
    plat(15.3, 1.5, 14.7, 3, 3, 0.35, "wood"),
    plat(15.3, 2.25, 11.4, 3, 3, 0.35, "wood"),
    plat(15.3, 2.25, 5.4, 3, 5, 0.35, "wood"),
  ],
  coins: [
    { id: "m1", x: 0, y: 1, z: 16 },
    { id: "m2", x: 0, y: 1, z: 13 },
    { id: "m3", x: 1.5, y: 1, z: 10 },
    { id: "m4", x: -1.5, y: 1, z: 7 },
    { id: "m5", x: 0, y: 1, z: 4 },
    { id: "m6", x: 0, y: 1.9, z: -1 },
    { id: "m7", x: 0, y: 3, z: -8 },
    { id: "m8", x: 0, y: 4.3, z: -15 },
    { id: "m9", x: 6, y: 1, z: 12 },
    { id: "m10", x: 10, y: 1, z: -6 },
    { id: "m11", x: 11, y: 1.4, z: -17 },
    { id: "mr1", x: -8, y: 2.15, z: 14, red: true },
    { id: "mr2", x: -9.3, y: 3.05, z: 11.3, red: true },
    { id: "mr3", x: -8.5, y: 3.85, z: 8.5, red: true },
    { id: "mr4", x: -6.4, y: 4.55, z: 5.8, red: true },
    { id: "mr5", x: -4, y: 5.2, z: 3.2, red: true },
    { id: "mr6", x: -1.5, y: 5.7, z: 0.6, red: true },
    { id: "mr7", x: 1.5, y: 5, z: -2.2, red: true },
    { id: "mr8", x: 4.6, y: 2.9, z: 8, red: true },
  ],
  stars: [
    { id: "meadow-summit", name: "Top of the Rise", x: 0, y: 5.1, z: -17.2 },
    { id: "meadow-secret", name: "Behind the Hedge", x: 11.2, y: 1.9, z: -19 },
    { id: "meadow-reds", name: "Meadow Reds", x: 0, y: 2.3, z: 16.2, reds: 8 },
    { id: "meadow-mastery", name: "Timber Trail", x: 15.3, y: 3.55, z: 6.4, requiresMastery: true, requiredSupportIndex: 20 },
  ],
  enemies: [
    { id: "me1", x: 3.2, z: 9, yTop: 0, range: 2.4, speed: 1.05, axis: "x" },
    { id: "me2", x: -4, z: 4, yTop: 0, range: 2.1, speed: 0.9, axis: "x" },
    { id: "me3", x: 1.5, z: -1.2, yTop: 1.05, range: 2, speed: 1.15, axis: "x" },
    { id: "me4", x: -6, z: 14, yTop: 0, range: 1.8, speed: 1.25, axis: "z" },
  ],
  doors: [],
  checkpoints: [
    { id: "meadow-c1", rank: 1, supportIndex: 0, x: 0, y: 0.95, z: 6.8, yaw: 0, r: 2 },
    { id: "meadow-c2", rank: 2, supportIndex: 2, x: 0, y: 3.1, z: -9, yaw: 0, r: 3.2 },
  ],
  returnPortal: {
    anchor: [3.5, 4.35, -17], base: [3.5, 3.4, -17], requiredCrest: "meadow-summit",
    supportIndex: 3, radius: 1.85, verticalTol: 0.75, destination: "keep",
  },
  cues: [
    { id: "meadow-hop", lesson: "jump-hold", x: 0, z: 5.5, r: 3.2 },
    { id: "meadow-chain", lesson: "chain", x: 0, z: -4.2, r: 3 },
    { id: "meadow-long", lesson: "jump-hold", x: -6.2, z: 14.2, r: 2.6 },
    { id: "meadow-back", lesson: "backflip", x: 3.4, z: 10.4, r: 1.6 },
    { id: "meadow-mastery-cue", lesson: "timber-trail", x: 15.3, z: 11.4, r: 2.2 },
  ],
  props: [
    { k: "tree", x: -9, y: 0, z: 16, s: 1.15 },
    { k: "tree", x: 9, y: 0, z: 15, s: 1.3 },
    { k: "tree", x: -10, y: 0, z: 6, s: 1 },
    { k: "tree", x: 8, y: 0, z: 2, s: 1.2 },
    { k: "tree", x: 7.2, y: 0.15, z: -8, s: 1.25 },
    { k: "tree", x: 7.4, y: 0.15, z: -14, s: 1.1 },
    { k: "tree", x: -6, y: 3.4, z: -19, s: 0.8 },
    { k: "bush", x: -3, y: 0, z: 15, s: 0.8 },
    { k: "bush", x: 4, y: 0, z: 6, s: 0.7 },
    { k: "bush", x: 8.5, y: 0.15, z: -4, s: 0.9 },
    { k: "post", x: 0, y: 0, z: 16.2 },
    { k: "marker", kind: "stripe", x: 15.3, y: 2.265, z: 11 },
    { k: "marker", kind: "stripe", x: 15.3, y: 2.265, z: 9.84 },
    { k: "marker", kind: "stripe", x: 15.3, y: 2.265, z: 5.97 },
    { k: "marker", kind: "stripe", x: 15.3, y: 2.265, z: 3.6 },
  ],
};
