import assert from "node:assert/strict";
import { playSection, stepSection, type ObserveSection } from "@/game/m3-route-runner";
import type { SectionRoute, SectionTick } from "@/game/m3-routes";
import { memoryCampaign } from "@/game/m2-test-fixture";
import { Input } from "@/game/input";
import { buildReviewContext, type ReviewStage, type ReviewTreatment } from "@/game/content/review-context";
import { bootReview, type ReviewDeps } from "@/game/review-boot";
import { V2_KEY } from "@/game/save-v2";
import { Sim } from "@/game/sim";

/** Synchronous negative and branch probes. The independent positive routes below use real V2 readback. */
export function playBranch(stage: ReviewStage, ticks: SectionTick[], observe?: ObserveSection) {
  const port = memoryCampaign();
  const sim = new Sim(port, "smart", buildReviewContext(stage, "graybox"));
  const input = new Input();
  try {
    for (const [i, frame] of ticks.entries()) {
      stepSection(sim, input, frame, i);
      observe?.(sim, i + 1);
    }
    return { sim, saves: port.saves };
  } finally {
    input.dispose();
  }
}

export async function playFresh(route: SectionRoute, observe?: ObserveSection, treatment: ReviewTreatment = "graybox") {
  const records = new Map<string, string>();
  const port = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => { records.set(key, value); },
    removeItem: (key: string) => { records.delete(key); },
  };
  const deps: ReviewDeps = {
    storage: { read: () => port, exclusive: async (_key, update) => update(port) },
    host: { listen: () => () => {} }, log: () => {},
  };
  const result = await playSection(route, treatment, deps, observe);
  const { snapshot, awards } = result;
  assert.ok(result.verified);
  assert.deepEqual(result.pending, {});
  const { course, mode, health, found } = route.expected;
  assert.equal(snapshot.course, course, route.target);
  assert.equal(snapshot.mode, mode);
  assert.equal(snapshot.health, health);
  assert.equal(snapshot.pendingConfirm, null);
  assert.equal(snapshot.saveWarning, null);
  assert.deepEqual(snapshot.found, found);
  assert.deepEqual(snapshot.durableFound, found);
  assert.deepEqual(awards.map(({ id }) => id).sort(), found);
  assert.deepEqual([...records.keys()], [V2_KEY]);
  const stored = JSON.parse(records.get(V2_KEY)!);
  assert.deepEqual(stored.stars.sort(), found);
  assert.equal(stored.completed, false);
  assert.deepEqual(stored.legacyAccess, []);
  const reload = await bootReview({
    VITE_STARSTEP_REVIEW_STAGE: route.stage, VITE_STARSTEP_REVIEW_ART: treatment,
  }, deps);
  assert.ok(reload);
  try {
    const sim = new Sim(reload.campaign.port, "smart", reload.context);
    assert.equal(sim.mode, "title");
    assert.deepEqual(sim.snapshot().durableFound, found);
    assert.deepEqual(sim.snapshot().found, found);
  } finally {
    reload.campaign.dispose();
  }
  return result;
}
