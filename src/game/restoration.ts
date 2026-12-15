import { M2_CREST_MANIFEST } from "@/game/catalog";

export type Collection = { ids: readonly string[]; finale?: string };
export const courtyardCollection: Collection = { ids: M2_CREST_MANIFEST };

/** Project only selected, confirmed crests. M2 has no finale. */
export function restoredCourt(saved: ReadonlySet<string>, collection = courtyardCollection) {
  const ids = collection.ids.filter(id => saved.has(id));
  const total = collection.ids.length;
  const count = ids.length;
  const progress = total ? count / total : 0;
  return {
    ids,
    count,
    beds: count === 0 ? 0 : 1 + Math.floor((count - 1) * 7 / Math.max(1, total - 1)),
    glow: count < 2 ? 0 : progress,
    banners: Math.floor(progress * 3),
    finale: !!collection.finale && ids.includes(collection.finale),
    complete: total > 0 && count === total,
  };
}

export type RestoredCourt = ReturnType<typeof restoredCourt>;

export function restorationChange(before: RestoredCourt | undefined, next: RestoredCourt) {
  return {
    firstBed: before?.beds ?? next.beds,
    newBeds: before ? Math.max(0, next.beds - before.beds) : 0,
    finale: !!before && !before.finale && next.finale,
    complete: !!before && !before.complete && next.complete,
  };
}
