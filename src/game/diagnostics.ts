import { m2Context } from "@/game/content/m2-context";
import { Input } from "@/game/input";
import type { CampaignContext } from "@/game/progression";
import type { StorageAccess } from "@/game/save";
import { SAVE_KEY, Sim } from "@/game/sim";

export type Snapshot = ReturnType<Sim["snapshot"]>;

type ReplayBase = {
  /** null clears the save before the run. */
  startSave: { v: 1; stars: string[]; muted: boolean } | null;
  /**
   * Recorded for the format. The simulation has no gameplay RNG, so this value
   * is not consumed. A later random source must read it; do not treat a match
   * across seeds as evidence that a seed was applied.
   */
  seed?: number;
  expected: Partial<Snapshot>;
};
/** One record per 60 Hz tick. Keys are the keyboard codes held that tick. */
type ReplayTick = { keys: string[]; menu?: "resume" | "restart" | "hub" };
export type CrestReplayCommand = "continue" | "return" | "confirm" | "stay" | "retry-save";
export type ReplayV1 = ReplayBase & { manifestVersion: 1; tickInputs: ReplayTick[] };
export type ReplayV2 = ReplayBase & { manifestVersion: 2; tickInputs: (ReplayTick & { command?: CrestReplayCommand })[] };
export type Replay = ReplayV1 | ReplayV2;

/** `storage` is the first run's origin when the caller supplied one, for reload checks. */
export type ReplayResult =
  | { ok: true; snapshot: Snapshot; storage?: StorageAccess }
  | { ok: false; snapshot: Snapshot; reason: string; storage?: StorageAccess };

export type ControlsProbe = {
  getYaw: () => number;
  getSpeed: () => number;
  getPos: () => { x: number; y: number; z: number; g: boolean; a: string; yv: number };
  snapshot: () => Snapshot;
  setKeys?: (codes: string[]) => void;
  setSteer?: (v: number) => void;
  pose?: (setup: {
    course: Snapshot["course"]; pos: { x: number; y: number; z: number };
    camYaw?: number; camPitch?: number; support?: number;
  }) => Snapshot;
  project?: (point: [number, number, number]) => { x: number; y: number; visible: boolean };
  holdFrame?: (held: boolean) => void;
  landingAnchor?: () => { point: [number, number, number]; surfaceY: number } | null;
};

export type FrameSummary = { n: number; p50: number; p95: number; max: number };

/** Dev-only. Production builds must not record frames even if the query is present. */
export function diagEnabled(dev: boolean, search: string) {
  return dev && new URLSearchParams(search).has("diag");
}

export function createFrameLog(limit = 240) {
  const samples: number[] = [];
  return {
    push(dt: number) {
      if (samples.length < limit) samples.push(dt);
    },
    summary(): FrameSummary | null {
      if (!samples.length) return null;
      const sorted = [...samples].sort((a, b) => a - b);
      const at = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
      return { n: samples.length, p50: at(0.5), p95: at(0.95), max: sorted[sorted.length - 1] };
    },
  };
}

/** Read-only in production. Mutation hooks exist only when dev is true. */
export function controlsSurface(sim: Sim, input: Input, dev: boolean): ControlsProbe {
  const read: ControlsProbe = {
    getYaw: () => sim.player.yaw,
    getSpeed: () => Math.hypot(sim.player.vel.x, sim.player.vel.z),
    getPos: () => ({
      x: sim.player.pos.x,
      y: sim.player.pos.y,
      z: sim.player.pos.z,
      g: sim.player.grounded,
      a: sim.player.action,
      yv: sim.player.vel.y,
    }),
    snapshot: () => sim.snapshot(),
  };
  if (!dev) return read;
  return {
    ...read,
    setKeys: (codes) => input.setOverride(codes),
    setSteer: (v) => input.setSteer(v),
  };
}

/** Replays use the given origin's storage, or the page's localStorage when none is given. */
function writeStartSave(save: Replay["startSave"], access?: StorageAccess) {
  const storage = access ? access() : globalThis.localStorage;
  if (!storage) throw new Error("replay requires localStorage");
  if (!("removeItem" in storage) || typeof storage.removeItem !== "function") throw new Error("replay storage cannot clear a save");
  if (save) storage.setItem(SAVE_KEY, JSON.stringify(save));
  else storage.removeItem(SAVE_KEY);
  const raw = storage.getItem(SAVE_KEY);
  const want = save ? JSON.stringify(save) : null;
  if (raw !== want) throw new Error("localStorage did not retain the replay save");
}

export function applyCrestCommand(sim: Sim, command: CrestReplayCommand): boolean {
  if (command === "continue") return sim.continueFromCrest();
  if (command === "return") return sim.returnFromCrest();
  if (command === "stay") return sim.cancelConfirm();
  const token = sim.pendingConfirm?.token;
  if (token === undefined || (command !== "confirm" && command !== "retry-save")) return false;
  return sim.confirmPending(token, command === "retry-save" ? "retry-save" : "execute");
}

export function runReplay(
  replay: Replay, observe?: (snapshot: Snapshot, tick: number, sim: Sim) => void, context: CampaignContext = m2Context,
  storage?: StorageAccess,
): Snapshot {
  const version: number = replay.manifestVersion;
  if (version !== 1 && version !== 2) {
    throw new Error(`unsupported replay manifest ${version}`);
  }
  writeStartSave(replay.startSave, storage);
  // Both versions of the authored keyboard routes predate steady steering.
  const sim = new Sim(storage, "legacy", context);
  const input = new Input();
  try {
    let tickNumber = 0;
    let legacyCrestHold = 0;
    for (const tick of replay.tickInputs) {
      if (tick.menu) {
        if (!sim.pauseAction(tick.menu)) throw new Error("pause menu action outside pause mode");
        if (version === 1 && sim.pendingConfirm) sim.confirmPending(sim.pendingConfirm.token);
        input.cancelAll();
      }
      if (version === 2 && "command" in tick && tick.command) {
        if (!applyCrestCommand(sim, tick.command)) throw new Error(`invalid replay command ${tick.command} at tick ${tickNumber + 1}`);
        input.cancelAll();
      }
      const beforeMode = sim.mode;
      const beforeCourse = sim.level.id;
      const beforeConfirm = sim.pendingConfirm;
      input.applyReplayKeys(tick.keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      if (version === 1 && sim.mode === "crest") {
        if (beforeMode !== "crest") legacyCrestHold = 1.15;
        else if ((legacyCrestHold -= 1 / 60) <= 0) sim.continueFromCrest();
      }
      if (sim.mode !== beforeMode || sim.level.id !== beforeCourse || sim.pendingConfirm !== beforeConfirm) input.cancelAll();
      input.clearEdges();
      tickNumber++;
      observe?.(sim.snapshot(), tickNumber, sim);
    }
    return sim.snapshot();
  } finally {
    input.dispose();
  }
}

function differs(a: Snapshot, b: Snapshot) {
  const keys = Object.keys(a) as (keyof Snapshot)[];
  for (const key of keys) {
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) return key;
  }
  return null;
}

/**
 * Two runs must match. expected fields are then exact. A mismatch fails the gate.
 * With `origin`, each run gets its own fresh store and the result returns the
 * first run's store, so a caller reloads from exactly what that run wrote.
 */
export function checkReplay(replay: Replay, context: CampaignContext = m2Context, origin?: () => StorageAccess): ReplayResult {
  const storage = origin?.();
  const first = runReplay(replay, undefined, context, storage);
  const second = runReplay(replay, undefined, context, origin?.());
  const drift = differs(first, second);
  if (drift) {
    return {
      ok: false,
      snapshot: first,
      reason: `nondeterministic ${drift}: ${JSON.stringify(first[drift])} vs ${JSON.stringify(second[drift])}`,
      storage,
    };
  }
  for (const key of Object.keys(replay.expected) as (keyof Snapshot)[]) {
    const want = replay.expected[key];
    const got = first[key];
    if (JSON.stringify(want) !== JSON.stringify(got)) {
      return { ok: false, snapshot: first, reason: `${key}: expected ${JSON.stringify(want)} got ${JSON.stringify(got)}`, storage };
    }
  }
  return { ok: true, snapshot: first, storage };
}
