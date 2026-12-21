import type { ReviewTreatment } from "@/game/content/review-context";
import { applyCrestCommand } from "@/game/diagnostics";
import { Input } from "@/game/input";
import type { SectionRoute } from "@/game/m3-routes";
import { contentFingerprint, replayDigest } from "@/game/replay-recording";
import { bootReview, type ReviewDeps } from "@/game/review-boot";
import { RAW_RECORD_KEYS } from "@/game/save-v2";
import { Sim } from "@/game/sim";

export type ObserveSection = (sim: Sim, tick: number) => void;

/** The same input edge and course-change boundaries for fresh trips and branch probes. */
export function stepSection(sim: Sim, input: Input, { keys, command }: SectionRoute["tickInputs"][number], tick: number) {
  if (command) {
    if (!applyCrestCommand(sim, command)) throw new Error(`Rejected ${command} at tick ${tick}`);
    input.cancelAll();
  }
  const before = sim.level.id, mode = sim.mode, pending = sim.pendingConfirm;
  input.applyReplayKeys(keys);
  input.beginFrame();
  sim.step(1 / 60, true, input);
  if (sim.level.id !== before || sim.mode !== mode || sim.pendingConfirm !== pending) input.cancelAll();
  input.clearEdges();
  return { before, mode };
}

/**
 * Run the authored section through the same V2 adapter as Game. Callers supply
 * a fresh origin. Never clear a save, seed a crest, move Pip or skip a gate.
 * The soak uses browser storage. Node tests use an isolated in-memory origin.
 */
export async function playSection(
  route: SectionRoute, treatment: ReviewTreatment, deps: ReviewDeps, observe?: ObserveSection,
) {
  if (route.finish || route.stage === "integrated" || route.stage === "crown") {
    throw new Error("A full campaign tour must use the mounted game's V2 session");
  }
  // Opening a campaign can reconcile old saves. Reject even settings-only
  // origins before a listener or a save session has a chance to start.
  const storage = deps.storage.read();
  if (route.startSave !== null || !storage || RAW_RECORD_KEYS.some((key) => storage.getItem(key) !== null)) {
    throw new Error("Section routes require a fresh origin");
  }
  const boot = await bootReview({
    VITE_STARSTEP_REVIEW_STAGE: route.stage, VITE_STARSTEP_REVIEW_ART: treatment,
  }, deps);
  if (!boot) throw new Error("Section review cancelled");
  const { campaign, context } = boot;
  const input = new Input();
  try {
    await campaign.watch.settled();
    const sim = new Sim(campaign.port, "smart", context);
    campaign.drain(sim);
    if (sim.saveWarning || sim.found.size || campaign.port.initial || campaign.session.view().durable) {
      throw new Error("Section routes require a fresh origin without inherited access");
    }
    const awards: { id: string; tick: number }[] = [];
    const portals: string[] = [];
    const contacts = new Set<string>();
    let tick = 0;
    for (const frame of route.tickInputs) {
      campaign.drain(sim);
      const { before, mode } = stepSection(sim, input, frame, tick);
      campaign.session.tick();
      tick++;
      if (before !== "keep" && sim.level.id === "keep" && frame.keys.includes("KeyG")) portals.push(before);
      if (sim.mode === "crest" && mode !== "crest") {
        const id = sim.crestId;
        if (!id || contacts.has(id)) throw new Error(`Duplicate or missing award at tick ${tick}`);
        contacts.add(id);
        awards.push({ id, tick });
        // No additional physics ticks while waiting for the real write and readback.
        const until = performance.now() + 5000;
        while (!sim.durableFound.has(id)) {
          if (sim.saveWarning || performance.now() > until) throw new Error(`Could not verify ${id}: ${sim.saveWarning ?? "timeout"}`);
          await new Promise((resolve) => setTimeout(resolve, 0));
          campaign.drain(sim);
        }
      }
      observe?.(sim, tick);
    }
    const { pending, verified } = campaign.session.view();
    return {
      snapshot: sim.snapshot(), awards, portals, ticks: tick, startSave: route.startSave,
      pending, verified, identity: boot.summary,
      content: contentFingerprint(false, context), inputs: replayDigest(route.tickInputs),
    };
  } finally {
    input.dispose();
    campaign.dispose();
  }
}
