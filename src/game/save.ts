export const SAVE_KEY = "starstep-save-v1";
export type SaveV1 = { v: 1; stars: string[]; muted: boolean };
export type StoragePort = Pick<Storage, "getItem" | "setItem">;
export type StorageAccess = () => StoragePort | undefined;
export type LoadStatus = "empty" | "loaded" | "unavailable" | "corrupt" | "unsupported";
type LoadResult = { save: SaveV1; status: LoadStatus; warning: string | null };
type WriteResult = { ok: true; save: SaveV1 } | { ok: false; warning: string };
const empty = (): SaveV1 => ({ v: 1, stars: [], muted: false });
const unavailable = "Progress cannot be saved on this device.";
const warnings = {
  unavailable,
  corrupt: "Existing save is damaged. Progress cannot be saved until it is recovered.",
  unsupported: "Existing save uses another version. Progress cannot be saved without a compatible game.",
};

export const browserStorage: StorageAccess = () => typeof localStorage === "undefined" ? undefined : localStorage;

export class SaveRepository {
  private known: Set<string>;
  private storage: StorageAccess;

  constructor(known: Iterable<string>, storage: StorageAccess = browserStorage) {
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

  private parse(raw: string, strict = false): LoadResult {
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
    if (strict) {
      if (Object.keys(record).length !== 3 || record.stars.some((id) => typeof id !== "string")) return corrupt;
      if (record.stars.some((id) => !this.known.has(id))) return unsupported;
    }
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

  save(data: SaveV1): WriteResult {
    // Re-read before every write: a newer game/tab may have replaced the data.
    const prior = this.load();
    if (prior.warning) return { ok: false, warning: prior.warning };
    const save: SaveV1 = { v: 1, stars: this.clean([...prior.save.stars, ...data.stars]), muted: data.muted };
    return this.writeRaw(JSON.stringify(save), save);
  }

  /** Backup restoration is for isolated origins, not a same-origin downgrade. */
  restoreRaw(raw: string): WriteResult {
    const parsed = this.parse(raw, true);
    if (parsed.warning) return { ok: false, warning: parsed.warning };
    const prior = this.load();
    if (prior.warning) return { ok: false, warning: prior.warning };
    return this.writeRaw(raw, parsed.save);
  }

  private writeRaw(raw: string, save: SaveV1): WriteResult {
    try {
      const port = this.storage();
      if (!port) return { ok: false, warning: unavailable };
      port.setItem(SAVE_KEY, raw);
      if (port.getItem(SAVE_KEY) !== raw) return { ok: false, warning: unavailable };
      return { ok: true, save };
    } catch {
      return { ok: false, warning: unavailable };
    }
  }
}
