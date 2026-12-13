import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const rate = 24_000;
const frames = (seconds) => Math.round(seconds * rate);
const tau = 2 * Math.PI;

function generator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function bandNoise(length, lowHz, highHz, seed) {
  const random = generator(seed);
  const raw = Float32Array.from({ length }, () => random() * 2 - 1);
  const filtered = new Float32Array(length);
  const slowStep = 1 - Math.exp(-tau * lowHz / rate);
  const fastStep = 1 - Math.exp(-tau * highHz / rate);
  let slow = 0;
  let fast = 0;
  // Start in the preceding samples so the filter settles before the loop starts.
  for (let i = -256; i < length; i++) {
    const sample = raw[(length + i) % length];
    slow += (sample - slow) * slowStep;
    fast += (sample - fast) * fastStep;
    if (i >= 0) filtered[i] = fast - slow;
  }
  return filtered;
}

function normalize(signal, peak) {
  const scale = peak / signal.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  for (let i = 0; i < signal.length; i++) signal[i] *= scale;
  return signal;
}

function fountain() {
  const length = frames(4.8);
  const water = bandNoise(length, 470, 5200, 811);
  for (let i = 0; i < length; i++) {
    const phase = tau * i / length;
    water[i] *= 0.11 + 0.022 * Math.sin(phase * 5) + 0.014 * Math.sin(phase * 13);
  }

  const drops = generator(2357);
  for (let time = 0.04; time < 4.8; time += 0.021 + drops() * 0.077) {
    const start = frames(time);
    const pitch = 580 + drops() * 1630;
    const level = 0.013 + drops() * 0.047;
    const decay = 60 + drops() * 83;
    for (let i = 0; i < frames(0.065); i++) {
      const t = i / rate;
      const phase = tau * (pitch * t + 2600 * t * t);
      const attack = Math.min(1, t / 0.0018);
      const drop = (Math.sin(phase) + 0.18 * Math.sin(phase * 1.76)) * Math.exp(-decay * t);
      water[(start + i) % length] += level * attack * drop;
    }
  }
  return normalize(water, 0.064);
}

function boot(soft) {
  const length = frames(0.2);
  const texture = bandNoise(length, soft ? 280 : 380, soft ? 1650 : 3400, soft ? 418 : 144);
  const clack = soft ? 168 : 315;
  for (let i = 0; i < length; i++) {
    const time = i / rate;
    const attack = Math.min(1, time / (soft ? 0.007 : 0.0012));
    const release = Math.min(1, (0.2 - time) / 0.032);
    const body = Math.sin(tau * (clack * time - 90 * time * time))
      * (soft ? 0.44 : 0.54) * Math.exp(-(soft ? 32 : 57) * time);
    const tap = soft ? 0 : 0.21 * Math.sin(tau * 682 * time) * Math.exp(-128 * time);
    const scuff = texture[i] * (soft ? 0.53 : 0.71) * Math.exp(-(soft ? 24 : 36) * time);
    texture[i] = (body + tap + scuff) * attack * release;
  }
  return normalize(texture, 0.6);
}

// These regions match the offsets in src/game/foley.ts. The guards keep
// encoder delay and rounding clear of the loop and both boot sounds.
const bank = new Float32Array(frames(5.424));
const water = fountain();
const start = frames(0.048);
for (let i = 0; i < frames(4.896); i++) {
  const position = (i + water.length - start) % water.length;
  const edge = Math.min(position, water.length - 1 - position);
  bank[i] = water[position] * Math.min(1, edge / frames(0.003));
}
bank.set(boot(false), frames(4.92));
bank.set(boot(true), frames(5.16));

const output = fileURLToPath(new URL("../../src/game/music/foley.mp3", import.meta.url));
execFileSync(process.argv[2] || "ffmpeg", [
  "-v", "error", "-y", "-f", "f32le", "-ar", String(rate), "-ac", "1", "-i", "pipe:0",
  "-c:a", "libmp3lame", "-b:a", "32k", "-map_metadata", "-1", output,
], { input: Buffer.from(bank.buffer) });
