/** One recorded line at a time. Nothing waits for it, because the words are already on screen. */
export function createVoice(ctx: AudioContext, output: GainNode, talking: (on: boolean) => void) {
  let turn = 0;
  let line: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

  function stop() {
    turn++;
    if (!line) return;
    const { source, gain } = line, now = ctx.currentTime;
    line = null;
    // A short fade. Cutting a wave off mid-swing clicks.
    gain.gain.setTargetAtTime(0, now, 0.012);
    source.stop(now + 0.07);
    talking(false);
  }

  async function say(clip: Promise<ArrayBuffer>) {
    stop();
    const mine = turn;
    try {
      // Decoding empties the bytes, and the same line can be asked for again.
      const buffer = await ctx.decodeAudioData((await clip).slice(0));
      if (mine !== turn) return;
      const own = { source: ctx.createBufferSource(), gain: ctx.createGain() };
      own.source.buffer = buffer;
      own.source.connect(own.gain);
      own.gain.connect(output);
      own.source.onended = () => {
        if (line !== own) return;
        line = null;
        talking(false);
      };
      own.source.start();
      line = own;
      talking(true);
    } catch { /* Offline, or a file this browser can't play. */ }
  }

  return { say, stop };
}

/** Fetch each recording once. One that failed can be asked for again. */
export function createClips(load: (name: string) => Promise<ArrayBuffer>) {
  const kept = new Map<string, Promise<ArrayBuffer>>();
  return (name: string) => {
    let clip = kept.get(name);
    if (!clip) {
      clip = load(name);
      kept.set(name, clip);
      clip.catch(() => kept.delete(name));
    }
    return clip;
  };
}
