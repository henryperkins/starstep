import { Input } from "@/game/input";
import { SAVE_KEY, Sim } from "@/game/sim";

export type Snapshot = ReturnType<Sim["snapshot"]>;

export type Replay = {
  manifestVersion: 1;
  /** null clears the save before the run. */
  startSave: { v: 1; stars: string[]; muted: boolean } | null;
  /**
   * Recorded for the format. The simulation has no gameplay RNG, so this value
   * is not consumed. A later random source must read it; do not treat a match
   * across seeds as evidence that a seed was applied.
   */
  seed?: number;
  /** One record per 60 Hz tick, in order. Keys are the keyboard codes held that tick. */
  tickInputs: { keys: string[]; menu?: "resume" | "restart" | "hub" }[];
  expected: Partial<Snapshot>;
};

export type ReplayResult =
  | { ok: true; snapshot: Snapshot }
  | { ok: false; snapshot: Snapshot; reason: string };

export type ControlsProbe = {
  getYaw: () => number;
  getSpeed: () => number;
  getPos: () => { x: number; y: number; z: number; g: boolean; a: string; yv: number };
  snapshot: () => Snapshot;
  setKeys?: (codes: string[]) => void;
  setSteer?: (v: number) => void;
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

function writeStartSave(save: Replay["startSave"]) {
  const storage = globalThis.localStorage;
  if (!storage) throw new Error("replay requires localStorage");
  if (save) storage.setItem(SAVE_KEY, JSON.stringify(save));
  else storage.removeItem(SAVE_KEY);
  const raw = storage.getItem(SAVE_KEY);
  const want = save ? JSON.stringify(save) : null;
  if (raw !== want) throw new Error("localStorage did not retain the replay save");
}

export function runReplay(replay: Replay, observe?: (snapshot: Snapshot, tick: number, sim: Sim) => void): Snapshot {
  if (replay.manifestVersion !== 1) {
    throw new Error(`unsupported replay manifest ${String(replay.manifestVersion)}`);
  }
  writeStartSave(replay.startSave);
  const sim = new Sim();
  const input = new Input();
  try {
    let tickNumber = 0;
    for (const tick of replay.tickInputs) {
      if (tick.menu) {
        if (!sim.pauseAction(tick.menu)) throw new Error("pause menu action outside pause mode");
        input.cancelAll();
      }
      const beforeMode = sim.mode;
      const beforeCourse = sim.level.id;
      input.applyReplayKeys(tick.keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      if (sim.mode !== beforeMode || sim.level.id !== beforeCourse) input.cancelAll();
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

/** Two runs must match. expected fields are then exact. A mismatch fails the gate. */
export function checkReplay(replay: Replay): ReplayResult {
  const first = runReplay(replay);
  const second = runReplay(replay);
  const drift = differs(first, second);
  if (drift) {
    return {
      ok: false,
      snapshot: first,
      reason: `nondeterministic ${drift}: ${JSON.stringify(first[drift])} vs ${JSON.stringify(second[drift])}`,
    };
  }
  for (const key of Object.keys(replay.expected) as (keyof Snapshot)[]) {
    const want = replay.expected[key];
    const got = first[key];
    if (JSON.stringify(want) !== JSON.stringify(got)) {
      return { ok: false, snapshot: first, reason: `${key}: expected ${JSON.stringify(want)} got ${JSON.stringify(got)}` };
    }
  }
  return { ok: true, snapshot: first };
}
