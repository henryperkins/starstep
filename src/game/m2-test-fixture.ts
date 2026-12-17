import { m2Context } from "@/game/content/m2-context";
import { Input } from "@/game/input";
import type { CourseId, Spawn } from "@/game/levels";
import type { CampaignPersistence } from "@/game/m3-persistence";
import type { CampaignContext } from "@/game/progression";
import type { StorageAccess } from "@/game/save";
import { DEFAULT_SETTINGS_V2, type SaveChanges, type SaveV2 } from "@/game/save-v2";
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

export function courseFixture(course: CourseId, pos?: Omit<Spawn, "yaw">, context: CampaignContext = m2Context) {
  const storage = new Map<string, string>();
  let denial = false;
  const access = () => ({
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (denial) throw new Error("storage denied");
      storage.set(key, value);
    },
  });
  // M3 contexts persist only through Save V2.
  const sim = context.campaign.id === "m2" ? new Sim(access, "smart", context) : new Sim(memoryCampaign(), "smart", context);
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
    }
  }
  return { sim, input, tick, storage, access, denyWrites: (value: boolean) => { denial = value; } };
}
