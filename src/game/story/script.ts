import type { CourseId } from "@/game/levels";

export type Who = "pell" | "quince" | "handsel" | "gran" | "burr";
export type Line = {
  text: string;
  /** The recording's place in `voices/`. */
  audio: string;
  /** Finding this crest makes it out of date, so it's left out. */
  until?: string;
  /** What the button says instead of "Next" or "Done", where Pip has an answer. */
  button?: string;
  /** What Pip does as that button is pressed. */
  pip?: "shake-head";
};
/** What has happened, oldest first. */
export type Moment = "start" | "first-crest" | "summit";
export type Talk = {
  id: string; who: Who; land: CourseId; when: Moment;
  /** Comes before anything newer, for anybody who hasn't heard it and is still in the first two lands. */
  introduction?: true;
  /** Finding this crest ends it. */
  until?: string;
  lines: readonly Line[];
  /** For somebody who has already heard the rest. A talk that another always follows has none. */
  again?: Line;
};
/** Every bubble a talk can show. */
export const bubbles = ({ lines, again }: Talk): readonly Line[] => again ? [...lines, again] : lines;

export const NAMES: Record<Who, { full: string; short: string }> = {
  pell: { full: "Postmaster Pell", short: "Pell" },
  quince: { full: "Cousin Quince", short: "Quince" },
  handsel: { full: "Handsel", short: "Handsel" },
  gran: { full: "Gran Russet", short: "Gran" },
  burr: { full: "Burr", short: "Burr" },
};

export type Place = {
  who: Who; land: CourseId;
  /** Where their feet are: x, y, z. */
  at: readonly [number, number, number];
  /** The spot on the ground they look at: x, z. */
  toward: readonly [number, number];
};
export const PLACES: readonly Place[] = [
  { who: "pell", land: "keep", at: [-10.6, 0, 1.6], toward: [-4, 12] },
  { who: "quince", land: "keep", at: [5.8, 0, 8.4], toward: [1, 16] },
  { who: "handsel", land: "keep", at: [12, 0, -3.2], toward: [6, 6] },
  { who: "gran", land: "meadow", at: [4.6, 0, 15.2], toward: [0, 18] },
  { who: "handsel", land: "meadow", at: [-3.2, 0, 17.4], toward: [0, 18] },
  { who: "burr", land: "meadow", at: [-4.7, 1.05, -4.7], toward: [-2, 6] },
];

// Every word matches its recording. Never change one without the other.
export const TALKS: readonly Talk[] = [
  {
    id: "pell/start", who: "pell", land: "keep", when: "start", introduction: true,
    lines: [
      { text: "Ah. The new courier. You’re early. I set out to meet you on Tuesday.", audio: "pell/start-1.mp3" },
      { text: "The lands are drifting. Wider gaps every year. I’ve eleven letters I can’t deliver.", audio: "pell/start-2.mp3" },
      { text: "The Sunwing used to hold them close. It went dark the night its crests went in the post.", audio: "pell/start-3.mp3" },
      { text: "Bring them back. You’re the only courier who can jump. I don’t know where you get it.", audio: "pell/start-4.mp3" },
      { text: "What’s the rule? Carry, don’t keep. Good. Green gate, far left.", audio: "pell/start-5.mp3" },
    ],
    again: { text: "I’d go myself. I’d be there by spring.", audio: "pell/start-again.mp3" },
  },
  {
    id: "pell/first-crest", who: "pell", land: "keep", when: "first-crest",
    lines: [
      { text: "Look up at the wall. We’ve stamped something. First time in three hundred years.", audio: "pell/first-crest-1.mp3", until: "crown-finale" },
      { text: "The ledger says seventeen parcels went out that night. Sixteen were crests.", audio: "pell/first-crest-2.mp3" },
      { text: "Line seventeen is a smudge. I don’t like a smudge.", audio: "pell/first-crest-3.mp3" },
    ],
    again: { text: "Sixteen I can account for. It’s the other one that keeps me up.", audio: "pell/first-crest-again.mp3" },
  },
  {
    id: "quince/start", who: "quince", land: "keep", when: "start",
    lines: [
      { text: "Pip! First day! I packed four lunches. Three are mine.", audio: "quince/start-1.mp3" },
      { text: "I’m coming with you as far as the first gap. I’m very supportive up to the first gap.", audio: "quince/start-2.mp3" },
      { text: "Nobody in the Rise jumps like you do. Most of us don’t keep an upstairs.", audio: "quince/start-3.mp3" },
    ],
    again: { text: "Wave if you fall. Then I’ll know to look away.", audio: "quince/start-again.mp3" },
  },
  {
    id: "handsel/skykeep", who: "handsel", land: "keep", when: "start", until: "ember-vault",
    lines: [
      { text: "What a lovely jump. Would you do it again? No, no. Save your knees.", audio: "handsel/skykeep-1.mp3" },
      { text: "Handsel. I travel. I write people’s letters for them, if they can’t find the words.", audio: "handsel/skykeep-2.mp3" },
      { text: "You’re fetching the crests, I hear. Do take this bag. It’s a gift.", audio: "handsel/skykeep-3.mp3", button: "Shake head", pip: "shake-head" },
      { text: "No? And such good manners.", audio: "handsel/skykeep-5.mp3" },
    ],
    again: { text: "I’ll be here. I’m always here, I find.", audio: "handsel/skykeep-again.mp3" },
  },
  {
    id: "gran/start", who: "gran", land: "meadow", when: "start", introduction: true,
    lines: [
      { text: "There he is. Have you eaten? You haven’t eaten.", audio: "gran/start-1.mp3" },
      { text: "Here. An apple, for handsel. That’s a gift for luck, when you’re starting out.", audio: "gran/start-2.mp3" },
      { text: "The crest’s at the top of the Rise. I’d go myself, but it’s up.", audio: "gran/start-3.mp3", until: "meadow-summit" },
    ],
    again: { text: "Mind the moss. They mean it, bless them.", audio: "gran/start-again.mp3" },
  },
  {
    id: "gran/rise-crate", who: "gran", land: "meadow", when: "summit",
    lines: [
      { text: "That crate’s in our kitchen, you know. The first of us came in it.", audio: "gran/rise-crate-1.mp3" },
      { text: "Rain had got the label. All you could read was TILL and MORROW.", audio: "gran/rise-crate-2.mp3" },
      { text: "So they thought, somebody’s coming for her tomorrow. And they laid an extra place.", audio: "gran/rise-crate-3.mp3" },
      { text: "Tillmorrow. It’s a funny sort of name. But it’s ours.", audio: "gran/rise-crate-again.mp3" },
    ],
  },
  {
    id: "gran/rise-plate", who: "gran", land: "meadow", when: "summit",
    lines: [
      { text: "They laid a place for whoever was coming to fetch her.", audio: "gran/rise-plate-1.mp3" },
      { text: "After six years they thought perhaps they ought to stop. They put the plate away.", audio: "gran/rise-plate-2.mp3" },
      { text: "Morrow fetched it down again.", audio: "gran/rise-plate-3.mp3" },
      { text: "She could have jumped for it. She got a chair, so it wouldn’t get broken.", audio: "gran/rise-plate-4.mp3" },
    ],
    again: { text: "That was three hundred years ago. We still lay it.", audio: "gran/rise-plate-again.mp3" },
  },
  {
    id: "handsel/meadow-rise", who: "handsel", land: "meadow", when: "start", until: "ember-vault",
    lines: [
      { text: "That mill’s new. Well. It’s new to me.", audio: "handsel/meadow-rise-1.mp3" },
      { text: "They get heavy, don’t they? Crests. Not in the hands. Afterwards.", audio: "handsel/meadow-rise-2.mp3" },
      { text: "I’ve found you a better bag. This one has a strap.", audio: "handsel/meadow-rise-3.mp3", button: "Shake head", pip: "shake-head" },
    ],
    again: { text: "What charming people. They’ve no idea, have they?", audio: "handsel/meadow-rise-again.mp3" },
  },
  {
    id: "burr/start", who: "burr", land: "meadow", when: "start", introduction: true,
    lines: [
      { text: "Halt. Moss Guard. We’re not enemies. We’re security.", audio: "burr/start-1.mp3" },
      { text: "Three hundred years ago a lady said nobody touches the crests. Nobody’s said stop.", audio: "burr/start-2.mp3" },
      { text: "Also, please stop jumping on my colleagues.", audio: "burr/start-3.mp3" },
    ],
    again: { text: "State your business. No? Fine.", audio: "burr/start-again.mp3" },
  },
  {
    id: "burr/top-of-the-rise", who: "burr", land: "meadow", when: "summit",
    lines: [
      { text: "You’ve got the crest. Are you allowed the crest? There ought to be a form.", audio: "burr/top-of-the-rise-1.mp3" },
      { text: "It lifted for you, though. It doesn’t lift for people.", audio: "burr/top-of-the-rise-2.mp3" },
      { text: "I tried it once. I only wanted it for a bit. Stuck fast.", audio: "burr/top-of-the-rise-3.mp3" },
    ],
    again: { text: "I’m going to write this up.", audio: "burr/top-of-the-rise-again.mp3" },
  },
];
