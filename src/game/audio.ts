import { create } from "zustand";
import { createCues } from "@/game/cues";
import { createFoley } from "@/game/foley";
import { soundscape } from "@/game/soundscape";
import { useScenery } from "@/game/scenery";
import type { Fx } from "@/game/sim";
import type { Level } from "@/game/levels";
import { createScore, type Track } from "@/game/music";
import { DEFAULT_MIX, loadMix, saveMix, silenceReason, type SoundMix } from "@/game/sound-mix";
import type { Hud } from "@/game/store";
import { createVoice } from "@/game/story/voice";

type Status = "idle" | "blocked" | "running" | "unavailable";
/** Where channel levels persist: V1's mix record by default, or an M3 session's Save V2 settings. */
export type MixStore = { load(): { mix: SoundMix; warning: string | null }; save(mix: SoundMix): string | null };
const v1Mix: MixStore = { load: () => loadMix(), save: (mix) => saveMix(mix) };
let mixStore: MixStore = v1Mix;
type SoundState = { mix: SoundMix; warning: string | null; status: Status; musicFailed: boolean };
export const useSound = create<SoundState>(() => ({
  mix: DEFAULT_MIX, warning: null, status: "idle", musicFailed: false,
}));

let ctx: AudioContext | null = null;
let graph: ReturnType<typeof connect> | null = null;
let muted = false;
let volume = 1;
let backgroundSuspended = false;
let track: Track | null = null;
let area: Hud["courseId"] | null = null;
let duck = false;
let talking = false;
let testUntil = 0;

function connect(context: AudioContext) {
  const { mix } = useSound.getState();
  const master = context.createGain();
  master.gain.value = muted ? 0 : volume;
  master.connect(context.destination);
  const bus = (level: number) => {
    const gain = context.createGain();
    gain.gain.value = level;
    gain.connect(master);
    return gain;
  };
  const effects = bus(mix.effects);
  const music = bus(mix.music);
  const score = createScore(context, music, () => useSound.setState({ musicFailed: true }));
  const foley = createFoley(context, effects);
  return { master, effects, music, score, foley, ambient: soundscape(context, effects), voice: createVoice(context, effects, setTalking) };
}

function detach() {
  testUntil = 0;
  graph?.voice.stop();
  graph?.master.disconnect();
  graph?.ambient.fade();
  void graph?.score.select(null);
  void graph?.foley.select(null);
  graph = null;
}

function canPlay() {
  return ctx?.state === "running" && !backgroundSuspended && document.visibilityState !== "hidden"
    && !muted && volume > 0;
}

export const sfx = createCues((channel) => {
  if (!ctx || !graph || !canPlay() || !useSound.getState().mix[channel]) return null;
  return { context: ctx, output: graph[channel] };
}, (soft, weight) => graph?.foley.impact(soft, weight) ?? false);

/** The music makes room for a crest card, and a little less for somebody talking. */
function musicLevel() {
  return useSound.getState().mix.music * (duck ? 0.24 : talking ? 0.5 : 1);
}

function setTalking(on: boolean) {
  talking = on;
  // Come back slowly, so the music doesn't pump between one line and the next.
  if (ctx) graph?.music.gain.setTargetAtTime(musicLevel(), ctx.currentTime, on ? 0.12 : 0.4);
}

/** Say a recorded line in place of the last. It follows Effects, the master volume and Mute. */
export function speak(clip: Promise<ArrayBuffer>) {
  if (canPlay() && useSound.getState().mix.effects) void graph?.voice.say(clip);
  else hush();
}

export function hush() {
  graph?.voice.stop();
}

function syncOutput() {
  if (!ctx || !graph) return;
  const { mix } = useSound.getState();
  const now = ctx.currentTime;
  graph.master.gain.setTargetAtTime(muted ? 0 : volume, now, 0.006);
  graph.effects.gain.setTargetAtTime(mix.effects, now, 0.006);
  graph.music.gain.setTargetAtTime(musicLevel(), now, 0.025);
  void graph.score.select(canPlay() && mix.music ? track : null);
  void graph.foley.select(canPlay() && mix.effects ? area : null);
  if (!area || !canPlay() || !mix.effects) graph.ambient.fade();
}

export function placeListener(level: Level, pos: { x: number; y: number; z: number },
  time: number, events: readonly Fx[], radius: number) {
  if (!graph || area !== level.id || !canPlay() || !useSound.getState().mix.effects) return;
  if (useScenery.getState().soundscape) graph.ambient.listen(area, pos, time, events, radius);
  else graph.ambient.fade();
  if (area !== "keep") return;
  const pool = level.props.find((prop) => prop.k === "fountain");
  if (pool) graph.foley.distance(Math.hypot(pos.x - pool.x, pos.y - pool.y, pos.z - pool.z));
}

export function setAudioScene(hud: Pick<Hud, "mode" | "courseId" | "pendingConfirm" | "error">) {
  const { mode, courseId, pendingConfirm, error } = hud;
  const active = !pendingConfirm && !error && (mode === "play" || mode === "crest");
  const next = active && (courseId === "keep" || courseId === "meadow") ? courseId : null;
  const location = active && mode === "play" ? courseId : null;
  if (next === track && location === area && duck === (mode === "crest")) return;
  if (next && next !== track) useSound.setState({ musicFailed: false });
  track = next;
  area = location;
  duck = mode === "crest";
  syncOutput();
}

export function setChannel(channel: keyof SoundMix, level: number) {
  if (!Number.isFinite(level)) return;
  const mix = { ...useSound.getState().mix, [channel]: Math.max(0, Math.min(level, 1)) };
  useSound.setState({ mix, warning: mixStore.save(mix) });
  syncOutput();
}

export function setMuted(next: boolean) {
  muted = next;
  syncOutput();
}

export function isMuted() {
  return muted;
}

export function setVolume(next: number) {
  if (!Number.isFinite(next)) throw new RangeError("Volume must be finite.");
  volume = Math.min(1, Math.max(0, next));
  syncOutput();
}

export function getVolume() {
  return volume;
}

/** Read-only QA sample. Does not create or resume audio. */
export function audioDebug() {
  return { state: ctx?.state ?? "not-created", muted, currentTime: ctx?.currentTime ?? null };
}

function onStateChange() {
  if (!ctx || backgroundSuspended) return;
  const status = ctx.state === "running" ? "running" : "blocked";
  // A device interruption can suspend the clock even while the page stays visible.
  if (status === "blocked" && useSound.getState().status === "running") detach();
  if (status === "running" && !graph) graph = connect(ctx);
  if (status !== useSound.getState().status) useSound.setState({ status });
  syncOutput();
  if (status === "running" && testUntil) {
    if (performance.now() < testUntil) sfx.test();
    testUntil = 0;
  }
}

export function suspendAudioForBackground() {
  if (backgroundSuspended) return;
  backgroundSuspended = true;
  // Disconnect before suspending the clock so old transients cannot leak into the next session.
  detach();
  if (ctx && ctx.state !== "closed") void ctx.suspend().catch(() => {});
}

export function resumeAudioFromBackground() {
  unlock({ enteringPlay: true });
}

export function unlock({ enteringPlay = false } = {}) {
  if (typeof window === "undefined" || document.visibilityState === "hidden") return;
  if (backgroundSuspended && !enteringPlay) return;
  const wasHidden = backgroundSuspended;
  backgroundSuspended = false;
  if (silenceReason(muted, volume, useSound.getState().mix)) return;
  try {
    if (!ctx || ctx.state === "closed") {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) {
        useSound.setState({ status: "unavailable" });
        return;
      }
      detach();
      ctx = new AC();
      ctx.addEventListener("statechange", onStateChange);
    }
    graph ??= connect(ctx);
    // Always pair a queued background suspend with resume, even if state still reads running.
    if (wasHidden || ctx.state !== "running") {
      void ctx.resume().then(onStateChange, onStateChange);
    }
    onStateChange();
  } catch {
    useSound.setState({ status: "unavailable" });
  }
}

/** Explicit preview only. A pending controller activation must never queue a later chime. */
export function testSound() {
  if (silenceReason(muted, volume, useSound.getState().mix)) return;
  unlock({ enteringPlay: true });
  if (canPlay()) sfx.test();
  else if (window.navigator?.userActivation?.isActive) testUntil = performance.now() + 600;
}

export function installAudio(store: MixStore = v1Mix) {
  mixStore = store;
  useSound.setState({ ...store.load(), status: "idle", musicFailed: false });
  const retry = (event: Event) => {
    // Menu buttons unlock on click. Changing the action during pointerdown could mute on release.
    if (area && event.isTrusted && !backgroundSuspended && useSound.getState().status === "blocked") unlock();
  };
  const events = ["keydown", "pointerdown", "pointerup", "touchend", "click"];
  for (const name of events) window.addEventListener(name, retry, true);
  return () => {
    for (const name of events) window.removeEventListener(name, retry, true);
    detach();
    ctx?.removeEventListener("statechange", onStateChange);
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {});
    ctx = null;
    backgroundSuspended = false;
    track = null;
    area = null;
    duck = false;
    mixStore = v1Mix;
  };
}
