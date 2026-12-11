import { M2_CREST_MANIFEST } from "@/game/catalog";
import type { ReplayV2 } from "@/game/diagnostics";
import { emberRoute } from "@/game/ember-route";

type Tick = ReplayV2["tickInputs"][number];
type Run = readonly [number, ...string[]];
const keys = (...runs: Run[]): Tick[] =>
  runs.flatMap(([count, ...held]) => Array.from({ length: count }, () => ({ keys: held })));
const start = keys([1, "Enter"]);
const returnToKeep: Tick = { keys: [], command: "return" };
const followWestBypass = emberRoute.tickInputs.slice(2, 259);

function route(tickInputs: Tick[], expected: ReplayV2["expected"]): ReplayV2 {
  return { manifestVersion: 2, startSave: null, tickInputs, expected };
}

const courtyard = keys([25], [16, "KeyW"], [100, "KeyA"]);
const lookout = keys(
  [25], [126, "KeyD"], [19, "KeyD", "Space"], [18, "Space"], [4],
  [2, "ArrowLeft"], [21, "KeyW", "Space"], [23, "Space"], [3],
  [20, "KeyW", "Space"], [33, "Space"], [4],
);
const timberTrail = keys(
  [25], [142, "KeyD"], [19, "KeyD", "Space"], [18, "Space"], [4],
  [6, "KeyQ"], [21, "KeyW", "Space"], [23, "Space"], [3],
  [20, "KeyW", "Space"], [33, "Space"], [4],
  [8, "KeyW"], [1, "KeyW", "ShiftLeft", "Space"], [22, "KeyW", "Space"],
);

export const m2Entry = route([...start, ...keys([1]), ...followWestBypass], { course: "meadow", mode: "play", found: [] });
export const m2Courtyard = route([...start, ...courtyard], { course: "keep", mode: "crest", found: ["keep-courtyard"] });
export const m2Lookout = route([...start, ...lookout], { course: "keep", mode: "crest", found: ["keep-lookout"] });
export const m2LongPractice = route([...start, ...keys(
  [25], [42, "KeyS"], [180, "KeyD"], [19, "KeyW"], [21, "KeyW", "Space"], [20, "Space"], [4],
  [18, "KeyW"], [1, "KeyW", "ShiftLeft", "Space"], [22, "KeyW", "Space"], [30],
)], { course: "keep", mode: "play", found: [], health: 8 });
export const m2WallPractice = route([...start, ...keys(
  [25], [42, "KeyD"], [102, "KeyW"], [142, "KeyD"], [34, "KeyW"],
  [7, "KeyA"], [9, "KeyA", "Space"], [1, "KeyA"], [1, "KeyD", "Space"], [20, "KeyD"], [1, "KeyA", "Space"],
)], { course: "keep", mode: "play", found: [], wall: 14, action: "wall" });
export const m2TimberTrail = route([...m2Entry.tickInputs, ...timberTrail], {
  course: "meadow", mode: "crest", masteryQualified: true, support: 20, found: ["meadow-mastery"], saveWarning: null,
});
export const m2SummitPortal = route([
  ...emberRoute.tickInputs.slice(0, 583), { keys: [], command: "continue" },
  ...keys([24], [37, "KeyD", "KeyS"], [1, "KeyG"]),
], { course: "keep", mode: "play", x: 0, y: 2.1, z: 16, found: ["meadow-summit"], saveWarning: null, checkpointRank: 0 });

// Keep the eight inherited routes unchanged; M2 explicitly dismisses their
// cards immediately after the recorded legacy celebration ticks.
const continueAfter = new Set([583, 1463, 1941, 2682, 3809, 4200, 5077, 5389].map((tick) => tick + 69));
export const m2LegacyCampaign = route(
  emberRoute.tickInputs.map((tick, index) => continueAfter.has(index) ? { ...tick, command: "continue" } : tick),
  emberRoute.expected,
);

export const m2Campaign = route([
  ...m2LegacyCampaign.tickInputs, ...courtyard, returnToKeep, ...lookout, returnToKeep,
  ...followWestBypass, ...timberTrail, returnToKeep,
], { course: "keep", mode: "play", found: [...M2_CREST_MANIFEST].sort(), saveWarning: null });
