let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let volume = 1;
let backgroundSuspended = false;

export function setMuted(next: boolean) {
  muted = next;
  if (master) master.gain.value = muted ? 0 : volume;
}

export function isMuted() {
  return muted;
}

export function setVolume(next: number) {
  if (!Number.isFinite(next)) throw new RangeError("Volume must be finite.");
  volume = Math.min(1, Math.max(0, next));
  if (master) master.gain.value = muted ? 0 : volume;
}

export function getVolume() {
  return volume;
}

/** Read-only QA sample; never unlocks, resumes or creates an AudioContext. */
export function audioDebug() {
  return { state: ctx?.state ?? "not-created", muted, currentTime: ctx?.currentTime ?? null };
}

function changeContextState(action: "suspend" | "resume") {
  if (!ctx || ctx.state === "closed") return;
  void ctx[action]().catch((error: unknown) => {
    console.error(`[STARSTEP audio] Could not ${action} audio.`, error);
  });
}

export function suspendAudioForBackground() {
  if (backgroundSuspended) return;
  backgroundSuspended = true;
  // Detach the old output so cues queued before hiding cannot play after resume.
  master?.disconnect();
  master = null;
  changeContextState("suspend");
}

export function resumeAudioFromBackground() {
  if (backgroundSuspended) unlock({ enteringPlay: true });
}

export function unlock({ enteringPlay = false } = {}) {
  if (typeof window === "undefined" || (typeof document !== "undefined" && document.visibilityState === "hidden")) return;
  if (backgroundSuspended && !enteringPlay) return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  if (!ctx || ctx.state === "closed") {
    ctx = new AC();
    master = null;
  }
  if (!master) {
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(ctx.destination);
  }
  // A rapid hide/show can resume before the queued suspend has taken effect.
  const needsResume = backgroundSuspended || ctx.state === "suspended";
  backgroundSuspended = false;
  if (needsResume) changeContextState("resume");
}

function tone(freq: number, delay: number, dur: number, type: OscillatorType, gain: number, slideTo?: number) {
  if (!ctx || !master || muted || volume === 0) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function call(from: number, to: number, delay: number, dur: number, gain = 0.1) {
  if (!ctx || !master || muted || volume === 0) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(from, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(48, to), t0 + dur);
  filter.type = "bandpass";
  filter.Q.value = 6;
  filter.frequency.setValueAtTime(from * 1.7, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(180, to * 1.9), t0 + dur);
  g.gain.setValueAtTime(0.0008, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.028, dur * 0.4));
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  o.connect(filter);
  filter.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

/** A little mouth noise so the call starts like a voice, not a beep. */
function mouth(delay = 0) {
  if (!ctx || !master || muted || volume === 0) return;
  const t0 = ctx.currentTime + delay;
  const frames = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  filter.type = "highpass";
  filter.frequency.value = 900;
  g.gain.setValueAtTime(0.05, t0);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.045);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
  src.stop(t0 + 0.05);
}

export const sfx = {
  /** Syllable count climbs with the chain, the way a Mario yell does. */
  jump(kind: string) {
    mouth();
    if (kind === "triple") {
      call(440, 520, 0, 0.07, 0.09);
      call(660, 760, 0.075, 0.08, 0.1);
      call(880, 1280, 0.16, 0.28, 0.12);
    } else if (kind === "double") {
      call(520, 700, 0, 0.08, 0.1);
      call(840, 600, 0.085, 0.13, 0.1);
    } else if (kind === "long") {
      call(700, 360, 0, 0.18, 0.09);
      call(500, 920, 0.15, 0.16, 0.1);
    } else if (kind === "back") {
      call(340, 1040, 0, 0.18, 0.1);
    } else if (kind === "wall") {
      call(860, 1200, 0, 0.07, 0.1);
    } else {
      call(600, 820, 0, 0.1, 0.1);
    }
  },
  coin() {
    tone(880, 0, 0.07, "square", 0.04);
    tone(1320, 0.06, 0.1, "square", 0.04);
  },
  star() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => tone(n, i * 0.09, 0.18, "triangle", 0.06));
  },
  ready() {
    tone(660, 0, 0.08, "square", 0.04);
    tone(990, 0.08, 0.12, "square", 0.04);
  },
  stomp() {
    tone(180, 0, 0.1, "triangle", 0.06, 70);
  },
  hurt() {
    tone(140, 0, 0.18, "sawtooth", 0.04, 60);
  },
  dive() {
    tone(220, 0, 0.12, "square", 0.04, 440);
  },
  pound() {
    tone(90, 0, 0.16, "sine", 0.07, 40);
  },
  land() {
    if (!ctx || !master || muted || volume === 0) return;
    tone(150, 0, 0.07, "sine", 0.08, 48);
    const t0 = ctx.currentTime;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * 0.05));
    const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = buf;
    filter.type = "lowpass";
    filter.frequency.value = 380;
    g.gain.setValueAtTime(0.16, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.07);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + 0.07);
  },
  ui() {
    tone(540, 0, 0.05, "square", 0.03);
  },
};
