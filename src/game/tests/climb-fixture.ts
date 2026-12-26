// src/game/tests/climb-fixture.ts — test only.
import assert from "node:assert/strict";
import { integratedContext } from "@/game/levels";
import type { AttemptRule } from "@/game/course-rules";
import { LEVELS, plat, type Level, type Solid } from "@/game/levels";
import { courseFixture } from "@/game/test-fixture";
import type { CampaignContext } from "@/game/progression";

export const MOVES = { ledgeGrab: true, climb: true } as const;
/** The signed levels with both moves on and a test level in place of Ring Isles. Solid 0 is a floor whose top is y 0. */
export function climbContext(solids: Solid[], patch: Partial<Level> = {}, rules: AttemptRule[] = []): CampaignContext {
  const clouds: Level = {
    ...LEVELS.clouds, solids: [plat(0, 0, 0, 40, 40, 2, "cloud"), ...solids],
    stars: [], coins: [], enemies: [], cues: [], checkpoints: [], ...patch,
  };
  return { ...integratedContext, moves: MOVES, levels: { ...integratedContext.levels, clouds }, attempts: { clouds: rules } };
}
export function climbFixture(
  solids: Solid[], pos: { x: number; y: number; z: number }, patch: Partial<Level> = {}, rules: AttemptRule[] = [],
) {
  const game = courseFixture("clouds", pos, climbContext(solids, patch, rules));
  const p = game.sim.player;
  /** Tick `keys` until `done()`, at most `limit` times. Returns the ticks run. */
  const until = (keys: string[], done: () => boolean, limit = 120) => {
    let n = 0;
    while (!done() && n < limit) { game.tick(keys); n++; }
    return n;
  };
  /** Put Pip in the air, mid-move, with no coyote time left from the ground he stood on. */
  const airborne = (at: { x: number; y: number; z: number }, vel: { x: number; y: number; z: number }, action = p.action) => {
    Object.assign(p.pos, at);
    Object.assign(p.vel, vel);
    p.grounded = false; p.support = -1; p.coyote = 0; p.action = action;
  };
  return { ...game, p, until, airborne, grip: () => game.sim.replayState().grip };
}

export const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
/** A stone block 4 by 4 whose south face is at z -4. */
export const block = (top = 3.2): Solid => plat(0, top, -6, 4, 4, top, "stone");
/** On the floor, just south of the block. */
export const BLOCK_START = { x: 0, y: 0.58, z: -3 };
/** Jump at the block from the floor beside it and catch its edge. */
export function hanging(solids: Solid[] = [block()], patch: Partial<Level> = {}) {
  const game = climbFixture(solids, BLOCK_START, patch);
  game.tick([], 3);
  game.until(["KeyW", "Space"], () => game.p.action === "ledge", 60);
  assert.equal(game.p.action, "ledge");
  return game;
}
