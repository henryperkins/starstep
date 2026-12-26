import { castleSupport } from "@/game/content/castle";
import { bindingLabel, type InputDevice } from "@/game/input";
import { LEVELS, type Solid } from "@/game/levels";

export const CHECKPOINT_REACHED = "Checkpoint reached";

const meadowGate = LEVELS.keep.doors.find((door) => door.course === "meadow");
const fountainCue = LEVELS.keep.cues?.find((cue) => cue.id === "keep-meadow-dir")?.text;
// The first two bends follow the leaf inlays in skykeep-paving. A direct
// bearing from spawn to the gate would send Pip straight into the spring.
const westFork = { x: -3.93, z: 12.13 };
const westPath = { x: -7.45, z: 8.18 };
const eastExit = { x: 3, z: 6.5 };

type Position = { x: number; z: number };
const directions = ["ahead", "ahead right", "right", "back right", "behind", "back left", "left", "ahead left"];

function bearing({ x, z }: Position, target: Position, yaw: number) {
  const angle = Math.atan2(target.x - x, z - target.z) + yaw;
  return ((Math.round(angle / (Math.PI / 4)) % 8 + 8) % 8) * 45;
}

export function directionName(angle: number) {
  return directions[angle / 45];
}

/** Clockwise degrees from screen up. Limit updates to the eight input directions. */
export function meadowBearing({ x, z }: Position, yaw: number) {
  // Leave the Lookout, practice yard and roof climb alone.
  if (!meadowGate || Math.abs(x) > 11 || z < -12) return null;
  let target: { x: number; z: number } = meadowGate;
  if (z > 7.9 && x >= 2.05 && z < 12.2) target = eastExit;
  else if (z >= 12 && x > -2.5) target = westFork;
  else if (z > 9 && x <= -2.5) target = westPath;
  return bearing({ x, z }, target, yaw);
}

export const gateHint = "Meadow Rise · look for the green gate with leaves.";

/** The bearing is relative to the controls. The leftmost door is a
 * landmark shared by the illustrated courtyard and the fallback. */
export function gateDirection(angle: number, banners = false) {
  if (angle === 90) return "Look right for the Meadow gate.";
  if (angle === 270) return "Look left for the Meadow gate.";
  if (angle >= 135 && angle <= 225) return "Turn around for the Meadow gate.";
  // Skykeep's fourth gate is on the tower. Point to the motif on
  // the new banners without counting gates from the old study.
  return banners ? "Meadow Rise · leaf gate on the far left." : "Meadow Rise · leftmost of three gates.";
}

// Expand the existing suggestion only. The campaign still decides which
// objective to recommend, when to show it and how many crests are missing.
export function roofApproach(text: string) {
  const suggestion = "Try Over the Gate in Skykeep.";
  if (!text.endsWith(suggestion)) return text;
  return text.slice(0, -suggestion.length) + "Over the Gate · climb the crates left of Meadow.";
}

/** A quick player can pass the spring before the movement lesson finishes. */
export function routeTip(text: string, bearing: number | null, pos: { x: number; z: number }, yaw: number) {
  if (text !== fountainCue) return text;
  if (bearing === null) return null;
  if (pos.z >= 12 && pos.x > -2.5 && Math.cos(yaw) > 0.85) return text;
  return gateHint;
}

const moveLook = {
  key: "Move with WASD. Drag the mouse or press Q and E to look.",
  pad: "Move with the left stick. Look with the right stick.",
  touch: "Move with the stick. Drag the screen to look.",
};

const lessons = {
  "move-look": (device) => moveLook[device],
  "jump-hold": (d) => d === "touch"
    ? `Tap ${bindingLabel("jump", d)} to hop. Hold to leap higher.`
    : `Tap ${bindingLabel("jump", d)} to hop. Hold ${bindingLabel("jump", d)} to jump higher.`,
  chain: (d) => `Press ${bindingLabel("jump", d)} again the moment you land.`,
  "long-jump": (d) => d === "touch"
    ? "Run and slide from Dive to Jump for a long jump."
    : `Run, hold ${bindingLabel("crouch", d)}, then press ${bindingLabel("jump", d)} to long jump.`,
  backflip: (d) => d === "touch"
    ? "Stand still and slide from Dive to Jump to backflip."
    : `Stand still, hold ${bindingLabel("crouch", d)}, then press ${bindingLabel("jump", d)} to backflip.`,
  "wall-kick": (d) => `Jump into the wall, then press ${bindingLabel("jump", d)} again.`,
  pound: (d) => d === "touch"
    ? "Hold Dive in the air to pound."
    : `In the air, press ${bindingLabel("crouch", d)} to pound.`,
  dive: (d) => d === "touch"
    ? "Tap Dive while running. Hold it to crouch."
    : `Run, then press ${bindingLabel("attack", d)} to dive.`,
  "timber-trail": (d) => d === "touch"
    ? "Run to the stripe. Slide from Dive to Jump. Let go to brake."
    : `Run to the stripe, hold ${bindingLabel("crouch", d)}, then press ${bindingLabel("jump", d)}. Let go to brake.`,
  recovery: () => "If you fall, you return to the last checkpoint.",
  "ledge-hang": (d) => d === "touch"
    ? "Tap Jump to pull up. Tap Dive to let go."
    : `Press ${bindingLabel("jump", d)} to pull up. Press ${bindingLabel("crouch", d)} to let go.`,
  "wall-climb": () => "Push toward the lattice to climb. Pull away to climb down.",
  "climb-down": (d) => d === "touch"
    ? "Hold Dive and push off the edge to climb down."
    : `Hold ${bindingLabel("crouch", d)} and walk off the edge to climb down.`,
} satisfies Record<string, (device: InputDevice) => string>;

export type LessonId = keyof typeof lessons;
export const LESSON_IDS = Object.keys(lessons) as LessonId[];

const yard = castleSupport(21), seal = castleSupport(75), firstDeck = castleSupport(83), middleDeck = castleSupport(84);

/** Repeat on approach. Never replace the general running dive or send a player here. */
export function schoolLesson(support: number, { x, z }: Position, device: InputDevice) {
  if (support === middleDeck) {
    const jump = bindingLabel("jump", device), dive = bindingLabel("attack", device);
    return device === "touch"
      ? `Run, tap ${jump}, then tap ${dive} in the air.`
      : `Run, press ${jump} to jump, then ${dive} to dive in midair.`;
  }
  if (support === firstDeck) return lessonText("long-jump", device);
  if (support === seal) return lessonText("backflip", device);
  if (support !== yard) return null;
  if (x >= 36.8 && x <= 40.4 && z >= -4.8 && z <= 10) return lessonText("chain", device);
  if (x >= 42.4 && x <= 45.6 && z >= -8.4 && z <= -3) return lessonText("wall-kick", device);
  if (x >= 32.2 && x <= 35 && z > -2.4 && z <= 0) return lessonText("pound", device);
  return null;
}

export function lessonText(id: LessonId, device: InputDevice) {
  return lessons[id](device);
}

function middle({ min, max }: Solid) {
  return { x: (min[0] + max[0]) / 2, z: (min[2] + max[2]) / 2 };
}

const timber = LEVELS.meadow.longJump!;
const stripe = middle(LEVELS.meadow.solids[timber.fromSupport]);
const deck = middle(LEVELS.meadow.solids[timber.toSupport]);

// The launch and the deck overlap the recovery grass in plan view. Only
// coach a launch when standing on the actual platform, including on retries.
export function timberLesson(support: number, qualified: boolean, yaw: number, device: InputDevice) {
  if (support === 17 || support === 18) {
    const step = middle(LEVELS.meadow.solids[support]);
    const direction = directionName(bearing(step, stripe, yaw));
    return `Stripe ${direction} · Hold ${bindingLabel("jump", device)} to climb.`;
  }
  if (support === timber.toSupport) return qualified
    ? "Walk to the crest on this deck."
    : "Only a long jump counts. Jump back to the stripe to retry.";
  if (support !== timber.fromSupport) return null;
  if (qualified) return "Already qualified. Jump to the deck and walk to the crest.";
  const angle = bearing(stripe, deck, yaw);
  const intro = angle ? `Deck ${directionName(angle)} · ` : "";
  return intro + lessonText("timber-trail", device);
}

// K08–K10 are the east stairs. Point to stone, not the practice pads
// beside them, even after Smart Follow turns to face across the courtyard.
const [first, second, third] = LEVELS.keep.solids.slice(8, 11).map(middle);

export function lookoutLesson(support: number, pos: Position, yaw: number, device: InputDevice) {
  let target: Position;
  if (support === 8) target = second;
  else if (support === 9) target = third;
  else if (support === 0 && Math.hypot(pos.x - first.x, pos.z - first.z) < 4) target = first;
  else return null;
  const direction = directionName(bearing(pos, target, yaw));
  return `Stone step ${direction} · Hold ${bindingLabel("jump", device)} for height.`;
}
