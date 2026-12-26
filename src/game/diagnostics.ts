import type { Input } from "@/game/input";
import type { Sim } from "@/game/sim";

export type Snapshot = ReturnType<Sim["snapshot"]>;

export type CrestReplayCommand = "continue" | "return" | "confirm" | "stay" | "retry-save";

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

export function applyCrestCommand(sim: Sim, command: CrestReplayCommand): boolean {
  if (command === "continue") return sim.continueFromCrest();
  if (command === "return") return sim.returnFromCrest();
  if (command === "stay") return sim.cancelConfirm();
  const token = sim.pendingConfirm?.token;
  if (token === undefined || (command !== "confirm" && command !== "retry-save")) return false;
  return sim.confirmPending(token, command === "retry-save" ? "retry-save" : "execute");
}
