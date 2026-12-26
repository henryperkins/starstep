import assert from "node:assert/strict";
import { test } from "node:test";
import { LEGACY_CREST_IDS } from "@/game/legacy-crests";
import { m3Campaign } from "@/game/content/campaign";
import { GRAPHICS_KEY } from "@/game/graphics";
import { PREFS_KEY } from "@/game/prefs";
import { SAVE_KEY, type StorageAccess } from "@/game/save";
import {
  campaignWriter, collectionComplete, commitCampaignSave, createUpgradeWatch, DEFAULT_SETTINGS_V2, loadCampaignSave, lockedStorage, rawRecords,
  V2_KEY, validateV2, type CampaignStorage, type LegacySignal, type LockRequester, type M3Definition, type SaveResult, type SaveV2,
} from "@/game/save-v2";
import { MIX_KEY } from "@/game/sound-mix";

const M3 = m3Campaign as M3Definition;
const ALL = M3.objectives.map(({ id }) => id);
const PRE_FINALE = ALL.filter((id) => id !== "crown-finale");
const ROUTES = ["meadow-summit", "clouds-far", "ember-vault"];

/** One disposable origin with a deterministic lock coordinator. Nothing here is imported by runtime code. */
function origin(records: Record<string, string> = {}) {
  const map = new Map(Object.entries(records));
  const writes: [string, string][] = [];
  let write: "ok" | "quota" | "mismatch" = "ok";
  let unreadable: string | null = null;
  const reads: string[] = [];
  const after = new Map<string, () => void>();
  const port = {
    getItem: (key: string) => {
      if (key === unreadable) throw new Error("read blocked");
      reads.push(key);
      const value = map.get(key) ?? null;
      const hook = after.get(key);
      if (hook) { after.delete(key); hook(); }
      return value;
    },
    setItem: (key: string, value: string) => {
      if (write === "quota") throw new DOMException("full", "QuotaExceededError");
      writes.push([key, value]);
      map.set(key, write === "mismatch" ? value.replace("}", " }") : value);
    },
    removeItem: (key: string) => { map.delete(key); },
  };
  let tail: Promise<unknown> = Promise.resolve();
  let lock: "ok" | "deny" | "absent" = "ok";
  let pauseNext = false;
  const held: (() => void)[] = [];
  const storage: CampaignStorage = {
    read: () => port,
    exclusive<T>(_key: string, update: (p: typeof port) => T): Promise<T> {
      if (lock === "absent") return Promise.reject(new Error("navigator.locks is unavailable"));
      const paused = pauseNext ? new Promise<void>((resolve) => held.push(resolve)) : null;
      pauseNext = false;
      const run = tail.then(async () => {
        if (lock === "deny") throw new Error("lock request denied");
        if (paused) await paused;
        return update(port);
      });
      tail = run.then(() => undefined, () => undefined);
      return run;
    },
  };
  return {
    map, writes, storage, reads,
    /** Run `hook` once, right after the next read of `key` returns (another tab acting mid-operation). */
    afterRead: (key: string, hook: () => void) => { after.set(key, hook); },
    access: (() => port) as StorageAccess,
    setWrite: (mode: typeof write) => { write = mode; },
    setUnreadable: (key: string | null) => { unreadable = key; },
    setLock: (mode: typeof lock) => { lock = mode; },
    pauseNextLock: () => { pauseNext = true; },
    release: () => held.shift()?.(),
    v2: () => map.get(V2_KEY) ?? null,
    stored: () => JSON.parse(map.get(V2_KEY)!) as SaveV2,
  };
}
const v1 = (stars: string[], muted = false) => JSON.stringify({ v: 1, stars, muted });
const record = (patch: Partial<SaveV2> = {}): SaveV2 => ({
  v: 2, campaign: "m3-16", revision: 1, stars: [], legacyAccess: [],
  migration: { confirmedV1Ids: [], watchV1: true }, settings: { ...DEFAULT_SETTINGS_V2 }, completed: false, ...patch,
});
const valid = (value: unknown) => validateV2(value, M3).ok;

test("a verified commit protects against rollback inside the lock before its callback lands", async () => {
  const initial = JSON.stringify(record({ stars: ["meadow-summit"] }));
  const o = origin({ [V2_KEY]: initial });
  const writer = campaignWriter(await loadCampaignSave(o.storage, M3));
  const saved = await writer.commit(o.storage, M3, { earned: ["clouds-far"] });
  assert.equal(saved.verified, true);
  const bytes = o.v2()!;
  // External replacement before the game drains the successful result.
  o.map.set(V2_KEY, initial);
  const edit = { settings: { muted: true } };
  const blocked = await writer.commit(o.storage, M3, edit);
  assert.equal(blocked.verified, false);
  assert.deepEqual(blocked.pending, edit);
  assert.equal(o.v2(), initial);
  o.map.set(V2_KEY, bytes);
  const retried = await writer.commit(o.storage, M3, edit);
  assert.equal(retried.verified, true);
  assert.deepEqual(o.stored().stars, ["meadow-summit", "clouds-far"]);
  assert.ok(o.stored().settings.muted);
});

test("V2 validation requires the exact record shape, version, campaign and a positive revision", () => {
  assert.equal(valid(record()), true);
  for (const bad of [
    null, [], "x", { ...record(), extra: 1 }, { ...record(), v: 1 }, { ...record(), campaign: "unknown" }, { ...record(), revision: 0 },
    { ...record(), revision: 1.5 }, { ...record(), revision: Number.MAX_SAFE_INTEGER + 1 }, { ...record(), stars: ["keep-roof", "keep-roof"] },
    { ...record(), stars: ["unknown"] }, { ...record(), completed: "no" }, { ...record(), migration: { confirmedV1Ids: [], watchV1: 1 } },
  ]) assert.equal(valid(bad), false, JSON.stringify(bad));
  const future = validateV2({ ...record(), v: 3 }, M3);
  assert.equal(future.ok ? "valid" : future.status, "unsupported");
});

test("V2 settings must be finite, in range and use a supported preset", () => {
  for (const settings of [
    { ...DEFAULT_SETTINGS_V2, volume: 1.5 }, { ...DEFAULT_SETTINGS_V2, music: -0.1 }, { ...DEFAULT_SETTINGS_V2, effects: Number.NaN },
    { ...DEFAULT_SETTINGS_V2, sensitivity: 0.3 }, { ...DEFAULT_SETTINGS_V2, sensitivity: 2.1 }, { ...DEFAULT_SETTINGS_V2, preset: "ultra" },
    { ...DEFAULT_SETTINGS_V2, muted: "yes" }, { ...DEFAULT_SETTINGS_V2, reducedMotion: 0 }, { ...DEFAULT_SETTINGS_V2, extra: true },
  ]) assert.equal(valid(record({ settings: settings as SaveV2["settings"] })), false, JSON.stringify(settings));
  assert.equal(valid(record({ settings: { ...DEFAULT_SETTINGS_V2, volume: 0, muted: false } })), true);
});

test("victory proof: the finale needs 12 distinct pre-finale crests including all three routes", () => {
  const win = (stars: string[]) => record({ stars, completed: stars.includes("crown-finale") });
  assert.equal(valid(win(["crown-finale"])), false, "finale alone");
  assert.equal(valid(win([...PRE_FINALE.slice(0, 11), "crown-finale"])), false, "11 plus finale");
  for (const route of ROUTES) {
    const twelve = PRE_FINALE.filter((id) => id !== route);
    assert.equal(twelve.length, 14);
    const withoutRoute = [...twelve.slice(0, 12), "crown-finale"];
    assert.equal(valid(win(withoutRoute)), false, `12 missing ${route}`);
  }
  assert.equal(valid(win([...PRE_FINALE.slice(0, 11), "keep-roof", "crown-finale"])), false, "duplicate padding");
  const thirteen = [...PRE_FINALE.filter((id) => !id.endsWith("reds")), "crown-finale"];
  assert.equal(thirteen.length, 13);
  assert.equal(valid(record({ stars: thirteen, completed: false })), false, "finale without completion");
  assert.equal(valid(record({ stars: PRE_FINALE.slice(0, 12), completed: true })), false, "completion without finale");
  for (let extra = 0; extra <= 3; extra++) {
    const others = PRE_FINALE.filter((id) => !thirteen.includes(id)).slice(0, extra);
    assert.equal(valid(win([...thirteen, ...others])), true, `win at ${13 + extra}`);
  }
});

test("legacy proof: grants derive only from confirmed V1 IDs that are legacy crests also held", () => {
  const legacy = (confirmedV1Ids: string[], legacyAccess: SaveV2["legacyAccess"], stars = confirmedV1Ids) =>
    valid(record({ stars, legacyAccess, migration: { confirmedV1Ids, watchV1: true } }));
  assert.equal(legacy([], []), true);
  assert.equal(legacy(["keep-roof"], ["clouds"]), true);
  assert.equal(legacy(["keep-roof", "meadow-summit"], ["clouds"]), true);
  assert.equal(legacy(["keep-roof", "meadow-summit", "clouds-far"], ["clouds", "ember"]), true);
  assert.equal(legacy([], ["clouds"]), false, "empty progress with a grant");
  assert.equal(legacy(["keep-roof"], ["ember"]), false, "Ember without Ring");
  assert.equal(legacy(["keep-roof"], []), false, "missing grant");
  assert.equal(legacy(["keep-roof", "meadow-summit", "clouds-far"], ["clouds"]), false, "missing Ember grant");
  assert.equal(legacy(["clouds-secret"], ["clouds"]), false, "M3-only evidence");
  assert.equal(legacy(["keep-roof"], ["clouds"], []), false, "confirmed ID not held");
  assert.equal(legacy(["keep-roof", "keep-roof"], ["clouds"]), false, "duplicate confirmation");
});

test("an absent V2 projects V1 in memory at revision 0 and never writes on load", async () => {
  const o = origin({
    [SAVE_KEY]: v1(["keep-roof", "meadow-summit", "clouds-far", "keep-roof"], true),
    [PREFS_KEY]: JSON.stringify({ v: 1, volume: 0.4, reducedMotion: true, sensitivity: 1.6 }),
    [MIX_KEY]: JSON.stringify({ v: 1, music: 0.2, effects: 0.9 }),
    [GRAPHICS_KEY]: JSON.stringify({ v: 1, preset: "high" }),
  });
  const before = new Map(o.map);
  const loaded = await loadCampaignSave(o.storage, M3);
  assert.equal(loaded.status, "loaded");
  assert.equal(loaded.verified, false);
  assert.deepEqual(loaded.durable, record({
    revision: 0, stars: ["keep-roof", "meadow-summit", "clouds-far"], legacyAccess: ["clouds", "ember"],
    migration: { confirmedV1Ids: ["keep-roof", "meadow-summit", "clouds-far"], watchV1: true },
    settings: { muted: true, volume: 0.4, music: 0.2, effects: 0.9, sensitivity: 1.6, reducedMotion: true, preset: "high" },
  }));
  assert.deepEqual(o.writes, []);
  assert.deepEqual(o.map, before);
});

test("migration covers empty, partial, eight and eleven V1 crests and filters foreign IDs", async () => {
  const cases: [string[], string[], SaveV2["legacyAccess"]][] = [
    [[], [], []],
    [["keep-roof"], ["keep-roof"], ["clouds"]],
    [LEGACY_CREST_IDS.slice(0, 8), LEGACY_CREST_IDS.slice(0, 8), ["clouds", "ember"]],
    [[...LEGACY_CREST_IDS], [...LEGACY_CREST_IDS], ["clouds", "ember"]],
    [["crown-finale", "clouds-secret", "unknown"], [], []],
    [["meadow-reds", "meadow-reds", "crown-finale", "nope"], ["meadow-reds"], ["clouds"]],
    [["keep-roof", "clouds-reds", "ember-reds"], ["keep-roof", "clouds-reds", "ember-reds"], ["clouds", "ember"]],
  ];
  for (const [stars, kept, grants] of cases) {
    const o = origin({ [SAVE_KEY]: v1(stars) });
    const { durable } = await loadCampaignSave(o.storage, M3);
    assert.deepEqual(durable?.stars, kept, JSON.stringify(stars));
    assert.deepEqual(durable?.legacyAccess, grants, JSON.stringify(stars));
    assert.equal(durable?.completed, false);
  }
});

test("a fresh origin starts empty, and each V1 settings record imports or defaults on its own", async () => {
  const fresh = await loadCampaignSave(origin().storage, M3);
  assert.deepEqual(fresh, { status: "empty", durable: null, pending: {}, verified: false, warnings: [] });
  const o = origin({
    [PREFS_KEY]: JSON.stringify({ v: 1, volume: 0, reducedMotion: false, sensitivity: 0.4 }),
    [MIX_KEY]: "{not json",
    [GRAPHICS_KEY]: JSON.stringify({ v: 4, preset: "high" }),
  });
  const before = new Map(o.map);
  const { durable, warnings } = await loadCampaignSave(o.storage, M3);
  assert.deepEqual(durable?.settings, { ...DEFAULT_SETTINGS_V2, volume: 0, sensitivity: 0.4 });
  assert.equal(durable?.settings.muted, false, "zero volume is not mute");
  assert.deepEqual(durable?.stars, []);
  assert.equal(warnings.length, 2);
  assert.ok(warnings.some((w) => /music and effects/i.test(w)));
  assert.ok(warnings.some((w) => /graphics/i.test(w)));
  assert.deepEqual(o.map, before, "V1 raw values unchanged");
});

test("an unreadable V1 setting blocks first commit until all originals can be imported intact", async () => {
  for (const key of [PREFS_KEY, MIX_KEY, GRAPHICS_KEY]) for (const progress of [true, false]) {
    const records = {
      ...(progress ? { [SAVE_KEY]: v1(["keep-courtyard"]) } : {}),
      [PREFS_KEY]: JSON.stringify({ v: 1, volume: .32, sensitivity: 1.3, reducedMotion: true }),
      [MIX_KEY]: JSON.stringify({ v: 1, music: .31, effects: .65 }),
      [GRAPHICS_KEY]: JSON.stringify({ v: 1, preset: "high" }),
    };
    const o = origin(records);
    const changes = { earned: ["clouds-far"] };
    o.setUnreadable(key);
    const blocked = await commitCampaignSave(o.storage, M3, changes);
    assert.equal(blocked.status, "unavailable", key);
    assert.equal(blocked.verified, false);
    assert.deepEqual(blocked.pending, changes);
    assert.deepEqual(o.map, new Map(Object.entries(records)));
    o.setUnreadable(null);
    const saved = await commitCampaignSave(o.storage, M3, changes);
    assert.ok(saved.verified);
    assert.deepEqual(o.stored().legacyAccess, progress ? ["clouds"] : []);
    assert.deepEqual(o.stored().settings, {
      muted: false, volume: .32, sensitivity: 1.3, reducedMotion: true, music: .31, effects: .65, preset: "high",
    });
    for (const [name, raw] of Object.entries(records)) assert.equal(o.map.get(name), raw);
  }
});

test("damaged or future V1 progress blocks migration and replacement; V1 bytes stay intact", async () => {
  for (const [raw, status] of [["{bad", "corrupt"], [JSON.stringify({ v: 2, stars: [], muted: false }), "unsupported"]] as const) {
    const o = origin({ [SAVE_KEY]: raw });
    const loaded = await loadCampaignSave(o.storage, M3);
    assert.equal(loaded.status, status);
    assert.equal(loaded.durable, null);
    assert.ok(loaded.warnings.length);
    const committed = await commitCampaignSave(o.storage, M3, { earned: ["keep-roof"] });
    assert.equal(committed.verified, false);
    assert.deepEqual(committed.pending, { earned: ["keep-roof"] });
    assert.equal(o.v2(), null);
    assert.equal(o.map.get(SAVE_KEY), raw);
  }
});

test("a valid V2 stays authoritative; malformed or unsupported V2 is left untouched and blocks writes", async () => {
  const stored = JSON.stringify(record({ revision: 4, stars: ["keep-courtyard"] }));
  const o = origin({ [V2_KEY]: stored, [SAVE_KEY]: v1(["keep-roof", "meadow-summit", "clouds-far"]) });
  const loaded = await loadCampaignSave(o.storage, M3);
  assert.equal(loaded.verified, true);
  assert.deepEqual(loaded.durable?.stars, ["keep-courtyard"]);
  for (const [raw, status] of [["{bad", "corrupt"], [JSON.stringify({ ...record(), v: 9 }), "unsupported"], [JSON.stringify({ ...record(), revision: -1 }), "corrupt"]] as const) {
    const bad = origin({ [V2_KEY]: raw, [SAVE_KEY]: v1(["keep-roof"]) });
    const result = await loadCampaignSave(bad.storage, M3);
    assert.equal(result.status, status);
    assert.equal(result.durable, null);
    const write = await commitCampaignSave(bad.storage, M3, { earned: ["keep-lookout"] });
    assert.equal(write.verified, false);
    assert.equal(bad.v2(), raw);
    assert.deepEqual(bad.writes, []);
  }
});

test("the first change writes revision 1 under the lock, and every later change increments once", async () => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof"]) });
  const first = await commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] });
  assert.equal(first.verified, true);
  assert.deepEqual(first.pending, {});
  assert.equal(o.stored().revision, 1);
  assert.deepEqual(o.stored().stars, ["keep-roof", "keep-courtyard"]);
  assert.deepEqual(o.stored().legacyAccess, ["clouds"]);
  const same = await commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] });
  assert.equal(same.verified, true);
  assert.equal(o.writes.length, 1, "an unchanged snapshot is not rewritten");
  await commitCampaignSave(o.storage, M3, { settings: { music: 0.1 } });
  assert.equal(o.stored().revision, 2);
  assert.equal(o.stored().settings.music, 0.1);
  assert.equal(o.map.get(SAVE_KEY), v1(["keep-roof"]), "M3 never writes V1");
  assert.ok(o.writes.every(([key]) => key === V2_KEY));
});

test("callers cannot submit totals, grants, unknown IDs or invalid settings", async () => {
  const o = origin();
  const unknown = await commitCampaignSave(o.storage, M3, { earned: ["unknown-crest"] });
  assert.equal(unknown.verified, false);
  const settings = await commitCampaignSave(o.storage, M3, { settings: { volume: 4 } });
  assert.equal(settings.verified, false);
  const extra = await commitCampaignSave(o.storage, M3, { settings: { legacyAccess: ["ember"] } as never });
  assert.equal(extra.verified, false);
  assert.equal(o.v2(), null);
});

test("atomic victory: the finale and its outstanding prerequisites land in one verified write", async () => {
  const eleven = PRE_FINALE.filter((id) => id !== "ember-vault").slice(0, 11);
  const o = origin({ [V2_KEY]: JSON.stringify(record({ revision: 3, stars: eleven })) });
  const incomplete = await commitCampaignSave(o.storage, M3, { earned: ["crown-finale"] });
  assert.equal(incomplete.verified, false, "the finale never persists without its prerequisites");
  assert.equal(o.writes.length, 0);
  o.setWrite("quota");
  const denied = await commitCampaignSave(o.storage, M3, { earned: ["ember-vault", "crown-finale"] });
  assert.equal(denied.verified, false);
  assert.deepEqual(denied.pending, { earned: ["ember-vault", "crown-finale"] });
  assert.deepEqual(o.stored().stars, eleven, "old 11 on disk");
  assert.equal(o.stored().completed, false);
  o.setWrite("ok");
  const retry = await commitCampaignSave(o.storage, M3, { earned: ["ember-vault", "crown-finale"] });
  assert.equal(retry.verified, true);
  assert.equal(o.writes.length, 1, "a single setItem");
  assert.equal(o.stored().stars.length, 13);
  assert.equal(o.stored().completed, true);
  assert.equal(o.stored().revision, 4);
  const reopened = await loadCampaignSave(o.storage, M3);
  assert.equal(reopened.durable?.completed, true);
  assert.equal(collectionComplete(reopened.durable!, M3), false, "13 of 16 is a win, not 100%");
});

test("a failed readback after a write confirms nothing until a validated reread", async () => {
  const eleven = PRE_FINALE.filter((id) => id !== "ember-vault").slice(0, 11);
  const o = origin({ [V2_KEY]: JSON.stringify(record({ revision: 3, stars: eleven })) });
  o.setWrite("mismatch");
  const uncertain = await commitCampaignSave(o.storage, M3, { earned: ["ember-vault", "crown-finale"] });
  assert.equal(uncertain.verified, false);
  assert.deepEqual(uncertain.pending, { earned: ["ember-vault", "crown-finale"] });
  o.setWrite("ok");
  const reread = await loadCampaignSave(o.storage, M3);
  assert.equal(reread.verified, true, "the persisted bytes reparse as a valid record");
  assert.equal(reread.durable?.completed, true);
  for (const [, raw] of o.writes) {
    const snapshot = JSON.parse(raw) as SaveV2;
    assert.ok(!snapshot.stars.includes("crown-finale") || snapshot.stars.includes("ember-vault"));
  }
});

test("two tabs from one snapshot both keep their awards and the channel edit", async () => {
  const o = origin({ [V2_KEY]: JSON.stringify(record({ revision: 1, stars: ["keep-roof"] })) });
  o.pauseNextLock();
  const a = commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] });
  const b = commitCampaignSave(o.storage, M3, { earned: ["keep-lookout"], settings: { effects: 0.25 } });
  o.release();
  const [ra, rb] = await Promise.all([a, b]);
  assert.ok(ra.verified && rb.verified);
  assert.deepEqual(o.stored().stars, ["keep-roof", "keep-courtyard", "keep-lookout"]);
  assert.equal(o.stored().settings.effects, 0.25);
  assert.equal(o.stored().revision, 3);
  const reload = await loadCampaignSave(o.storage, M3);
  assert.deepEqual(reload.durable?.stars, ["keep-roof", "keep-courtyard", "keep-lookout"]);
});

test("concurrent first migrations serialize into one history", async () => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof", "meadow-summit"]) });
  const [a, b] = await Promise.all([
    commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] }),
    commitCampaignSave(o.storage, M3, { earned: ["keep-lookout"] }),
  ]);
  assert.ok(a.verified && b.verified);
  assert.deepEqual(o.stored().stars, ["keep-roof", "meadow-summit", "keep-courtyard", "keep-lookout"]);
  assert.deepEqual(o.stored().migration.confirmedV1Ids, ["keep-roof", "meadow-summit"]);
  assert.equal(o.stored().revision, 2);
});

test("denied or missing coordination never writes and keeps the change pending", async () => {
  for (const mode of ["deny", "absent"] as const) {
    const o = origin({ [V2_KEY]: JSON.stringify(record({ stars: ["keep-roof"] })) });
    o.setLock(mode);
    const result = await commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] });
    assert.equal(result.verified, false);
    assert.equal(result.status, "unavailable");
    assert.deepEqual(result.pending, { earned: ["keep-courtyard"] });
    assert.ok(result.warnings.length);
    assert.deepEqual(o.writes, []);
    o.setLock("ok");
    assert.equal((await commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] })).verified, true, "retry after coordination returns");
  }
});

test("the lock adapter refuses to write without navigator.locks", async () => {
  const map = new Map<string, string>();
  const access: StorageAccess = () => ({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); } });
  const result = await commitCampaignSave(lockedStorage(access, undefined), M3, { earned: ["keep-roof"] });
  assert.equal(result.verified, false);
  assert.equal(result.status, "unavailable");
  assert.equal(map.size, 0);
  const calls: string[] = [];
  const locks: LockRequester = {
    request: <T>(name: string, options: { mode: "exclusive" }, callback: () => T | Promise<T>) => {
      calls.push(`${name}:${options.mode}`);
      return Promise.resolve(callback());
    },
  };
  assert.equal((await commitCampaignSave(lockedStorage(access, locks), M3, { earned: ["keep-roof"] })).verified, true);
  assert.deepEqual(calls, [`${V2_KEY}:exclusive`]);
});

test("unreadable V1 during migration is retried and never masked by a write", async () => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof"]) });
  o.setUnreadable(SAVE_KEY);
  const result = await commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] });
  assert.equal(result.verified, false);
  assert.equal(result.status, "unavailable");
  assert.deepEqual(o.writes, []);
  o.setUnreadable(null);
  assert.equal((await commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] })).verified, true);
  assert.deepEqual(o.stored().stars, ["keep-roof", "keep-courtyard"]);
});

test("after V2 exists, V1 settings edits never reimport and V2 stays byte-identical", async () => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof"]), [PREFS_KEY]: JSON.stringify({ v: 1, volume: 0.5, reducedMotion: false, sensitivity: 1 }) });
  await commitCampaignSave(o.storage, M3, { earned: ["keep-courtyard"] });
  const bytes = o.v2();
  o.map.set(PREFS_KEY, JSON.stringify({ v: 1, volume: 0.9, reducedMotion: true, sensitivity: 2 }));
  o.map.set(MIX_KEY, JSON.stringify({ v: 1, music: 0, effects: 0 }));
  await commitCampaignSave(o.storage, M3, {});
  assert.equal(o.v2(), bytes);
  assert.equal((await loadCampaignSave(o.storage, M3)).durable?.settings.volume, 0.5);
});

test("a later confirmed V1 award reconciles into history and grants exactly once", async () => {
  const o = origin({ [SAVE_KEY]: v1(["keep-roof", "meadow-summit"]) });
  await commitCampaignSave(o.storage, M3, { earned: ["clouds-secret"] });
  assert.deepEqual(o.stored().legacyAccess, ["clouds"]);
  o.map.set(SAVE_KEY, v1(["keep-roof", "meadow-summit", "clouds-far"]));
  await commitCampaignSave(o.storage, M3, {});
  assert.deepEqual(o.stored().migration.confirmedV1Ids, ["keep-roof", "meadow-summit", "clouds-far"]);
  assert.deepEqual(o.stored().legacyAccess, ["clouds", "ember"]);
  assert.ok(o.stored().stars.includes("clouds-far"));
  const revision = o.stored().revision;
  await commitCampaignSave(o.storage, M3, {});
  assert.equal(o.stored().revision, revision, "a duplicate signal is a no-op");
  o.map.set(SAVE_KEY, v1(["keep-roof"]));
  await commitCampaignSave(o.storage, M3, {});
  assert.deepEqual(o.stored().migration.confirmedV1Ids, ["keep-roof", "meadow-summit", "clouds-far"], "a shorter V1 never deletes");
});

test("three newly earned M3 crests never create an inherited exception", async () => {
  const o = origin();
  await commitCampaignSave(o.storage, M3, { earned: ["keep-roof", "keep-courtyard", "keep-lookout"] });
  assert.deepEqual(o.stored().legacyAccess, []);
  assert.deepEqual(o.stored().migration.confirmedV1Ids, []);
});

test("the raw operator snapshot holds the five exact records without parsing them", () => {
  const o = origin({ [SAVE_KEY]: " {raw} ", [GRAPHICS_KEY]: "x" });
  const snapshot = rawRecords(o.access, "build-123");
  assert.deepEqual(snapshot, {
    format: "starstep-raw-1", build: "build-123",
    records: { [SAVE_KEY]: " {raw} ", [PREFS_KEY]: null, [MIX_KEY]: null, [GRAPHICS_KEY]: "x", [V2_KEY]: null },
  });
  assert.deepEqual(o.writes, []);
});

test("collection completion needs all 16 IDs", () => {
  assert.equal(collectionComplete(record({ stars: ALL, completed: true }), M3), true);
  assert.equal(collectionComplete(record({ stars: ALL.slice(0, 15), completed: true }), M3), false);
});

/** Two pages on one origin: synthetic V1 data and an M3 upgrade watch, with manual event delivery. */
function tabs(records: Record<string, string> = {}) {
  const o = origin(records);
  const handlers = new Set<(signal: LegacySignal) => void>();
  let announced = 0;
  const results: SaveResult[] = [];
  const watch = () => createUpgradeWatch(o.storage, M3, {
    listen: (handler) => { handlers.add(handler); return () => { handlers.delete(handler); }; },
    announce: () => { announced++; },
  }, (result) => results.push(result));
  // Simulate the arrival of a V1 record without running a legacy client.
  const confirmLegacy = (stars: string[]): LegacySignal => {
    const prior = JSON.parse(o.map.get(SAVE_KEY) ?? v1([]));
    o.map.set(SAVE_KEY, v1([...new Set<string>([...prior.stars, ...stars])]));
    return { kind: "storage", key: SAVE_KEY, newValue: o.map.get(SAVE_KEY) ?? null };
  };
  const deliver = async (signal: LegacySignal, w: ReturnType<typeof watch>) => {
    for (const handler of [...handlers]) handler(signal);
    await w.settled();
  };
  return { o, watch, confirmLegacy, deliver, handlers, results, announced: () => announced };
}

test("the upgrade watch subscribes before any V1 read and asks older pages to reload once", async () => {
  const t = tabs({ [SAVE_KEY]: v1(["keep-roof"]) });
  const w = t.watch();
  assert.equal(t.handlers.size, 1);
  assert.equal(t.o.reads.length, 0, "no read before the subscription");
  assert.equal(t.announced(), 1);
  await w.start();
  assert.ok(t.o.reads.includes(SAVE_KEY));
  w.dispose();
  assert.equal(t.handlers.size, 0);
});

test("a V1 confirmation between migration's V1 read and its V2 write is caught inside the lock", async () => {
  const t = tabs({ [SAVE_KEY]: v1(["keep-roof", "meadow-summit"]) });
  t.o.afterRead(SAVE_KEY, () => { t.confirmLegacy(["clouds-far"]); });
  await commitCampaignSave(t.o.storage, M3, { earned: ["clouds-secret"], settings: { music: 0.3 } });
  assert.deepEqual(t.o.stored().migration.confirmedV1Ids, ["keep-roof", "meadow-summit", "clouds-far"]);
  assert.deepEqual(t.o.stored().legacyAccess, ["clouds", "ember"]);
});

test("a V1 confirmation just after V2 readback converges through its storage event", async () => {
  const t = tabs({ [SAVE_KEY]: v1(["keep-roof", "meadow-summit"]) });
  const w = t.watch();
  await w.start();
  let event: LegacySignal | null = null;
  // Fire on the readback that follows M3's write, not on the commit's first V2 read.
  const arm = () => t.o.afterRead(V2_KEY, () => { if (t.o.writes.length) event = t.confirmLegacy(["clouds-far"]); else arm(); });
  arm();
  await commitCampaignSave(t.o.storage, M3, { earned: ["clouds-secret"], settings: { music: 0.3 } });
  assert.deepEqual(t.o.stored().legacyAccess, ["clouds"], "the write landed before V1's confirmation");
  assert.ok(event);
  await t.deliver(event, w);
  const save = t.o.stored();
  assert.deepEqual(save.migration.confirmedV1Ids, ["keep-roof", "meadow-summit", "clouds-far"]);
  assert.deepEqual(save.legacyAccess, ["clouds", "ember"]);
  assert.ok(save.stars.includes("clouds-secret"), "the M3-only award survives");
  assert.equal(save.settings.music, 0.3, "V2 settings survive");
  assert.equal(w.state().complete, true);
  const reload = await loadCampaignSave(t.o.storage, M3);
  assert.deepEqual(reload.durable, save);
  w.dispose();
});

test("backgrounded pages reconcile on focus and on page restore", async () => {
  for (const kind of ["focus", "pageshow"] as const) {
    const t = tabs({ [SAVE_KEY]: v1(["keep-roof"]) });
    await commitCampaignSave(t.o.storage, M3, { earned: ["keep-courtyard"] });
    const w = t.watch();
    await w.start();
    t.confirmLegacy(["meadow-summit", "clouds-far"]);
    assert.deepEqual(t.o.stored().legacyAccess, ["clouds"], "no event reached the backgrounded page");
    await t.deliver({ kind }, w);
    assert.deepEqual(t.o.stored().legacyAccess, ["clouds", "ember"], kind);
    w.dispose();
  }
});

test("with M3 closed, the next launch reconciles V1's later confirmation", async () => {
  const t = tabs({ [SAVE_KEY]: v1(["keep-roof", "meadow-summit"]) });
  const first = t.watch();
  await first.start();
  await commitCampaignSave(t.o.storage, M3, { earned: ["ember-secret"] });
  first.dispose();
  t.confirmLegacy(["clouds-far"]);
  const relaunch = t.watch();
  await relaunch.start();
  const save = t.o.stored();
  assert.deepEqual(save.legacyAccess, ["clouds", "ember"]);
  assert.deepEqual(save.stars, ["keep-roof", "meadow-summit", "ember-secret", "clouds-far"]);
  relaunch.dispose();
});

test("duplicate, delayed and shorter V1 events never add writes or delete crests", async () => {
  const t = tabs({ [SAVE_KEY]: v1(["keep-roof"]) });
  const w = t.watch();
  await w.start();
  await commitCampaignSave(t.o.storage, M3, { earned: ["keep-courtyard"] });
  const event = t.confirmLegacy(["meadow-summit"]);
  await t.deliver(event, w);
  const revision = t.o.stored().revision;
  for (let i = 0; i < 3; i++) await t.deliver(event, w);
  assert.equal(t.o.stored().revision, revision, "duplicates are no-ops");
  t.o.map.set(SAVE_KEY, v1(["keep-roof"]));
  await t.deliver({ kind: "storage", key: SAVE_KEY, newValue: v1(["keep-roof"]) }, w);
  assert.deepEqual(t.o.stored().migration.confirmedV1Ids, ["keep-roof", "meadow-summit"], "a shorter V1 deletes nothing");
  await t.deliver({ kind: "storage", key: "starstep-prefs-v1", newValue: "{}" }, w);
  assert.equal(t.o.stored().revision, revision, "unrelated keys do not reconcile");
  w.dispose();
});

test("a failed reconciliation warns, keeps watching and converges on retry", async () => {
  const t = tabs({ [SAVE_KEY]: v1(["keep-roof"]) });
  await commitCampaignSave(t.o.storage, M3, { earned: ["keep-courtyard"] });
  const w = t.watch();
  await w.start();
  const event = t.confirmLegacy(["meadow-summit", "clouds-far"]);
  t.o.setLock("deny");
  await t.deliver(event, w);
  assert.equal(w.state().complete, false);
  assert.equal(w.state().watching, true);
  assert.ok(t.results.at(-1)!.warnings.length);
  assert.deepEqual(t.o.stored().legacyAccess, ["clouds"]);
  t.o.setLock("ok");
  await t.deliver({ kind: "focus" }, w);
  assert.deepEqual(t.o.stored().legacyAccess, ["clouds", "ember"]);
  assert.equal(w.state().complete, true);
  w.dispose();
});

test("an event for a transient crest that is absent on reread grants nothing and is kept for recovery", async () => {
  const t = tabs({ [SAVE_KEY]: v1(["keep-roof", "meadow-summit"]) });
  await commitCampaignSave(t.o.storage, M3, { earned: ["keep-courtyard"] });
  const w = t.watch();
  await w.start();
  const claimed = v1(["keep-roof", "meadow-summit", "clouds-far"]);
  await t.deliver({ kind: "storage", key: SAVE_KEY, newValue: claimed }, w);
  assert.ok(!t.o.stored().stars.includes("clouds-far"));
  assert.deepEqual(t.o.stored().legacyAccess, ["clouds"]);
  assert.deepEqual(w.state().discrepancies, [{ raw: claimed, missing: ["clouds-far"] }]);
  w.dispose();
});

test("watching stops only once all 11 original crests are confirmed, then V1 is never read", async () => {
  const ten = LEGACY_CREST_IDS.slice(0, 10);
  const t = tabs({ [SAVE_KEY]: v1(ten) });
  await commitCampaignSave(t.o.storage, M3, { earned: ["clouds-secret"] });
  assert.equal(t.o.stored().migration.watchV1, true);
  const w = t.watch();
  await w.start();
  await t.deliver(t.confirmLegacy([LEGACY_CREST_IDS[10]]), w);
  assert.equal(t.o.stored().migration.watchV1, false);
  assert.equal(w.state().watching, false);
  assert.equal(t.handlers.size, 0, "listeners released");
  t.o.reads.length = 0;
  await commitCampaignSave(t.o.storage, M3, { earned: ["ember-secret"] });
  assert.deepEqual(t.o.reads.filter((key) => key !== V2_KEY), [], "no V1 key is read after watching stops");
  w.dispose();
});

test("signals during a pass queue exactly one more pass", async () => {
  const t = tabs({ [SAVE_KEY]: v1(["keep-roof"]) });
  await commitCampaignSave(t.o.storage, M3, { earned: ["keep-courtyard"] });
  const w = t.watch();
  await w.start();
  const passes = t.results.length;
  t.o.pauseNextLock();
  for (const handler of [...t.handlers]) handler({ kind: "focus" });
  t.confirmLegacy(["meadow-summit"]);
  for (let i = 0; i < 3; i++) for (const handler of [...t.handlers]) handler({ kind: "storage", key: SAVE_KEY, newValue: t.o.map.get(SAVE_KEY)! });
  t.o.release();
  await w.settled();
  assert.equal(t.results.length - passes, 2, "the paused pass plus one follow-up");
  assert.deepEqual(t.o.stored().migration.confirmedV1Ids, ["keep-roof", "meadow-summit"]);
  w.dispose();
});

test("restart before and after an interrupted first write preserves all original bytes, grants and settings", async () => {
  const original = {
    [SAVE_KEY]: v1(["keep-courtyard", "meadow-summit", "clouds-reds"], true),
    [PREFS_KEY]: JSON.stringify({ v: 1, volume: 0.35, reducedMotion: true, sensitivity: 1.7 }),
    [MIX_KEY]: JSON.stringify({ v: 1, music: 0.1, effects: 0.8 }),
    [GRAPHICS_KEY]: JSON.stringify({ v: 1, preset: "performance" }),
  };
  const o = origin(original);
  const pending = { earned: ["clouds-secret"] };
  o.setWrite("quota");
  const failed = await commitCampaignSave(o.storage, M3, pending);
  assert.equal(failed.verified, false);
  assert.deepEqual(failed.pending, pending);
  assert.deepEqual(Object.fromEntries(o.map), original);
  const restarted = origin(Object.fromEntries(o.map));
  assert.equal((await loadCampaignSave(restarted.storage, M3)).durable?.revision, 0);
  restarted.setWrite("mismatch");
  const interrupted = await commitCampaignSave(restarted.storage, M3, pending);
  assert.equal(interrupted.verified, false);
  const recovered = origin(Object.fromEntries(restarted.map));
  const bytes = recovered.map.get(V2_KEY);
  assert.ok(bytes);
  for (let i = 0; i < 3; i++) {
    const { durable, verified } = await loadCampaignSave(recovered.storage, M3);
    assert.equal(verified, true);
    assert.equal(durable?.revision, 1);
    assert.deepEqual(durable?.stars, ["keep-courtyard", "meadow-summit", "clouds-reds", "clouds-secret"]);
    assert.deepEqual(durable?.legacyAccess, ["clouds", "ember"]);
    assert.deepEqual(durable?.settings, {
      muted: true, volume: 0.35, reducedMotion: true, sensitivity: 1.7, music: 0.1, effects: 0.8, preset: "performance",
    });
    assert.equal(durable?.completed, false);
    assert.deepEqual(Object.fromEntries(recovered.map), { ...original, [V2_KEY]: bytes });
  }
  assert.deepEqual(recovered.writes, []);
});

test("a legacy record damaged between reads blocks the first write and recovers without losing progress", async () => {
  for (const [raw, reason] of [["{", "corrupt"], ['{"v":8}', "unsupported"], [null, "unavailable"]] as const) {
    const original = v1(["keep-roof"], true);
    const o = origin({ [SAVE_KEY]: original });
    o.afterRead(SAVE_KEY, () => {
      if (raw === null) o.setUnreadable(SAVE_KEY);
      else o.map.set(SAVE_KEY, raw);
    });
    const delta = { earned: ["meadow-secret"] };
    const result = await commitCampaignSave(o.storage, M3, delta);
    assert.equal(result.status, reason);
    assert.equal(result.verified, false);
    assert.deepEqual(result.pending, delta);
    assert.deepEqual(o.writes, []);
    assert.equal(o.map.get(SAVE_KEY), raw ?? original);
    o.setUnreadable(null);
    o.map.set(SAVE_KEY, original);
    const retry = await commitCampaignSave(o.storage, M3, result.pending);
    assert.equal(retry.verified, true);
    assert.deepEqual(retry.durable?.stars, ["keep-roof", "meadow-secret"]);
    assert.deepEqual(retry.durable?.legacyAccess, ["clouds"]);
    assert.equal(o.map.get(SAVE_KEY), original);
  }
});

test("incomplete V1 proof resumes reconciliation even when an old record disabled the watch", async () => {
  const existing = record({ stars: ["clouds-secret"], migration: { confirmedV1Ids: [], watchV1: false } });
  const older = v1(["keep-roof", "keep-lookout", "meadow-summit"]);
  const o = origin({ [V2_KEY]: JSON.stringify(existing), [SAVE_KEY]: older });
  const result = await commitCampaignSave(o.storage, M3, {});
  assert.equal(result.durable?.migration.watchV1, true);
  assert.deepEqual(result.durable?.legacyAccess, ["clouds", "ember"]);
  assert.deepEqual(result.durable?.stars, ["clouds-secret", "keep-roof", "keep-lookout", "meadow-summit"]);
  assert.equal(o.map.get(SAVE_KEY), older);
  await commitCampaignSave(o.storage, M3, {});
  assert.equal(o.writes.length, 1);
});

test("malformed campaign and preset values cannot throw during boot or be replaced", async () => {
  const bad = { toString: null };
  for (const value of [{ ...record(), campaign: bad }, { ...record(), settings: { ...record().settings, preset: bad } }]) {
    const raw = JSON.stringify(value);
    const o = origin({ [V2_KEY]: raw });
    const loaded = await loadCampaignSave(o.storage, M3);
    assert.ok(["corrupt", "unsupported"].includes(loaded.status));
    assert.equal((await commitCampaignSave(o.storage, M3, { earned: ["keep-roof"] })).verified, false);
    assert.equal(o.map.get(V2_KEY), raw);
    assert.deepEqual(o.writes, []);
  }
});
