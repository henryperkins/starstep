import { V2_KEY } from "@/game/save-v2";
import { v2Record } from "@/game/test-fixture";
import assert from "node:assert/strict";
import { test } from "node:test";
import { graphicsReloadRisk } from "@/game/hud-model";
import { courseFixture } from "@/game/test-fixture";
import { useHud } from "@/game/store";

test("retrying a summit save keeps the unfinished return and reload guarded", (t) => {
  const { sim, input, tick, storage, denyWrites, flush } = courseFixture("meadow", { x: 0, y: 2.73, z: -9 });
  t.after(() => input.dispose());
  // Focused pickups through normal collision and storage, including a failed write.
  denyWrites(true);
  tick();
  Object.assign(sim.player.pos, { x: 0, y: 4.45, z: -17.2 });
  tick();
  assert.equal(sim.crestId, "meadow-summit");
  assert.ok(sim.continueFromCrest());
  for (const { x, y, z } of sim.level.coins.filter((coin) => coin.red).slice(0, 7)) {
    Object.assign(sim.player.pos, { x, y, z });
    tick();
  }
  sim.pause();
  assert.ok(sim.pauseAction("hub"));
  const before = sim.snapshot();
  const risk = () => graphicsReloadRisk({ ...useHud.getState(), errorKind: "graphics" });
  const mixed = risk();
  assert.equal(mixed.unsaved, 1);
  assert.match(mixed.losses.join(" "), /7 of 8 red coins.*checkpoint 2/);
  const token = before.pendingConfirm!.token;
  assert.ok(sim.confirmPending(token, "retry-save"));
  flush(sim);
  assert.deepEqual(sim.snapshot(), before);
  assert.equal(storage.has(V2_KEY), false);
  denyWrites(false);
  for (const protectedBytes of ["not JSON", '{"v":7,"test":"unchanged"}']) {
    storage.set(V2_KEY, protectedBytes);
    assert.ok(sim.confirmPending(token, "retry-save"));
    flush(sim);
    assert.equal(storage.get(V2_KEY), protectedBytes);
    assert.ok(risk().warning);
    assert.deepEqual(risk().losses, mixed.losses);
  }

  // The storage owner makes a compatible save available again.
  storage.set(V2_KEY, JSON.stringify(v2Record(["keep-roof"])));
  assert.ok(sim.confirmPending(token, "retry-save"));
  flush(sim);
  assert.deepEqual(JSON.parse(storage.get(V2_KEY)!).stars, ["keep-roof", "meadow-summit"]);
  assert.deepEqual(risk(), { warning: null, unsaved: 0, needsConfirmation: true, losses: mixed.losses });
  assert.equal(sim.confirmPending(token), false, "a queued command cannot spend the retired token");
  assert.equal(sim.pendingConfirm?.kind, "return-hub");
  assert.ok(sim.pendingConfirm?.hasRunProgress);
  assert.ok(sim.cancelConfirm());
  assert.equal(sim.mode, "pause");
  sim.resume();
  assert.equal(sim.reds, 7);
  assert.equal(sim.checkpointRank, 2);
});
