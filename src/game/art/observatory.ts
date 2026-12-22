import type { Level } from "@/game/levels";
import * as T from "three";
import { turn, type Point } from "@/game/art/inlay";
import { panoramaBrush } from "@/game/art/hilltown";
import type { Ink } from "@/game/art/skyline";
import { seedStream } from "@/game/presentation";
import { turning, type Moving } from "@/game/art/slow-turns";
const { PI, sin, cos } = Math;

export type FloatingCrag = [number, number, number];

const blue = 0x7b90bd, violet = 0x657eb1, shadow = 0x5879a3, stone = 0x9eb3d0;
const lit = 0xe8e2ce, cloud = 0xc2d4ed, warm = 0xdcc9ae;

// An instrument is built at the same angular position, depth and height
// as its island. The shafts are incomplete and there is no bright flat lip.
export function orreries(ink: Ink, anchors: FloatingCrag[], rich: boolean, low = false) {
  const { wash, quad, tri } = panoramaBrush(ink, 105);
  type XY = [number, number];
  const rings: Moving[] = [];
  // A ring with a speed turns about its long axis. The others are mounted.
  function orbit(x: number, y: number, v: number, h: number, tilt: number, a: number, sweep: number, size: number,
    speed = 0) {
    const project = (t: number, r: number, wide = v, tall = h): XY => {
      const u = (wide + r) * cos(t), b = (tall + r) * sin(t);
      return [x + u * cos(tilt) - b * sin(tilt), y + u * sin(tilt) + b * cos(tilt)];
    };
    const n = v < .022 && sweep <= PI * 1.2 ? (low ? 5 : rich ? 10 : 7) : (low ? 13 : rich ? 28 : 18);
    let first = -1;
    for (let i = 0; i < n; i++) {
      const t = a + sweep * i / n, e = t + sweep / n;
      const k = quad(project(t, 0), project(e, 0), project(e, size), project(t, size),
        sin(t) > 0 ? blue : violet, sin(t) > 0 ? warm : stone);
      if (first < 0) first = k;
    }
    if (!speed) return;
    const long = Math.max(v, h), half = turning(long, Math.min(v, h), speed);
    rings.push({ first, count: n * 4, travel: 210 * long, at: (i, air) => {
      const corner = i % 4, t = a + sweep * ((i >> 2) + (corner === 1 || corner === 2 ? 1 : 0)) / n;
      return project(t, corner > 1 ? size : 0, v > h ? v : half(air), v > h ? half(air) : h);
    } });
  }
  function moon(x: number, y: number, r: number, ochre: boolean) {
    const n = rich ? 13 : 9;
    const p = (a: number): XY => [x + cos(a) * r, y + sin(a) * r];
    for (let j = 0; j < n; j++) {
      const a = turn * j / n;
      tri(p(a), p(a + turn / n), [x - r * 0.18, y + r * 0.46],
        sin(a + 0.32) > 0 ? ochre ? warm : stone : blue, ochre ? lit : cloud);
    }
  }
  anchors.forEach(([a, y, w], i) => {
    const heel = y + w * 0.178;
    const x = a + w * (i % 2 ? -0.141 : 0.089);
    const r = w * (i % 3 === 1 ? 0.682 : 0.782);
    const top = heel + r * 1.19;
    const local = (u: number, v: number): XY => [x + u * w, heel + v * w];
    // Broken arcade behind the mounting. Keep the wall and its returns
    // under an angled course, well below the value of the true gold lip.
    for (const d of [-1, 1]) {
      const rise = d < 0 ? .38 : .275;
      const foot = d * .66;
      quad(local(d * .04, .128), local(foot, rise * .43), local(foot, rise), local(0, rise * .78), shadow, stone);
      const angle = d < 0 ? .03 : .364;
      orbit(x + w * d * .342, heel + w * .028, w * .198, w * (rise * .68), 0, angle, PI - .461, .043 * w);
      if (!low) {
        tri(local(foot, rise * .41), local(foot, .012), local(d * .41, rise * .62), violet, blue);
        tri(local(foot, rise), local(0, rise * .789), local(foot, rise + .046), blue, cloud);
      }
    }
    for (const k of [-1, 0, 1]) {
      const u = x + w * k * 0.627;
      const h = heel + r * (k === 0 ? 0.574 : k === 1 ? 0.484 : 0.821);
      wash(u, y - w * 0.071, 0.109 * w, h - y, violet, blue);
      wash(u + w * 0.043, y, 0.04 * w, h - y, blue, stone);
      wash(u, h - w * 0.08, w * 0.151, w * 0.069, violet, lit);
      if (!low) {
        wash(u, y + .105 * w, .15 * w, .054 * w, violet, stone);
        wash(u, h - .136 * w, .122 * w, .029 * w, shadow, stone);
        wash(u - w * .037, y + w * .169, w * .017, h - y - .319 * w, shadow, blue);
        // Slightly irregular breaks keep the three shafts distinct.
        if (k !== 0 && i % 2 === 0)
          tri([u - .109 * w, h - .184 * w], [u - .049 * w, h - .173 * w], [u - .098 * w, h - .303 * w], shadow);
      }
      if (k < 0) {
        tri([u - w * 0.112, h], [u + w * 0.112, h], [u + w * 0.043, h + w * 0.27], violet, blue);
      }
    }
    const sign = i % 2 ? 1 : -1;
    if (i % 3 === 2) {
      // A refractor, fork mount and oblique eyepiece on the western dome.
      const axis = sign * (0.419 + 0.068 * (i % 4));
      const p = (along: number, across: number): XY => [
        x + w * (along * cos(axis) - across * sin(axis)),
        top + w * (along * sin(axis) + across * cos(axis)),
      ];
      wash(x, heel, w * 0.212, r * 0.727, violet, blue);
      orbit(x, top - w * 0.064, r * 0.594, r * 0.589, 0, PI, PI, w * 0.103);
      quad(p(-0.745, -0.075), p(0.77, -0.149), p(0.77, 0.161), p(-0.745, 0.074), shadow, stone);
      quad(p(-.694, .032), p(.751, .061), p(.759, .106), p(-.693, .061), blue, cloud);
      quad(p(-.918, -.044), p(-.735, -.064), p(-.735, .057), p(-.918, .034), shadow, stone);
      for (const t of [-0.64, -0.29, 0.44, 0.731]) {
        const b = t < 0 ? 0.119 : 0.201;
        quad(p(t, -b), p(t + 0.092, -b), p(t + 0.092, b), p(t, b), blue, warm);
      }
      quad(p(0.804, -0.203), p(0.88, -0.114), p(0.88, 0.129), p(0.804, 0.204), stone, lit);
      quad(p(.83, -.15), p(.884, -.081), p(.884, .118), p(.83, .161), violet, 0x83a9c0);
      tri(p(.838, -.043), p(.869, .117), p(.841, .093), stone, lit);
      if (!low) {
        wash(x, top - .408 * w, .065 * w, w * .382, violet, shadow);
        wash(x + .053 * w, top - .414 * w, .019 * w, w * .362, shadow, stone);
        wash(x, top - .441 * w, .124 * w, .074 * w, shadow, warm);
        quad(p(-.81, -.068), p(-.893, -.064), p(-.893, .067), p(-.81, .063), violet, warm);
      }
      moon(x, top, w * 0.117, false);
    } else if (i % 4 !== 2 && i !== 13) {
      const u = x - w * 0.168, k = x + w * 0.168;
      quad([u, heel], [k, heel], [x + w * 0.058, top], [x - w * 0.058, top], shadow, blue);
      orbit(x, top, r, r, 0.13, 2.52, 5.236, w * 0.073);
      orbit(x, top, r * 1.24, r * 0.364, sign * 0.495, 0.056, turn - 0.14, w * 0.059, sign * (0.085 + 0.012 * (i % 3)));
      if (rich) orbit(x, top, r * 0.374, r, sign * 0.346, 0, turn, w * 0.038, -sign * 0.124);
      moon(x, top, w * 0.179, true);
      if (!low) {
        orbit(x, top, .213 * w, .081 * w, -.526, PI, PI * 1.17, .025 * w);
        for (let j = 0; j < 9; ++j) {
          const t = 2.69 + j * .595, q = w * (j % 2 ? .057 : .102);
          const tick = (angle: number, radius: number): XY => [x + cos(angle + .13) * radius, top + sin(angle + .13) * radius];
          quad(tick(t - .028, r - q), tick(t + .028, r - q), tick(t + .017, r), tick(t - .017, r), violet, warm);
        }
      }
      moon(x + 0.865 * r, top + 0.46 * sign * r, w * 0.125, false);
      wash(x, heel + r * 0.37, w * 0.137, w * 0.032, stone, warm);
    } else {
      orbit(x, top - w * 0.236, r * 0.652, r * 0.648, 0.1, 0.122, PI, w * 0.063);
      wash(x, heel, w * 0.354, w * 0.542, violet, stone);
      for (let j = -1; j <= 1; j++) wash(x + w * j * 0.203, heel, w * 0.05, w * 0.397, blue, shadow);
      // Two curved shutters meet the opening in the drum. Let the fading
      // light on the eastern half separate it from the larger broken ring.
      const dome = (u: number): XY => local(.376 * u, .557 + Math.sqrt(Math.max(0, 1 - u * u)) * .345);
      for (const s of [-1, 1]) {
        for (let k = 1; k < 8; ++k) {
          const u = s * k / 8, v = s * (k + 1) / 8;
          quad(local(.376 * u, .542), local(.376 * v, .542), dome(v), dome(u),
            s < 0 ? violet : blue, s < 0 ? stone : cloud);
        }
        tri(local(s * .027, .557), local(s * .27, .557), dome(s * .142), violet, blue);
      }
      wash(x, heel + .491 * w, .413 * w, .046 * w, shadow, warm);
      if (rich) for (let j = -1; j <= 1; j++) {
        const m = j * .203;
        tri(local(m - .049, .393), local(m, .456), local(m + .049, .393), shadow);
        tri(local(m, .412), local(m, .138), local(m + .039, .145), blue, warm);
      }
    }
    // Scattered chains of columns melt into an oblique cloud passing
    // across the mounting. The lower edge fades freely onto the sky.
    for (let k = 0; k <= 16; k++) {
      const t = k / 8 - 1, u = a + t * w * 1.64;
      const drift = y + w * (0.112 * sin(5 * t) - 0.122 + t * 0.212);
      const fade = (1 - t ** 4) * 0.823;
      const j = ink.point(u, 104.6, drift + w * (0.145 + 0.072 * cos(16 * t)), lit, fade);
      ink.point(u, 104.6, drift, cloud, fade);
      ink.point(u, 104.6, drift - w * 0.308, stone, 0);
      if (k) ink.link(j, 3);
    }
  });
  return rings;
}

// Bent, paired strokes with an unpainted core. No planar cloud deck,
// shadow caster, additional transparency pass or geometry above the void.
export function cirrus(level: Level, light: boolean) {
  const random = seedStream(18023);
  const xyz: number[] = [], rgba: number[] = [], faces: number[] = [], starts: number[] = [];
  const dusk = new T.Color(0x94abd5), foam = new T.Color(0xfffaeb), haze = new T.Color(0xd9eaff);
  const arcs = [
    [-9, 2, 9], [11, -6, 9], [-7, -12, 6], [7, -17, 6],
    [-11, -21, 8], [8, -25, 7], [-23, -28, 6], [16, -29, 5],
    [-10, -36, 7], [5, -40, 5], [-13, -45, 9], [19, -48, 9],
    [9, -51, 6], [-8, -56, 9], [11, -61, 6], [-26, -43, 6],
  ];
  arcs.forEach(([x, z, r], i) => {
    const sign = i % 3 ? -1 : 1;
    const y = level.killY - 2.81 - random() * 1.47;
    const curves = light ? 2 : i % 2 ? 2 : 3;
    for (let j = 0; j < curves; ++j) {
      const width = (1 - j * 0.219) * (0.92 + random() * 0.163);
      const arch = 1.041 + random() * 0.718;
      const point = (t: number, k: number): Point => {
        const a = 0.91 * PI * t, s = sin(t * PI) ** 2;
        const v = cos(a) * width, end = (1 - t) * width * sin(1.61 * a);
        const brush = s * (0.629 + 0.143 * cos(t * turn + i)) * (1 - j * 0.246);
        return [x + r * (0.513 * v + 0.058 * j + 0.205 * end) + brush * k,
          y + 0.86 * sin(a + 0.896) + 0.674 * end - j * 0.478 + 0.79 * k * brush,
          z + sign * (arch * sin(a * 1.46) + r * 0.234 * v + j * 0.68) - k * brush];
      };
      // A thin sunlit ridge and a translucent leeward edge. Wash out
      // the final sweep before it could read as a spike under a shuttle.
      const n = light ? 9 : 14;
      for (let m = 0; m <= n; m++) {
        const t = m / n, arc = sin(t * PI) ** 2;
        const frost = arc * (.62 + .272 * sin(16 * t + i) + .185 * cos(24 * t - i));
        const [a, b, c] = point(t, 1), base = xyz.length / 3;
        xyz.push(...point(t, -1.9), a, b, c, a + .32 * frost, b + frost, c - .52 * frost);
        const alpha = Math.min(.963, arc * 1.34) * (j ? .61 : .954);
        rgba.push(...dusk.toArray(), 0, ...(j ? haze : foam).toArray(), alpha, ...haze.toArray(), 0);
        // Where the stroke starts on its path downwind. None restarts in the
        // first second, while the breeze is still rising.
        const start = Math.round(229 * ((i * 0.618 + j * 0.27) % 1));
        starts.push(start, start, start);
        if (m) {
          for (let k = base; k < base + 2; ++k) faces.push(k - 3, k, k + 1, k - 3, k + 1, k - 2);
        }
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Uint8BufferAttribute(rgba.map(v => Math.round(255 * v)), 4, true));
  g.setAttribute("stream", new T.Uint8BufferAttribute(starts, 1, true));
  g.setIndex(faces);
  return g;
}
