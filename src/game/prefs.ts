import { browserStorage, type LoadStatus, type StorageAccess } from "@/game/save";

export const PREFS_KEY = "starstep-prefs-v1";
export type PrefsV1 = { v: 1; volume: number; reducedMotion: boolean; sensitivity: number };
export type PrefsPatch = Partial<Omit<PrefsV1, "v">>;
export const DEFAULT_PREFS: Readonly<PrefsV1> = { v: 1, volume: 1, reducedMotion: false, sensitivity: 1 };
export const PREF_RANGES = {
  volume: { min: 0, max: 1, step: 0.05 },
  sensitivity: { min: 0.4, max: 2, step: 0.1 },
} as const;

export function effectiveReducedMotion(prefs: PrefsV1, system: boolean) {
  return prefs.reducedMotion || system;
}

type LoadResult = { prefs: PrefsV1; status: LoadStatus; warning: string | null };
type WriteResult = { ok: true; prefs: PrefsV1 } | { ok: false; warning: string };
const corrupt = "Settings are damaged and cannot be saved until recovered.";
const unsupported = "Settings use another version and cannot be saved without a compatible game.";
const unavailable = "Settings cannot be saved on this device.";

export function normalizePrefs(data: Readonly<Record<string, unknown>>): PrefsV1 | null {
  const { v, volume, reducedMotion, sensitivity } = data;
  if (v !== 1 || typeof reducedMotion !== "boolean" || typeof volume !== "number" ||
    typeof sensitivity !== "number" || !Number.isFinite(volume) || !Number.isFinite(sensitivity)) return null;
  return { v: 1, volume: Math.min(1, Math.max(0, volume)), reducedMotion, sensitivity: Math.min(2, Math.max(0.4, sensitivity)) };
}

export class PrefsRepository {
  private storage: StorageAccess;

  constructor(storage: StorageAccess = browserStorage) {
    this.storage = storage;
  }

  load(): LoadResult {
    const fallback = (status: LoadStatus, warning: string | null): LoadResult =>
      ({ prefs: { ...DEFAULT_PREFS }, status, warning });
    let raw: string | null;
    try {
      const port = this.storage();
      if (!port) return fallback("unavailable", unavailable);
      raw = port.getItem(PREFS_KEY);
    } catch {
      return fallback("unavailable", unavailable);
    }
    if (raw === null) return fallback("empty", null);
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      return fallback("corrupt", corrupt);
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) return fallback("corrupt", corrupt);
    const record = value as Record<string, unknown>;
    if (typeof record.v === "number" && record.v !== 1) return fallback("unsupported", unsupported);
    const prefs = normalizePrefs(record);
    return prefs ? { prefs, status: "loaded", warning: null } : fallback("corrupt", corrupt);
  }

  save(next: PrefsV1): WriteResult {
    const prior = this.load();
    if (prior.warning) return { ok: false, warning: prior.warning };
    const prefs = normalizePrefs(next);
    if (!prefs) return { ok: false, warning: "Invalid settings; changes were not saved." };
    try {
      const port = this.storage();
      if (!port) return { ok: false, warning: unavailable };
      const raw = JSON.stringify(prefs);
      port.setItem(PREFS_KEY, raw);
      if (port.getItem(PREFS_KEY) !== raw) return { ok: false, warning: unavailable };
      return { ok: true, prefs };
    } catch {
      return { ok: false, warning: unavailable };
    }
  }
}
