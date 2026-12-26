import { FOLLOW } from "@/game/camera-control";
import { CHASE_CAMERA } from "@/game/camera-lens";
import { CLIMB_TUNE } from "@/game/climb";
import { integratedContext } from "@/game/levels";
import { levelFor, type CampaignContext } from "@/game/progression";
import { TUNE } from "@/game/sim";
import type { CrestReplayCommand } from "@/game/diagnostics";

export const MAX_RECORD_EVENTS = 120_000;
export const MAX_RECORD_BYTES = 80_000_000;
/** Save V2 transactions have separate commit and delivery boundaries. They
 * are replayed by the M3 verifier, never parsed as a legacy V2 recording. */
export const M3_RECORDING_VERSION = 3 as const;
export type M3Boundary = { seq: number; tick: number; generation: number; after: string };
export type ReplayCommand = "start" | "pause" | "resume" | "restart" | "hub" | "toggleMute" | "retrySave"
  | "camera-smart" | "camera-free" | CrestReplayCommand;

// Stable gameplay checksum, rounding floating-point noise only.
export function replayDigest(value: unknown) {
  const json = JSON.stringify(value, (_key, v: unknown) => {
    if (typeof v !== "number") return v;
    if (!Number.isFinite(v)) throw new Error("non-finite replay state");
    return Math.round(v * 1e8) / 1e8;
  });
  if (json === undefined) throw new Error("unserializable replay state");
  let hash = 2166136261;
  for (let n = 0; n < json.length; n++) hash = Math.imul(hash ^ json.charCodeAt(n), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function contentFingerprint(context: CampaignContext = integratedContext) {
  // Ignore presentation-only props/colors/names. Bind the context's gameplay levels, in bound order, and tuning.
  return replayDigest({
    tune: TUNE,
    campaign: context.campaign.id, gates: context.campaign.gates,
    attempts: context.boundOrder.map((id) => context.attempts[id] ?? []),
    steering: "held-direction-v1", follow: FOLLOW, orbit: CHASE_CAMERA,
    ...(context.moves ? {
      moves: context.moves,
      climbTune: CLIMB_TUNE,
      wallPractice: context.boundOrder.map((id) => levelFor(context, id).wallPracticeSupports ?? null),
    } : {}),
    levels: context.boundOrder.map((id) => levelFor(context, id)).map((level) => ({
      id: level.id, spawn: level.spawn, killY: level.killY, lava: level.lava,
      ...(level.lavaRecovery ? { lavaRecovery: level.lavaRecovery } : {}),
      solids: level.solids.map(({ min, max, move, climb }) => ({ min, max, move, ...(climb ? { climb } : {}) })),
      coins: level.coins,
      stars: level.stars.map(({ id, x, y, z, reds, requiresMastery, requiredSupportIndex }) =>
        ({ id, x, y, z, reds, requiresMastery, requiredSupportIndex })),
      enemies: level.enemies, doors: level.doors.map(({ course, x, y, z, need }) => ({ course, x, y, z, need })),
      checkpoints: level.checkpoints,
      returnPortal: level.returnPortal,
    })),
  });
}
