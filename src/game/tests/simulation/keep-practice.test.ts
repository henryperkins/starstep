import assert from "node:assert/strict";
import { test } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { buildM3Keep, PRACTICE } from "@/game/content/keep-m3";
import { buildReviewContext } from "@/game/content/review-context";
import { validateCatalog } from "@/game/course-validation";
import { BINDINGS, Input } from "@/game/input";
import { LEVELS, type Solid } from "@/game/levels";
import { memoryCampaign } from "@/game/m2-test-fixture";
import { practiceCorner } from "@/game/m3-routes";
import { Sim } from "@/game/sim";
import { playBranch } from "@/game/tests/m3-play";

/** Plan distance between two solids, or from a solid to a point. */
const apart = (a: Pick<Solid, "min" | "max">, b: Pick<Solid, "min" | "max">) => Math.hypot(
  Math.max(0, a.min[0] - b.max[0], b.min[0] - a.max[0]), Math.max(0, a.min[2] - b.max[2], b.min[2] - a.max[2]));
const point = (x: number, z: number) => ({ min: [x, 0, z] as Solid["min"], max: [x, 0, z] as Solid["max"] });

test("the practice pieces follow M2's 15 solids and stay inside the design's limits", () => {
  const keep = buildM3Keep(LEVELS.keep, m3Campaign);
  assert.equal(keep.solids.length, 17);
  assert.deepEqual(keep.solids.slice(0, 15), LEVELS.keep.solids);
  assert.equal(LEVELS.keep.solids.length, 15, "the signed level is untouched");
  const block = keep.solids[PRACTICE.catch], trellis = keep.solids[PRACTICE.trellis];
  assert.equal(block.climb, undefined);
  assert.deepEqual(trellis.climb, ["+z"]);
  assert.ok(block.max[1] >= 3.0 && block.max[1] <= 3.4, "a held jump leaves the edge about 1.4 above the feet");
  assert.ok(trellis.max[1] >= 6 && trellis.max[0] - trellis.min[0] >= 3 && trellis.max[2] - trellis.min[2] >= 1.2);
  for (const piece of [block, trellis]) {
    assert.equal(piece.min[1], 0, "stands on the lawn");
    assert.ok(piece.max[0] <= -17, "west of every recorded route");
    assert.ok(piece.min[0] >= -23 && piece.min[2] >= -4 && piece.max[2] <= 22, "on the lawn, off its rim");
    for (const [x, z] of [[-18, 8], [-18, 16]]) assert.ok(apart(piece, point(x, z)) >= 2.5, "clear of both trees");
    for (const other of LEVELS.keep.solids.slice(1)) assert.ok(apart(piece, other) > 0);
  }
  // A triple jump with a late dive from the block top can land on a 6.4 top up to 9.7 away.
  assert.ok(apart(block, trellis) >= 10.8, "the block is not a step to the trellis top");
  // A long jump from the trellis top reaches 7.9; keep the crate stack and the roof ledge beyond it.
  assert.ok(apart(trellis, LEVELS.keep.solids[6]) >= 9 && apart(trellis, LEVELS.keep.solids[7]) >= 12);
  for (const stage of ["ring", "ember"] as const) {
    assert.deepEqual(validateCatalog(buildReviewContext(stage, "graybox")).findings, []);
  }
});

test("legal inputs catch the block, pull up, climb the trellis, lower back onto it and climb down", () => {
  const seen: string[] = [];
  const stood = new Set<number>();
  const { sim } = playBranch("ring", practiceCorner, (game) => {
    const { action, grounded, support } = game.player;
    if (seen.at(-1) !== action) seen.push(action);
    if (grounded) stood.add(support);
  });
  let from = -1;
  for (const action of ["ledge", "mantle", "climb", "mantle", "lower", "climb"]) {
    from = seen.indexOf(action, from + 1);
    assert.ok(from >= 0, `${action} missing after step ${from} of ${seen.join(" ")}`);
  }
  assert.ok(stood.has(PRACTICE.catch) && stood.has(PRACTICE.trellis));
  assert.equal(sim.level.id, "keep");
  assert.equal(sim.player.support, 0);
  assert.equal(sim.player.health, 8);
  assert.equal(sim.found.size, 0);
});

test("the same practice journey works through the standard gamepad bindings", (t) => {
  const pad = {
    index: 0, id: "standard", axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true, value: { getGamepads: () => [pad] },
  });
  const sim = new Sim(memoryCampaign(), "smart", buildReviewContext("ring", "graybox"));
  const input = new Input();
  t.after(() => {
    input.dispose();
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else Reflect.deleteProperty(globalThis, "navigator");
  });
  const seen = new Set<string>();
  for (const { keys } of practiceCorner) {
    pad.axes[0] = Number(keys.includes("KeyD")) - Number(keys.includes("KeyA"));
    pad.axes[1] = Number(keys.includes("KeyS")) - Number(keys.includes("KeyW"));
    pad.buttons[BINDINGS.jump.pad].pressed = keys.includes("Space");
    pad.buttons[BINDINGS.crouch.pad].pressed = keys.includes("ShiftLeft");
    pad.buttons[BINDINGS.interact.pad].pressed = keys.includes("Enter");
    const mode = sim.mode;
    input.beginFrame();
    sim.step(1 / 60, true, input);
    if (mode !== sim.mode) input.cancelAll();
    input.clearEdges();
    seen.add(sim.player.action);
  }
  for (const action of ["ledge", "mantle", "climb", "lower"]) assert.ok(seen.has(action), action);
  assert.equal(sim.player.support, 0);
  assert.equal(sim.player.health, 8);
  assert.equal(sim.promptDevice, "pad");
});
