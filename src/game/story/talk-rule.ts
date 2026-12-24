import type { CourseId } from "@/game/levels";
import type { Line, Moment, Talk, Who } from "./script";

// Who says what next. The newest moment comes first and older small talk drops
// out. An introduction is the exception, because the rest makes no sense without
// it. Somebody with nothing new to say repeats their last "again" line.
const order: readonly Moment[] = ["start", "first-crest", "summit"];

const reached: Record<Moment, (crests: ReadonlySet<string>) => boolean> = {
  "start": () => true,
  "first-crest": crests => crests.size > 0,
  // An older save can reach the Vault before Top of the Rise.
  "summit": crests => crests.has("meadow-summit") || crests.has("ember-vault"),
};

/** Whether a crest is from the first two lands. Its name starts with its land. */
const early = (crest: string) => /^(keep|meadow)-/.test(crest);

/** `heard` holds the ids of talks whose last bubble has been shown. Null means they aren't in this land now. */
export function nextTalk(
  talks: readonly Talk[], who: Who, land: CourseId, crests: ReadonlySet<string>, heard: ReadonlySet<string>,
): { talk: Talk; /** What to say now. */ lines: readonly Line[]; again: boolean } | null {
  const current = ({ until }: { until?: string }) => !(until && crests.has(until));
  const live = talks.filter(t => t.who === who && t.land === land && reached[t.when](crests) && current(t));
  const newest = Math.max(...live.map(t => order.indexOf(t.when)));
  const now = live.filter(t => order.indexOf(t.when) === newest);
  const last = now.at(-1);
  if (!last) return null;
  const missed = [...crests].every(early) ? live.find(t => t.introduction && !heard.has(t.id)) : undefined;
  const fresh = missed ?? now.find(t => !heard.has(t.id));
  if (fresh) return { talk: fresh, lines: fresh.lines.filter(current), again: false };
  return { talk: last, lines: [last.again ?? last.lines[last.lines.length - 1]], again: true };
}
