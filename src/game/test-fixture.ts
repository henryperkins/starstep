import { buildIntegratedContext } from "@/game/content/integrated";
import { Input } from "@/game/input";
import type { CourseId, Spawn } from "@/game/levels";
import type { CampaignPersistence } from "@/game/m3-persistence";
import type { CampaignContext } from "@/game/progression";
import type { StorageAccess } from "@/game/save";
import { m3Campaign } from "@/game/content/campaign";
import { commitCampaignSave, V2_KEY, type SaveResult, type M3Definition, DEFAULT_SETTINGS_V2, type SaveChanges, type SaveV2 } from "@/game/save-v2";
import { Sim } from "@/game/sim";

Object.assign(globalThis, { window: new EventTarget(), document: new EventTarget() });

/** A fresh in-memory origin: setup, play and reload of one run share it and nothing else. */
export function memoryStorage(): StorageAccess {
  const records = new Map<string, string>();
  const port = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => { records.set(key, value); },
    removeItem: (key: string) => { records.delete(key); },
  };
  return () => port;
}

/** A valid V2 record with default settings, for M3 test sessions. */
export function v2Record(stars: string[], patch: Partial<SaveV2> = {}): SaveV2 {
  return {
    v: 2, campaign: "m3-16", revision: 1, stars, legacyAccess: [], migration: { confirmedV1Ids: [], watchV1: true },
    settings: { ...DEFAULT_SETTINGS_V2 }, completed: false, ...patch,
  };
}

/** An M3 session port that only records what the simulation submits. */
export function memoryCampaign(initial: SaveV2 | null = null): CampaignPersistence & { saves: SaveChanges[] } {
  const saves: SaveChanges[] = [];
  return { kind: "save-v2", initial, blocked: null, saves, save: (changes) => { saves.push(changes); }, retry: () => {} };
}

/** A disposable test lock executes the real Save V2 transaction synchronously.
 * Deliver the result only on flush, after the simulation step has ended. */
export function testSession() {
  const storage = new Map<string, string>();
  let denied = false;
  let outcome: SaveResult | undefined;
  let pending: SaveChanges = {};
  const records = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem(key: string, raw: string) {
      if (key !== V2_KEY || denied) throw new Error("storage denied");
      storage.set(key, raw);
    },
  };
  function write(delta: SaveChanges) {
    const changes: SaveChanges = {
      earned: [...new Set([...(pending.earned ?? []), ...(delta.earned ?? [])])],
      settings: { ...pending.settings, ...delta.settings },
    };
    if (!changes.earned!.length) delete changes.earned;
    if (!Object.keys(changes.settings!).length) delete changes.settings;
    outcome = undefined;
    void commitCampaignSave({
      read: () => records,
      exclusive: async (_key, update) => {
        const result = update(records);
        outcome = result as SaveResult;
        pending = outcome.pending;
        return result;
      },
    }, m3Campaign as M3Definition, changes);
    if (!outcome) throw new Error("Test lock failed to deliver a transaction");
  }
  const access: CampaignPersistence = {
    kind: "save-v2", blocked: null,
    get initial() { return JSON.parse(storage.get(V2_KEY) ?? "null"); },
    save: write, retry: () => write({}),
  };
  function flush(sim: Sim) {
    if (outcome) sim.applySave(outcome);
    outcome = undefined;
  }
  return { access, storage, flush, denyWrites: (value: boolean) => { denied = value; } };
}

export function courseFixture(course: CourseId, pos?: Omit<Spawn, "yaw">, context: CampaignContext = buildIntegratedContext()) {
  const session = testSession();
  const sim = new Sim(session.access, "smart", context);
  const input = new Input();
  sim.start();
  if (course !== "keep") sim.load(course, false);
  if (pos) Object.assign(sim.player.pos, pos);
  function tick(keys: string[] = [], count = 1) {
    for (let i = 0; i < count; i++) {
      input.setOverride(keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
      session.flush(sim);
    }
  }
  return { sim, input, tick, ...session };
}
