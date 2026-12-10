import type { Sim } from "@/game/sim";
import { TUNE } from "@/game/sim";
import type { Snapshot } from "@/game/diagnostics";
import type { World } from "@/game/render";

export type OverlapEpisode = {
  course: string; solid: number; firstTick: number; lastTick: number;
  peakDepth: number; firstPosition: { x: number; y: number; z: number };
  lastPosition: { x: number; y: number; z: number };
};
export type RouteEvent = { tick: number; kind: string; detail: string };
export type ResourceSample = {
  frame: number; tick: number; course: string; mode: string;
  counts: ReturnType<World["renderCounts"]>; camera?: ReturnType<World["cameraDebug"]>;
  audio?: { state: string; muted: boolean; currentTime: number | null };
};
export type FrameSample = {
  frame: number; tick: number; course: string; mode: string;
  rawMs: number; simulatedTicks: number; discardedMs: number; simCpuMs: number; renderCpuMs: number;
};
type TransitionSample = {
  tick: number; from: string; to: string; reason: "gate" | "restart" | "hub";
  firstVisitThisMount: boolean; worldLoadMs: number; startMs: number;
};
export const MAX_DIAGNOSTIC_FRAMES = 300_000;
const MAX_ROUTE_EVENTS = 100_000;
const MAX_OVERLAPS = 20_000;

function distribution(samples: number[]) {
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (p: number) => sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];
  return { n: sorted.length, p50: at(.5), p95: at(.95), p99: at(.99), max: sorted[sorted.length - 1] };
}

export function createRouteTrace(threshold = .05) {
  if (!Number.isFinite(threshold) || threshold < 0) throw new Error("invalid penetration threshold");
  const events: RouteEvent[] = [];
  const episodes: OverlapEpisode[] = [];
  const active = new Map<string, OverlapEpisode>();
  let previous: Snapshot | null = null;
  let truncated = false;
  let lastTick = 0;
  const emit = (event: RouteEvent) => {
    if (events.length < MAX_ROUTE_EVENTS) events.push(event); else truncated = true;
  };
  const close = (key: string) => {
    const episode = active.get(key);
    if (!episode) return;
    active.delete(key);
    if (episodes.length < MAX_OVERLAPS) episodes.push(episode); else truncated = true;
  };
  return {
    observe(sim: Sim, tick: number) {
      lastTick = tick;
      const current = sim.snapshot();
      if (!previous) emit({ tick, kind: "initial", detail: current.course + "/" + current.mode });
      else {
        if (previous.course !== current.course) emit({ tick, kind: "course", detail: previous.course + " -> " + current.course });
        if (previous.mode !== current.mode) emit({ tick, kind: "mode", detail: previous.mode + " -> " + current.mode });
        for (const id of current.found) if (!previous.found.includes(id)) emit({ tick, kind: "crest", detail: id });
        if (previous.health !== current.health) emit({ tick, kind: "health", detail: previous.health + " -> " + current.health });
        if (previous.reds !== current.reds) emit({ tick, kind: "reds", detail: previous.reds + " -> " + current.reds });
        if (previous.action !== current.action) emit({ tick, kind: "action", detail: previous.action + " -> " + current.action });
        if (previous.support !== current.support) emit({ tick, kind: "support", detail: previous.support + " -> " + current.support });
        if (previous.wall !== current.wall) emit({ tick, kind: "wall", detail: previous.wall + " -> " + current.wall });
        if (JSON.stringify(previous.checkpoint) !== JSON.stringify(current.checkpoint)) emit({ tick, kind: "checkpoint", detail: JSON.stringify(current.checkpoint) });
        if (previous.saveWarning !== current.saveWarning) emit({ tick, kind: "save", detail: current.saveWarning ?? "warning cleared" });
      }
      previous = current;
      const seen = new Set<string>();
      if (sim.mode === "play") {
        const p = sim.player.pos;
        for (const [solid, c] of sim.colliders.entries()) {
          const dx = Math.min(p.x + TUNE.halfX, c.maxX) - Math.max(p.x - TUNE.halfX, c.minX);
          const dy = Math.min(p.y + TUNE.halfY, c.maxY) - Math.max(p.y - TUNE.halfY, c.minY);
          const dz = Math.min(p.z + TUNE.halfX, c.maxZ) - Math.max(p.z - TUNE.halfX, c.minZ);
          const depth = Math.min(dx, dy, dz);
          if (depth <= threshold) continue;
          const key = current.course + ":" + solid;
          seen.add(key);
          const prior = active.get(key);
          if (prior) {
            prior.lastTick = tick;
            prior.lastPosition = { ...p };
            prior.peakDepth = Math.max(prior.peakDepth, depth);
          } else active.set(key, { course: current.course, solid, firstTick: tick, lastTick: tick, peakDepth: depth, firstPosition: { ...p }, lastPosition: { ...p } });
        }
      }
      for (const key of [...active.keys()]) if (!seen.has(key)) close(key);
    },
    report() {
      return {
        threshold, lastTick, truncated, events: structuredClone(events),
        overlapEpisodes: structuredClone([...episodes, ...active.values()]).sort((a, b) => a.firstTick - b.firstTick || a.solid - b.solid),
        activeOverlapCount: active.size,
        final: previous ? structuredClone(previous) : null,
      };
    },
  };
}

export function createSessionDiagnostics(captureRoute = false, frameLimit = MAX_DIAGNOSTIC_FRAMES) {
  if (!Number.isInteger(frameLimit) || frameLimit < 1 || frameLimit > MAX_DIAGNOSTIC_FRAMES) throw new Error("invalid frame limit");
  const frames: FrameSample[] = [];
  const resources: ResourceSample[] = [];
  const route = captureRoute ? createRouteTrace() : null;
  const interruptions: { frame: number; tick: number; kind: string }[] = [];
  const transitions: (TransitionSample & { firstSubmissionMs: number | null; superseded: boolean })[] = [];
  let pending: TransitionSample | null = null;
  let seenFrames = 0;
  let droppedFrames = 0;
  let truncated = false;
  return {
    tick(sim: Sim, tick: number) { route?.observe(sim, tick); },
    transitionLoaded(sample: TransitionSample) {
      if (pending) {
        if (transitions.length < 1000) transitions.push({ ...pending, firstSubmissionMs: null, superseded: true });
        else truncated = true;
      }
      pending = sample;
    },
    transitionRendered(nowMs: number) {
      if (!pending) return;
      if (transitions.length < 1000) transitions.push({ ...pending, firstSubmissionMs: Math.max(0, nowMs - pending.startMs), superseded: false });
      else truncated = true;
      pending = null;
    },
    interrupt(kind: string, tick: number) {
      if (interruptions.length < 1000) interruptions.push({ frame: seenFrames, tick, kind }); else truncated = true;
    },
    frame(sample: Omit<FrameSample, "frame">, sampleResources: () => Omit<ResourceSample, "frame">) {
      seenFrames++;
      if (frames.length >= frameLimit) { droppedFrames++; return; }
      frames.push({ frame: seenFrames, ...sample });
      // One sample at start, on course/mode change, and every 120 rendered frames.
      const last = resources.at(-1);
      if (!last || last.course !== sample.course || last.mode !== sample.mode || seenFrames - last.frame >= 120) {
        if (resources.length < 10_000) {
          try { resources.push({ frame: seenFrames, ...sampleResources() }); }
          catch { truncated = true; }
        } else truncated = true;
      }
    },
    report() {
      const play = frames.filter((frame) => frame.mode === "play");
      const courses = [...new Set(play.map((frame) => frame.course))].map((course) => {
        const rows = play.filter((frame) => frame.course === course);
        return { course, rawFrameMs: distribution(rows.map((frame) => frame.rawMs)), simCpuMs: distribution(rows.map((frame) => frame.simCpuMs)), renderCpuMs: distribution(rows.map((frame) => frame.renderCpuMs)) };
      });
      const routeReport = route?.report() ?? null;
      return {
        version: 1, captureRoute, seenFrames, droppedFrames, truncated: truncated || droppedFrames > 0 || Boolean(routeReport?.truncated),
        units: "milliseconds; CPU wall time, not GPU execution time",
        totalObservedFrameMs: frames.reduce((sum, f) => sum + f.rawMs, 0),
        discardedSimulationMs: frames.reduce((sum, f) => sum + f.discardedMs, 0),
        rawFrameMs: distribution(frames.map((frame) => frame.rawMs)),
        playFrameMs: distribution(play.map((frame) => frame.rawMs)), courses,
        frames: structuredClone(frames), resources: structuredClone(resources),
        interruptions: structuredClone(interruptions), route: routeReport,
        transitions: structuredClone(pending ? [...transitions, { ...pending, firstSubmissionMs: null, superseded: false }] : transitions),
      };
    },
  };
}
