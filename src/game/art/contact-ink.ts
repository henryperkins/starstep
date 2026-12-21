import type { Mat } from "@/game/levels";

const { cos, sin, PI } = Math;
const paper = 0xfff8d8, honey = 0xffbd40, lake = 0x61e9cf, scarlet = 0xff613a;
const plum = 0x532541, ink = 0x223149, blue = 0x216474;
type Stroke = (x: number, y: number, u: number, v: number, width: number, color: number, edge: number, lift?: number, rise?: number) => void;

type Surface = Mat | "pool";
const inks: Record<Surface, [number, number, number]> = {
  grass: [0xe4ff95, 0x93ce58, 0x304736],
  cloud: [0xfafeff, 0x9eecff, 0x345a82],
  wood: [0xffe9b6, 0xedb471, 0x65392c],
  crate: [0xffeba9, 0xe6a052, 0x643025],
  brick: [0xffdf92, 0xff9758, 0x632937],
  sand: [0xfff6d4, 0xffcd73, 0x865134],
  stone: [0xfff5ce, 0xb1c9db, 0x374064],
  roof: [0xffeda5, 0xffae70, 0x5e2935],
  pool: [0xeaffff, 0x77f1f3, 0x145464],
};

// A stroke is a pair of tapered quads in the established shared buffer.
// Its last two coordinates let the tip leave the plane while the foot
// remains on the original moving surface. No new particle clocks.
export function stepInk(cut: Stroke, surface: Surface, stride: boolean, size: number, f: number, low: boolean) {
  const [light, mid, line] = inks[surface];
  const fade = 1 - f * f, t = f * (2 - f);
  const grass = surface === "grass", grain = surface === "wood" || surface === "crate";
  const mist = surface === "cloud" || surface === "pool" || surface === "sand";
  const kick = 4 * f * (1 - f);
  if (stride) {
    const step = size < 1, w = size * fade;
    for (const side of [-1, 1]) {
      const x = side * (0.142 + 0.199 * t), y = 0.05 - 0.39 * t * size;
      const d = (step ? 0.71 : 0.85) * w;
      cut(x, y, side * 0.146 * w, -d, 0.073 * w, light, line, 0.009, 0.115 * w * kick);
      if (!low || !step) {
        cut(x + side * 0.101, y - d * 0.47, side * w * (grass ? 0.16 : 0.086),
          -0.294 * w, w * (grain ? 0.048 : 0.064), mid, line, 0.046 * kick, w * (grass ? 0.23 : 0.14));
      }
    }
    return;
  }
  const n = low ? 6 : 9;
  for (let i = 0; i < n; i++) {
    const a = i * PI * 2 / n + 0.19;
    const x = cos(a), y = sin(a), r = 0.186 + (0.21 + 0.26 * size) * t;
    const w = (0.41 + 0.59 * size) * fade;
    const h = (i % 2 ? 0.22 : 0.39) * w;
    if (mist) {
      // A broken ripple for water and wind, and a low puff on the shelf.
      cut(x * r - y * h * 0.49, y * r + x * h * 0.49, h * y, -h * x,
        0.059 * w, i % 2 ? mid : light, line, 0.085 * kick * size);
    } else {
      const length = grain ? h * 0.91 : grass ? h * 0.61 : h * 0.73;
      const lift = size * kick * (i % 2 ? 0.09 : 0.18);
      cut(r * x, r * y, x * length - (grass ? y * 0.063 : 0), y * length,
        w * (grain ? 0.053 : grass ? 0.076 : 0.094), i % 2 ? mid : light, line, lift,
        (grass ? 0.29 : grain ? 0.074 : 0.112) * w * kick);
    }
    if (i % 2 === 0 && size > 0.49) {
      cut(x * (r + 0.082), y * (r + 0.082), x * h * 0.58, y * h * 0.58,
        0.053 * w, light, line, kick * 0.297 * size, (grass ? 0.14 : 0.056) * w);
    }
  }
}

export function wallInk(cut: Stroke, surface: Mat, f: number, low: boolean) {
  const [light, mid, line] = inks[surface];
  const w = 1 - f * f;
  const r = 0.053 + f * (2 - f) * 0.247;
  const n = low ? 5 : 7;
  for (let i = 0; i < n; i++) {
    const a = PI * (0.08 + 1.84 * i / n);
    const x = cos(a), y = sin(a), reach = w * (i % 2 ? 0.24 : 0.4);
    const rise = (i % 2 ? 0.203 : 0.404) * w * (0.29 + 0.71 * Math.sin(PI * f));
    cut(x * r, y * r, x * reach, y * reach, 0.104 * w,
      i % 2 ? mid : light, line, 0, rise);
    if (i % 2 === 0) {
      cut(x * (r + 0.26 * w), y * (r + 0.26 * w), x * 0.137 * w,
        y * 0.137 * w, 0.066 * w, paper, ink, 0.75 * rise, 0.61 * rise);
    }
  }
}

// Mark the checkpoint once with a linked ring on the ground. The four
// brighter clasps refer to the same compass as the permanent waystone.
export function checkpointInk(cut: Stroke, f: number, low: boolean) {
  const n = low ? 12 : 20;
  const r = 0.58 + 0.61 * f * (2 - f), w = 1 - f * f;
  for (let j = 0; j < n; j++) {
    const a = j * PI * 2 / n, b = (j + 1) * PI * 2 / n;
    const x = r * cos(a), y = r * sin(a);
    const clasp = j % (n / 4) === 0;
    cut(x, y, r * cos(b) - x, r * sin(b) - y, 0.069 * w, clasp ? paper : lake, blue);
    if (clasp) cut(x * 0.92, y * 0.92, 0.33 * w * cos(a), 0.33 * w * sin(a), 0.103 * w, honey, ink);
  }
}

export function gemInk(cut: Stroke, f: number, low: boolean, red: boolean) {
  // Finish in 0.24 s. Keep each fragment appreciably smaller than a
  // live red coin on the next deck, even when it is close to the lens.
  if (f >= 24 / 31) return;
  f *= 31 / 24;
  const t = f * (2 - f), w = 0.762 * (1 - f * f);
  for (const s of [-1, 1]) {
    // Both marks are legible in monochrome. Raised facets are exclusive
    // to the red trail, thin four-point reflections to ordinary coins.
    const x = s * (0.305 + t * 0.414), y = 0.132 + t * 0.51 + s * 0.17;
    if (red) {
      const u = 0.164 * w;
      cut(x, y - u, 0, u * 2, u * 0.765, scarlet, plum);
      cut(x - u * 0.559, y - u * 0.079, u * 0.534, u * 0.965, 0.054 * w, paper, honey);
      cut(x + s * u * 0.46, y - u * 0.1, u * s * 0.895, u * 0.883, 0.055 * w, scarlet, plum);
    } else {
      cut(x - 0.22 * w, y, 0.44 * w, 0, 0.067 * w, honey, plum);
      cut(x, y - 0.26 * w, 0, 0.52 * w, 0.061 * w, paper, honey);
    }
    if (!low) {
      const side = s * (0.216 + 0.082 * t), height = y + 0.348 + t * 0.112;
      cut(side, height - 0.126 * w, 0, 0.252 * w, (red ? 0.083 : 0.042) * w, red ? scarlet : honey, plum);
      cut(side - 0.11 * w, height, 0.22 * w, 0, 0.043 * w, paper, red ? scarlet : honey);
    }
  }
}

export function impactInk(cut: Stroke, f: number, low: boolean, damage: boolean) {
  const w = 1 - f * f, t = f * (2 - f);
  for (const s of [-1, 1]) {
    if (damage) {
      // Two broken, inward-facing cuts at the shoulders. No full-screen
      // light, repeated flicker, or effect riding the invulnerability timer.
      const x = s * (0.455 + t * 0.365), h = 0.316 * w;
      cut(x, 0.19, s * h, h * 1.14, 0.129 * w, scarlet, plum);
      cut(x, 0.19, s * h * 0.73, -h, 0.111 * w, honey, plum);
      if (!low) cut(x * 1.18, 0.21, s * h, 0.05, 0.075 * w, paper, scarlet);
    } else {
      // A successful stomp scatters broad leaves below the boots.
      for (let i = 0; i < (low ? 2 : 4); i++) {
        const a = -0.42 + i * 0.407;
        const x = s * (0.28 + (0.575 + 0.088 * i) * t) * cos(a);
        const y = -0.033 + t * (0.092 + sin(a) * 0.665) - 0.143 * f * f;
        cut(x, y, s * 0.326 * w * cos(a), w * (0.077 + 0.3 * sin(a)),
          0.103 * w, i % 2 ? lake : 0xdaf185, blue);
      }
    }
  }
}

export function returnInk(cut: Stroke, f: number) {
  const t = f * (2 - f), w = 1 - f * f;
  for (const s of [-1, 1]) {
    const x = s * (0.97 - t * 0.57);
    for (let i = 0; i < 3; i++) {
      const y = 0.149 * i + 0.143 * t;
      cut(x, y, s * (0.191 + 0.088 * i) * w, 0.1 * w, 0.056 * w, i === 2 ? paper : lake, blue);
    }
  }
}

// Rolled paper takes off in two fans beside Pip. Each twist has a
// narrow light face and a darker reverse. Keep the middle open for the
// raised paws. The last fold is gone before the held salute ends.
export function streamerInk(cut: Stroke, f: number, low: boolean) {
  if (f >= 0.9) return;
  const w = Math.min(1, (0.9 - f) / 0.35);
  for (const s of [-1, 1]) {
    for (let i = 0; i < (low ? 4 : 7); i++) {
      const seed = i * 2.471 + 0.282 * s;
      const x = s * (0.462 + (0.406 + i * 0.32) * f + 0.135 * f * sin(14 * f + seed));
      const y = 0.111 + 0.082 * cos(seed) + (2.13 + 1.59 * sin(seed)) * f - 4.64 * f * f;
      const a = seed + s * f * (5.71 + cos(seed) * 2.28);
      const b = a - s * 1.17;
      const u = 0.229 * w * cos(a), v = 0.229 * w * sin(a);
      const light = i % 3 === 0 ? paper : i % 3 === 1 ? lake : honey;
      const back = i % 3 === 0 ? honey : i % 3 === 1 ? 0x269297 : 0xea7431;
      const width = (0.05 + 0.03 * Math.abs(cos(a))) * w;
      cut(x, y, u, v, width, light, ink);
      cut(x + u, y + v, cos(b) * 0.195 * w, sin(b) * 0.195 * w, 0.81 * width, back, plum);
      if (!low && i % 3 === 0) {
        cut(x - u * 0.73, y - v * 0.73, u * 0.495, v * 0.495, width * 0.72, paper, honey);
      }
    }
  }
}
