import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import {
  hush, installAudio, resumeAudioFromBackground, setAudioScene, setChannel, setMuted, speak, suspendAudioForBackground, unlock,
} from "@/game/audio";
import { createClips, createVoice } from "./voice.ts";

type Gain = { outputs: unknown[]; targets: number[] };
/** Stands in for the browser's sound device. Decoding empties the bytes it is given, as the real one does. */
class Device extends EventTarget {
  state = "suspended";
  currentTime = 0;
  destination = {};
  gains: Gain[] = [];
  lines: { started: boolean; stopped: boolean; output: unknown; onended: (() => void) | null; size: number }[] = [];
  createGain() {
    const outputs: unknown[] = [], targets: number[] = [];
    const gain = { outputs, targets, connect: (to: unknown) => outputs.push(to), disconnect() {},
      gain: { value: 1, setTargetAtTime: (level: number) => targets.push(level) } };
    this.gains.push(gain);
    return gain;
  }
  createBufferSource() {
    const line = { started: false, stopped: false, output: null as unknown, onended: null as (() => void) | null, size: 0,
      set buffer(clip: { size: number }) { this.size = clip.size; },
      connect(to: unknown) { this.output = to; }, start() { this.started = true; }, stop() { this.stopped = true; } };
    this.lines.push(line);
    return line;
  }
  async decodeAudioData(bytes: ArrayBuffer) {
    const size = bytes.byteLength;
    if (!size) throw new Error("nothing to decode");
    structuredClone(bytes, { transfer: [bytes] });
    return { size };
  }
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
    return Promise.resolve();
  }
  resume() { return this.become("running"); }
  suspend() { return this.become("suspended"); }
  close() { return this.become("closed"); }
}
const clip = (size: number) => Promise.resolve(new ArrayBuffer(size));
const settle = () => new Promise(done => setTimeout(done, 5));

function alone() {
  const device = new Device(), talking: boolean[] = [];
  const voice = createVoice(device as unknown as AudioContext, {} as GainNode, on => talking.push(on));
  return { device, voice, talking };
}

test("a new line cuts the last one short, and the same recording can be said again", async () => {
  const { device, voice, talking } = alone(), first = clip(1);
  await voice.say(first);
  await voice.say(clip(2));
  await voice.say(first);
  assert.deepEqual(device.lines.map(line => [line.size, line.started, line.stopped]), [[1, true, true], [2, true, true], [1, true, false]]);
  assert.deepEqual(talking, [true, false, true, false, true]);
  assert.deepEqual(device.gains.map(gain => gain.targets), [[0], [0], []], "it fades, because a sudden stop clicks");
});

test("a line that was stopped or overtaken while it loaded never starts", async () => {
  const { device, voice, talking } = alone();
  let arrive = (_: ArrayBuffer) => {};
  const slow = voice.say(new Promise(done => { arrive = done; }));
  voice.stop();
  arrive(new ArrayBuffer(1));
  await slow;
  const late = voice.say(new Promise(done => { arrive = done; }));
  await voice.say(clip(2));
  arrive(new ArrayBuffer(1));
  await late;
  assert.deepEqual(device.lines.map(line => line.size), [2]);
  assert.deepEqual(talking, [true]);
});

test("a recording that fails says nothing and stops nothing else from working", async () => {
  const { device, voice, talking } = alone();
  await voice.say(Promise.reject(new Error("offline")));
  await voice.say(clip(0));
  assert.deepEqual([device.lines.length, talking.length], [0, 0]);
  await voice.say(clip(3));
  assert.ok(device.lines[0].started);
});

test("the talking ends once, whether the line runs out or is cut off", async () => {
  const { device, voice, talking } = alone();
  await voice.say(clip(1));
  device.lines[0].onended?.();
  voice.stop();
  assert.deepEqual(talking, [true, false]);
  await voice.say(clip(1));
  voice.stop();
  device.lines[1].onended?.();
  assert.deepEqual(talking, [true, false, true, false]);
});

test("each recording is fetched once, and one that failed is fetched again", async () => {
  const asked: string[] = [];
  let online = false;
  const clips = createClips(name => { asked.push(name); return online ? clip(4) : Promise.reject(new Error("offline")); });
  await assert.rejects(clips("a"));
  online = true;
  await clips("a");
  await clips("a");
  assert.deepEqual(asked, ["a", "a"]);
});

/** The game's own sound, switched on in Skykeep. */
function game(t: TestContext) {
  const devices: Device[] = [];
  Object.assign(globalThis, { document: Object.assign(new EventTarget(), { visibilityState: "visible" }) });
  Object.assign(globalThis, { window: Object.assign(new EventTarget(), {
    AudioContext: class extends Device { constructor() { super(); devices.push(this); } } }) });
  const remove = installAudio({ load: () => ({ mix: { music: 0.5, effects: 1 }, warning: null }), save: () => null });
  const scene = (mode: "play" | "crest" | "pause") => setAudioScene({ mode, courseId: "keep", pendingConfirm: null, error: null });
  t.after(() => { setMuted(false); remove(); });
  unlock({ enteringPlay: true });
  scene("play");
  const [device] = devices, [, effects, music] = device.gains;
  return { device, effects, music, scene };
}

test("the voice runs through Effects, and the music dips for it by less than for a crest card", async t => {
  const { device, effects, music, scene } = game(t);
  speak(clip(1));
  await settle();
  assert.ok(device.lines[0].started);
  assert.equal(device.lines[0].output, device.gains.at(-1));
  assert.equal(device.gains.at(-1)!.outputs[0], effects);
  assert.equal(music.targets.at(-1), 0.25);
  scene("crest");
  assert.equal(music.targets.at(-1), 0.5 * 0.24);
  scene("play");
  assert.equal(music.targets.at(-1), 0.25);
  hush();
  assert.equal(music.targets.at(-1), 0.5);
});

test("nothing is said while sound is muted, Effects is at zero or the page is hidden", async t => {
  const { device } = game(t);
  setMuted(true); speak(clip(1)); await settle();
  setMuted(false); setChannel("effects", 0); speak(clip(1)); await settle();
  setChannel("effects", 1); suspendAudioForBackground(); speak(clip(1)); await settle();
  assert.equal(device.lines.length, 0);
});

test("pressing on while muted still cuts off the line before", async t => {
  const { device } = game(t);
  speak(clip(1)); await settle();
  setMuted(true); speak(clip(2)); await settle();
  assert.equal(device.lines.length, 1);
  assert.ok(device.lines[0].stopped);
});

test("a hidden page or a call stops the voice, and it doesn't pick up again afterwards", async t => {
  const { device, scene } = game(t);
  speak(clip(1)); await settle();
  suspendAudioForBackground();
  assert.ok(device.lines[0].stopped);
  resumeAudioFromBackground(); scene("play"); await settle();
  assert.equal(device.lines.length, 1);
  assert.equal(device.gains.at(-1)!.targets.at(-1), 0.5, "the music is back at its own level");

  speak(clip(1)); await settle();
  void device.become("interrupted");
  assert.ok(device.lines[1].stopped);
});
