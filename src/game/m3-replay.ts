/** Node verifier for the Save V2 campaign. The sim, save queue, writer,
 * upgrade watch and ending director are real. Only storage and drawing are
 * local substitutes. Browser checks independently exercise both boundaries. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { PerspectiveCamera } from "three";
import { m3Campaign } from "@/game/content/campaign";
import { buildIntegratedContext } from "@/game/content/review-context";
import type { Snapshot } from "@/game/diagnostics";
import { Input } from "@/game/input";
import "@/game/m2-test-fixture"; // The Node Input host (empty window/document event targets).
import { openCampaign, type OpenCampaign } from "@/game/m3-persistence";
import { replayOrigin, type Effect, type Fault, type Raw } from "@/game/m3-replay-storage";
import { stepSection } from "@/game/m3-route-runner";
import { campaignTrips, crownTraversal, journeys, revisitCrown, sectionTicks, type Journey, type SectionTick } from "@/game/m3-routes";
import type { World } from "@/game/render";
import { contentFingerprint, M3_RECORDING_VERSION, MAX_RECORD_EVENTS, MAX_RECORD_BYTES, type M3Boundary } from "@/game/replay-recording";
import type { SessionEvent } from "@/game/save-events";
import { SAVE_KEY } from "@/game/save";
import { initialSettingsV2, V2_KEY, type LegacySignal, type M3Definition, type SaveV2 } from "@/game/save-v2";
import { CONTACT_TUNE, HAZARD_TUNE, MOVEMENT_RULES, Sim } from "@/game/sim";
import { useHud } from "@/game/store";
import { directViews } from "@/game/view-director";
import { useViewing, type ViewKind } from "@/game/viewing";

export { journeys };
export const sha = (data: unknown) => createHash("sha256").update(JSON.stringify(data)).digest("hex");
type Step =
  | { type: "open" | "reload" }
  | { type: "tick"; frame: SectionTick }
  | { type: "menu"; command: "toggleMute" | "retrySave" | "credits" | "exit" }
  | { type: "deliver"; id: string }
  | { type: "fault"; fault: Fault }
  | { type: "observe"; signal: LegacySignal }
  | { type: "legacy"; value: string | null }
  | { type: "replace"; value: string | null };
type Origin = ReturnType<typeof replayOrigin>;
type Receipt = Awaited<ReturnType<Origin["deliver"]>>;
type Boundary = M3Boundary & {
  action: Step; session?: SessionEvent[]; effects?: Effect[]; receipt?: Receipt;
  award?: string; display?: ViewKind; saved?: number; transition?: string; portal?: boolean;
  checkpoint?: number; recovery?: number; red?: string; prompt?: string | null;
  persistence?: ReturnType<OpenCampaign["session"]["view"]> & { outstanding: string[] };
};
type Interruption = { generation: number; outstanding: string[]; bytes: string | null };
export type M3Recording = {
  manifestVersion: typeof M3_RECORDING_VERSION; tickHz: 60; fingerprint: string; digest: string;
  start: { raw: Raw; save: SaveV2 | null; settings: SaveV2["settings"] };
  events: Boundary[]; interruptions: Interruption[];
  result: "resolved" | "inconclusive" | "pending";
  end: { hash: string; snapshot: Snapshot; raw: string | null; save: SaveV2 | null; outstanding: string[] };
};

const keys = new Set(["Enter", "KeyW", "KeyA", "KeyS", "KeyD", "KeyE", "KeyQ", "KeyG", "KeyF", "ShiftLeft", "Space"]);
const legalFrame = ({ keys: codes, command }: SectionTick) => Array.isArray(codes) &&
  codes.every(k => keys.has(k)) && new Set(codes).size === codes.length &&
  (!command || (!codes.length && ["continue", "return", "confirm", "stay", "retry-save"].includes(command)));

function matchesStored(raw: string | null, durable: SaveV2 | null) {
  if (raw === null) return !durable || durable.revision === 0;
  try { return !!durable && durable.revision > 0 && isDeepStrictEqual(JSON.parse(raw), durable); }
  catch { return false; }
}

export async function recorder(seed: Raw = {}) {
  const context = buildIntegratedContext(), origin = replayOrigin(seed);
  const startRaw = { ...origin.raw };
  const events: Boundary[] = [], interruptions: Interruption[] = [];
  const unanswered = new Set<string>();
  let sim: Sim, campaign: OpenCampaign, input: Input, views: ReturnType<typeof directViews>;
  let signal: ((event: LegacySignal) => void) | undefined;
  let guarded = false, generation = 0, tick = 0, cursor = 0;
  let chain = "";
  let fingerprint = "";
  let start: M3Recording["start"];
  const state = () => campaign.session.view();
  const view = () => useViewing.getState().mode;
  const dispose = () => { campaign?.dispose(); input?.dispose(); views?.dispose(); };

  async function mount() {
    assert.equal(signal, undefined);
    generation++;
    tick = cursor = 0;
    origin.beginLoad(generation);
    campaign = await openCampaign(origin.storage, m3Campaign as M3Definition, {
      listen(fn) { signal = fn; return () => { signal = undefined; }; },
      guardDeparture() { guarded = true; return () => { guarded = false; }; },
    }, generation, origin.delivery);
    const save = campaign.port.initial;
    assert.equal(campaign.port.blocked, null, "Invalid recording start");
    origin.loaded(!campaign.port.blocked);
    if (generation === 1) {
      start = { raw: startRaw, save, settings: save?.settings ?? initialSettingsV2() };
      fingerprint = sha({
        version: M3_RECORDING_VERSION, hz: 60, campaign: context.campaign,
        levels: context.boundOrder.map(id => context.levels[id]), attempts: context.attempts,
        content: contentFingerprint(false, context), controls: ["smart", ...keys],
        rules: [MOVEMENT_RULES, CONTACT_TUNE, HAZARD_TUNE], start,
      });
      chain = fingerprint;
    }
    input = new Input();
    sim = new Sim(campaign.port, "smart", context);
    const lens = new PerspectiveCamera(52, 1.6, .12, 240);
    const world = { camera: lens, sync() {}, linger() {}, render() {} } as unknown as World;
    views = directViews(world, sim, () => input.cancelAll(), () => false);
  }

  // Hash the actual boundary, including unanswered requests and the pending
  // warning/choice token. The independent terminal hash ignores timing history.
  const stateHash = () => sha({
    sim: sim.replayState(), view: view(), state: state(), outstanding: origin.ids(), raw: origin.raw,
    guarded, ambiguous: origin.ambiguous(), fault: origin.faultState(), watch: campaign.watch.state(),
  });
  async function act(action: Step) {
    assert.ok(events.length < MAX_RECORD_EVENTS);
    const oldMode = sim?.mode, oldCourse = sim?.level.id, oldView = view();
    const oldRank = sim?.checkpointRank, health = sim?.player.health, reds = sim?.reds;
    const prompt = useHud.getState().prompt;
    const detail: Partial<Boundary> = {};
    switch (action.type) {
      case "open":
        assert.equal(generation, 0);
        await mount();
        break;
      case "reload": {
        const outstanding = origin.ids();
        assert.deepEqual(outstanding, [...unanswered], "Interrupted request has no submission");
        if (outstanding.length) interruptions.push({ generation, outstanding, bytes: origin.raw[V2_KEY] });
        unanswered.clear();
        dispose();
        await origin.discard();
        assert.deepEqual(campaign.session.drain(), []);
        assert.equal(guarded, false);
        await mount();
        break;
      }
      case "fault": origin.fault(action.fault); break;
      case "observe": signal?.(action.signal); break;
      case "legacy": origin.raw[SAVE_KEY] = action.value; break;
      case "replace": origin.raw[V2_KEY] = action.value; break;
      case "deliver":
        detail.receipt = await origin.deliver(action.id);
        assert.equal(campaign.drain(sim).length, 1, "Delivery did not produce exactly one outcome");
        break;
      case "menu": {
        const controls = useViewing.getState().controls!;
        campaign.session.command(action.command);
        switch (action.command) {
          case "toggleMute": sim.toggleMute(); break;
          case "retrySave": sim.retrySave(); break;
          case "credits": assert.equal(view(), "victory"); controls.credits(); break;
          case "exit": assert.ok(view()); controls.exit(); break;
          default: throw Error("Unknown menu command");
        }
        break;
      }
      case "tick": {
        assert.ok(legalFrame(action.frame), "Invalid input");
        assert.equal(view(), null, "Input during presentation");
        if (action.frame.command) campaign.session.command(action.frame.command);
        stepSection(sim, input, action.frame, tick++);
        campaign.session.tick();
        views.celebrate();
        if (oldMode !== "crest" && sim.mode === "crest") detail.award = sim.crestId!;
        if (oldCourse !== sim.level.id) {
          detail.transition = oldCourse + ">" + sim.level.id;
          detail.portal = oldCourse !== "keep" && action.frame.keys.includes("KeyG");
          detail.prompt = prompt;
        }
        if (sim.checkpointRank > oldRank) detail.checkpoint = sim.checkpointRank;
        if (sim.player.health < health) detail.recovery = sim.checkpointRank;
        if (sim.reds > reds) detail.red = sim.level.id + ":" + sim.reds;
        break;
      }
      default: throw Error("Unknown replay action");
    }
    if (view() !== oldView && view()) { detail.display = view()!; detail.saved = sim.durableFound.size; }
    const session = campaign.session.events().slice(cursor);
    cursor += session.length;
    if (session.length) detail.session = session;
    const effects = origin.effects();
    // Account independently for every submission, physical effect, callback
    // and interruption before hashing a boundary. Do not certify orphan IO
    // merely because two executions omitted the same event.
    if (effects.length || detail.receipt || session.some(e => e.kind === "request")) {
      const mounting = action.type === "open" || action.type === "reload";
      const submissions = session.flatMap(s => s.kind === "request" ? [s.requestId] : []);
      assert.deepEqual(effects.filter(e => e.kind === "load").map(e => e.id), mounting ? [generation + ".0"] : []);
      assert.deepEqual(effects.filter(e => e.kind !== "load").map(e => e.id), submissions);
      for (const id of submissions) {
        assert.ok(id.startsWith(generation + ".") && !unanswered.has(id));
        unanswered.add(id);
      }
      const outcomes = session.flatMap(s => s.kind === "outcome" ? [s.requestId] : []);
      assert.deepEqual(outcomes, detail.receipt ? [detail.receipt.id] : []);
      if (detail.receipt) {
        assert.ok(unanswered.delete(detail.receipt.id));
        assert.equal(detail.receipt.confirmation.length, Number(detail.receipt.verified));
      }
      assert.deepEqual(origin.ids(), [...unanswered]);
    }
    if (effects.length) detail.effects = effects;
    if (effects.length || detail.receipt) detail.persistence = { ...state(), outstanding: origin.ids() };
    const event = { seq: events.length + 1, tick, generation, action, ...detail };
    chain = sha([chain, event, stateHash()]);
    events.push({ ...event, after: chain });
  }
  const deliver = (id: string) => act({ type: "deliver", id });
  async function flush() {
    for (let i = 0; origin.ids().length; i++) {
      assert.ok(i < 64, "Runaway reconciliation");
      await deliver(origin.ids()[0]);
    }
  }
  const reload = async () => { await act({ type: "reload" }); await flush(); };
  async function play(frames: Iterable<SectionTick>, settle = true) {
    for (const frame of frames) {
      await act({ type: "tick", frame });
      if (settle && origin.ids().length) await flush();
    }
  }
  function finish(): M3Recording {
    const outstanding = origin.ids(), { durable: save, pending, warnings } = state();
    assert.deepEqual(outstanding, [...unanswered]);
    return {
      manifestVersion: M3_RECORDING_VERSION, tickHz: 60, fingerprint, digest: chain, start,
      events: [...events], interruptions: [...interruptions],
      result: origin.ambiguous() ? "inconclusive" : outstanding.length || warnings.length ||
        Object.keys(pending).length || origin.faultState() ? "pending" :
          matchesStored(origin.raw[V2_KEY], save) ? "resolved" : "inconclusive",
      end: { hash: stateHash(), snapshot: sim.snapshot(), raw: origin.raw[V2_KEY], save, outstanding },
    };
  }
  try {
    await act({ type: "open" });
    await flush();
    return {
      get sim() { return sim; }, get length() { return events.length; }, get last() { return events.at(-1)!; },
      ids: origin.ids, act, play, deliver, flush, state, reload, finish, dispose, view,
    };
  } catch (e) { dispose(); throw e; }
}

export async function replayM3(trace: M3Recording) {
  assert.equal(trace.manifestVersion, M3_RECORDING_VERSION);
  assert.equal(trace.tickHz, 60);
  assert.ok(trace.events.length <= MAX_RECORD_EVENTS && Buffer.byteLength(JSON.stringify(trace)) <= MAX_RECORD_BYTES);
  const r = await recorder(trace.start.raw);
  try {
    const initial = r.finish();
    assert.equal(trace.fingerprint, initial.fingerprint, "Stale campaign, controls or initial data");
    assert.deepEqual(trace.start, initial.start);
    for (const event of initial.events) assert.deepEqual(trace.events[event.seq - 1], event);
    for (let i = initial.events.length; i < trace.events.length; i++) {
      const expected = trace.events[i];
      assert.equal(expected.seq, i + 1);
      await r.act(expected.action);
      assert.deepEqual(r.last, expected, "M3 replay diverged at event " + expected.seq);
    }
    const result = r.finish();
    assert.equal(trace.digest, result.digest);
    assert.equal(trace.events.length, result.events.length);
    assert.deepEqual(trace.interruptions, result.interruptions);
    assert.deepEqual(trace.end, result.end);
    assert.equal(trace.result, result.result);
    return result;
  } finally { r.dispose(); }
}

/** Capture inputs as played, including the phase-dependent jumps. Replay
 * consumes these ticks, never the generator or the stored expectations. */
export async function recordJourney(name: Journey) {
  const route = campaignTrips(name);
  const r = await recorder();
  const menu = (command: "credits" | "exit") => r.act({ type: "menu", command });
  async function travel(frames: Iterable<SectionTick>) {
    for (const frame of frames) {
      // A return only asks about reds that are still unfinished.
      if (frame.command === "confirm" && !r.sim.pendingConfirm) continue;
      await r.play([frame]);
      if (r.view() === "complete") await menu("exit");
      if (r.view() === "reveal") {
        await menu("exit");
        assert.equal(r.view(), "victory");
        await menu("credits");
        await menu("exit");
        if (r.view() === "complete") await menu("exit");
      }
    }
  }
  async function trips(legs: typeof route.before) {
    for (const { id, frames } of legs) {
      const count = r.sim.found.size;
      await travel(frames);
      assert.equal(r.sim.level.id, "keep", "Return after " + id);
      assert.equal(r.sim.durableFound.size, count + 1);
      assert.ok(r.sim.durableFound.has(id), "Missing " + id);
    }
  }
  try {
    await trips(route.before);
    assert.equal(r.sim.durableFound.size, name === "completionist" ? 15 : 12);
    await travel(crownTraversal(r.sim, false, { card: name !== "completionist", miss: name === "mixed" }));
    assert.ok(r.sim.durableFound.has("crown-finale"));
    assert.equal(r.finish().result, "resolved");
    await r.reload();
    await travel(sectionTicks([1, "Enter"]));
    await trips(route.after);
    assert.equal(r.sim.durableFound.size, 16);
    const full = r.finish().end.raw;
    await travel(revisitCrown);
    await travel(crownTraversal(r.sim, true));
    assert.equal(r.sim.level.id, "keep");
    assert.equal(r.finish().end.raw, full);
    await r.reload();
    const trace = r.finish();
    assert.equal(trace.end.raw, full);
    assert.deepEqual(trace.events.flatMap(e => e.display ?? []), ["reveal", "victory", "credits", "complete"]);
    assert.equal(trace.result, "resolved");
    return trace;
  } finally { r.dispose(); }
}
