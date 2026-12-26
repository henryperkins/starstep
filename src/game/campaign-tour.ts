/** Opt-in, development-only driver for the desktop soak's disposable origin.
 * The real Game retains its world, input, menus and V2 session. A second Sim
 * could earn the same crests without exercising any of those boundaries. */
import type { Input } from "@/game/input";
import type { CampaignBoot } from "@/game/m3-persistence";
import { stepSection } from "@/game/m3-route-runner";
import { crownTraversal, sectionRoute, type SectionTick } from "@/game/m3-routes";
import { contentFingerprint, replayDigest } from "@/game/replay-recording";
import { RAW_RECORD_KEYS } from "@/game/save-v2";
import type { Sim } from "@/game/sim";
import { useViewing, type ViewKind } from "@/game/viewing";

type Mount = {
  boot: CampaignBoot; sim: Sim; input: Input; canvas: HTMLCanvasElement;
  alive(): boolean;
  transition(from: string): void;
  advanced(): void;
  draw(): void;
};
const viewButton: Partial<Record<ViewKind, string>> = {
  intro: "skip-intro", reveal: "skip-reveal", victory: "victory-credits",
  credits: "credits-skip", complete: "collection-continue",
};
const paint = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

export async function runMountedTour(mount: Mount, revisit: boolean) {
  const { boot, sim, input, canvas } = mount;
  const { campaign, context } = boot;
  const stage = context.stage;
  if (stage !== "integrated" && stage !== "crown") throw new Error("Expected the full campaign");
  const route = sectionRoute(stage);
  await campaign.watch.settled();
  campaign.drain(sim);
  if (sim.saveWarning || sim.pendingConfirm || input.debugInjected && !revisit) throw new Error("Unexpected initial game state");
  if (revisit) {
    if (sim.level.id !== "crown" || sim.mode !== "play" || !sim.player.grounded ||
        !sim.durableFound.has("crown-finale") || sim.durableFound.size !== 16)
      throw new Error("Revisits require a completed campaign at the Crown start");
  } else if (sim.mode !== "title" || sim.time !== 0 || sim.found.size || campaign.port.initial ||
      campaign.session.view().durable || RAW_RECORD_KEYS.some(key => localStorage.getItem(key) !== null)) {
    throw new Error("Campaign tour requires a new, empty browser origin at the title");
  }
  const awards: { id: string; tick: number }[] = [];
  const portals: string[] = [], gates: string[] = [], displays: ViewKind[] = [];
  const checkpoints = new Set<number>(), seen = new Set<string>();
  const trace: SectionTick[] = [];
  const ensureLive = () => {
    if (!mount.alive() || !canvas.isConnected || document.hidden) throw new Error("Tour interrupted");
    if (sim.saveWarning) throw new Error(sim.saveWarning);
  };
  async function waitFor(label: string, ready: () => boolean) {
    const until = performance.now() + 15000;
    while (!ready()) {
      ensureLive();
      if (performance.now() > until) throw new Error(`Timed out at ${label} on tick ${trace.length}`);
      await paint();
      campaign.drain(sim);
    }
    ensureLive();
  }
  async function click(action: string) {
    const find = () => document.querySelector<HTMLButtonElement>(`[data-pause-action="${action}"]:not(:disabled)`);
    await waitFor(action, () => !!find());
    find()!.click();
    await paint();
  }
  async function present() {
    mount.draw();
    if (context.treatment === "illustrated") {
      const key = { keep: "skykeep", meadow: "", clouds: "ringArt", ember: "emberArt", crown: "crownArt" }[sim.level.id];
      if (key) await waitFor(key, () => {
        if (canvas.dataset[key] === "fallback") throw new Error("Tour encountered fallback art at " + key);
        return canvas.dataset[key] === "illustrated";
      });
    }
    for (let i = 0; i < 6; i++) {
      const view = useViewing.getState().mode;
      if (!view) return;
      const action = viewButton[view];
      if (!action) throw new Error("Unexpected camera view " + view);
      displays.push(view);
      await click(action);
      mount.draw();
    }
    throw new Error("Could not close the active presentation");
  }
  async function advance(frame: SectionTick) {
    ensureLive();
    campaign.drain(sim);
    if (frame.command) {
      await click(frame.command);
      // A parcel can defer the requested crest action until Continue. Respect
      // the same accidental-tap guard as a player, without advancing the sim.
      if (document.querySelector('[data-story="letter"]')) {
        await new Promise(resolve => setTimeout(resolve, 1100));
        await click("letter-done");
        await waitFor("letter closed", () => !document.querySelector('[data-story="letter"]'));
      }
      if (sim.mode === "crest" && !sim.pendingConfirm || frame.command === "confirm" && sim.pendingConfirm)
        throw new Error("Rejected menu command " + frame.command);
    }
    const from = sim.level.id;
    const { mode } = stepSection(sim, input, { keys: frame.keys }, trace.length);
    trace.push(frame);
    mount.advanced();
    const changed = from !== sim.level.id;
    if (changed) {
      if (!frame.keys.includes("KeyG")) throw new Error("Unexpected course transition");
      if (from === "keep") gates.push(sim.level.id);
      else portals.push(from);
      mount.transition(from);
    }
    if (sim.level.id === "crown" && sim.checkpointRank) checkpoints.add(sim.checkpointRank);
    if (sim.mode === "crest" && mode !== "crest") {
      const id = sim.crestId;
      if (!id || seen.has(id)) throw new Error("Duplicate or missing award");
      seen.add(id);
      awards.push({ id, tick: trace.length });
      mount.draw();
      await waitFor("durable " + id, () => sim.durableFound.has(id));
    }
    // Keep play ticks deterministic while giving the UI, renderer, art loader
    // and save adapter real event boundaries. Performance sampling comes later.
    if (changed || frame.command || mode !== sim.mode || trace.length % 24 === 0) {
      await present();
      await paint();
    }
  }
  if (!revisit) {
    // The browser owns Start. Spend the first tick on the captured title and
    // activate its real button at the same boundary as the authored Enter.
    if (route.tickInputs[0].keys.join() !== "Enter") throw new Error("Missing title activation");
    await advance(route.tickInputs[0]);
    await click("start");
    if (sim.mode !== "play") throw new Error("Start was not accepted");
    await present();
    for (const frame of route.tickInputs.slice(1)) await advance(frame);
  }
  const prefix = trace.length;
  for (const frame of crownTraversal(sim, revisit)) await advance(frame);
  await present();
  await waitFor("settled Save V2", () => {
    const { verified, pending, durable } = campaign.session.view();
    return verified && !Object.keys(pending).length && !!durable?.completed && durable.stars.length === 16;
  });
  const { pending, verified, durable } = campaign.session.view();
  return {
    result: sim.snapshot(), expected: route.expected, awards, portals, gates, checkpoints: [...checkpoints],
    displays, ticks: trace.length, prefix, finish: route.finish, startSave: revisit ? "complete" : null,
    pending, verified, durable, identity: boot.summary, mounted: true,
    content: contentFingerprint(context), inputs: replayDigest(trace.slice(0, prefix)),
    finishTicks: trace.slice(prefix), traceDigest: replayDigest(trace),
  };
}
