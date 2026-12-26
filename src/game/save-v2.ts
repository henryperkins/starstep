import { LEGACY_CREST_IDS } from "@/game/legacy-crests";
import { defaultGraphicsPreset, GRAPHICS_KEY, presets, readGraphics, type Preset } from "@/game/graphics";
import { PREFS_KEY, LegacyPrefsReader } from "@/game/prefs";
import { gateState, NO_LEGACY_ACCESS, type CampaignDef, type CrestId, type LegacyGate } from "@/game/progression";
import { browserStorage, SAVE_KEY, LegacyProgressReader, type LoadStatus, type StorageAccess, type StoragePort } from "@/game/save";
import { loadMix, MIX_KEY } from "@/game/sound-mix";

/** The only live M3 progress and settings record. M3 never writes or deletes a V1 key. */
export const V2_KEY = "starstep-save-v2";

export type SettingsV2 = {
  muted: boolean; volume: number; music: number; effects: number;
  sensitivity: number; reducedMotion: boolean; preset: Preset;
};
export type SaveV2 = {
  v: 2; campaign: "m3-16"; revision: number; stars: CrestId[]; legacyAccess: LegacyGate[];
  migration: { confirmedV1Ids: CrestId[]; watchV1: boolean };
  settings: SettingsV2; completed: boolean;
};
export type SaveChanges = { earned?: readonly CrestId[]; settings?: Partial<SettingsV2> };
export type SaveResult = {
  status: LoadStatus; durable: SaveV2 | null; pending: SaveChanges;
  verified: boolean; warnings: readonly string[];
};
export type CampaignStorage = {
  read: StorageAccess;
  exclusive<T>(key: string, update: (port: StoragePort) => T): Promise<T>;
};
/** The full 16-crest campaign. Saves always validate against it; a review build narrows gameplay, never the record. */
export type M3Definition = CampaignDef & { id: "m3-16"; finale: "crown-finale" };
/** The part of the Web Locks API the adapter needs. */
export type LockRequester = {
  request<T>(name: string, options: { mode: "exclusive" }, callback: () => T | Promise<T>): Promise<T>;
};

export const DEFAULT_SETTINGS_V2: Readonly<SettingsV2> = {
  muted: false, volume: 1, music: 0.65, effects: 1, sensitivity: 1, reducedMotion: false, preset: "balanced",
};
export function initialSettingsV2(): SettingsV2 {
  return { ...DEFAULT_SETTINGS_V2, preset: defaultGraphicsPreset() };
}

const SAVE_FIELDS = ["v", "campaign", "revision", "stars", "legacyAccess", "migration", "settings", "completed"];
const SETTING_FIELDS = Object.keys(DEFAULT_SETTINGS_V2) as (keyof SettingsV2)[];
const RANGES = { volume: [0, 1], music: [0, 1], effects: [0, 1], sensitivity: [0.4, 2] } as const;
const V1_IDS: ReadonlySet<string> = new Set(LEGACY_CREST_IDS);

/** Player-facing save warnings. Compare by identity to classify a result. */
export const SAVE_WARNINGS = Object.freeze({
  coordination: "This browser could not coordinate open tabs. Retry save before closing.",
  unavailable: "Progress could not be saved on this device. Retry save before closing.",
  uncertain: "Progress could not be verified. Retry save before closing.",
  conflict: "The saved campaign no longer matches this session. Check your other tabs before retrying.",
  corrupt: "The saved campaign is damaged. Progress cannot be saved until it is recovered.",
  unsupported: "The saved campaign comes from another version. Progress cannot be saved without a compatible game.",
  v1Blocked: "Older progress is damaged or from another version, so it was not imported. Progress cannot be saved until it is recovered.",
  v1Unreadable: "Older progress could not be read, so it was not imported. Progress cannot be saved until it can be read.",
  v1Unchecked: "Older progress could not be checked for new crests. It will be checked again.",
  prefs: "The saved volume, sensitivity and motion settings were damaged or from another version, so defaults are used.",
  mix: "The saved music and effects levels were damaged or from another version, so defaults are used.",
  graphics: "The saved graphics preset was damaged or from another version, so Balanced is used.",
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const exactFields = (value: Record<string, unknown>, fields: readonly string[]) =>
  Object.keys(value).length === fields.length && fields.every((field) => Object.hasOwn(value, field));
const uniqueStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string") && new Set(value).size === value.length;

/** Inherited access, from the confirmed V1 crests alone. */
export function grantsFor(confirmed: readonly CrestId[]): LegacyGate[] {
  return confirmed.length === 0 ? [] : confirmed.length < 3 ? ["clouds"] : ["clouds", "ember"];
}

function settingProblem(field: string, value: unknown): string | null {
  if (!SETTING_FIELDS.includes(field as keyof SettingsV2)) return `unknown setting ${field}`;
  if (field === "muted" || field === "reducedMotion") return typeof value === "boolean" ? null : `${field} must be true or false`;
  if (field === "preset") return presets.includes(value as Preset) ? null : "unsupported preset";
  const [min, max] = RANGES[field as keyof typeof RANGES];
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? null : `${field} out of range`;
}

/** Whether the finale's set satisfies the Crown gate, with no legacy exception. */
function victoryHolds(stars: readonly CrestId[], campaign: M3Definition) {
  const before = new Set(stars.filter((id) => id !== campaign.finale));
  return gateState(campaign, "crown", before, NO_LEGACY_ACCESS).open;
}

export type V2Check =
  | { ok: true; save: SaveV2 }
  | { ok: false; status: "corrupt" | "unsupported"; reason: string };

/**
 * The one validator for reads, proposed merges and readback. Stored records need a
 * positive revision; only the in-memory V1 projection may use revision 0.
 */
export function validateV2(value: unknown, campaign: M3Definition, { projection = false } = {}): V2Check {
  const corrupt = (reason: string): V2Check => ({ ok: false, status: "corrupt", reason });
  if (!isRecord(value)) return corrupt("not a save object");
  if (typeof value.v === "number" && value.v > 2) return { ok: false, status: "unsupported", reason: `newer save version ${value.v}` };
  if (value.v !== 2) return corrupt("not a version 2 save");
  if (value.campaign !== campaign.id) return { ok: false, status: "unsupported", reason: "another campaign" };
  if (!exactFields(value, SAVE_FIELDS)) return corrupt("unrecognized fields");
  const { revision, stars, legacyAccess, migration, settings, completed } = value;
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || (projection ? revision !== 0 : revision < 1)) return corrupt("invalid revision");
  const known = new Set(campaign.objectives.map(({ id }) => id));
  if (!uniqueStrings(stars) || stars.some((id) => !known.has(id))) return corrupt("invalid crests");
  if (!isRecord(migration) || !exactFields(migration, ["confirmedV1Ids", "watchV1"]) || typeof migration.watchV1 !== "boolean") return corrupt("invalid migration record");
  const confirmed = migration.confirmedV1Ids;
  if (!uniqueStrings(confirmed) || confirmed.some((id) => !V1_IDS.has(id) || !stars.includes(id))) return corrupt("invalid confirmed V1 crests");
  if (!Array.isArray(legacyAccess) || JSON.stringify(legacyAccess) !== JSON.stringify(grantsFor(confirmed))) return corrupt("legacy access does not match confirmed V1 crests");
  if (!isRecord(settings) || !exactFields(settings, SETTING_FIELDS)) return corrupt("invalid settings");
  for (const field of SETTING_FIELDS) {
    const problem = settingProblem(field, settings[field]);
    if (problem) return corrupt(problem);
  }
  if (typeof completed !== "boolean" || completed !== stars.includes(campaign.finale)) return corrupt("completion does not match the finale");
  if (completed && !victoryHolds(stars, campaign)) return corrupt("the finale lacks its prerequisites");
  return { ok: true, save: value as SaveV2 };
}

const informational = () => [SAVE_WARNINGS.prefs, SAVE_WARNINGS.mix, SAVE_WARNINGS.graphics, SAVE_WARNINGS.v1Unchecked] as readonly string[];

export function migrationNotice(warnings: readonly string[]): string | null {
  return warnings.filter(warning => informational().includes(warning)).join(" ") || null;
}

/** The warning that means a save failed or is blocked, ignoring informational migration notes. */
export function saveFailure(warnings: readonly string[]): string | null {
  return warnings.find((warning) => !informational().includes(warning)) ?? null;
}

export function collectionComplete(save: SaveV2, campaign: CampaignDef) {
  return campaign.objectives.every(({ id }) => save.stars.includes(id));
}

type V2Read =
  | { state: "absent" }
  | { state: "valid"; save: SaveV2 }
  | { state: "invalid"; status: "corrupt" | "unsupported" }
  | { state: "unavailable" };

function readV2(read: StorageAccess, campaign: M3Definition): V2Read {
  let raw: string | null;
  try {
    const port = read();
    if (!port) return { state: "unavailable" };
    raw = port.getItem(V2_KEY);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null) return { state: "absent" };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { state: "invalid", status: "corrupt" };
  }
  const check = validateV2(value, campaign);
  return check.ok ? { state: "valid", save: check.save } : { state: "invalid", status: check.status };
}

type Projection =
  | { kind: "fresh" }
  | { kind: "blocked"; status: "corrupt" | "unsupported" | "unavailable"; warning: string }
  | { kind: "projected"; save: SaveV2; warnings: string[] };

/** The first V2 snapshot the four V1 records imply, held in memory at revision 0. */
function projectV1(read: StorageAccess): Projection {
  const progress = new LegacyProgressReader(LEGACY_CREST_IDS, read).load();
  if (progress.status === "unavailable") return { kind: "blocked", status: "unavailable", warning: SAVE_WARNINGS.v1Unreadable };
  if (progress.status === "corrupt" || progress.status === "unsupported") return { kind: "blocked", status: progress.status, warning: SAVE_WARNINGS.v1Blocked };
  // Read the three raw values once. The V1 parsers intentionally default
  // damaged records, but a failed read is not permission to migrate defaults.
  const originals = new Map<string, string | null>();
  try {
    const port = read();
    if (!port) return { kind: "blocked", status: "unavailable", warning: SAVE_WARNINGS.v1Unreadable };
    for (const key of [PREFS_KEY, MIX_KEY, GRAPHICS_KEY]) originals.set(key, port.getItem(key));
  } catch {
    return { kind: "blocked", status: "unavailable", warning: SAVE_WARNINGS.v1Unreadable };
  }
  if (progress.status === "empty" && [...originals.values()].every(value => value === null)) return { kind: "fresh" };
  const settings: StorageAccess = () => ({
    getItem: key => originals.get(key) ?? null,
    setItem() { throw new Error("Read-only legacy settings"); },
  });
  const notes: string[] = [];
  const prefs = new LegacyPrefsReader(settings).load();
  if (prefs.warning) notes.push(SAVE_WARNINGS.prefs);
  const mix = loadMix(settings);
  if (mix.warning) notes.push(SAVE_WARNINGS.mix);
  const graphics = readGraphics(settings, defaultGraphicsPreset());
  if (graphics.issue) notes.push(SAVE_WARNINGS.graphics);
  const confirmed = progress.status === "loaded" ? [...progress.save.stars] : [];
  return {
    kind: "projected",
    warnings: notes,
    save: {
      v: 2, campaign: "m3-16", revision: 0, stars: [...confirmed], legacyAccess: grantsFor(confirmed),
      // Any origin may have served M2, so watch V1 even when its progress key is absent.
      migration: { confirmedV1Ids: confirmed, watchV1: true },
      settings: {
        muted: progress.status === "loaded" ? progress.save.muted : DEFAULT_SETTINGS_V2.muted,
        volume: prefs.prefs.volume, music: mix.mix.music, effects: mix.mix.effects,
        sensitivity: prefs.prefs.sensitivity, reducedMotion: prefs.prefs.reducedMotion,
        preset: graphics.issue ? DEFAULT_SETTINGS_V2.preset : graphics.preset,
      },
      completed: false,
    },
  };
}

const freshSave = (): SaveV2 => ({
  v: 2, campaign: "m3-16", revision: 0, stars: [], legacyAccess: [],
  migration: { confirmedV1Ids: [], watchV1: true }, settings: initialSettingsV2(), completed: false,
});
const copyChanges = ({ earned, settings }: SaveChanges): SaveChanges => ({
  ...(earned ? { earned: [...earned] } : {}),
  ...(settings ? { settings: { ...settings } } : {}),
});

/** Read V2 first. Without one, project V1 in memory. Never writes. */
export async function loadCampaignSave(storage: CampaignStorage, campaign: M3Definition): Promise<SaveResult> {
  const v2 = readV2(storage.read, campaign);
  if (v2.state === "valid") return { status: "loaded", durable: v2.save, pending: {}, verified: true, warnings: [] };
  if (v2.state === "invalid") return { status: v2.status, durable: null, pending: {}, verified: false, warnings: [SAVE_WARNINGS[v2.status]] };
  if (v2.state === "unavailable") return { status: "unavailable", durable: null, pending: {}, verified: false, warnings: [SAVE_WARNINGS.unavailable] };
  const projection = projectV1(storage.read);
  if (projection.kind === "fresh") return { status: "empty", durable: null, pending: {}, verified: false, warnings: [] };
  if (projection.kind === "blocked") return { status: projection.status, durable: null, pending: {}, verified: false, warnings: [projection.warning] };
  return { status: "loaded", durable: projection.save, pending: {}, verified: false, warnings: projection.warnings };
}

type History = { initial: SaveV2 | null; latest: SaveV2 | null; legacy: Set<string> };

/** Refuse a rollback before writing over it, not just when the callback arrives. */
export function preservesProgress(next: SaveV2, before: SaveV2) {
  return before.stars.every(id => next.stars.includes(id)) &&
    before.migration.confirmedV1Ids.every(id => next.migration.confirmedV1Ids.includes(id)) &&
    before.legacyAccess.every(gate => next.legacyAccess.includes(gate));
}

/** Equality of the revision also requires equality of the entire record.
 * A later revision may change preferences, but cannot revoke progress. */
function covers(next: SaveV2, previous: SaveV2) {
  return next.revision === previous.revision ? JSON.stringify(next) === JSON.stringify(previous)
    : next.revision > previous.revision && preservesProgress(next, previous);
}

function commitLocked(port: StoragePort, campaign: M3Definition, changes: SaveChanges, history?: History): SaveResult {
  const read: StorageAccess = () => port;
  const pending = copyChanges(changes);
  const v2 = readV2(read, campaign);
  if (v2.state === "invalid") return { status: v2.status, durable: null, pending, verified: false, warnings: [SAVE_WARNINGS[v2.status]] };
  if (v2.state === "unavailable") return { status: "unavailable", durable: null, pending, verified: false, warnings: [SAVE_WARNINGS.unavailable] };
  const latest = history?.latest;
  if (latest && (v2.state !== "valid" || !covers(v2.save, latest))) {
    return { status: "unavailable", durable: latest, pending, verified: false, warnings: [SAVE_WARNINGS.conflict] };
  }
  if (history && v2.state === "valid") history.latest = v2.save;
  let base: SaveV2;
  let projected = false;
  const notes: string[] = [];
  if (v2.state === "valid") base = v2.save;
  else {
    // Recheck absence inside the lock; retry once so an unreadable record is never masked.
    let projection = projectV1(read);
    if (projection.kind === "blocked" && projection.status === "unavailable") projection = projectV1(read);
    if (projection.kind === "blocked") return { status: projection.status, durable: null, pending, verified: false, warnings: [projection.warning] };
    base = projection.kind === "fresh" ? freshSave() : projection.save;
    if (projection.kind === "projected") {
      projected = true;
      notes.push(...projection.warnings);
    }
  }
  const stored = v2.state === "valid";
  // The last validated snapshot: the stored record, or V1's in-memory projection; nothing on a fresh origin.
  const lastDurable = stored || projected ? base : null;
  const status: LoadStatus = lastDurable ? "loaded" : "empty";
  const reject = (warning: string): SaveResult =>
    ({ status, durable: lastDurable, pending, verified: false, warnings: [...notes, warning] });

  const known = new Set(campaign.objectives.map(({ id }) => id));
  const earned = changes.earned ?? [];
  const unknown = earned.find((id) => !known.has(id));
  if (unknown !== undefined) return reject(`Progress could not be saved: unknown crest ${unknown}.`);
  for (const [field, value] of Object.entries(changes.settings ?? {})) {
    const problem = settingProblem(field, value);
    if (problem) return reject(`Settings could not be saved: ${problem}.`);
  }

  const stars = [...base.stars];
  const confirmed = [...base.migration.confirmedV1Ids];
  const add = (list: CrestId[], id: CrestId) => { if (!list.includes(id)) list.push(id); };
  // A legacy tab may replace V1 before the first V2 commit or while a
  // reconciliation is denied. Union observed reads, never event payloads.
  for (const id of history?.legacy ?? []) { add(confirmed, id); add(stars, id); }
  for (const id of earned) add(stars, id);
  // Earlier records may have stopped watching prematurely. Only a complete
  // set of confirmed legacy crests is proof that no entitlement remains.
  if (base.migration.watchV1 || confirmed.length < V1_IDS.size) {
    const older = new LegacyProgressReader(LEGACY_CREST_IDS, read).load();
    if (older.status === "loaded") for (const id of older.save.stars) { add(confirmed, id); add(stars, id); }
    else if (older.status !== "empty") {
      if (!stored) {
        const warning = older.status === "unavailable" ? SAVE_WARNINGS.v1Unreadable : SAVE_WARNINGS.v1Blocked;
        return { status: older.status, durable: lastDurable, pending, verified: false, warnings: [...notes, warning] };
      }
      notes.push(SAVE_WARNINGS.v1Unchecked);
    }
  }
  if (history) for (const id of confirmed) history.legacy.add(id);
  // Old writers can add nothing once every original crest is confirmed; a quiet interval proves nothing.
  const watchV1 = !LEGACY_CREST_IDS.every((id) => confirmed.includes(id));
  const candidate: SaveV2 = {
    v: 2, campaign: "m3-16", revision: base.revision + 1, stars, legacyAccess: grantsFor(confirmed),
    migration: { confirmedV1Ids: confirmed, watchV1 },
    settings: { ...base.settings, ...changes.settings }, completed: stars.includes(campaign.finale),
  };
  if (candidate.completed && !victoryHolds(stars, campaign)) return reject("The finale cannot be saved without its prerequisites. Progress is kept for this session.");
  const unchanged = JSON.stringify({ ...candidate, revision: base.revision }) === JSON.stringify(base);
  const newLegacy = history && !stored && confirmed.some(id => !history.initial?.migration.confirmedV1Ids.includes(id));
  if (unchanged && !newLegacy) return { status, durable: lastDurable, pending: {}, verified: stored, warnings: notes };
  const check = validateV2(candidate, campaign);
  if (!check.ok) return reject(`Progress could not be saved: ${check.reason}.`);
  const raw = JSON.stringify(candidate);
  try {
    port.setItem(V2_KEY, raw);
  } catch {
    return { status: "unavailable", durable: lastDurable, pending, verified: false, warnings: [...notes, SAVE_WARNINGS.unavailable] };
  }
  // setItem returned, but only exact readback can confirm its effect. Both
  // a mismatch and a thrown read need the session's independent reread.
  try {
    if (port.getItem(V2_KEY) === raw) return { status: "loaded", durable: candidate, pending: {}, verified: true, warnings: notes };
  } catch { /* Unknown until a validated reread. */ }
  return { status: "unavailable", durable: lastDurable, pending, verified: false, warnings: [...notes, SAVE_WARNINGS.uncertain] };
}

/**
 * Merge `changes` into the latest durable record under the origin-wide V2 lock and
 * write it once with exact readback. Without coordination nothing is written and
 * the changes stay pending; there is no unlocked fallback.
 */
async function transact(storage: CampaignStorage, campaign: M3Definition, changes: SaveChanges, history?: History): Promise<SaveResult> {
  try {
    return await storage.exclusive(V2_KEY, port => {
      const result = commitLocked(port, campaign, changes, history);
      if (history && result.verified) history.latest = result.durable;
      return result;
    });
  } catch {
    return { status: "unavailable", durable: null, pending: copyChanges(changes), verified: false, warnings: [SAVE_WARNINGS.coordination] };
  }
}

export function commitCampaignSave(storage: CampaignStorage, campaign: M3Definition, changes: SaveChanges) {
  return transact(storage, campaign, changes);
}

/** One writer per opened session. Keep evidence inside the lock even when
 * callbacks are delayed, without handing migration flags to gameplay. */
export function campaignWriter(initial: SaveResult) {
  const history: History = {
    initial: initial.durable, latest: initial.verified ? initial.durable : null,
    legacy: new Set(initial.durable?.migration.confirmedV1Ids),
  };
  return {
    commit: (storage: CampaignStorage, campaign: M3Definition, changes: SaveChanges) => transact(storage, campaign, changes, history),
    // A successful readback can wait in the queue while another tab
    // replaces the record. Corroborate it just before updating saved seals.
    confirm(storage: CampaignStorage, campaign: M3Definition, snapshot: SaveV2) {
      const now = readV2(storage.read, campaign);
      return now.state === "valid" && covers(now.save, snapshot) &&
        (!history.latest || covers(now.save, history.latest)) ? now.save : null;
    },
    observed(record: SaveV2) {
      if (!history.latest || record.revision > history.latest.revision) history.latest = record;
    },
  };
}

/** What another page did, as this page learns it. Events only request reconciliation. */
export type LegacySignal =
  | { kind: "storage"; key: string | null; newValue: string | null }
  | { kind: "focus" }
  | { kind: "pageshow" };
export type UpgradeHost = {
  /** Subscribe to storage, focus and page-restore signals; returns the unsubscribe. */
  listen(handler: (signal: LegacySignal) => void): () => void;
  /** Ask older pages to reload. Never relied on: old writers may not listen. */
  announce?(): void;
};
export type UpgradeState = {
  watching: boolean;
  complete: boolean;
  /** Event payloads whose crests a validated reread did not confirm, kept for recovery. */
  discrepancies: readonly { raw: string; missing: readonly CrestId[] }[];
};

function claimedIds(raw: string): CrestId[] {
  try {
    const value: unknown = JSON.parse(raw);
    return isRecord(value) && Array.isArray(value.stars) ? value.stars.filter((id): id is string => typeof id === "string" && V1_IDS.has(id)) : [];
  } catch {
    return [];
  }
}

/**
 * Keep reconciling V1 while an old M2 page may still confirm crests. Subscribes before
 * any V1 read. Every signal triggers a locked reconciliation that rereads V1; payloads
 * never grant. Signals during a pass queue one more pass. Watching ends only when the
 * durable record stops watching.
 */
export function createUpgradeWatch(
  storage: CampaignStorage, campaign: M3Definition, host: UpgradeHost, onResult: (result: SaveResult) => void,
  reconcile: () => Promise<SaveResult> = () => commitCampaignSave(storage, campaign, {}),
) {
  let unsubscribe: (() => void) | null = host.listen(signal);
  host.announce?.();
  let running: Promise<void> | null = null;
  let again = false;
  let disposed = false;
  let watching = true;
  let complete = false;
  let observed: { raw: string; ids: CrestId[] }[] = [];
  const discrepancies: { raw: string; missing: CrestId[] }[] = [];

  function signal(event: LegacySignal) {
    if (disposed || !watching) return;
    if (event.kind === "storage") {
      if (event.key !== null && event.key !== SAVE_KEY) return;
      if (event.newValue) observed.push({ raw: event.newValue, ids: claimedIds(event.newValue) });
    }
    void request();
  }

  function settle(result: SaveResult) {
    const reread = result.verified && !result.warnings.includes(SAVE_WARNINGS.v1Unchecked);
    if (reread) {
      const confirmed = new Set(result.durable?.migration.confirmedV1Ids ?? []);
      for (const { raw, ids } of observed) {
        const missing = [...new Set(ids)].filter((id) => !confirmed.has(id));
        if (missing.length && !discrepancies.some((d) => d.raw === raw)) discrepancies.push({ raw, missing });
      }
      observed = [];
    }
    complete = reread && observed.length === 0;
    if (result.verified && result.durable && !result.durable.migration.watchV1 &&
        result.durable.migration.confirmedV1Ids.length === V1_IDS.size) {
      watching = false;
      unsubscribe?.();
      unsubscribe = null;
    }
    onResult(result);
  }

  function request(): Promise<void> {
    if (running) {
      again = true;
      return running;
    }
    running = (async () => {
      do {
        again = false;
        const result = await reconcile();
        if (disposed) return;
        settle(result);
      } while (again && watching && !disposed);
    })().finally(() => { running = null; });
    return running;
  }

  return {
    /** Reconcile on launch or reopen. */
    start: () => request(),
    /** Resolves when no pass is running or queued. */
    async settled() {
      while (running) await running;
    },
    state: (): UpgradeState => ({ watching, complete, discrepancies: discrepancies.map((d) => ({ ...d, missing: [...d.missing] })) }),
    dispose() {
      disposed = true;
      unsubscribe?.();
      unsubscribe = null;
    },
  };
}

/** Storage coordinated by a lock manager. Without one, every exclusive request fails. */
export function lockedStorage(read: StorageAccess, locks: LockRequester | undefined): CampaignStorage {
  return {
    read,
    exclusive<T>(key: string, update: (port: StoragePort) => T): Promise<T> {
      if (!locks || typeof locks.request !== "function") return Promise.reject(new Error("navigator.locks is unavailable"));
      return locks.request(key, { mode: "exclusive" }, () => {
        const port = read();
        if (!port) throw new Error("storage is unavailable");
        return update(port);
      });
    },
  };
}

/** The page's storage behind an origin-wide Web Lock (absent in insecure contexts). */
export function browserCampaignStorage(): CampaignStorage {
  const locks = typeof navigator === "undefined" ? undefined : (navigator as { locks?: LockRequester }).locks;
  return lockedStorage(browserStorage, locks);
}

export const RAW_RECORD_KEYS = [SAVE_KEY, PREFS_KEY, MIX_KEY, GRAPHICS_KEY, V2_KEY] as const;

/** Operator rollback evidence: the five exact records, unparsed, for an off-origin copy. Never written back here. */
export function rawRecords(read: StorageAccess, build: string) {
  const port = read();
  if (!port) throw new Error("storage is unavailable");
  const records: Record<string, string | null> = {};
  for (const key of RAW_RECORD_KEYS) records[key] = port.getItem(key);
  return { format: "starstep-raw-1" as const, build, records };
}
