import { m3Campaign } from "@/game/content/campaign";
import type { FacadeLayout } from "@/game/catalog";

export type Collection = { ids: readonly string[]; finale?: string };
export const courtyardCollection: Collection = { ids: m3Campaign.objectives.map(o => o.id), finale: m3Campaign.finale };

/** Outer edges of the two rows including a narrow fillet beyond the tile. */
export function sealSurround(count: number, layout: FacadeLayout) {
  const { spacingX, tileSize, rowY } = layout;
  const edge = (length: number) => (length - 1) * spacingX / 2 + tileSize[0] / 2 + 0.155;
  const half = edge(Math.ceil(count / 2));
  return {
    half, pier: half + 0.83,
    top: rowY[0] + tileSize[1] / 2 + 0.24, bottom: rowY[1] - tileSize[1] / 2 - 0.16,
  };
}

export type SealSurround = ReturnType<typeof sealSurround>;

/** Project only selected, confirmed crests. */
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
