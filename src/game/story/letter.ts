import { letters, parcelSlips, type Letter } from "@/game/content/story-words";
import type { Hud } from "@/game/store";

/** What came with a crest's parcel. `on` is off in the Before view, where parcels bring nothing. */
export function parcel(on: boolean, crest: string | null): { note?: string; letter?: Letter } {
  return on && crest ? { note: parcelSlips[crest], letter: letters[crest] } : {};
}

/** The crest whose card is open, or was when the game paused, and whether its letter has been read. */
export type Post = { crest: string | null; read: boolean };
export const noPost: Post = { crest: null, read: false };

/** Follows the game. It's the same object until something changes. */
export function nextPost(post: Post, { mode, crestId }: Pick<Hud, "mode" | "crestId">): Post {
  if (mode === "pause") return post;
  const crest = mode === "crest" ? crestId : null;
  return crest === post.crest ? post : crest ? { crest, read: false } : noPost;
}

/**
 * The letter to open now. It waits for a button on the crest card. Back, a hidden tab and
 * lost graphics close the card without one, and all of them lead to Pause.
 */
export function openLetter(on: boolean, post: Post, mode: Hud["mode"], pressed: boolean): Letter | undefined {
  return post.read || !(pressed || mode === "pause") ? undefined : parcel(on, post.crest).letter;
}
