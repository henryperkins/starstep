import assert from "node:assert/strict";
import test from "node:test";
import { buildIntegratedContext } from "@/game/content/review-context";
import { campaignFreeze, compareFreeze, encodeFreeze, firstClear, routeIdentity } from "@/game/campaign-freeze";
import { recordJourney } from "@/game/m3-replay";

test("proposed M3 identity detects a mover, prerequisite, tile and input change on copies", async () => {
  const run = await recordJourney("mixed");
  const context = structuredClone(buildIntegratedContext());
  const clear = await firstClear();
  const project = (ctx = context, trace = run) => campaignFreeze(ctx, [routeIdentity("mixed", trace)], clear);
  const expected = encodeFreeze(project());
  compareFreeze(project(), expected.replaceAll("\n", "\r\n"));
  const mover = context.levels.crown!.solids.find(s => s.move)!.move!;
  mover.period += 0.01;
  assert.throws(() => compareFreeze(project(), expected), /changed/);
  const other = structuredClone(buildIntegratedContext());
  other.campaign.gates = other.campaign.gates.map(g => g.destination === "crown"
    ? { ...g, requires: g.requires.slice(1) } : g);
  assert.throws(() => compareFreeze(project(other), expected), /changed/);
  const tiles = structuredClone(buildIntegratedContext());
  tiles.campaign.facade.spacingX += .02;
  assert.throws(() => compareFreeze(project(tiles), expected), /changed/);
  const changed = structuredClone(run);
  changed.events.find(e => e.action.type === "tick")!.action = { type: "tick", frame: { keys: ["KeyS"] } };
  assert.throws(() => compareFreeze(project(buildIntegratedContext(), changed), expected), /changed/);
  compareFreeze(project(buildIntegratedContext()), expected);
  clear.finishSHA256 = "changed";
  assert.throws(() => compareFreeze(project(buildIntegratedContext()), expected), /changed/);
});
