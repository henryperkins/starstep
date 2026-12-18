import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_MIX, MIX_KEY, loadMix, saveMix, silenceReason } from "@/game/sound-mix";
import { DEFAULT_PREFS, PREFS_KEY } from "@/game/prefs";
import { SAVE_KEY } from "@/game/save";
import { createScore, type Track } from "@/game/music";
import { createFoley } from "@/game/foley";
import { soundscape } from "@/game/soundscape";
import {
  audioDebug, installAudio, resumeAudioFromBackground, setAudioScene, setMuted, setVolume,
  sfx, suspendAudioForBackground, testSound, unlock, useSound,
} from "@/game/audio";

test("music and effects round-trip independently without changing v1 preferences or progress", () => {
  const old = [[PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFS, volume: 0 })], [SAVE_KEY, "progress"]] as const;
  const memory = new Map<string, string>(old);
  const storage = () => ({
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, raw: string) => { memory.set(key, raw); },
  });
  assert.deepEqual(loadMix(storage), { mix: DEFAULT_MIX, warning: null });
  assert.equal(memory.size, 2);
  for (const mix of [{ music: 0, effects: 0.45 }, { music: 0.65, effects: 0 }]) {
    assert.equal(saveMix(mix, storage), null);
    assert.deepEqual(loadMix(storage), { mix, warning: null });
  }
  for (const [key, raw] of old) assert.equal(memory.get(key), raw);
  assert.equal(memory.size, 3);
});

test("damaged, future, non-finite and unavailable mixes stay session-only", () => {
  for (const raw of ["{", "null", '{"v":2,"music":1,"effects":1}', '{"v":1,"music":0}', '{"v":1,"music":1e999,"effects":0}']) {
    let writes = 0;
    const storage = () => ({
      getItem(key: string) { assert.equal(key, MIX_KEY); return raw; },
      setItem() { writes++; },
    });
    assert.ok(loadMix(storage).warning);
    assert.ok(saveMix(DEFAULT_MIX, storage));
    assert.equal(writes, 0);
  }
  assert.ok(saveMix(DEFAULT_MIX, () => undefined));
  assert.ok(saveMix(DEFAULT_MIX, () => { throw new Error("blocked"); }));
  assert.ok(saveMix(DEFAULT_MIX, () => ({ getItem: () => null, setItem() {} })));
  let value: string | null = null;
  const storage = () => ({ getItem: () => value, setItem: (_key: string, raw: string) => { value = raw; } });
  assert.ok(saveMix({ music: NaN, effects: 1 }, storage));
  assert.equal(value, null);
  assert.equal(saveMix({ music: -1, effects: 2 }, storage), null);
  assert.deepEqual(loadMix(storage).mix, { music: 0, effects: 1 });
});

test("zero master and both silent channels have actionable states distinct from mute", () => {
  const silent = { music: 0, effects: 0 };
  assert.equal(silenceReason(true, 1, DEFAULT_MIX), "muted");
  assert.equal(silenceReason(false, 0, DEFAULT_MIX), "master");
  assert.equal(silenceReason(false, 1, silent), "channels");
  assert.equal(silenceReason(false, 0.2, { music: 0, effects: 1 }), null);
  assert.equal(silenceReason(false, 1, { music: 1, effects: 0 }), null);
});

function scoreFixture() {
  const pending: Partial<Record<Track, (duration: number) => void>> = {};
  const loads: Track[] = [];
  const errors: Track[] = [];
  const starts: { start: number; end: number; offset: number }[] = [];
  const stops: number[] = [];
  const context = {
    currentTime: 10,
    createBufferSource: () => ({
      loop: false, loopStart: 0, loopEnd: 0, connect() {},
      start(_at: number, offset: number) {
        assert.equal(this.loop, true);
        starts.push({ start: this.loopStart, end: this.loopEnd, offset });
      },
      stop(at: number) { stops.push(at); },
    }),
    createGain: () => ({
      connect() {}, gain: { setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {} },
    }),
  };
  const score = createScore(context as unknown as AudioContext, {} as GainNode, (track) => errors.push(track),
    (track) => new Promise<AudioBuffer>((resolve, reject) => {
      loads.push(track);
      pending[track] = (duration) => duration ? resolve({ duration } as AudioBuffer) : reject(new Error("offline"));
    }));
  return { context, score, loads, pending, starts, stops, errors };
}

test("a late course decode cannot restart the old theme, overwrite a newer one or play under pause", async () => {
  const { score, loads, pending, starts, stops } = scoreFixture();
  const first = score.select("keep");
  const second = score.select("meadow");
  pending.meadow!(17.52);
  await second;
  pending.keep!(19.44);
  await first;
  await score.select("meadow");
  assert.equal(starts.length, 1);
  assert.equal(stops.length, 0);
  assert.ok(Math.abs(starts[0].end - starts[0].start - 17.28) < 0.00001);
  assert.ok(Math.abs(starts[0].offset - 0.12) < 0.00001);
  await score.select("keep");
  assert.equal(starts.length, 2);
  assert.equal(stops.length, 1);
  assert.deepEqual(loads, ["keep", "meadow"]);
  const paused = scoreFixture();
  const load = paused.score.select("keep");
  await paused.score.select(null);
  paused.pending.keep!(19.44);
  await load;
  assert.equal(paused.starts.length, 0);
});

test("resuming preserves the phrase across a loop boundary and a failed file can retry on re-entry", async () => {
  const { context, score, loads, pending, starts, stops, errors } = scoreFixture();
  const bad = score.select("keep");
  pending.keep!(0);
  await bad;
  assert.deepEqual(errors, ["keep"]);
  await score.select(null);
  const retry = score.select("keep");
  pending.keep!(19.44);
  await retry;
  context.currentTime += 20;
  await score.select(null);
  context.currentTime += 60;
  await score.select("keep");
  assert.deepEqual(loads, ["keep", "keep"]);
  assert.equal(stops.length, 1);
  assert.ok(Math.abs(starts[1].offset - 0.92) < 0.00001);
});

test("a first visit keeps the current music playing until the new area is decoded", async () => {
  const { context, score, pending, starts, stops } = scoreFixture();
  const first = score.select("keep");
  pending.keep!(19.44);
  await first;
  const next = score.select("meadow");
  context.currentTime += 1.2;
  assert.deepEqual(stops, [], "a slow load must not leave a gap");
  pending.meadow!(17.52);
  await next;
  assert.equal(starts.length, 2);
  assert.equal(stops.length, 1);
  assert.ok(stops[0] > context.currentTime, "outgoing and incoming tracks must overlap");
});

test("turning back during a load keeps one voice, and pausing cancels the pending change", async () => {
  const { score, starts, stops, pending } = scoreFixture();
  const first = score.select("keep");
  pending.keep!(19.44);
  await first;
  const next = score.select("meadow");
  await score.select("keep");
  assert.equal(starts.length, 1);
  assert.equal(stops.length, 0);
  const again = score.select("meadow");
  await score.select(null);
  pending.meadow!(17.52);
  await Promise.all([next, again]);
  assert.equal(starts.length, 1);
  assert.equal(stops.length, 1);
});

test("a suspended start drops gameplay cues, retries on input and stays silent after backgrounding until resume", () => {
  let attempts = 0, sources = 0, closed = 0;
  class BlockedContext extends EventTarget {
    state = "suspended";
    currentTime = 0;
    destination = {};
    createGain() {
      return { connect() {}, disconnect() {}, gain: { value: 1, setTargetAtTime() {} } };
    }
    createOscillator() { sources++; throw new Error("a blocked sound reached the source"); }
    createBufferSource() { sources++; throw new Error("a blocked sound reached the source"); }
    resume() {
      attempts++;
      if (attempts > 1) { this.state = "running"; this.dispatchEvent(new Event("statechange")); }
      return Promise.resolve();
    }
    suspend() { this.state = "suspended"; return Promise.resolve(); }
    close() { this.state = "closed"; closed++; return Promise.resolve(); }
  }
  const handlers = new Map<string, (event: Partial<Event>) => void>();
  const scope = {
    AudioContext: BlockedContext,
    addEventListener(name: string, handler: (event: Partial<Event>) => void) { handlers.set(name, handler); },
    removeEventListener(name: string) { handlers.delete(name); },
  };
  Object.assign(globalThis, { window: scope, document: { visibilityState: "visible" } });
  const cleanup = installAudio();
  try {
    assert.equal(audioDebug().state, "not-created");
    setVolume(0);
    testSound();
    assert.equal(audioDebug().state, "not-created");
    setVolume(1);
    unlock({ enteringPlay: true });
    assert.equal(useSound.getState().status, "blocked");
    sfx.jump("triple");
    sfx.coin();
    assert.equal(sources, 0);
    const scene = { courseId: "keep", pendingConfirm: null, error: null } as const;
    setAudioScene({ ...scene, mode: "pause" });
    handlers.get("pointerdown")!({ isTrusted: true });
    assert.equal(attempts, 1, "Enable sound must not turn into Mute before the click");
    setAudioScene({ ...scene, mode: "play" });
    handlers.get("keydown")!({ isTrusted: false });
    assert.equal(attempts, 1);
    setAudioScene({ ...scene, mode: "pause" });
    unlock();
    assert.equal(useSound.getState().status, "running");
    assert.equal(sources, 0, "recovery must not replay earlier cues");
    suspendAudioForBackground();
    setMuted(true);
    setMuted(false);
    unlock();
    sfx.jump("double");
    assert.equal(attempts, 2);
    assert.equal(audioDebug().state, "suspended");
    resumeAudioFromBackground();
    assert.equal(attempts, 3);
    assert.equal(audioDebug().state, "running");
    setMuted(true);
    sfx.star();
    assert.equal(sources, 0);
  } finally {
    cleanup();
    setMuted(false);
    setVolume(1);
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  }
  assert.equal(closed, 1);
  assert.equal(handlers.size, 0);
  assert.equal(audioDebug().state, "not-created");
});

test("the Ember forge ambience fades on pause or return and never stacks on reentry", () => {
  let now = 0;
  let starts = 0;
  const stops: number[] = [];
  const ctx = {
    get currentTime() { return now; },
    createBuffer: () => ({ getChannelData: () => new Float32Array(512) }),
    createBufferSource: () => ({
      connect() {}, disconnect() {}, loop: false, buffer: null, onended: null,
      start() { starts++; },
      stop(at: number) { stops.push(at); },
    }),
    createBiquadFilter: () => ({
      type: "", frequency: { value: 0 }, Q: { value: 0 }, connect() {}, disconnect() {},
    }),
    createGain: () => {
      const gain = {
        value: 0,
        setTargetAtTime(level: number) { gain.value = level; },
        cancelAndHoldAtTime() {},
        cancelScheduledValues() {},
      };
      return { gain, connect() {}, disconnect() {} };
    },
  };
  const output = { connect() {}, disconnect() {} };
  const bed = soundscape(ctx as unknown as AudioContext, output as unknown as GainNode);
  const zero = { x: 0, y: 0, z: 0 };
  bed.listen("ember", zero, 0, [], 1);
  assert.equal(starts, 1);
  bed.listen("ember", zero, 1, [], 1);
  assert.equal(starts, 1, "same course reuses one bed");
  bed.fade();
  assert.equal(stops.length, 1, "pause or return fades the bed");
  now += 1;
  bed.listen("ember", zero, 2, [], 1);
  assert.equal(starts, 2, "reentry schedules the old bed to stop and starts one new bed");
  assert.equal(stops.length, 1);
  bed.listen("keep", zero, 3, [], 1);
  assert.equal(starts, 3, "return to Skykeep swaps beds");
  assert.equal(stops.length, 2);
  bed.fade();
  bed.fade();
  assert.equal(stops.length, 3, "fade is idempotent and releases the last bed once");
});

test("the fountain stays in Skykeep and late loading never schedules a missed landing", async () => {
  const starts: [number, number | undefined][] = [];
  const levels: number[] = [];
  let stops = 0;
  const ctx = {
    currentTime: 5,
    createBufferSource: () => ({
      connect() {}, start(_now: number, offset: number, duration?: number) { starts.push([offset, duration]); },
      stop() { stops++; },
    }),
    createGain: () => ({
      connect() {}, gain: { value: 0, setTargetAtTime(level: number) { levels.push(level); } },
    }),
  };
  const foley = createFoley(ctx as unknown as AudioContext, {} as GainNode, async () => ({ duration: 5.424 } as AudioBuffer));
  const first = foley.select("keep");
  assert.equal(foley.impact(true, 1), false);
  await foley.select(null);
  await first;
  assert.deepEqual(starts, []);
  await foley.select("keep");
  foley.distance(1);
  foley.distance(12);
  assert.ok(levels.at(-2)! > 0);
  assert.equal(levels.at(-1), 0);
  assert.equal(foley.impact(false, 1), true);
  assert.equal(foley.impact(true, 1), true);
  assert.deepEqual(starts, [[0.048, undefined], [4.92, 0.2], [5.16, 0.2]]);
  await foley.select("meadow");
  assert.equal(stops, 1);
  assert.equal(starts.length, 3);
  await foley.select(null);
  assert.equal(foley.impact(true, 1), false);
});
