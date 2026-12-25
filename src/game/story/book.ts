import { letters, type Letter } from "@/game/content/story-words";

/** Paintings for the letter from Top of the Rise. Later letters can add their own. */
export type Painting = "summit" | "crate" | "chair";

export type Page = {
  art: Painting;
  text: string;
  /** Which part of the letter this page belongs to. */
  part: "note" | "pencil";
  signed?: string;
};

export type Scene = {
  id: string;
  crest: string;
  title: string;
  pages: readonly Page[];
};

const summit = letters["meadow-summit"]!;

/**
 * Pell's letter, kept word for word and turned a page at a time.
 * The child's name, the parentage and the rest of the label stay out of it.
 */
export const scenes: readonly Scene[] = [
  {
    id: "extra-place",
    crest: "meadow-summit",
    title: "A letter from Pell",
    pages: [
      { art: "summit", part: "note", text: "Took a crate along with this one." },
      { art: "crate", part: "note", text: "It rained on the label, so all you can read is TILL\u00a0…\u00a0MORROW." },
      { art: "crate", part: "note", text: "The crate was crying." },
      { art: "chair", part: "note", text: "The orchard took it in." },
      { art: "chair", part: "pencil", text: "Your family laid a place for whoever was coming to fetch her." },
      { art: "chair", part: "pencil", text: "I believe you still do. Your gran tells it better.", signed: summit.signed },
    ],
  },
];

export const paintings: Record<Painting, { file: "01-summit" | "02-crate" | "03-chair"; alt: string }> = {
  summit: {
    file: "01-summit",
    alt: "Pip studies a letter high above the floating orchards. His short scarf lifts on the breeze. A brass compass holds his coat closed.",
  },
  crate: {
    file: "02-crate",
    alt: "Rain has blurred the label of a wooden mail crate on a cottage step. A little compass like Pip's holds a woollen blanket in place.",
  },
  chair: {
    file: "03-chair",
    alt: "By the light of a lantern, an empty chair with a heart cut in its back waits at the table. A little apple is painted on the rim of a plate.",
  },
};

export const sceneFor = (crest: string | null | undefined) => scenes.find(scene => scene.crest === crest);

/** The letter as the pages tell it, for a check that every word is still there. */
export function told(scene: Scene): Letter {
  const join = (part: Page["part"]) => scene.pages.filter(page => page.part === part).map(page => page.text).join(" ");
  return { note: join("note"), pencil: join("pencil"), signed: scene.pages.find(page => page.signed)?.signed ?? "" };
}
