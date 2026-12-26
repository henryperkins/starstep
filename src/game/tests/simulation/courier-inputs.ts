import assert from "node:assert/strict";
import type { CameraMode } from "@/game/camera-control";
import { castleSupport } from "@/game/content/castle";
import { buildIntegratedContext } from "@/game/content/integrated";
import { CourierMoves, type MovementFact, type Stamp } from "@/game/courier-moves";
import type { Action, Sim } from "@/game/sim";
import { courseFixture } from "@/game/test-fixture";

export const W = "KeyW", A = "KeyA", S = "KeyS", D = "KeyD", J = "Space", C = "ShiftLeft", F = "KeyF";
export const support = (piece: number) => piece < 17 ? piece : castleSupport(piece);
const context = buildIntegratedContext();

/** Station placement is a test fixture. All subsequent movement uses input edges at 60 Hz. */
export function station(piece: number, x: number, z: number, mode: CameraMode = "free", time = 0) {
  const y = context.levels.keep!.solids[support(piece)].max[1] + 0.581;
  const f = courseFixture("keep", { x, y, z }, context);
  const { sim } = f, p = sim.player;
  sim.setCameraMode(mode);
  sim.time = time;
  sim.camYaw = sim.moveYaw = 0;
  const actions: Action[] = [], landings: number[] = [];
  let frame = 0;
  const position = () => `from ${piece} at ${x},${z} (${mode}), tick ${frame}, ${p.action}, ${p.pos.x},${p.pos.y},${p.pos.z} on ${p.support}`;
  const moves = new CourierMoves(), facts: MovementFact[] = [], awards: Stamp[] = [];
  const log: MovementFact[] = [];
  sim.motionLog = log;
  const observers: ((sim: Sim) => void)[] = [() => {
    for (const fact of log) {
      facts.push(fact);
      const stamp = moves.read(fact);
      if (stamp) awards.push(stamp);
    }
    log.length = 0;
  }];
  const tick = (keys: string[] = [], count = 1) => {
    for (let i = 0; i < count; i++) {
      if (sim.mode === "crest") sim.continueFromCrest();
      const prior = p.grounded;
      f.tick(keys);
      frame++;
      if (p.action !== actions.at(-1)) actions.push(p.action);
      if (!prior && p.grounded) landings.push(p.support);
      if (p.health !== 8 || p.pos.y < 0) assert.fail(position());
      for (const inspect of observers) inspect(sim);
    }
  };
  const until = (condition: () => boolean, keys: string[] = [], limit = 210) => {
    for (let i = 0; !condition(); i++) {
      if (i >= limit) assert.fail("Timeout " + position());
      tick(keys);
    }
  };
  const on = (id: number) => assert.ok(p.grounded && p.support === support(id), position());
  tick([], 2);
  on(piece);
  return { ...f, p, tick, until, on, actions, landings, observers, position, facts, awards };
}

export type Station = ReturnType<typeof station>;

export function longJump(q: Station, lane: boolean, long = true) {
  q.tick([W], lane ? 19 : 14);
  q.tick(long ? [W, C, J] : [W, J]);
  assert.equal(q.p.action, long ? "long" : "jump");
  q.until(() => q.p.grounded, [W, J]);
  q.on(lane ? 84 : 12);
}

export function kicks(q: Station, shaft: boolean, first = A) {
  const { p, tick, until, sim } = q;
  let key = first;
  const off: number[] = [];
  tick([key], shaft ? 5 : 6);
  tick([key, J], shaft ? 8 : 2);
  for (let n = 0; n < (shaft ? 4 : 2); n++) {
    until(() => p.wallT > 0, [key], 40);
    if (!shaft && !n) tick([key]);
    off.push(sim.snapshot().wall);
    key = key === A ? D : A;
    tick([key, J]);
    assert.equal(p.action, "wall", q.position());
    if (shaft) tick([key, J], 12);
  }
  return off;
}

export function runway(q: Station, count: number) {
  const { p, tick, until } = q;
  tick([W], 22);
  const takeoffs: number[] = [];
  for (let j = 0; j < count; j++) {
    q.on(21);
    takeoffs.push(p.pos.z);
    tick([W, J], 26);
    until(() => p.grounded, [W]);
  }
  return takeoffs;
}
