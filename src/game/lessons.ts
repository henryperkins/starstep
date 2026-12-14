import { bindingLabel, type InputDevice } from "@/game/input";
import { LEVELS, type DoorDef } from "@/game/levels";

export const CHECKPOINT_REACHED = "Checkpoint reached";

const meadowGate = LEVELS.keep.doors.find((door) => door.course === "meadow");
const fountainCue = LEVELS.keep.cues?.find((cue) => cue.id === "keep-meadow-dir")?.text;
// The first two bends follow the leaf inlays in skykeep-paving. A direct
// bearing from spawn to the gate would send Pip straight into the spring.
const westFork = { x: -3.93, z: 12.13 };
const westPath = { x: -7.45, z: 8.18 };
const eastExit = { x: 3, z: 6.5 };

/** Clockwise degrees from screen up. Limit updates to the eight input directions. */
export function meadowBearing({ x, z }: { x: number; z: number }, yaw: number) {
  // Leave the Lookout, practice yard and roof climb alone.
  if (!meadowGate || Math.abs(x) > 11 || z < -12) return null;
  let target: { x: number; z: number } = meadowGate;
  if (z > 7.9 && x >= 2.05 && z < 12.2) target = eastExit;
  else if (z >= 12 && x > -2.5) target = westFork;
  else if (z > 9 && x <= -2.5) target = westPath;
  const angle = Math.atan2(target.x - x, z - target.z) + yaw;
  return ((Math.round(angle / (Math.PI / 4)) % 8 + 8) % 8) * 45;
}

/** A quick player can pass the spring before the movement lesson finishes. */
export function routeTip(text: string, bearing: number | null, pos: { x: number; z: number }, yaw: number) {
  if (text !== fountainCue) return text;
  if (bearing === null) return null;
  if (pos.z >= 12 && pos.x > -2.5 && Math.cos(yaw) > 0.85) return text;
  return "Meadow Rise · look for the green gate with leaves.";
}

/** The courtyard's three arches are fixed left to right. Only suggest an open route. */
export function courtyardGoal(found: ReadonlySet<string>, doors: readonly DoorDef[]) {
  if (!found.has("meadow-summit")) return null;
  const isles = doors.find((door) => door.course === "clouds");
  const ember = doors.find((door) => door.course === "ember");
  if (isles && !found.has("clouds-far") && found.size >= isles.need) {
    return `Take the middle gate to ${isles.label}.`;
  }
  if (ember && !found.has("ember-vault")) {
    if (found.size >= ember.need) return `Take the right gate to ${ember.label}.`;
    if (found.size === ember.need - 1) return `Find one more crest to open ${ember.label}.`;
  }
  return "";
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
  "long-jump": (d) => `Run, hold ${bindingLabel("crouch", d)}, then press ${bindingLabel("jump", d)} to long jump.`,
  backflip: (d) => `Stand still, hold ${bindingLabel("crouch", d)}, then press ${bindingLabel("jump", d)} to backflip.`,
  "wall-kick": (d) => `Jump into the wall, then press ${bindingLabel("jump", d)} again.`,
  pound: (d) => `In the air, press ${bindingLabel("crouch", d)} to pound.`,
  dive: (d) => `Run, then press ${bindingLabel("attack", d)} to dive.`,
  "timber-trail": (d) => `From the launch stripe, run, hold ${bindingLabel("crouch", d)}, then press ${bindingLabel("jump", d)}. Land on the marked deck.`,
  recovery: () => "If you fall, you return to the last checkpoint.",
} satisfies Record<string, (device: InputDevice) => string>;

export type LessonId = keyof typeof lessons;
export const LESSON_IDS = Object.keys(lessons) as LessonId[];

export function lessonText(id: LessonId, device: InputDevice) {
  return lessons[id](device);
}
