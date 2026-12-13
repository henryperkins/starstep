export type Track = "keep" | "meadow";

// Eight bars, with a short copy of the opposite edge on either side for MP3 priming.
const periods = { keep: 19.2, meadow: 17.28 };
const fade = 0.18;

async function decode(ctx: AudioContext, track: Track) {
  const url = track === "keep" ? new URL("./music/skykeep.mp3", import.meta.url)
    : new URL("./music/meadow.mp3", import.meta.url);
  const response = await fetch(url, { signal: AbortSignal.timeout?.(8000) });
  if (!response.ok) throw new Error(`Music unavailable (${response.status})`);
  return ctx.decodeAudioData(await response.arrayBuffer());
}

/** Own at most two decoded loops per context. No timers or frame-driven scheduling. */
export function createScore(
  ctx: AudioContext,
  destination: GainNode,
  onError: (track: Track) => void,
  load = (track: Track) => decode(ctx, track),
) {
  const cache = new Map<Track, Promise<AudioBuffer>>();
  let selected: Track | null = null;
  let generation = 0;
  let paused: { track: Track; offset: number } | null = null;
  let voice: { source: AudioBufferSourceNode; gain: GainNode; track: Track; started: number; offset: number } | null = null;

  function fadeOut(now: number) {
    if (!voice) return;
    const { gain, source, track, started, offset } = voice;
    paused = { track, offset: (now - started + offset) % periods[track] };
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.min(1, (now - started) / fade), now);
    gain.gain.linearRampToValueAtTime(0, now + fade);
    source.stop(now + fade);
    voice = null;
  }

  async function select(track: Track | null) {
    if (selected === track) return;
    selected = track;
    const id = ++generation;
    if (!track) return fadeOut(ctx.currentTime);
    if (voice?.track === track) return;
    try {
      const pending = cache.get(track) ?? load(track);
      cache.set(track, pending);
      const buffer = await pending;
      if (id !== generation) return;
      const guard = (buffer.duration - periods[track]) / 2;
      if (guard < 0 || guard > 0.25) throw new Error("Unexpected loop duration");
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = guard;
      source.loopEnd = guard + periods[track];
      source.connect(gain);
      gain.connect(destination);
      // Keep the old loop live through loading. Start both ramps on the same audio frame.
      const started = ctx.currentTime;
      fadeOut(started);
      const offset = paused?.track === track ? paused.offset : 0;
      gain.gain.setValueAtTime(0, started);
      gain.gain.linearRampToValueAtTime(1, started + fade);
      source.start(started, guard + offset);
      voice = { source, gain, track, started, offset };
    } catch {
      cache.delete(track);
      if (id === generation) {
        fadeOut(ctx.currentTime);
        onError(track);
      }
    }
  }

  return { select };
}
