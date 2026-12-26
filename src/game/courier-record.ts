import { STAMPS, type Stamp } from "@/game/courier-moves";
import { browserStorage, type StorageAccess, type StoragePort } from "@/game/save";

export const COURIER_KEY = "starstep-courier-v1";
export const ALL_STAMPS = (1 << STAMPS.length) - 1;
export const stampBit = (stamp: Stamp) => 1 << STAMPS.indexOf(stamp);

function read(storage: StorageAccess): { mask: number; port?: StoragePort } {
  let port: StoragePort | undefined;
  let raw: string | null;
  try {
    port = storage();
    raw = port?.getItem(COURIER_KEY) ?? null;
  } catch {
    // A refused read must not be followed by a blind write.
    return { mask: 0 };
  }
  if (raw !== null) {
    try {
      const record = JSON.parse(raw);
      if (record?.v === 1 && Number.isInteger(record.mask) && record.mask >= 0 && record.mask <= ALL_STAMPS) {
        return { mask: record.mask, port };
      }
      if (record?.v !== undefined && record.v !== 1) return { mask: 0 };
    } catch {
      // A malformed record can be replaced the next time Pip earns a stamp.
    }
  }
  return { mask: 0, port };
}

/** Optional collection beside the campaign and the story. One bit per well. */
export function openBook(storage: StorageAccess = browserStorage) {
  let { mask } = read(storage);
  return {
    get mask() { return mask; },
    earn(stamp: Stamp) {
      const bit = stampBit(stamp);
      if (mask & bit) return false;
      // Retain any stamps another tab has already saved since the last visit.
      const latest = read(storage);
      mask |= latest.mask;
      if (mask & bit) return false;
      mask |= bit;
      try {
        latest.port?.setItem(COURIER_KEY, JSON.stringify({ v: 1, mask }));
      } catch {
        // Keep the collection for this visit if storage is blocked or full.
      }
      return true;
    },
  };
}
