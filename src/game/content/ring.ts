import type { AttemptRule } from "@/game/course-rules";
import { plat, type Level, type Prop } from "@/game/geometry";

// Surface indices are part of the route recordings. Keep the two forks distinct
// from the northbound crossing so a shortcut never satisfies Across the Wind.
const plaza = 3, last = 5, runway = 9, needle = 10, finish = 11;
const stripe = (x: number, y: number, z: number): Prop => ({ k: "marker", kind: "stripe", x, y: y + 0.02, z });

export function buildRing(): { level: Level; attempts: readonly AttemptRule[] } {
  const level: Level = {
    id: "clouds", name: "Ring Isles", subtitle: "Gaps in the blue",
    tip: "Try a long jump on the runway.", arrivalLesson: "long-jump",
    skyTop: "#4e97dc", skyBottom: "#d7ecff", fog: "#b9d7f2",
    spawn: { x: 0, y: 1.2, z: 6.5, yaw: 0 }, killY: -9, lava: false,
    solids: [
      // Practice on one continuous island. Then a 3.1, 3.55 and 4 unit gap.
      plat(0, 0, 1, 11, 14, 3, "cloud"),
      plat(0, 0, -12.6, 7.5, 7, 2.2, "cloud"),
      plat(0.8, 0.25, -22.15, 5, 5, 2, "cloud"),
      plat(0, 0.5, -33.65, 13, 10, 3, "cloud"),
      // Watch the shuttle cross the centre line. Ride it back to centre to leave.
      plat(0, 0.5, -44.35, 4.2, 4.6, 1.3, "stone", { axis: "x", amp: 3.9, period: 5 }),
      plat(0, 0.75, -54.15, 10, 8, 2.8, "cloud"),
      // West fork: the high bank turns north behind the second step.
      plat(-11.4, 1.6, -33.65, 5.2, 5.2, 2.2, "cloud"),
      plat(-18.8, 2.8, -33.65, 5.8, 6, 2.5, "cloud"),
      plat(-18.8, 4.1, -42.65, 6.6, 6.8, 2.6, "cloud"),
      // East fork: two long jumps. The last island also connects to Last Isle.
      plat(12.6, 0.5, -33.65, 7, 7, 2.4, "cloud"),
      plat(12.6, 0.5, -44.05, 4.5, 5.4, 2.1, "cloud"),
      plat(12.6, 0.5, -55.35, 7, 8, 2.8, "cloud"),
    ],
    coins: [
      { id: "c1", x: 0, y: 1, z: 1.8 },
      { id: "c2", x: 0, y: 1, z: -2.3 },
      { id: "c3", x: 0, y: 1, z: -11.5 },
      { id: "c4", x: 0, y: 1.25, z: -22.15 },
      { id: "c5", x: 0, y: 1.5, z: -37.5 },
      { id: "c6", x: 0, y: 1.75, z: -51.65 },
      // Both red trails return to the plaza. Neither requires the mover or mastery.
      { id: "cr1", red: true, x: -4.5, y: 1.5, z: -33.65 },
      { id: "cr2", red: true, x: -11.4, y: 2.6, z: -33.65 },
      { id: "cr3", red: true, x: -18.3, y: 3.8, z: -33.65 },
      { id: "cr4", red: true, x: -20.2, y: 3.8, z: -31.8 },
      { id: "cr5", red: true, x: 4.5, y: 1.5, z: -33.65 },
      { id: "cr6", red: true, x: 11.5, y: 1.5, z: -33.65 },
      { id: "cr7", red: true, x: 14.8, y: 1.5, z: -31.4 },
      { id: "cr8", red: true, x: 14.8, y: 1.5, z: -35.9 },
    ],
    stars: [
      { id: "clouds-far", name: "Last Isle", x: 0, y: 1.95, z: -54.3 },
      { id: "clouds-secret", name: "Hidden Nimbus", x: -18.8, y: 5.35, z: -42.65 },
      { id: "clouds-reds", name: "Isle Reds", x: 0, y: 2.55, z: -30.8, reds: 8, requiredSupportIndex: plaza },
      { id: "clouds-mastery", name: "Across the Wind", x: 12.6, y: 1.8, z: -56.4,
        requiresMastery: true, requiredSupportIndex: finish },
    ],
    enemies: [], doors: [],
    checkpoints: [
      { id: "clouds-c1", rank: 1, supportIndex: 1, x: 0, y: 0.75, z: -12.6, yaw: 0, r: 3.6 },
      { id: "clouds-c2", rank: 2, supportIndex: plaza, x: 0, y: 1.25, z: -33.65, yaw: 0, r: 4.8 },
    ],
    returnPortal: {
      anchor: [0, 1.7, -56.4], base: [0, 0.75, -56.4], requiredCrest: "clouds-far",
      supportIndex: last, radius: 1.5, verticalTol: 0.8, destination: "keep",
    },
    cues: [
      { id: "clouds-runway", lesson: "long-jump", x: 0, z: 2, r: 3.4 },
      { id: "clouds-gap", text: "Long jump from the blue stripe. Let go of forward to brake.", x: 0, z: -4.8, r: 2.4 },
      { id: "clouds-chain", text: "Follow the gold coins to the wide island.", x: 0, z: -13, r: 3 },
      { id: "clouds-plaza", text: "Reds on both sides. The shuttle leads to Last Isle.", x: 0, z: -33.65, r: 4.4 },
      { id: "clouds-shuttle", text: "Jump as the shuttle moves toward the middle.", x: 0, z: -38, r: 2.1 },
      { id: "clouds-bank", lesson: "jump-hold", x: -5.7, z: -33.65, r: 1.9 },
      { id: "clouds-wind", text: "Across the Wind · Long jump from both stripes in a row.", x: 12.6, z: -33.65, r: 3.45 },
    ],
    props: [
      stripe(0, 0, 2), stripe(0, 0, -5.3), stripe(0, 0, -15.4), stripe(0.8, 0.25, -23.95),
      stripe(0, 0.5, -37.95), stripe(12.6, 0.5, -36.45), stripe(12.6, 0.5, -46.05),
      { k: "halo", x: 0, y: 0, z: -2.3, r: 1.35 },
      { k: "halo", x: 0, y: 0, z: -12.6, r: 2.6 },
      { k: "halo", x: 0.8, y: 0.25, z: -22.15, r: 1.7 },
      { k: "halo", x: 0, y: 0.5, z: -30.8, r: 1.3 },
      { k: "halo", x: -18.8, y: 4.1, z: -42.65, r: 2.35 },
      { k: "halo", x: 12.6, y: 0.5, z: -56.4, r: 1.55 },
      { k: "post", x: -3.5, y: 0.75, z: -55.8 }, { k: "post", x: 3.5, y: 0.75, z: -55.8 },
    ],
  };
  const attempts: AttemptRule[] = [{
    crestId: "clouds-mastery", retainAfterRecovery: false, steps: [
      { kind: "launch", support: runway, action: "long" },
      { kind: "land", support: needle, preLandAction: "long" },
      { kind: "launch", support: needle, action: "long" },
      { kind: "land", support: finish, preLandAction: "long" },
    ],
  }];
  return { level, attempts };
}
