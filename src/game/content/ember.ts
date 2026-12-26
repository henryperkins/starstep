import type { AttemptRule } from "@/game/course-rules";
import { plat, type Level, type Prop } from "@/game/geometry";

// The north shaft has two equal lips, both continuous with the Vault.
// The east pair is a separate, ordered mastery route with a broad retry floor.
const plaza = 5, vault = 9, runway = 15, hearth = 16, left = 17, right = 18;
const diamond = (x: number, y: number, z: number, walls: [number, number]): Prop =>
  ({ k: "marker", kind: "wall-cue", x, y: y + 0.02, z, walls });

export function buildEmber(): { level: Level; attempts: readonly AttemptRule[] } {
  const level: Level = {
    id: "ember", name: "Ember Stair", subtitle: "Up the furnace walls",
    tip: "Practice between the two walls.", arrivalLesson: "wall-kick",
    skyTop: "#715272", skyBottom: "#f8b277", fog: "#e99065",
    spawn: { x: 0, y: 3.2, z: 8, yaw: 0 }, killY: -8, lava: true, lavaRecovery: "checkpoint",
    wallPracticeSupports: [1, 2],
    solids: [
      // Rehearse the same interior width as the shaft, entirely over the court.
      plat(0, 2, 3, 14, 14, 9, "sand"),
      plat(-2.75, 7.8, 1.5, 2.1, 6.5, 5.8, "brick"),
      plat(2.75, 7.8, 1.5, 2.1, 6.5, 5.8, "brick"),
      // Lava spans of 3, 3.3 and 3.5. A full-width rest before the climb.
      plat(0, 2.5, -10, 7, 6, 9, "sand"),
      plat(0, 3.1, -19, 5.5, 5.4, 10, "sand"),
      plat(0, 3.7, -30.2, 16, 10, 11, "sand"),
      plat(0, 3.7, -40.7, 12.2, 11, 11, "stone"),
      plat(-3.9, 9.95, -41, 4.4, 10.4, 6.25, "brick"),
      plat(3.9, 9.95, -41, 4.4, 10.4, 6.25, "brick"),
      plat(0, 9.95, -50, 12.2, 7.6, 17, "sand"),
      // The west gallery rises beside the main stairs and rejoins checkpoint 2.
      plat(-8.5, 3.4, -10, 5.4, 6.2, 10, "brick"),
      plat(-16.3, 4.6, -10, 6, 6.8, 11, "sand"),
      plat(-16.3, 4.6, -19.4, 6, 7.4, 11, "sand"),
      plat(-14.05, 7.5, -18.6, 1.5, 4.6, 2.9, "brick"),
      plat(-16.3, 4.15, -30.2, 9, 8.8, 11, "brick"),
      // A launch pad, catch floor and two chimneys. Drop down the middle to retry.
      plat(14.45, 3.7, -30.2, 7.6, 7.6, 10, "sand"),
      plat(14.45, 3.7, -43.5, 12.2, 11, 11, "stone"),
      plat(10.55, 9.5, -44, 4.4, 9.8, 5.8, "brick"),
      plat(18.35, 9.5, -44, 4.4, 9.8, 5.8, "brick"),
    ],
    coins: [
      { id: "e1", x: 0, y: 3, z: -2.8 },
      { id: "e2", x: 0, y: 3.5, z: -10 },
      { id: "e3", x: 0, y: 4.1, z: -19 },
      { id: "e4", x: 0, y: 4.7, z: -29 },
      { id: "e5", x: 0, y: 4.7, z: -39 },
      { id: "e6", x: -1.1, y: 6.4, z: -41 },
      { id: "e7", x: 1.1, y: 8.4, z: -41 },
      { id: "e8", x: -1.1, y: 10.4, z: -41 },
      { id: "er1", red: true, x: -2.4, y: 3.5, z: -10 },
      { id: "er2", red: true, x: -8.5, y: 4.4, z: -10 },
      { id: "er3", red: true, x: -16.3, y: 5.6, z: -10 },
      { id: "er4", red: true, x: -16.3, y: 5.6, z: -17.2 },
      { id: "er5", red: true, x: -16.3, y: 5.6, z: -22.1 },
      { id: "er6", red: true, x: -16.3, y: 5.15, z: -29.7 },
      { id: "er7", red: true, x: -13, y: 5.15, z: -30.2 },
      { id: "er8", red: true, x: -6.8, y: 4.7, z: -30.2 },
    ],
    stars: [
      { id: "ember-vault", name: "The Vault", x: 0, y: 11.2, z: -49.3 },
      { id: "ember-secret", name: "Cinder Alcove", x: -18.25, y: 5.85, z: -20.65 },
      { id: "ember-reds", name: "Ember Reds", x: -4.65, y: 5.75, z: -30.2, reds: 8, requiredSupportIndex: plaza },
      { id: "ember-mastery", name: "The Twin Chimneys", x: 10.4, y: 10.8, z: -44,
        requiresMastery: true, requiredSupportIndex: left },
    ],
    enemies: [], doors: [],
    checkpoints: [
      { id: "ember-c1", rank: 1, supportIndex: 3, x: 0, y: 3.25, z: -10, yaw: 0, r: 3 },
      { id: "ember-c2", rank: 2, supportIndex: plaza, x: 0, y: 4.45, z: -30.2, yaw: 0, r: 5.2 },
    ],
    returnPortal: {
      anchor: [0, 10.9, -52], base: [0, 9.95, -52], requiredCrest: "ember-vault",
      supportIndex: vault, radius: 1.45, verticalTol: 0.8, destination: "keep",
    },
    cues: [
      { id: "ember-practice", lesson: "wall-kick", x: 0, z: 2, r: 3 },
      { id: "ember-stairs", text: "Hold jump from the gold marks to cross the lava.", x: 0, z: -2.9, r: 2.2 },
      { id: "ember-alcove", text: "Left for Cinder Alcove and the red trail. Ahead for the Vault.", x: 0, z: -10, r: 3 },
      { id: "ember-plaza", text: "Climb the shaft ahead. The Twin Chimneys are on the right.", x: 0, z: -30.2, r: 4.5 },
      { id: "ember-shaft", text: "Jump left, then kick from wall to wall. Either ledge leads to the Vault.", x: 0, z: -40.5, r: 4.7 },
      { id: "ember-launch", text: "Long jump from the stripe. Then kick off the left wall, then the right.", x: 14.45, z: -30.2, r: 3.7 },
      { id: "ember-chimneys", text: "Jump left. Kick right, then left to land on the marked chimney.", x: 14.45, z: -43.5, r: 4 },
    ],
    props: [
      { k: "lava", centerZ: -22 },
      diamond(0, 2, 1.5, [1, 2]), diamond(0, 3.7, -41, [7, 8]), diamond(14.45, 3.7, -44, [left, right]),
      { k: "marker", kind: "jump-cue", x: 0, y: 2.02, z: -3.35 },
      { k: "marker", kind: "jump-cue", x: 0, y: 2.52, z: -12.45 },
      { k: "marker", kind: "jump-cue", x: 0, y: 3.12, z: -21.2 },
      { k: "marker", kind: "stripe", x: 14.45, y: 3.72, z: -33.3 },
      { k: "halo", x: 10.4, y: 9.5, z: -44, r: 1.35 },
      { k: "halo", x: -4.65, y: 3.7, z: -30.2, r: 1.3 },
      { k: "post", x: -3.3, y: 9.95, z: -52 }, { k: "post", x: 3.3, y: 9.95, z: -52 },
    ],
  };
  const attempts: AttemptRule[] = [{
    crestId: "ember-mastery", retainAfterRecovery: false, steps: [
      { kind: "launch", support: runway, action: "long" },
      { kind: "land", support: hearth, preLandAction: "long" },
      { kind: "launch", support: hearth, action: "jump" },
      { kind: "kick", support: left }, { kind: "kick", support: right },
      { kind: "land", support: left, preLandAction: "wall" },
    ],
  }];
  return { level, attempts };
}
