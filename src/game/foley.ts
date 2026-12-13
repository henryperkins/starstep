import type { CourseId } from "@/game/levels";

/** Timings match scripts/audio/foley.mjs. The music channel has no baked-in footsteps or water. */
export function createFoley(ctx: AudioContext, output: GainNode, load = async () => {
  const response = await fetch(new URL("./music/foley.mp3", import.meta.url));
  if (!response.ok) throw new Error("Sound effects unavailable");
  return ctx.decodeAudioData(await response.arrayBuffer());
}) {
  let pending: Promise<AudioBuffer> | undefined;
  let buffer: AudioBuffer | undefined;
  let offset = 0;
  let area: CourseId | null = null;
  let water: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  let level = 0;

  async function select(next: CourseId | null) {
    if (area === next) return;
    area = next;
    if (water) {
      const now = ctx.currentTime;
      water.gain.gain.setTargetAtTime(0, now, 0.015);
      water.source.stop(now + 0.1);
      water = null;
      level = 0;
    }
    if (!next) return;
    try {
      pending ??= load();
      const data = await pending;
      const bias = (data.duration - 5.424) / 2;
      if (Math.abs(bias) > 0.08) throw new Error("Unexpected sound bank duration");
      buffer = data;
      offset = bias;
      if (area !== "keep" || water) return;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.buffer = data;
      source.loop = true;
      source.loopStart = 0.048 + offset;
      source.loopEnd = 4.848 + offset;
      source.connect(gain);
      gain.connect(output);
      source.start(ctx.currentTime, source.loopStart);
      water = { source, gain };
    } catch {
      // The procedural layer survives failed fetches and unsupported decoders.
      pending = undefined;
    }
  }

  function distance(metres: number) {
    if (!water) return;
    const next = Math.max(0, Math.min(1, (10 - metres) / 8)) ** 2;
    if (next === level || (next > 0 && Math.abs(next - level) < 0.005)) return;
    level = next;
    water.gain.gain.setTargetAtTime(level * 0.42, ctx.currentTime, 0.08);
  }

  function impact(soft: boolean, weight: number) {
    if (!area || !buffer) return false;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = weight * 0.39;
    source.connect(gain);
    gain.connect(output);
    source.start(ctx.currentTime, offset + (soft ? 5.16 : 4.92), 0.2);
    return true;
  }

  return { select, distance, impact };
}
