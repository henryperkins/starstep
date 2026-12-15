import { overWater } from "@/game/contact";
import type { CourseId } from "@/game/levels";
import { breezeAt, seedStream } from "@/game/presentation";
import type { Fx } from "@/game/sim";
import type { Vec3 } from "@/game/view-clip";

export function ambience(course: CourseId, pos: Vec3, time: number) {
  const gust = Math.max(0, breezeAt(pos.x, pos.z, time));
  if (course === "ember") {
    // The hazard is at the base of the climb.
    const near = Math.min(1, Math.max(0, (6 - pos.y) / 3.5));
    return { frequency: 1970, gain: near * (0.086 + 0.036 * gust) };
  }
  if (course === "clouds") {
    const passage = 0.5 + 0.5 * Math.sin(time * 0.71 - pos.z * 0.38);
    return { frequency: 460, gain: 0.042 + 0.072 * passage };
  }
  return { frequency: 2440, gain: 0.005 + 0.036 * gust };
}

function noise(ctx: BaseAudioContext, fire: boolean) {
  const hz = 22050;
  const b = ctx.createBuffer(1, hz * 3, hz);
  const data = b.getChannelData(0), random = seedStream(fire ? 753 : 167);
  let crack = 0;
  for (let i = 0; i < data.length; i++) {
    if (fire) crack = random() < 0.00072 ? 0.35 + random() * 0.55 : crack * 0.997;
    const seam = Math.min(1, i / 128, (data.length - i) / 128);
    data[i] = (random() * 2 - 1) * seam * (fire ? 0.041 + crack : 1);
  }
  return b;
}

// A few rising air pockets under the spray keep the short splash distinct
// from sand or a step. Mix once per graph, not once for every impact.
function spray(ctx: BaseAudioContext) {
  const hz = 22050;
  const buffer = ctx.createBuffer(1, Math.ceil(hz * 0.26), hz);
  const data = buffer.getChannelData(0), random = seedStream(529);
  for (let i = 0; i < data.length; i++) data[i] = (random() * 2 - 1) * 0.52;
  for (const [delay, frequency, volume] of [
    [0.008, 760, 0.49], [0.026, 1010, 0.29], [0.06, 1440, 0.32], [0.082, 1200, 0.32],
  ]) {
    for (let i = Math.ceil(delay * hz); i < data.length; i++) {
      const t = i / hz - delay;
      const envelope = Math.min(1, 480 * t) * Math.exp(-76 * t);
      data[i] += volume * envelope * Math.sin(2 * Math.PI * frequency * t * (1 + 4 * t));
    }
  }
  return buffer;
}

// All voices go through the effects channel. One loop, one short water
// accent and short fades between them share three lazily created buffers.
export function soundscape(ctx: BaseAudioContext, output: GainNode) {
  let air: AudioBuffer | undefined, fire: AudioBuffer | undefined, water: AudioBuffer | undefined;
  let course: CourseId | null = null;
  let target = 0;
  function voice(buffer: AudioBuffer, frequency: number, loop: boolean) {
    const node = ctx.createBufferSource();
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = frequency;
    band.Q.value = 0.8;
    node.buffer = buffer;
    node.loop = loop;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    node.connect(band);
    band.connect(gain);
    gain.connect(output);
    node.onended = () => { node.disconnect(); band.disconnect(); gain.disconnect(); };
    return { node, gain: gain.gain, band };
  }
  let bed: ReturnType<typeof voice> | undefined;
  let splash: ReturnType<typeof voice> | undefined;
  function release(v: ReturnType<typeof voice>, tail: number) {
    const now = ctx.currentTime;
    if (typeof v.gain.cancelAndHoldAtTime === "function") v.gain.cancelAndHoldAtTime(now);
    else v.gain.cancelScheduledValues(now);
    v.gain.setTargetAtTime(0, now, tail / 7);
    v.node.stop(now + tail);
  }
  function fade() {
    if (!bed && !splash) return;
    for (const v of [bed, splash]) {
      if (!v) continue;
      release(v, 0.12);
    }
    course = null;
    bed = splash = undefined;
    target = 0;
  }
  function listen(next: CourseId, pos: Vec3, time: number, events: readonly Fx[], radius: number) {
    const { gain, frequency } = ambience(next, pos, time);
    const now = ctx.currentTime;
    if (course !== next || !bed) {
      fade();
      course = next;
      const data = next === "ember" ? fire ??= noise(ctx, true) : air ??= noise(ctx, false);
      bed = voice(data, frequency, true);
      bed.node.start(now);
    }
    if (Math.abs(target - gain) >= 0.001 || (!gain && target > 0)) {
      target = gain;
      bed.gain.setTargetAtTime(gain, now, 0.085);
    }
    if (next !== "keep") return;
    let peak = 0;
    for (const e of events) {
      if ("relative" in e && overWater(e, radius)) {
        const impact = Math.max(0, -e.relative.y);
        peak = Math.max(peak, e.kind === "footstep" ? 0.06 : Math.min(0.23, 0.082 + 0.013 * impact));
      }
    }
    if (!peak) return;
    if (splash) release(splash, 0.026);
    splash = voice(water ??= spray(ctx), 2200, false);
    const span = 0.095 + peak * 0.65;
    splash.band.frequency.setValueAtTime(2200, now);
    splash.band.frequency.exponentialRampToValueAtTime(700, now + span);
    splash.gain.setValueAtTime(0, now);
    splash.gain.linearRampToValueAtTime(peak, now + 0.009);
    splash.gain.linearRampToValueAtTime(peak * 0.27, now + span * 0.37);
    splash.gain.exponentialRampToValueAtTime(0.0001, now + span);
    splash.node.start(now, 0, span);
  }
  return { fade, listen };
}
