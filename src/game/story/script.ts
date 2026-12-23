import type { CourseId } from "@/game/levels";

export type Who = "pell";
export type Line = {
  text: string;
  /** The recording's place in `voices/`. */
  audio: string;
  /** Finding this crest makes it out of date, so it's left out. */
  until?: string;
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
  /** For somebody who has already heard the rest. */
  again: Line;
};

export const NAMES: Record<Who, { full: string; short: string }> = {
  pell: { full: "Postmaster Pell", short: "Pell" },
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
];
