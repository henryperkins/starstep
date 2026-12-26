export const SAVE_KEY = "starstep-save-v1";
export type SaveV1 = { v: 1; stars: string[]; muted: boolean };
export type StoragePort = Pick<Storage, "getItem" | "setItem">;
export type StorageAccess = () => StoragePort | undefined;
export type LoadStatus = "empty" | "loaded" | "unavailable" | "corrupt" | "unsupported";
type LoadResult = { save: SaveV1; status: LoadStatus; warning: string | null };
const empty = (): SaveV1 => ({ v: 1, stars: [], muted: false });
const unavailable = "Progress cannot be saved on this device.";
const warnings = {
  unavailable,
  corrupt: "Existing save is damaged. Progress cannot be saved until it is recovered.",
  unsupported: "Existing save uses another version. Progress cannot be saved without a compatible game.",
};

export const browserStorage: StorageAccess = () => typeof localStorage === "undefined" ? undefined : localStorage;

export class LegacyProgressReader {
  private known: Set<string>;
  private storage: StorageAccess;

  constructor(known: Iterable<string>, storage: StorageAccess) {
    this.known = new Set(known);
    this.storage = storage;
  }

  private clean(stars: unknown[]) {
    return [...new Set(stars.filter((id): id is string => typeof id === "string" && this.known.has(id)))];
  }

  readRaw(): string | null {
    const port = this.storage();
    if (!port) throw new Error(unavailable);
    return port.getItem(SAVE_KEY);
  }

  private parse(raw: string): LoadResult {
    const corrupt: LoadResult = { save: empty(), status: "corrupt", warning: warnings.corrupt };
    const unsupported: LoadResult = { save: empty(), status: "unsupported", warning: warnings.unsupported };
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      return corrupt;
    }
    if (value === null || typeof value !== "object" || Array.isArray(value)) return corrupt;
    const record = value as Record<string, unknown>;
    if (typeof record.v === "number" && record.v !== 1) return unsupported;
    if (record.v !== 1 || !Array.isArray(record.stars) || typeof record.muted !== "boolean") return corrupt;
    return {
      save: { v: 1, stars: this.clean(record.stars), muted: record.muted },
      status: "loaded",
      warning: null,
    };
  }

  load(): LoadResult {
    let raw: string | null;
    try {
      raw = this.readRaw();
    } catch {
      return { save: empty(), status: "unavailable", warning: unavailable };
    }
    return raw === null ? { save: empty(), status: "empty", warning: null } : this.parse(raw);
  }
}
