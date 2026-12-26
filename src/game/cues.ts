import type { Mat } from "@/game/levels";
import type { SoundMix } from "@/game/sound-mix";

type Output = { context: AudioContext; output: GainNode };
const noise = new WeakMap<AudioContext, AudioBuffer>();

/** One short noise table per device, shaped into breath, fabric and surface transients. */
function texture(ctx: AudioContext) {
  let buffer = noise.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.set(ctx, buffer);
  }
  return buffer;
}

export function createCues(
  bus: (channel: keyof SoundMix) => Output | null,
  impact: (soft: boolean, weight: number) => boolean,
) {
  function voice(target: Output, delay: number, duration: number, level: number, attack: number, hold = 0) {
    const { context, output } = target;
    const t = context.currentTime + delay;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    if (hold) gain.gain.linearRampToValueAtTime(level * 0.7, t + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    gain.gain.linearRampToValueAtTime(0, t + duration + 0.005);
    gain.connect(output);
    return { t, gain };
  }

  function note(hz: number, delay: number, duration: number, level: number, end = hz,
    type: OscillatorType = "sine", channel: keyof SoundMix = "effects", hold = 0) {
    const target = bus(channel);
    if (!target) return;
    const { t, gain } = voice(target, delay, duration, level, hz === end ? 0.003 : 0.009, hold);
    const osc = target.context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    if (end !== hz) osc.frequency.exponentialRampToValueAtTime(end, t + duration * 0.7);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + duration + 0.006);
  }

  function air(hz: number, duration: number, level: number, delay = 0, end = hz) {
    const target = bus("effects");
    if (!target) return;
    const { t, gain } = voice(target, delay, duration, level, 0.004);
    const source = target.context.createBufferSource();
    const filter = target.context.createBiquadFilter();
    source.buffer = texture(target.context);
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + duration);
    source.connect(filter);
    filter.connect(gain);
    source.start(t, 0, duration);
  }

  function bell(hz: number, at: number, amount: number, length = 0.16, channel: keyof SoundMix = "effects") {
    note(hz, at, length, amount, hz, "sine", channel);
    note(hz * 2.006, at, length * 0.52, amount * 0.27, hz * 2.006, "sine", channel);
  }

  function call(hz: number, end: number, at: number, duration: number) {
    note(hz, at, duration, 0.15, end, "triangle", "effects", duration * 0.35);
    note(hz * 2, at, duration * 0.78, 0.025, end * 2);
  }

  function contact(material: Mat | undefined, weight: number) {
    if (!bus("effects")) return;
    const wood = material === "wood" || material === "crate";
    const soft = material === "grass" || material === "sand" || material === "cloud";
    if (impact(soft, weight)) weight *= 0.52;
    air(soft ? 1350 : 680, 0.09, weight * (soft ? 0.125 : 0.17));
    note(wood ? 310 : 205, 0, 0.115, weight * 0.15, wood ? 145 : 70, "triangle");
    if (!soft) note(wood ? 630 : 485, 0.012, 0.063, weight * 0.048, 225);
  }

  const last = new WeakMap<AudioContext, { coin: number; test: number }>();
  function allowed(channel: keyof SoundMix, kind: "coin" | "test") {
    const ctx = bus(channel)?.context;
    if (!ctx) return false;
    const times = last.get(ctx) ?? { coin: -Infinity, test: -Infinity };
    if (ctx.currentTime - times[kind] < (kind === "coin" ? 0.035 : 0.38)) return false;
    times[kind] = ctx.currentTime;
    last.set(ctx, times);
    return true;
  }

  return {
    jump(kind: string) {
      air(1450, 0.105, 0.065, 0, 3100);
      if (kind === "triple") {
        call(440, 590, 0, 0.085);
        call(587, 785, 0.075, 0.095);
        call(784, 1100, 0.16, 0.265);
      } else if (kind === "double") {
        call(490, 745, 0, 0.115);
        call(830, 585, 0.095, 0.165);
      } else if (kind === "long") {
        call(660, 315, 0, 0.19);
        call(440, 900, 0.14, 0.18);
      } else if (kind === "back") call(325, 1080, 0, 0.225);
      else if (kind === "wall") {
        contact("wood", 0.65);
        call(735, 1190, 0.025, 0.13);
      } else call(460, 885, 0, 0.175);
    },
    step(material?: Mat) { contact(material, 0.26); },
    grab() { contact("wood", 0.5); call(520, 700, 0.01, 0.09); },
    mantle() { air(900, 0.12, 0.09, 0, 1400); call(430, 760, 0.03, 0.16); },
    land(material?: Mat) { contact(material, 1); },
    dive() {
      air(2100, 0.23, 0.16, 0, 360);
      note(345, 0, 0.2, 0.085, 670, "triangle");
    },
    drop() { air(1550, 0.18, 0.19, 0, 170); },
    pound() {
      contact("stone", 1.15);
      note(142, 0.015, 0.23, 0.19, 48);
    },
    stomp() {
      note(198, 0, 0.128, 0.14, 78, "triangle");
      call(365, 565, 0.04, 0.115);
    },
    hurt() {
      note(275, 0, 0.175, 0.14, 112, "triangle");
      note(205, 0.062, 0.18, 0.095, 88);
    },
    recover() {
      bell(392, 0.18, 0.075);
      bell(587, 0.27, 0.085, 0.23);
    },
    coin(red = false) {
      if (!allowed("effects", "coin")) return;
      if (red) {
        bell(988, 0, 0.105, 0.115);
        bell(1318, 0.078, 0.12, 0.12);
      } else bell(1175, 0, 0.125);
    },
    star() {
      bell(784, 0, 0.135);
      bell(988, 0.085, 0.14);
      bell(880, 0.155, 0.13);
      bell(1175, 0.26, 0.16, 0.24);
    },
    /** One struck shell, with a lower hum and a slightly split rim resonance. */
    bell() {
      air(2900, 0.067, 0.095, 0, 920);
      note(223, 0, 2.25, 0.066);
      note(448, 0, 2.6, 0.12);
      note(450.4, 0.003, 1.85, 0.044);
      note(536, 0, 1.54, 0.066);
      note(677, 0.002, 1.13, 0.029);
      note(904, 0, 1.7, 0.042);
      note(1198, 0, 0.47, 0.024);
      note(1974, 0, 0.23, 0.019);
    },
    stamp() {
      air(1450, 0.08, 0.16, 0, 380);
      note(280, 0, 0.09, 0.105, 105, "triangle");
      bell(1210, 0.043, 0.075, 0.32);
    },
    ferry(kind: "board" | "turn") {
      // The bracket takes the weight, or the capstan eases into its reverse.
      if (kind === "board") {
        note(185, 0.022, 0.18, 0.067, 119, "triangle");
        bell(976, 0.052, 0.042, 0.24);
      } else {
        air(490, 0.22, 0.075, 0, 1350);
        note(222, 0.014, 0.26, 0.039, 318, "triangle");
        note(397, 0.075, 0.19, 0.019, 304);
        air(690, 0.08, 0.09, 0.18, 170);
      }
    },
    ready() {
      bell(587, 0, 0.1, 0.115);
      bell(880, 0.08, 0.115, 0.16);
    },
    denied() {
      note(294, 0, 0.095, 0.08, 275);
      note(220, 0.085, 0.115, 0.08, 196);
    },
    ui() { note(655, 0, 0.09, 0.082, 505, "triangle"); },
    test() {
      const channel = bus("effects") ? "effects" : "music";
      if (!allowed(channel, "test")) return;
      bell(523, 0, 0.24, 0.3, channel);
      bell(784, 0.15, 0.24, 0.38, channel);
    },
  };
}
