import { create } from "zustand";

// Only the full local campaign owns these experiments. Keep them out of
// historical replays, short art reviews and pinned publishing targets.
export const reviewBuild = import.meta.env?.VITE_STARSTEP_ENTRY === "integrated";

export const changes = {
  fountain: ["Fountain landing", "Leaves on the far bank reconnect to the west path."],
  gate: ["Gate directions", "Point to the Meadow gate without relying on color or artwork."],
  return: ["Trip home", "The painted arrow rests after Top of the Rise."],
  next: ["Next crest", "Show where to start the roof climb after returning home."],
  west: ["West turn", "Frame Meadow on the bypass and after the fountain jump in Smart Follow."],
  timber: ["Timber Trail", "See the striped deck before leaving the launch plank."],
  ring: ["Ring Isles", "See the moving platform before the high island."],
  disc: ["Landing disc", "Keep the ring on the receiving edge through contact."],
  touchdown: ["Timber reward", "Leave Pip and the landing visible when the crest appears."],
  press: ["Thumb feedback", "An outer rim shows the press, hold and slide."],
  dive: ["Dive at rest", "Show when a tap needs a running start."],
  save: ["Pending crests", "Name the crest beside Retry save and in the journal."],
} as const;

export type Change = keyof typeof changes;
export type Comparison = { focus: Change | "all"; after: boolean; quick: boolean };

export function includesChange(choice: Comparison, change: Change) {
  return choice.after && (choice.focus === "all" || choice.focus === change);
}

export const useComparison = create<Comparison>(() => ({ focus: "all", after: reviewBuild, quick: false }));

export function changed(change: Change) {
  return reviewBuild && includesChange(useComparison.getState(), change);
}

export function useChange(change: Change) {
  return useComparison((state) => reviewBuild && includesChange(state, change));
}

export function flipComparison() {
  useComparison.setState(({ after }) => ({ after: !after }));
}
