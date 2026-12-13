// STARSTEP • The fountain / Timber trail. All voices, textures and notes are generated here.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rate = 48000;
const tau = Math.PI * 2;
const hz = (note) => 440 * 2 ** ((note - 69) / 12);
const motif = [[0, 67], [0.75, 71], [1.25, 69], [2, 74]];
const pieces = {
  skykeep: {
    beat: 0.6,
    chords: [
      [43, 55, 62, 69, 71], [42, 57, 62, 66, 69], [40, 55, 59, 62, 67], [38, 55, 60, 64, 69],
      [36, 55, 59, 62, 64], [35, 54, 59, 62, 67], [33, 55, 60, 64, 71], [38, 54, 60, 62, 69],
    ],
    tune: [
      ...motif, [4.5, 76], [5.5, 74], [6.25, 69], [7, 66], [8, 67], [9.5, 62], [10.5, 64],
      [12.25, 67], [13.5, 64], [14, 62],
      [16, 64], [16.75, 67], [17.25, 66], [18, 71], [20.5, 74], [21.25, 71], [22, 67],
      [24.5, 69], [25.25, 71], [26, 76], [27.5, 74], [29, 69], [30, 66],
    ],
  },
  meadow: {
    beat: 0.54,
    chords: [
      [43, 59, 62, 67], [47, 57, 62, 66], [48, 55, 59, 64], [38, 55, 60, 66],
      [40, 55, 59, 62], [43, 55, 59, 67], [45, 55, 60, 64], [38, 54, 60, 62],
    ],
    tune: [
      ...motif, [3.5, 71], [4, 69], [5.5, 66], [6.5, 62], [7, 66], [8, 67], [8.75, 71],
      [9.25, 69], [10, 76], [11, 74], [12, 72], [12.75, 69], [13.25, 66],
      [16, 67], [16.75, 71], [17.25, 69], [18, 74], [19.5, 79], [20, 76], [21.5, 74],
      [22.5, 71], [23, 67], [24, 64], [25, 67], [25.75, 69], [26.25, 72], [28, 69],
      [28.75, 66], [29.25, 62], [30, 69],
    ],
  },
};

function render(name, { beat, chords, tune }) {
  const field = name === "meadow";
  const n = Math.round(rate * beat * 32);
  const lane = () => new Float32Array(n);
  const stems = { melody: lane(), harmony: lane(), rhythm: lane(), air: lane() };
  let seed = field ? 117 : 41;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
  // Wrap every release and echo into the next downbeat, including the room tail.
  function add(target, at, seconds, voice) {
    const first = Math.round(at * beat * rate);
    const frames = Math.round(seconds * rate);
    for (let i = 0; i < frames; i++) {
      target[(first + i) % n] += voice(i / rate) * Math.min(1, (frames - i) / 900);
    }
  }
  function strike(target, at, note, amp, decay, partials) {
    const w = tau * hz(note);
    add(target, at, decay * 6, (t) => {
      const envelope = Math.min(1, t * 320) * Math.exp(-t / decay);
      let s = Math.sin(w * t);
      for (const [ratio, level] of partials) s += level * Math.sin(w * t * ratio) * Math.exp(-t * ratio / decay);
      return s * amp * envelope;
    });
  }
  const glass = [[2.006, 0.27], [3.021, 0.15], [4.113, 0.065]];
  const wood = [[2.01, 0.14], [3.99, 0.37], [6.61, 0.13]];
  for (const [at, note] of tune) {
    const accent = at % 2 === 0 ? 1 : 0.77;
    strike(stems.melody, at, note, 0.17 * accent, field ? 0.175 : 0.33, field ? wood : glass);
  }
  chords.forEach(([bass, ...notes], bar) => {
    const at = bar * 4;
    strike(stems.harmony, at, bass, 0.096, field ? 0.32 : 0.66, [[2, 0.38], [3, 0.095]]);
    for (const [i, note] of notes.entries()) {
      const w = tau * hz(note);
      add(stems.harmony, at + i * 0.025, beat * 5, (t) => {
        const swell = Math.sin(Math.PI * t / (beat * 5)) ** 2;
        return (field ? 0.013 : 0.021) * swell * (Math.sin(w * t) + 0.55 * Math.sin(w * 1.003 * t));
      });
      if (!field) strike(stems.harmony, at + 0.05 * i, note, 0.024, 0.46, glass);
    }
    if (field) {
      strike(stems.harmony, at + 2.5, bass + 7, 0.06, 0.19, wood);
      for (const [beat, i] of [[0.5, 1], [1.5, 0], [2.75, 2], [3.5, 1]]) {
        strike(stems.rhythm, at + beat, notes[i], 0.042, 0.13, [[2, 0.46], [3, 0.23]]);
        add(stems.rhythm, at + beat, 0.065, (t) => (random() - 0.5) * 0.044 * Math.exp(-t * 75));
      }
      for (const b of [1, 3]) strike(stems.rhythm, at + b, 50 + bar % 2, 0.035, 0.034, wood);
    } else {
      strike(stems.rhythm, at + 2.75, notes[bar % 3] + 12, 0.026, 0.35, glass);
    }
  });
  const breeze = Float32Array.from({ length: n }, () => random() - 0.5);
  let low = 0, high = 0;
  for (let i = -2000; i < n; i++) {
    const noise = breeze[(n + i) % n];
    low += (noise - low) * 0.012;
    high += (noise - high) * (field ? 0.085 : 0.18);
    if (i >= 0) stems.air[i] += (high - low) * (0.047 + 0.022 * Math.sin(tau * i * 3 / n));
  }
  const dry = stems.melody.slice();
  for (const [delay, level] of [[0.081, 0.11], [0.137, 0.07], [beat * 0.75, 0.12], [beat * 1.5, 0.047]]) {
    const shift = Math.round(rate * delay);
    for (let i = 0; i < n; i++) stems.melody[(i + shift) % n] += dry[i] * level * (field ? 0.48 : 1);
  }
  const mix = lane();
  for (const data of Object.values(stems)) for (let i = 0; i < n; i++) mix[i] += data[i];
  const gain = 0.064 / Math.sqrt(mix.reduce((sum, v) => sum + v * v, 0) / n);
  return { stems, mix, gain };
}

function wav(file, pcm, gain, guard = 0) {
  const frames = pcm.length + 2 * guard;
  const b = Buffer.alloc(44 + frames * 2);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) {
    const sample = pcm[(i + pcm.length - guard) % pcm.length];
    b.writeInt16LE(Math.round(sample * 32767 * gain), 44 + 2 * i);
  }
  writeFileSync(file, b);
}

const output = fileURLToPath(new URL("../../src/game/music/", import.meta.url));
const masters = fileURLToPath(new URL("../../artifacts/game-qa/audio-masters/", import.meta.url));
for (const dir of [output, masters]) mkdirSync(dir, { recursive: true });
for (const [name, piece] of Object.entries(pieces)) {
  const { stems, mix, gain } = render(name, piece);
  for (const [stem, data] of Object.entries(stems)) wav(join(masters, name + "-" + stem + ".wav"), data, gain);
  wav(join(masters, name + ".wav"), mix, gain);
  const source = join(masters, name + "-guarded.wav");
  wav(source, mix, gain, Math.round(0.12 * rate));
  execFileSync(process.argv[2] || "ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", source,
    "-c:a", "libmp3lame", "-ar", "24000", "-b:a", "40k", "-map_metadata", "-1", join(output, name + ".mp3")]);
}
