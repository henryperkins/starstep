import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { CROWN } from "@/game/content/crown";
import { Input } from "@/game/input";
import { memoryStorage } from "@/game/test-fixture";
import { stepSection } from "@/game/m3-route-runner";
import { crownTraversal, revisitCrown, sectionRoute, type SectionTick } from "@/game/m3-routes";
import { bootIntegrated } from "@/game/campaign-boot";
import { V2_KEY } from "@/game/save-v2";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";

// Original tour prefixes through Vault, Alcove, Chimneys and all fifteen.
// Each starts from the title. Changing wait time alone cannot fix a bad
// steering line after the moving platforms have synchronized.
for (const [index, end] of [9990, 10875, 12035, 13111, 9990].entries()) {
  const miss = index === 4;
  const count = miss ? 13 : 13 + index;
  test(`Crown from empty · ${count} saved via ${miss ? "checkpoint recovery and card" : "Continue and ring"}`, async t => {
    const read = memoryStorage();
    const { campaign, context } = (await bootIntegrated({}, {
      storage: { read, exclusive: async (_, run) => run(read()!) },
      host: { listen: () => () => {} }, log() {},
    }))!;
    const sim = new Sim(campaign.port, "smart", context), input = new Input();
    t.after(() => { campaign.dispose(); input.dispose(); });
    await campaign.watch.settled();
    campaign.drain(sim);
    assert.equal(read()!.getItem(V2_KEY), null);
    let tick = 0, fell = false, recovered = false, portal = false, card = false;
    let completion: string | null = null;
    async function step(f: SectionTick) {
      const before = sim.snapshot();
      if (before.course === "crown" && before.checkpointRank === 3 && f.keys.includes("KeyG")) {
        assert.equal(useHud.getState().prompt, "Return to Skykeep");
        assert.equal(before.support, CROWN.summit);
        assert.ok(Math.hypot(before.x, before.z + 57.4) < 1.45);
        portal = true;
      }
      if (before.course === "crown" && f.command === "return") card = true;
      stepSection(sim, input, f, tick++);
      campaign.session.tick();
      if (sim.level.id === "keep") {
        const { support, wall } = sim.snapshot();
        assert.ok(support < 17 && wall < 17, `Castle contact on Skykeep tick ${tick} (support ${support}, wall ${wall})`);
      }
      if (before.course === "crown" && sim.player.health < before.health) {
        assert.equal(sim.checkpointRank, 1);
        assert.equal(sim.player.health, 6);
        fell = true;
      }
      if (fell && sim.player.grounded && sim.player.support === CROWN.crossing && sim.level.id === "crown") {
        assert.equal(sim.checkpointRank, 1);
        recovered = true;
      }
      if (sim.mode === "crest" && before.mode !== "crest") {
        await setImmediate();
        campaign.drain(sim);
        assert.equal(sim.saveWarning, null);
        assert.equal(sim.durableFound.size, sim.found.size);
        if (sim.crestId === "crown-finale") completion = read()!.getItem(V2_KEY);
      }
    }
    for (const f of sectionRoute("integrated").tickInputs.slice(0, end)) await step(f);
    assert.equal(sim.durableFound.size, count - 1);
    assert.equal(sim.level.id, "keep");
    for (const f of crownTraversal(sim, false, { miss, card: miss })) await step(f);
    assert.equal(fell && recovered, miss);
    assert.equal(card, miss);
    assert.equal(portal, !miss);
    assert.equal(sim.level.id, "keep");
    assert.equal(sim.player.support, 0);
    assert.equal(sim.takeCelebration(), "victory");
    assert.equal(sim.takeCelebration(), count === 16 ? "complete" : null);
    assert.equal(sim.takeCelebration(), null);
    assert.equal(sim.durableFound.size, count);
    assert.equal(read()!.getItem(V2_KEY), completion);
    assert.equal(JSON.parse(completion!).completed, true);
    if (count === 16) {
      assert.equal(tick, 14_868, "first clear before revisiting Crown");
      // The desktop soak uses Free Camera when revisiting a completed
      // Crown. Vary the initial phase, including system reduced motion.
      for (const [i, delay] of [0, 91, 179, 253].entries()) {
        for (const f of revisitCrown) await step(f);
        assert.equal(sim.level.id, "crown");
        if (i % 2 === 0) sim.setCameraMode("free");
        else sim.setSystemReducedMotion(true);
        assert.equal(sim.cameraMode, "free");
        for (let n = 0; n < delay; n++) await step({ keys: [] });
        portal = false;
        for (const f of crownTraversal(sim, true)) await step(f);
        assert.equal(portal, true);
        assert.equal(sim.level.id, "keep");
        assert.equal(sim.takeCelebration(), null);
        assert.equal(read()!.getItem(V2_KEY), completion);
        sim.setSystemReducedMotion(false);
        sim.setCameraMode("smart");
      }
    }
  });
}
