import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIMB_TUNE } from "@/game/climb";
import { m3Campaign } from "@/game/content/campaign";
import { buildM3Keep } from "@/game/content/keep-m3";
import { m2Context } from "@/game/content/m2-context";
import { Input } from "@/game/input";
import { LEVELS } from "@/game/levels";
import { memoryStorage } from "@/game/m2-test-fixture";
import { practiceCorner } from "@/game/m3-routes";
import type { CampaignContext } from "@/game/progression";
import { captureTick, checkRecording, createRecorder } from "@/game/replay-recording";
import { Sim } from "@/game/sim";

const context: CampaignContext = {
  ...m2Context, moves: { ledgeGrab: true, climb: true },
  levels: { ...m2Context.levels, keep: { ...LEVELS.keep, solids: buildM3Keep(LEVELS.keep, m3Campaign).solids } },
};

test("a recording with a catch, a pull-up, a climb and a lowering verifies, and breaks when its tuning changes", (t) => {
  const storage = memoryStorage();
  const sim = new Sim(storage, "smart", context);
  const input = new Input();
  t.after(() => input.dispose());
  const recorder = createRecorder(sim, storage);
  for (const { keys } of practiceCorner) {
    input.applyReplayKeys(keys);
    input.beginFrame();
    const captured = captureTick(input, true);
    sim.step(1 / 60, true, input);
    recorder.tick(captured);
    input.clearEdges();
  }
  const recording = recorder.finish();
  assert.equal(recording.invalidReason, null);
  const seen = new Set<string>();
  const result = checkRecording(recording, (replayed) => { seen.add(replayed.player.action); }, context);
  assert.equal(result.ok, true, JSON.stringify(result));
  for (const action of ["ledge", "mantle", "climb", "lower"]) assert.ok(seen.has(action), action);
  const was = CLIMB_TUNE.climbUp;
  t.after(() => { CLIMB_TUNE.climbUp = was; });
  CLIMB_TUNE.climbUp = was + 0.5;
  assert.equal(checkRecording(recording, undefined, context).ok, false);
});
