// Production paint, derived from STARSTEP’s pip-craft/atlas.mjs. Each island
// has a gutter. Local coordinates run from the hem (v=0) to the top (v=1).
import { createRequire } from "node:module";
const { encode } = createRequire(new URL("../../../scripts/stage7-assets/package.json", import.meta.url))("jpeg-js");
const { sin, cos, exp, abs, PI } = Math;
const tau = 2 * PI;
const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * clamp(f));
const tint = (a, f) => a.map((v) => v * f);
const bell = (x, w) => exp(-((x / w) ** 2));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const frac = (x) => x - Math.floor(x);
const shift = (x) => frac(x + 0.5) - 0.5;

// one set of low-frequency ribs, a narrower twisted stitch and an edge shadow
function knit(u, v, ribs, rows) {
  const a = u * ribs,
    b = v * rows,
    k = shift(a);
  const thread = cos(tau * (b + 0.8 * abs(shift(a * 3))));
  return (
    1.019 +
    0.053 * cos(tau * k) -
    0.212 * bell(0.5 - abs(k), 0.075) +
    0.042 * thread +
    0.018 * cos(6 * PI * a)
  );
}

export function paintAtlas(palette) {
  const sheet = new Uint8ClampedArray(1024 * 1024 * 4);
  const colors = Object.fromEntries(
    Object.entries(palette.colors).map(([k, c]) => [
      k,
      c.match(/\w\w/g).map((n) => parseInt(n, 16)),
    ]),
  );
  const { coat, coatShadow, cap, fur, innerEar, muzzle, scarf, cuff, paper, ink, boot, sole } =
    colors;
  const regions = {};
  let seed = 7729;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  }
  function fill(name, x, y, w, h, fn, grain = 0.022) {
    const pad = 6,
      W = w - 2 * pad,
      H = h - 2 * pad;
    regions[name] = [x + pad, y + pad, W, H];
    // Author at 1024 square, then filter the entire sheet together.
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const u = clamp((i - pad + 0.5) / W),
          v = clamp(1 - (j - pad + 0.5) / H);
        const c = fn(u, v),
          k = 4 * (x + i + (y + j) * 1024),
          d =
            0.36 *
            grain *
            (noise() + 0.42 * sin(0.87 * i + 1.62 * j) + 0.32 * cos(1.3 * i - 1.1 * j));
        for (let a = 0; a < 3; a++) sheet[k + a] = c[a] * (1 + d);
        sheet[k + 3] = 255;
      }
  }
  const freckles = [[0.28, 0.21], [0.36, 0.217], [0.43, 0.207]];
  fill("face", 0, 0, 600, 280, (u, v) => {
    const a = abs(u - 0.5) * tau,
      y = 0.02 + 0.53 * v;
    const eye = bell(a - 0.39, 0.258) * bell(y - 0.32, 0.096);
    const cheek = bell(a - 0.72, 0.32) * bell(y - 0.257, 0.046);
    const tuft = 0.0028 * sin(39 * a + v * 7) + 0.002 * cos(72 * a - v * 18);
    const line =
      0.244 -
      0.017 * bell(a - 0.36, 0.17) +
      0.012 * bell(a - 0.87, 0.28) -
      0.048 * smooth(0.86, 1.65, a) -
      0.065 * smooth(1.35, 2.1, a);
    let c = mix(fur, muzzle, 0.61 * eye);
    c = mix(c, innerEar, 0.84 * cheek + 0.32 * smooth(1, 2.8, a));
    c = mix(c, muzzle, smooth(line + 0.006, line - 0.004, y - tuft) * smooth(1.97, 1.12, a));
    // Copper-biased, curved guard hairs and short lines of pale underfur.
    const strand = a * 41 + 1.7 * sin(8 * v + 1.7 * a);
    const tuftVein = bell(shift(strand), 0.13) * bell(shift(8 * v - a), 0.25);
    c = mix(c, muzzle, 0.21 * tuftVein);
    c = tint(c, 1 - 0.06 * bell(shift(strand + 0.34), 0.12));
    for (const [angle, height] of freckles)
      c = mix(c, cap, 0.54 * bell(a - angle,0.018) * bell(y - height,0.0047));
    const brim = 0.45 - 0.105 * smooth(0.5, 3, a);
    const mouth = bell(a - 0.323, 0.032) * bell(y - 0.194, 0.008);
    const shade =
      0.19 * bell(y - brim, 0.052) +
      0.075 * bell(y - 0.078, 0.05) +
      0.132 * bell(a - 0.39, 0.243) * bell(y - 0.306, 0.064);
    return tint(c, 1.015 - shade - 0.108 * mouth - 0.18 * bell(a, 0.13) * bell(y - 0.226, 0.018));
  });
  function eye(u, v, side) {
    const x = 2 * u - 1,
      y = 2 * v - 1,
      edge = Math.hypot(x, y);
    // Gaze slightly inward. Both highlights face the same light source.
    const r = Math.hypot((x + 0.092) * 1.048, (y + 0.105) * 0.912);
    let c = tint(paper, 1.02 - 0.18 * smooth(0.63, 1, edge) - 0.13 * smooth(0.25, 1, y));
    let iris = mix(boot, mix(boot, scarf, 0.49), 1.08 * smooth(0.5, -0.69, y));
    iris = tint(iris, 0.96 + 0.062 * cos(24 * Math.atan2(y, x)));
    iris = mix(iris, sole, smooth(0.51, 0.6, r));
    iris = mix(iris, tint(boot, 0.5), smooth(0.45, 0.39, r));
    c = mix(c, iris, smooth(0.653, 0.626, r));
    c = mix(c, mix(boot, ink, 0.46), smooth(0.894 - 0.088 * y, 0.93 - 0.088 * y, edge));
    c = mix(c, paper, smooth(0.179, 0.153, Math.hypot(x - 0.161 * side, y - 0.218)));
    c = mix(c, muzzle, smooth(0.061, 0.04, Math.hypot(x + 0.289 * side, y + 0.29)));
    return c;
  }
  fill("eye", 600, 0, 210, 210, (u, v) => eye(u, v, 1), 0.005);
  fill("eyeLeft", 350, 726, 170, 170, (u, v) => eye(u, v, -1), 0.005);
  fill("shell", 810, 0, 214, 210, (u, v) => {
    const x = (u - 0.5) * 2,
      y = (v - 0.5) * 2;
    let c = mix(innerEar, tint(cap, 0.74), 0.49 * bell(x + 0.09, 0.49) * bell(y - 0.16, 0.66));
    const tufts =
      0.252 * bell(x - 0.095, 0.15) + 0.168 * bell(x - 0.35, 0.12) + 0.19 * bell(x + 0.16, 0.104);
    c = mix(
      c,
      muzzle,
      smooth(-0.34 + tufts, -0.37 + tufts, y) * smooth(-0.37, 0.1, x) * smooth(0.68, 0.25, x),
    );
    return c;
  });
  fill("rib", 600, 210, 424, 70, (u, v) =>
    tint(cuff, knit(u, v, 18, 6) * (0.89 + 0.12 * sin(v * PI))),
  );
  fill(
    "crown",
    0,
    280,
    640,
    158,
    (u, v) => {
      const f = knit(u + 0.008 * sin(v * PI), v, 20, 15);
      return tint(
        cap,
        f * (0.99 + 0.063 * sin(PI * v) - 0.24 * bell(v - 0.036, 0.08) - 0.23 * bell(v - 1, 0.138)),
      );
    },
    0.058,
  );
  fill(
    "brim",
    0,
    438,
    640,
    78,
    (u, v) => {
      const edge = bell(v - 0.16, 0.026) + bell(v - 0.84, 0.026);
      return tint(mix(cuff, scarf, edge * 0.47), knit(u, v, 36, 8) * (0.955 + 0.082 * sin(v * PI)));
    },
    0.043,
  );
  fill(
    "wrap",
    640,
    280,
    384,
    108,
    (u, v) => {
      const fold = 0.405 + 0.156 * sin(tau * u + 0.31);
      return tint(
        mix(scarf, cuff, 0.94 * smooth(0.161, 0.117, v)),
        1.025 -
          0.255 * bell(v - fold, 0.06) -
          0.07 * bell(v - 0.065, 0.06) +
          0.036 * bell(v - fold + 0.11, 0.08) +
          0.029 * sin(182 * v),
      );
    },
    0.054,
  );
  const bands = palette.tail_bands_base_to_tip.map((k) => colors[k]);
  fill(
    "tail",
    640,
    388,
    384,
    128,
    (u, v) => {
      const flow = tau * 25 * u + sin(11 * v + tau * u * 3);
      const s = v + 0.013 * sin(tau * 5 * u) + 0.008 * cos(tau * 17 * u) + 0.012 * sin(flow);
      let c = bands[0];
      for (const [i, line] of [0.32, 0.49, 0.77].entries())
        c = mix(c, bands[i + 1], smooth(line - 0.008, line + 0.008, s));
      return tint(
        c,
        0.99 -
          0.29 * bell(v - 0.15, 0.11) +
          0.032 * cos(flow) + 0.021 * sin(2 * flow - 5 * v) +
          0.013 * sin(141 * u - 3 * v),
      );
    },
    0.066,
  );
  fill(
    "jacket",
    0,
    516,
    624,
    210,
    (u, v) => {
      const w = abs(u - 0.5),
        open = 0.004 + 0.032 * (1 - smooth(0, 0.635, v)),
        placket = w - open;
      const hem = v - 0.085 - 0.033 * bell(placket, 0.012);
      const seam = Math.min(placket * 3.6, hem);
      let c = tint(
        coat,
        0.94 +
          0.115 * bell(w - 0.107, 0.081) -
          0.09 * bell(w - 0.26, 0.04) -
          0.27 * bell(v - 0.91, 0.175),
      );
      c = mix(c, coatShadow, 0.86 * bell(seam - 0.014, 0.019) + 0.48 * bell(w - 0.346, 0.004));
      c = mix(c, cuff, 0.95 * smooth(0.008, -0.009, seam));
      c = tint(
        c,
        1 -
          0.18 * bell(w, 0.004) +
          0.18 * bell(seam - 0.031, 0.008) -
          0.16 * bell(hem + 0.007, 0.014),
      );
      const stitch = Math.min(hem, placket * 3.6);
      const dash = hem < placket * 3.6 ? w * 53 : v * 13.5;
      c = mix(
        c,
        mix(cuff, scarf, 0.42),
        0.98 * bell(stitch - 0.067, 0.012) * smooth(0.45, 0.29, abs(shift(dash))),
      );
      // Four-point gold embroidery on the back yoke is visible from chase.
      const spine = 0.5 - w;
      const vertical = Math.abs(v - 0.44);
      const patch = (spine * 22) ** 0.65 + (vertical * 6.2) ** 0.65;
      c = mix(c, coatShadow, 0.82 * smooth(1.24, 1.08, patch));
      c = mix(c, scarf, smooth(1.04, 0.91, patch));
      c = mix(c, cuff, smooth(0.68, 0.48, patch));
      const pocket = Math.hypot((w - 0.11) * 4.4, (v - 0.33) * 0.45);
      c = mix(
        c,
        coatShadow,
        0.64 * bell(w - 0.126 + 0.041 * v, 0.004) * smooth(0.11, 0.07, pocket),
      );
      return tint(
        c,
        1 -
          0.15 * bell(w, 0.16) * bell(v - 0.77, 0.097) -
          0.26 * bell(w, 0.045) * bell(v - 0.593, 0.115),
      );
    },
    0.049,
  );
  fill(
    "sleeve",
    624,
    516,
    220,
    210,
    (u, v) =>
      tint(
        coat,
        0.97 -
          0.145 * bell(v - 0.09, 0.1) -
          0.16 * bell(v - 0.49 - 0.056 * cos(u * tau), 0.033) -
          0.15 * bell(v - 0.92, 0.063) -
          0.19 * bell(abs(u - 0.5) - 0.235, 0.007) +
          0.09 * bell(v - 0.57, 0.055),
      ),
    0.046,
  );
  fill(
    "pom",
    844,
    516,
    180,
    210,
    (u, v) => {
      const a = v * 9,
        b = u * 13 + 0.5 * Math.floor(a) + 0.09 * sin(9 * v);
      const loop = Math.hypot(shift(a - 0.5), shift(b));
      return tint(
        scarf,
        1.085 -
          0.203 * smooth(0.18, 0.52, loop) +
          0.036 * cos(tau * 3 * loop) -
          0.15 * bell(v, 0.16),
      );
    },
    0.065,
  );
  fill("shoe", 0, 726, 350, 170, (u, v) => {
    const a = abs(u - 0.5),
      front = smooth(0.19, 0.105, a);
    const curve = 0.385 + 0.055 * cos(tau * 3 * a);
    const line = Math.min(abs(v - curve), abs(a - 0.277) * 2.2);
    let c = tint(boot, 1.18 + 0.36 * front * bell(v - 0.25, 0.22) - 0.26 * bell(v - 0.715, 0.19));
    c = tint(
      c,
      1 -
        0.36 * bell(line, 0.011) +
        0.23 * bell(line - 0.022, 0.009) -
        0.25 * bell(v - 0.038, 0.032),
    );
    // Burnished toe, crossing laces and a small heel patch.
    const laces = bell(shift((v - 0.61) * 7.7 + a * 4.4), 0.073);
    c = mix(c, cuff, 0.78 * laces * smooth(0.105,0.07,a) * bell(v - 0.61, 0.112));
    c = mix(c, scarf, 0.7 * bell(a - 0.48, 0.035) * bell(v - 0.46,0.12));
    return mix(
      c,
      cuff,
      0.51 * bell(v - curve + 0.045, 0.009) * smooth(0.35, 0.26, abs(shift(u * 35))),
    );
  });
  fill("peach", 520, 726, 74, 170, (u, v) =>
    tint(mix(fur, innerEar, 0.39 * bell(v - 0.18, 0.21)), 1 - 0.1 * bell(v - 0.92, 0.13)),
  );
  fill("trouser", 594, 726, 202, 170, (u, v) =>
    tint(
      coatShadow,
      0.98 -
        0.18 * bell(v - 0.82, 0.27) -
        0.15 * bell(v - 0.42 + 0.087 * cos(tau * u), 0.037) -
        0.11 * bell(v - 0.21, 0.13),
    ),
  );
  fill(
    "streamer",
    796,
    726,
    228,
    170,
    (u, v) => {
      let c = mix(scarf, cuff, smooth(0.269, 0.247, v));
      return tint(
        c,
        1 +
          0.079 * sin(tau * 6 * u) -
          0.23 * bell(v - 0.291, 0.015) -
          0.27 * bell(v - 0.87, 0.18) +
          0.035 * cos(29 * PI * u),
      );
    },
    0.047,
  );
  for (const [i, role] of Object.keys(colors).entries()) {
    fill(role, 64 * (i % 16), 896, 64, 128, () => colors[role], 0);
  }
  function uv(name, u = 0.5, v = 0.5) {
    const [x, y, w, h] = regions[name];
    return [(x + w * u) / 1024, (y + h * (1 - v)) / 1024];
  }
  // Area filtering preserves both fine threads and the gutter at smaller sizes.
  function jpeg(size = 640, quality = 78) {
    const data = new Uint8ClampedArray(size * size * 4);
    const pitch = 1024 / size;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const ox = pitch * x, oy = pitch * y, off = 4 * (y * size + x);
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let j = Math.floor(oy); j < oy + pitch; j++) for (let i = Math.floor(ox); i < ox + pitch; i++) {
          const dx = Math.min(i + 1, ox + pitch) - Math.max(i, ox);
          const dy = Math.min(j + 1, oy + pitch) - Math.max(j, oy);
          sum += (sheet[4 * (1024 * j + i) + c] ?? 0) * dx * dy;
        }
        data[off + c] = sum / (pitch * pitch);
      }
      data[off + 3] = 255;
    }
    return encode({ data, width: size, height: size }, quality).data;
  }
  return { uv, regions, jpeg };
}
