import type { AttemptRule } from "@/game/course-rules";
import { plat, type Level } from "@/game/geometry";

// Keep the course, paint and checkpoint bindings on the same solid indices.
export const CROWN = {
  start: 0, step: 1, leap: 2, crossing: 3, west: 4, east: 5,
  court: 6, shaft: 7, left: 8, right: 9, summit: 10,
} as const;

// Heights up the left, right and left faces, relative to the catch floor.
export const CROWN_KICKS = [1.95, 4.45, 6.95] as const;

export function buildCrown(): { level: Level; attempts: readonly AttemptRule[] } {
  const level: Level = {
    id: "crown", name: "Crown of Skykeep", subtitle: "The Ascent",
    tip: "Chain three jumps. Jump again as your feet touch each step.",
    skyTop: "#69459c", skyBottom: "#ffda94", fog: "#fdd4bf",
    spawn: { x: 0, y: 1.25, z: 9, yaw: 0 }, killY: -4, lava: false,
    solids: [
      // A running start, two short strides and a long, generous third landing.
      plat(0, 0, 7.6, 8, 8.8, 7, "stone"),
      plat(0, 1.12, 0.25, 4.6, 3.4, 7, "stone"),
      plat(0, 3.28, -4.6, 4.2, 4, 9, "stone"),
      plat(0, 6.15, -12.65, 9.4, 8.6, 12, "stone"),
      // Opposed shuttles pass through the middle together twice per cycle.
      // No timer. Either deck can be ridden until the next crossing.
      plat(-1, 6.45, -21.3, 3.8, 4, 0.72, "wood", { axis: "x", amp: 2.45, period: 6.4 }),
      plat(1, 6.95, -27.85, 3.8, 4, 0.72, "wood", { axis: "x", amp: 2.45, period: 6.4, phase: Math.PI }),
      plat(0, 7.45, -36.1, 10.8, 7.8, 13, "stone"),
      // Same 3.4-wide throat as Ember, with an extra kick and a full catch floor.
      // Both lips run flush into the last terrace. Neither wall is climbable.
      plat(0, 7.45, -44.2, 10.8, 8.4, 13, "stone"),
      plat(-3.55, 16.15, -44.2, 3.7, 8.4, 8.7, "stone"),
      plat(3.55, 16.15, -44.2, 3.7, 8.4, 8.7, "stone"),
      plat(0, 16.15, -53.9, 10.8, 11, 22, "stone"),
    ],
    coins: [
      { id: "fn1", x: 0, y: 1, z: 4.1 },
      { id: "fn2", x: 0, y: 2.12, z: 0.25 },
      { id: "fn3", x: 0, y: 4.28, z: -4.75 },
      { id: "fn4", x: 0, y: 7.15, z: -11.5 },
      { id: "fn5", x: 0, y: 8.45, z: -35 },
      { id: "fn6", x: -1.15, y: 9.65, z: -44.2 },
      { id: "fn7", x: 1.15, y: 12.05, z: -44.2 },
      { id: "fn8", x: -1.15, y: 14.45, z: -44.2 },
      { id: "fn9", x: 0, y: 17.15, z: -51.2 },
    ],
    stars: [
      { id: "crown-finale", name: "Skykeep Restored", x: 0, y: 17.35, z: -54,
        requiredSupportIndex: CROWN.summit },
    ],
    enemies: [], doors: [],
    checkpoints: [
      { id: "crown-crossing", rank: 1, supportIndex: CROWN.crossing, x: 0, y: 6.9, z: -12.95, yaw: 0, r: 6.5,
        stage: { name: "The Crossing", tip: "Jump as the first deck slides toward the center." } },
      { id: "crown-shaft", rank: 2, supportIndex: CROWN.court, x: 0, y: 8.2, z: -36.1, yaw: 0, r: 7,
        stage: { name: "The Crown", tip: "Jump left, then kick from wall to wall. Both rims lead to the crest." } },
      { id: "crown-summit", rank: 3, supportIndex: CROWN.summit, x: 0, y: 16.9, z: -51, yaw: 0, r: 7,
        stage: { name: "Summit", tip: "Step onto the compass to collect the final crest." } },
    ],
    returnPortal: {
      anchor: [0, 17.1, -57.4], base: [0, 16.15, -57.4], requiredCrest: "crown-finale",
      supportIndex: CROWN.summit, radius: 1.45, verticalTol: 0.8, destination: "keep",
    },
    cues: [
      { id: "crown-chain", lesson: "chain", x: 0, z: 4.15, r: 2.25 },
      // These circles cover a deck's entire sweep or an entire rim. Only
      // standing on the named surface should advance the instruction.
      { id: "crown-ride", text: "Ride until the decks line up, then jump across.",
        x: -1, z: -21.3, r: 5.5, requiredSupportIndex: CROWN.west },
      { id: "crown-land", text: "Jump from the front edge to the stone terrace.",
        x: 1, z: -27.85, r: 5.5, requiredSupportIndex: CROWN.east },
      { id: "crown-walls", lesson: "wall-kick", x: 0, z: -44.2, r: 3.5, requiredSupportIndex: CROWN.shaft },
      ...[CROWN.left, CROWN.right].map((index) => ({
        id: "crown-rim-" + index, text: "Follow the rim to the compass.",
        x: 0, z: -44.2, r: 7.5, requiredSupportIndex: index,
      })),
    ],
    props: [
      { k: "marker", kind: "jump-cue", x: 0, y: 0.02, z: 4.1 },
      { k: "marker", kind: "jump-cue", x: 0, y: 1.14, z: -0.65 },
      { k: "marker", kind: "jump-cue", x: 0, y: 3.3, z: -5.75 },
      { k: "marker", kind: "jump-cue", x: 0, y: 6.17, z: -16.15 },
      { k: "marker", kind: "wall-cue", x: 0, y: 7.47, z: -44.2,
        walls: [CROWN.left, CROWN.right], contactHeights: CROWN_KICKS },
      { k: "halo", x: 0, y: 16.15, z: -54, r: 1.38 },
    ],
  };
  return { level, attempts: [] };
}
