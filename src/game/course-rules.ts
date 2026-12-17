import { RESTORE_FACADE } from "@/game/catalog";
import type { CrestId } from "@/game/progression";
import type { Aabb, Action } from "@/game/sim";

type Point = { x: number; y: number; z: number };
type Actor = Point & { alive: boolean };
export const CHECKPOINT_FEET_TOLERANCE = 0.08;
export type RankedCheckpointDef = Point & { id: string; rank: number; supportIndex: number; yaw: number; r: number };

export function enemyBody(e: Point): Aabb {
  return { minX: e.x - 0.4, maxX: e.x + 0.4, minY: e.y - 0.34, maxY: e.y + 0.34, minZ: e.z - 0.4, maxZ: e.z + 0.4 };
}

export function spawnIsClear(
  p: Point, halfX: number, halfY: number, colliders: readonly Aabb[], enemies: readonly Actor[] = [],
) {
  const overlaps = (box: Aabb) =>
    p.x - halfX < box.maxX && p.x + halfX > box.minX &&
    p.y - halfY < box.maxY && p.y + halfY > box.minY &&
    p.z - halfX < box.maxZ && p.z + halfX > box.minZ;
  return !colliders.some(overlaps) && !enemies.some((enemy) => enemy.alive && overlaps(enemyBody(enemy)));
}

export function evaluateCheckpoint(input: {
  mode: string; grounded: boolean; support: number; pos: Point; halfY: number; halfX: number;
  currentRank: number; checkpoints: readonly RankedCheckpointDef[]; colliders: readonly Aabb[]; enemies?: readonly Actor[];
}): { activated: RankedCheckpointDef | null; reason: string } {
  const { mode, grounded, support, pos, halfY, halfX, currentRank, checkpoints, colliders, enemies } = input;
  if (mode !== "play" || !grounded) return { activated: null, reason: "not grounded in play" };
  const surface = colliders[support];
  const contactError = surface ? Math.abs(pos.y - halfY - surface.maxY) : Infinity;
  if (!(contactError <= CHECKPOINT_FEET_TOLERANCE + 1e-12)) {
    return { activated: null, reason: "feet off support" };
  }
  let activated: RankedCheckpointDef | null = null;
  let reason = "no higher checkpoint in reach";
  for (const point of checkpoints) {
    if (point.rank <= (activated?.rank ?? currentRank) || point.supportIndex !== support ||
      !(Math.hypot(pos.x - point.x, pos.z - point.z) < point.r)) continue;
    if (!spawnIsClear(point, halfX, halfY, colliders, enemies)) {
      reason = "checkpoint spawn obstructed";
      continue;
    }
    activated = point;
  }
  return { activated, reason: activated ? "activated" : reason };
}

export type LongJumpState = {
  status: "ready" | "attempt" | "qualified";
  fromSupport: number;
  toSupport: number;
  retainAfterRecovery: boolean;
};

export function createLongJumpState(fromSupport: number, toSupport: number, retainAfterRecovery: boolean): LongJumpState {
  return { status: "ready", fromSupport, toSupport, retainAfterRecovery };
}

export function beginLongJumpAttempt(state: LongJumpState, launchSupport: number, launchAction: Action): LongJumpState {
  if (state.status === "qualified") return state;
  if (launchAction === "long" && launchSupport === state.fromSupport) return { ...state, status: "attempt" };
  return cancelLongJumpAttempt(state, "override");
}

export function cancelLongJumpAttempt(
  state: LongJumpState, reason: "override" | "damage" | "respawn" | "reset",
): LongJumpState {
  if (state.status === "ready" ||
    (state.status === "qualified" && (reason === "override" || (reason !== "reset" && state.retainAfterRecovery)))) return state;
  return { ...state, status: "ready" };
}

export function landLongJumpAttempt(state: LongJumpState, preLandAction: Action, landedSupport: number) {
  if (state.status === "attempt" && preLandAction === "long" && landedSupport === state.toSupport) {
    return { state: { ...state, status: "qualified" } satisfies LongJumpState, justQualified: true };
  }
  return { state: cancelLongJumpAttempt(state, "override"), justQualified: false };
}

// D13 attempt rules. Campaign contexts bind them per course; the evaluator is D13's.
export type AttemptStep =
  | { kind: "launch"; support: number; action: Action }
  | { kind: "kick"; support: number }
  | { kind: "land"; support: number; preLandAction?: Action };
export type AttemptEvent = AttemptStep | { kind: "override" | "damage" | "respawn" | "reset" };
export type AttemptRule = { crestId: CrestId; steps: readonly AttemptStep[]; retainAfterRecovery: boolean };
export type AttemptState = { next: number; qualified: boolean };

export type WallPracticeState = { lastWall: number; distinctCount: number };
export function recordWallKick(state: WallPracticeState, wallSupport: number, allowedWalls: readonly [number, number]) {
  if (!allowedWalls.includes(wallSupport) || wallSupport === state.lastWall) return { state, alternatingSuccess: false };
  const distinctCount = Math.min(2, state.distinctCount + 1);
  return { state: { lastWall: wallSupport, distinctCount }, alternatingSuccess: distinctCount === 2 };
}

export function resolveTickInteraction(input: {
  crestEarnedThisTick: boolean; mode: string; interactPressed: boolean;
  portalEligible: boolean; doorEligible: boolean; transitionLocked: boolean;
}): "crest" | "portal" | "door" | "none" {
  if (input.crestEarnedThisTick) return "crest";
  if (input.mode !== "play" || input.transitionLocked || !input.interactPressed) return "none";
  if (input.portalEligible) return "portal";
  return input.doorEligible ? "door" : "none";
}

export type ConfirmKind = "restart" | "return-hub" | "save-warning-return" | "crest-return";
export type PendingConfirm = { kind: ConfirmKind; token: number; hasUnsavedProgress: boolean; hasRunProgress: boolean };

export function hasRunProgress(input: {
  reds: number; redsCrestPending: boolean; masteryQualified: boolean; masteryCrestPending: boolean;
}) {
  return (input.reds > 0 && input.redsCrestPending) || (input.masteryQualified && input.masteryCrestPending);
}

type SealState = "inactive" | "pending" | "lit";
export type SealProjection = Point & { id: string; state: SealState };
export function projectRestoreSeals(
  manifest: readonly string[], found: ReadonlySet<string>, durableFound: ReadonlySet<string>,
): { beacon: SealState; seals: SealProjection[] } {
  const firstRow = Math.ceil(manifest.length / 2);
  const { rowY, facadeZ, spacingX } = RESTORE_FACADE;
  const seals = manifest.map((id, i): SealProjection => {
    const row = i < firstRow ? 0 : 1;
    const column = row === 0 ? i : i - firstRow;
    const length = row === 0 ? firstRow : manifest.length - firstRow;
    return {
      id, x: (column - (length - 1) / 2) * spacingX, y: rowY[row], z: facadeZ,
      state: durableFound.has(id) ? "lit" : found.has(id) ? "pending" : "inactive",
    };
  });
  const beacon = seals.some((seal) => seal.state === "lit") ? "lit"
    : seals.some((seal) => seal.state === "pending") ? "pending" : "inactive";
  return { beacon, seals };
}
