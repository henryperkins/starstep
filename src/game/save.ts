export const SAVE_KEY = "starstep-save-v1";
export type SaveV1 = { v: 1; stars: string[]; muted: boolean };
type StoragePort = Pick<Storage, "getItem" | "setItem">;
type LoadStatus = "empty" | "loaded" | "unavailable" | "corrupt" | "unsupported";
type LoadResult = { save: SaveV1; status: LoadStatus; warning: string | null };
type WriteResult = { ok: true; save: SaveV1 } | { ok: false; warning: string };
const empty = (): SaveV1 => ({ v: 1, stars: [], muted: false });
const unavailable = "Progress cannot be saved on this device.";
const warnings = {
  unavailable,
  corrupt: "Existing save is damaged. Progress cannot be saved until it is recovered.",
  unsupported: "Existing save uses another version. Progress cannot be saved without a compatible game.",
};

export class SaveRepository {
  private known: Set<string>;
  private storage: () => StoragePort | undefined;

  constructor(known: Iterable<string>, storage: () => StoragePort | undefined = () =>
    typeof localStorage === "undefined" ? undefined : localStorage,
  ) {
    this.known = new Set(known);
    this.storage = storage;
  }

  private clean(stars: unknown[]) {
    return [...new Set(stars.filter((id): id is string => typeof id === "string" && this.known.has(id)))];
  }

  load(): LoadResult {
    try {
      const port = this.storage();
      if (!port) return { save: empty(), status: "unavailable", warning: unavailable };
      const raw = port.getItem(SAVE_KEY);
      if (raw === null) return { save: empty(), status: "empty", warning: null };
      let value: unknown;
      try {
        value = JSON.parse(raw);
      } catch {
        return { save: empty(), status: "corrupt", warning: warnings.corrupt };
      }
      if (value === null || typeof value !== "object" || Array.isArray(value)) {
        return { save: empty(), status: "corrupt", warning: warnings.corrupt };
      }
      const record = value as Record<string, unknown>;
      if (typeof record.v === "number" && record.v !== 1) {
        return { save: empty(), status: "unsupported", warning: warnings.unsupported };
      }
      if (record.v !== 1 || !Array.isArray(record.stars) || typeof record.muted !== "boolean") {
        return { save: empty(), status: "corrupt", warning: warnings.corrupt };
      }
      return {
        save: { v: 1, stars: this.clean(record.stars), muted: record.muted },
        status: "loaded",
        warning: null,
      };
    } catch {
      return { save: empty(), status: "unavailable", warning: unavailable };
    }
  }

  save(data: SaveV1): WriteResult {
    // Re-read before every write: a newer game/tab may have replaced the data.
    const prior = this.load();
    if (prior.warning) return { ok: false, warning: prior.warning };
    const save: SaveV1 = { v: 1, stars: this.clean([...prior.save.stars, ...data.stars]), muted: data.muted };
    try {
      const port = this.storage();
      if (!port) return { ok: false, warning: unavailable };
      const raw = JSON.stringify(save);
      port.setItem(SAVE_KEY, raw);
      if (port.getItem(SAVE_KEY) !== raw) return { ok: false, warning: unavailable };
      return { ok: true, save };
    } catch {
      return { ok: false, warning: unavailable };
    }
  }
}
