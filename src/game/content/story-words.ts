// The opening's written words. The spoken ones are in story/script.ts, beside their recordings.
export const storyTitle = "Seventeen parcels left Skykeep in one night. Pippin Tillmorrow, courier, third class, has been sent for sixteen.";

/** One line on the crest card, by crest. It gives way to a save warning. */
export const parcelSlips: Record<string, string | undefined> = {
  "keep-roof": "Left on the roof. She said hide it where nobody looks. Nobody looks up.",
  "keep-courtyard": "Left in the grass. We ran out of clever places early.",
  "keep-lookout": "Left at the lookout. A gentleman in white offered to hold it for us. No, thank you.",
  "meadow-secret": "Behind a hedge. The hedge has been asked not to say anything.",
  "meadow-reds": "Postage due: eight reds. The orchard asked for a receipt.",
  "meadow-mastery": "Past a long gap, on purpose. If you can reach this, you may be who we hoped.",
};

/** `pencil` was added below the note, and signed. */
export type Letter = { note: string; pencil: string; signed: string };

/** By crest too, but on a page of its own. It opens when the crest card closes. */
export const letters: Record<string, Letter | undefined> = {
  "meadow-summit": {
    // The name stays on one line. It's the clue.
    note: "Took a crate along with this one. It rained on the label, so all you can read is TILL\u00a0…\u00a0MORROW. The crate was crying. The orchard took it in.",
    pencil: "Your family laid a place for whoever was coming to fetch her. I believe you still do. Your gran tells it better.",
    signed: "Pell",
  },
};
