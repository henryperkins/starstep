import type { CourseId } from "@/game/levels";
import type { Moment, Talk, Who } from "./script";

// Who says what next. The newest moment comes first and older small talk drops
// out. Somebody with nothing new to say repeats their last "again" line.
const order: readonly Moment[] = ["start", "first-crest", "summit"];

const reached: Record<Moment, (crests: ReadonlySet<string>) => boolean> = {
  "start": () => true,
  "first-crest": crests => crests.size > 0,
  // An older save can reach the Vault before Top of the Rise.
  "summit": crests => crests.has("meadow-summit") || crests.has("ember-vault"),
};

/** `heard` holds the ids of talks whose last bubble has been shown. Null means they aren't in this land now. */
export function nextTalk(
  talks: readonly Talk[], who: Who, land: CourseId, crests: ReadonlySet<string>, heard: ReadonlySet<string>,
): { talk: Talk; again: boolean } | null {
  const live = talks.filter(t => t.who === who && t.land === land && reached[t.when](crests) &&
    !(t.until && crests.has(t.until)));
  const newest = Math.max(...live.map(t => order.indexOf(t.when)));
  const now = live.filter(t => order.indexOf(t.when) === newest);
  const last = now.at(-1);
  if (!last) return null;
  const fresh = now.find(t => !heard.has(t.id));
  return fresh ? { talk: fresh, again: false } : { talk: last, again: true };
}
