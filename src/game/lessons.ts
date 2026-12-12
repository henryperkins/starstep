import { bindingLabel, type InputDevice } from "@/game/input";

const moveLook = {
  key: "Move with WASD. Drag the mouse or press Q and E to look.",
  pad: "Move with the left stick. Look with the right stick.",
  touch: "Move with the stick. Drag the screen to look.",
};

const lessons = {
  "move-look": (device) => moveLook[device],
  "jump-hold": (d) => `Tap ${bindingLabel("jump", d)} to hop. Hold ${bindingLabel("jump", d)} to jump higher.`,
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
