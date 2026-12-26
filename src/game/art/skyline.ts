import * as T from "three";
import { seedStream } from "@/game/presentation";
import { hilltown, farmBelt } from "@/game/art/hilltown";
import { orreries, type FloatingCrag } from "@/game/art/observatory";
import { vents } from "@/game/art/cinders";
import { distantAbbeys } from "@/game/art/steeples";
import { horizonBatch } from "@/game/art/horizon-batch";
import { rolling, seas } from "@/game/art/cloud-roll";
import { highAir } from "@/game/art/high-air";
import { turnSails, type Mill } from "@/game/art/windmill";
import { slowTurns, type Moving } from "@/game/art/slow-turns";
import type { CourseId } from "../levels";

/** Clouds in the simple sky, drawn when distant scenery is off. */
export const wisps = "sin(n.x * 9.0 + uTime * 0.04) * sin(n.z * 7.0 + n.y * 3.0 + uTime * 0.03)";

/** Their clock. The pattern moves against it, so shared air runs it backward
 * and the clouds travel downwind. The earlier view keeps its old clock. */
export function wispTime(time: number, air?: number) {
  return air === undefined ? time : -air;
}

// All heights here are angular slopes, on cylinders outside every route.
// Paint the distant sky, crags and valley mist back to front. No textures,
// scene copy, lights or depth writes. Two draws including the drifting ink.
const { PI, sin, cos, abs, max, sqrt } = Math;
const tau = 2 * PI;
const colors = {
  //             snow      crags     slopes    pines     mist      cloud     shadow
  keep:   [0xdce5f4, 0x88a8cf, 0x699cb6, 0x477e85, 0xbadad2, 0xfff4d9, 0x90b5df],
  meadow: [0xfff7df, 0x90b3d1, 0x659ca4, 0x407b71, 0xbcdfce, 0xfffbed, 0x98bfde],
  clouds: [0xfff3ed, 0x9da4da, 0x869bcb, 0x6084a9, 0xc8ddfa, 0xfffdf4, 0xb5c1ed],
  ember:  [0xffb26d, 0xc37268, 0x8f505b, 0x64374c, 0xf29765, 0xffce90, 0xb1666a],
  crown:  [0xffe6a8, 0xba85a0, 0x9378a0, 0x745789, 0xffdeb8, 0xffedca, 0xd19aad],
} satisfies Record<CourseId, number[]>;

function paper(name: string, order: number) {
  const xyz: number[] = [], rgba: number[] = [], faces: number[] = [];
  const pigments = new Map<number, T.Color>();
  function tint(hex: number) {
    let c = pigments.get(hex);
    if (!c) pigments.set(hex, c = new T.Color(hex));
    return c;
  }
  const brush = new T.Color();
  function point(a: number, r: number, h: number, ink: number, opacity = 1, wash = ink, amount = 0) {
    const c = brush.copy(tint(ink)).lerp(tint(wash), amount);
    xyz.push(sin(a) * r, h * r, -cos(a) * r);
    rgba.push(c.r, c.g, c.b, opacity);
    return xyz.length / 3 - 1;
  }
  function tri(a: number, b: number, c: number) {
    faces.push(a, b, c);
  }
  // Adjacent cross sections share their boundary vertices.
  function link(first: number, stride: number) {
    for (let j = first; j < first + stride - 1; j++) {
      faces.push(j - stride, j, j + 1, j - stride, j + 1, j - stride + 1);
    }
  }
  let earlier = Infinity;
  const separate = () => { earlier = faces.length; };
  // How far the breeze may carry each vertex of a cross section, from none
  // to all of its reach. Anything never lifted is fixed.
  const sway: number[] = [];
  const lift = (first: number, ...weights: number[]) => weights.forEach((w, i) => { sway[first + i] = w; });
  function finish() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geometry.setAttribute("color", new T.Uint8BufferAttribute(rgba.map(x => Math.round(x * 255)), 4, true));
    geometry.setIndex(faces);
    geometry.setDrawRange(0, earlier);
    if (sway.length) geometry.setAttribute("heave", new T.Uint8BufferAttribute(
      Array.from({ length: xyz.length / 3 }, (_, i) => Math.round(255 * (sway[i] ?? 0))), 1, true));
    const material = new T.MeshBasicMaterial({
      vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false, fog: false,
    });
    material.forceSinglePass = true;
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    mesh.renderOrder = order;
    return mesh;
  }
  return { point, tri, link, lift, finish, separate };
}
export type Ink = ReturnType<typeof paper>;

// Reposition three of the existing drifting banks for Skykeep, preserving
// the seed stream and leaving a window around the great tower's flag.
const courtBanks: Partial<Record<number, [angle: number, rise: number, width: number, height: number]>> = {
  5: [-0.473, 0.306, 0.254, 0.118],
  8: [0.459, 0.275, 0.228, 0.123],
  13: [-0.67, 0.154, 0.31, 0.069],
};

function puff(p: Ink, r: number, centre: number, base: number, span: number, rise: number, opacity: number) {
  for (let j = 0; j <= 8; j++) {
    const t = j / 8, b = centre + (2 * t - 1) * span;
    const envelope = sin(PI * t), h = rise * (0.58 * envelope + 0.52 * abs(sin(tau * t)));
    const k = p.point(b, r - 1, base + h, 0xfff7e9, 0);
    p.point(b, r - 1, base + h * 0.74, 0xffeedb, opacity * envelope);
    p.point(b, r - 1, base - 0.45 * rise * envelope, 0xd5d7ef, 0);
    if (j) p.link(k, 3);
  }
}

// The thin companion stroke lends its triangles to a lit fold across the
// front of each bank and two more samples around the rounded silhouette.
function courtCloud(p: Ink, a: number, r: number, y: number, width: number, height: number,
                    alpha: number, n: number, lobes: number[][]) {
  if (height <= 0.016) return puff(p, r, a, y, width * 0.76, height * 1.4, alpha * 0.68);

  // Meet each neighbouring arc on its shoulder. At either tip all five
  // rows converge, including both of the transparent edges.
  const [west, left, peak, right, east] = lobes;
  const x = peak[0] * 0.74, w = peak[1] * 0.9;
  const seams = [-1, -0.71, x - w, x + w, 0.71, 1];
  const tops = [0.15 + west[2] * 0.4, 0.54 + left[2] * 0.28, 1, 0.47 + right[2] * 0.28, 0.14 + east[2] * 0.4];
  const joins = [0, tops[0] * 0.92, tops[1] - 0.055, tops[3] - 0.05, tops[4] * 0.92, 0];
  // Pip sees these two banks before the camera starts to follow.
  // Reinvest a dozen samples per bank in their bright upper contours.
  if (width >= 0.2 && height > 0.1 && abs(a) < 0.5) n += 12;
  const tip = Math.round(n * 0.13), side = Math.round(n * 0.2);
  const steps = [tip, side, n + 2 - 2 * (tip + side), side, tip];
  for (let i = 0; i < steps.length; i++) {
    const lift = tops[i] - (joins[i] + joins[i + 1]) / 2;
    for (let j = i ? 1 : 0; j <= steps[i]; j++) {
      const u = j / steps[i], t = 0.3 * u + 0.35 * (1 - cos(PI * u));
      const across = T.MathUtils.lerp(seams[i], seams[i + 1], t), b = a + across * width;
      const cap = T.MathUtils.lerp(joins[i], joins[i + 1], t) + lift * sin(PI * u);
      const envelope = sqrt(max(0, 1 - across * across));
      const fade = alpha * T.MathUtils.smoothstep(1 - abs(across), 0, 0.18);
      const top = y + height * cap, foot = y - height * envelope * (0.11 + 0.035 * cos(PI * across));
      const cool = 0.46 - 0.39 * sin(tau * u);
      const k = p.point(b, r, top + height * 0.026 * envelope, 0xfff7e9, 0);
      p.point(b, r, top - height * 0.032 * envelope, 0xfffae9, fade, 0xffedd6, cool * 0.72);
      p.point(b, r, y + height * (cap * 0.51 - 0.025 * envelope), 0xfff3de, fade, 0xc2d3ef, cool * 0.91);
      p.point(b, r, foot, 0xb5caed, fade * 0.94, 0xd1d8ed, 0.46 * cap);
      p.point(b, r, foot - height * 0.155 * envelope, 0xb4c9ed, 0);
      if (i || j) p.link(k, 5);
    }
  }
  puff(p, r, a + (x - 0.2) * width, y + 0.12 * height, width * 0.42, height * 0.35, 0.86);
}

// Spend the ridge's four strips on two overlapping ranges. The near saddles
// sit off the far summits so the cool folds show through the tower gaps.
function courtRange(layer: Ink, steps: number, phase: number) {
  const { point, link } = layer;
  const [snow, rock, , , fog] = colors.keep;
  for (const near of [false, true]) {
    const ridge = (a: number) => {
      const wave = near ? 7 * a + 0.87 * sin(4 * a) + 1.38 : 8 * a + 1.19 * sin(3 * a) + phase;
      const crest = 0.5 + 0.5 * cos(2 * wave);
      const shelf = near ? 0.018 * sin(5 * a + 0.6) + 0.011 * cos(13 * a)
        : 0.026 * sin(4 * a + phase) + 0.015 * cos(12 * a - phase);
      const shoulder = 0.008 * cos(27 * a + (near ? 0.52 : 0.2)) + 0.003 * sin(41 * a + 0.79);
      const base = (near ? 0.065 : 0.091) + shelf + (near ? 0.077 : 0.115) * crest * (0.78 + 0.22 * crest) + shoulder;
      // The gap above the chart looks through the village to a high pass.
      // Stagger its two ridges and feather them back into the rest of the range.
      if (a <= 5.42 || a >= 5.96) return base;
      const pass = T.MathUtils.smoothstep(a, 5.42, 5.58) * (1 - T.MathUtils.smoothstep(a, 5.8, 5.96));
      const rise = near ? 0.026 + 0.011 * cos(48 * a) :
        0.082 * Math.exp(-(((a - 5.76) / 0.155) ** 2)) + 0.012 * cos(53 * a - 0.8);
      return base + pass * rise;
    };
    for (let i = 0; i <= steps; i++) {
      const a = i / steps * tau, h = ridge(a);
      const sun = T.MathUtils.clamp(0.23 + 4 * (ridge(a - 0.018) - ridge(a + 0.018)), 0, 0.48);
      // A broad wash follows the lit shoulder, with snow only on the far range.
      const ice = T.MathUtils.smoothstep(h, 0.145, 0.25);
      const k = near ? point(a, 128, h, 0x6596c6, 0.92, 0x9cc1df, 0.08 + sun)
        : point(a, 128, h, rock, 0.96, snow, 0.06 + 0.37 * ice + 0.4 * sun);
      point(a, 128, h - 0.055 - 0.012 * cos(19 * a), near ? 0x709fc3 : rock, 0.96, snow, 0.04 + 0.26 * sun);
      point(a, 128, near ? -0.15 : -0.38, fog, near ? 0 : 0.45);
      if (i) link(k, 3);
    }
    if (!near) puff(layer, 128, 5.674, 0.128, 0.197, 0.042, 0.7);
  }
  puff(layer, 128, 5.608, 0.071, 0.125, 0.029, 0.56);
}

export function skyline(course: CourseId, rich: boolean, low = false, castle = false) {
  const ember = course === "ember", isles = course === "clouds", crown = course === "crown";
  // Each course owns its sky. The larger walk only changes the distance
  // to the village below, never the cloud banks or the mountain geometry.
  const farm = course === "meadow", courtyard = course === "keep";
  const phase = farm ? 1.24 : ember ? 2.7 : 0.32;
  const random = seedStream(farm ? 173 : isles ? 521 : ember ? 651 : crown ? 703 : 319);
  const [snow, rock, middle, dark, fog, sunlight, shade] = colors[course];
  const sky = paper(course + "-alpine-cloud", -13);
  const land = paper(course + "-painted-valley", -12);
  const { point, tri, link } = land;
  const steps = rich ? 384 : 288;
  // Arc clusters break up the silhouette. Separate the narrow warm rim,
  // cream body, cool shadow and vapor that vanishes into the next bank.
  function cloud(p: Ink, a: number, r: number, y: number, width: number, height: number, alpha: number) {
    const n = height <= 0.016 ? 10 : width < 0.19 ? 18 : rich ? 32 : 24;
    const lobes = [
      [-0.68, 0.32, 0.13 + 0.25 * random()], [-0.32, 0.38, 0.39 + 0.47 * random()],
      [-0.14 + 0.3 * random(), 0.34 + 0.13 * random(), 1],
      [0.37, 0.33, 0.36 + 0.34 * random()], [0.62, 0.38, 0.16 + 0.16 * random()],
    ];
    if (courtyard && p === sky) return courtCloud(p, a, r, y, width, height, alpha, n, lobes);
    // A small bank under a crag moves less than an open deck.
    const reach = isles || crown ? Math.min(1, height * r / 8.4) : 0;
    for (let j = 0; j <= n; ++j) {
      const t = 2 * j / n - 1, b = a + t * width, fade = alpha * (1 - t ** 6);
      let cap = 0;
      for (const [x, w, h] of lobes) cap = max(cap, h * sqrt(max(0, 1 - ((t - x) / w) ** 2)));
      const top = y + height * cap;
      const k = p.point(b, r, top, sunlight, fade);
      p.point(b, r, top - height * (0.047 + 0.08 * (1 + t)), sunlight, fade, shade, 0.13);
      p.point(b, r, y + height * (0.34 * cap - 0.02), shade, fade * 0.9, sunlight, 0.36);
      p.point(b, r, y - height * (0.065 + 0.18 * (1 - t * t)), shade, fade * 0.87);
      p.point(b, r, y - height * 0.63, fog, 0);
      if (reach) p.lift(k, reach * cap, 0.94 * reach * cap, 0.5 * reach * cap, 0.14 * reach * cap, 0);
      if (j) p.link(k, 5);
    }
  }

  for (let i = 0; i < (rich ? 18 : 14); i++) {
    const bearing = i * 2.4 + phase * 0.46;
    // Leave a patch of clear blue behind the high roof on arrival. The banks
    // continue to drift with the same wind and freeze with reduced motion.
    const angle = courtyard && cos(bearing) > 0.93 ? bearing + Math.sign(sin(bearing)) * 0.51 : bearing;
    const height = (ember ? 0.064 : courtyard ? 0.091 : 0.12) * (0.4 + random());
    const rise = 0.05 + 0.24 * random();
    const width = (0.17 + random() * 0.31) * (courtyard ? 0.83 : 1);
    const bank = courtyard && courtBanks[i];
    const [a, y, w, h] = bank || [angle, rise, width, height];
    cloud(sky, a, 146, y, w, h, ember ? 0.46 : 0.98);
    cloud(sky, a + (bank && a < 0 ? -0.33 : 0.27), 144, y - (bank ? 0.084 : 0.023), 0.09 + random() * 0.12, 0.015, 0.8);
  }

  const ridge = (a: number) => {
    const shelf = sin(4 * a + phase) * 0.036 + 0.025 * cos(a * 12 - phase);
    const crest = 1 - abs(sin(8 * a + 1.19 * sin(3 * a) + phase));
    const bite = sin(37 * a + phase) * 0.012 + sin(85 * a) * 0.006;
    const height = 0.046 + shelf + (ember ? 0.114 : 0.154) * crest + bite;
    // The Sunwing dial is hollow. Keep the opening clear against the sunrise.
    if (crown) return -0.034 + height * T.MathUtils.smoothstep(1 - cos(a), 0.015, 0.19);
    return isles ? height * 0.61 - 0.083 : height;
  };
  const fold = (a: number) => 0.019 + sin(7 * a + phase) * 0.034 + 0.013 * sin(16 * a) + 0.004 * cos(46 * a);
  const edge = (a: number) => -0.048 + 0.023 * sin(6 * a + phase) + 0.014 * cos(13 * a) + 0.006 * sin(31 * a);
  if (courtyard) courtRange(land, steps, phase);
  else for (let i = 0; i <= steps; i++) {
    const a = i / steps * tau, h = ridge(a), d = ridge(a + 0.017) - h;
    const golden = T.MathUtils.clamp(0.16 - d * 11, 0, 0.53);
    const ice = ember || isles ? 0 : T.MathUtils.smoothstep(h, 0.095, 0.186);
    const k = point(a, 128, h, rock, 0.96, snow, 0.055 + ice * 0.7 + 0.37 * golden);
    point(a, 128, h - 0.005 - ice * (0.011 + 0.049 * abs(sin(31 * a))), rock, 1, snow, golden + ice * 0.39);
    point(a, 128, h - 0.009 - ice * (0.011 + 0.049 * abs(sin(31 * a))), rock, 1, snow, golden * 0.36);
    point(a + 0.037, 128, h * 0.23 - 0.066, rock, 0.95, fog, 0.55);
    point(a, 128, -0.38, fog, 0.45);
    if (i) link(k, 5);
  }
  function hill(radius: number, ink: number, contour: (a: number) => number, nearest: boolean) {
    for (let i = 0; i <= steps; ++i) {
      const a = i / steps * tau, h = contour(a);
      const sun = 0.09 + 0.061 * sin(19 * a + phase) + 0.028 * cos(43 * a);
      const k = point(a, radius, h, ink, 1, snow, sun);
      point(a, radius, h - 0.013 - sin(47 * a) * 0.009, ink, 1, snow, 0.55 * sun);
      point(a, radius, h - 0.04, ink);
      point(a, radius, h - (nearest ? 0.19 : 0.13), fog, 1);
      point(a, radius, -0.62, fog, 0);
      if (i) link(k, 5);
    }
  }

  // Tiny non-interactive landmarks in the haze. Spires repeat the high
  // roofs of the Crown. Narrow basalt needles replace them at the forge.
  function spire(a: number, y: number, h: number, r: number) {
    const w = h * (ember ? 0.53 : 0.175);
    if (ember) {
      // A broken escarpment. Lit fractures point down to the basin.
      for (let i = 0; i <= 8; ++i) {
        const x = i / 4 - 1, b = a + x * w;
        const top = y + h * (1 - abs(x + 0.22) * 0.53 + sin(i * 3.3 + a) * 0.11);
        const k = point(b, r, top, middle, 1, snow, 0.23);
        point(b, r, top - 0.005, middle, 1, snow, 0.08);
        point(b + w * x * 0.32, r, y - 0.06, dark, 1, snow, i % 3 === 0 ? 0.17 : 0.04);
        if (i) link(k, 3);
      }
      return;
    }
    const tip = point(a + w * 0.22, r, y + h, middle);
    const eave = y + h * 0.58;
    const west = point(a - w, r, eave, dark, 1, fog, 0.11);
    point(a, r, eave - 0.002, middle);
    point(a + w, r, eave, middle, 1, sunlight, 0.16);
    tri(tip, west, west + 1); tri(tip, west + 1, west + 2);
    const k = point(a - w * 0.75, r, y - 0.014, dark, 1, fog, 0.26);
    point(a, r, y - 0.014, middle, 1, fog, 0.22);
    point(a + w * 0.75, r, y - 0.014, middle, 1, snow, 0.35);
    link(k, 3);
    if (h > 0.052) {
      const b = point(a, r, y + h * 1.2, middle);
      tri(tip, b, point(a - 1.9 * w, r, y + h * 1.14, rock, 1, snow, 0.41));
    }
  }
  const crags: FloatingCrag[] = [];
  if (isles) {
    // Suspended, pointed outcrops, never a flat landing or brass edge.
    for (let i = 0; i < 14; ++i) {
      const a = 0.36 + i * 2.4, w = 0.036 + 0.055 * random(), y = random() * 0.22 - 0.035;
      crags.push([a, y, w]);
      for (let j = 0; j <= 17; j++) {
        const x = j * 2 / 17 - 1, b = a + x * w;
        const h = y + w * ((1 - x * x) * 0.31 + 0.09 * random());
        const k = point(b, 105, h, middle, 1, snow, 0.5);
        point(b, 105, h - 0.014, dark, 1, fog, 0.16);
        point(b - w * x * 0.26, 105, y - w * 0.42, dark, 1, middle, random());
        point(b - w * x * 0.58, 105, y - w * (0.52 + (1 - abs(x)) * (1.2 + 0.6 * sin(7 * j))), rock, 0.71);
        if (j) link(k, 4);
      }
      if (i % 2 === 0) spire(a + w * 0.17, y + w * 0.29, w * 0.83, 105);
      cloud(land, a + w * 0.17, 103, y - w * 0.75, w * 2, w * 0.47, 0.88);
    }
  } else if (!crown) {
    for (let i = 0; i < (ember ? 8 : 5); ++i) {
      const a = i * 2.4 + 0.44;
      for (let j = -2; j <= 2; ++j) {
        const at = a + (ember ? 0.05 : 0.013) * j;
        spire(at, fold(at), 0.037 + (ember ? 0.09 : 0.028) * random() - 0.012 * abs(j), 111);
      }
    }
    hill(111, middle, fold, false);
    for (let i = 0; i < (rich ? 48 : 40); i++) {
      const start = i * 2.4;
      for (let j = 0; j < 5 + (i % 4); j++) {
        const a = start + j * 0.011, y = edge(a) - 0.012;
        const h = 0.02 + random() * (ember ? 0.066 : 0.042), w = h * (ember ? 0.59 : 0.29);
        for (let l = 0; l < (ember ? 1 : 3); l++) {
          const hw = w * (1 - l * 0.24), b = y + l * h * 0.25;
          const tip = point(a + (ember ? w * cos(j) * 0.53 : 0), 91, b + (ember ? h : 0.51 * h), dark, 1, middle, 0.22);
          const foot = point(a - hw, 91, b, dark);
          point(a + hw, 91, b, dark, 1, middle, 0.24);
          tri(foot, tip, foot + 1);
        }
      }
    }
    hill(91, dark, edge, true);
  }
  // Cloud decks wrap under the horizon and screen its lower extent. On
  // Ember they read as long horizontal strata of kiln smoke.
  for (let i = 0; i < (rich ? 19 : 15); i++) {
    const a = i * 2.4 + 0.82;
    const y = -0.25 - random() * 0.16 + (isles || crown ? 0.088 : 0);
    cloud(land, a, 79, y, 0.26 + random() * 0.29, (ember ? 0.04 : 0.105) + 0.05 * random(), ember ? 0.48 : 0.97);
  }
  sky.separate();
  land.separate();
  highAir(course, sky, land, rich, low);
  const group = new T.Group();
  group.name = course + "-illustrated-horizon";
  group.position.z = crown || isles ? -24 : ember ? -21 : 0;
  let trim = false, alive = false;
  const add = (mesh: T.Mesh, mills: Mill[] = [], stir?: (vertex: number) => number) => {
    // A rotating tip can travel up to twice its radius. Only the blocks
    // that contain a sail need the larger conservative clip volume.
    const sweeps = mills.map(m => ({ first: m.first, end: m.first + m.offsets.length, travel: .18 * m.radius }));
    let batch: ReturnType<typeof horizonBatch> | undefined, active = false;
    // The live camera includes the phone's clip-space rotation, a photo
    // lens or the restoration pullback. Read it only after matrix updates.
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      if (!trim && !active) return;
      batch ??= horizonBatch(mesh, sweeps, stir);
      batch(camera, trim, alive);
      active = trim;
    };
    group.add(mesh);
    return mesh;
  };
  const [clouds, valley] = [sky, land].map(layer => {
    const mesh = layer.finish(), { heave } = mesh.geometry.attributes;
    const roll = heave && rolling(mesh.material, "painted");
    add(mesh, [], heave && (i => heave.getX(i) * (seas.painted.lean + seas.painted.swell)));
    return { mesh, roll };
  });
  // Allocate the local horizon only when a player can see it. Changing the
  // comparison uses visibility, never a level reload or another sky pass.
  let setting: T.Mesh | undefined;
  let sails: ReturnType<typeof turnSails> | undefined, turns: ReturnType<typeof slowTurns> | undefined;
  const local = (enabled: boolean) => {
    if (enabled && !setting) {
      const ink = paper(course + "-outskirts", -11);
      let mills: Mill[] = [], moving: Moving[] = [];
      if (crown) distantAbbeys(ink, rich, low);
      else if (ember) vents(ink, rich);
      else if (isles) moving = orreries(ink, crags, rich, low);
      else if (farm) mills = farmBelt(ink, rich, low);
      else moving = hilltown(ink, rich, low);
      setting = add(ink.finish(), mills, i => moving.find(m => i >= m.first && i < m.first + m.count)?.travel ?? 0);
      // Keep the village beyond the return walk and camera while preserving its angles from the centre.
      if (course === "keep" && castle) setting.scale.setScalar(1.55);
      if (mills.length) sails = turnSails(setting, mills);
      if (moving.length) turns = slowTurns(setting, moving, isles ? 105 : 74);
    }
    if (setting) setting.visible = enabled;
  };
  return { group, mist: fog, local, drift: (seconds: number, limit = false, downwind = false, living = false) => {
    trim = limit;
    alive = living;
    for (const { roll } of [clouds, valley]) roll?.(living ? seconds : undefined);
    // Plants and flags lean toward +x. Ahead of Pip, so does a cloud.
    clouds.mesh.rotation.y = seconds * (downwind ? -0.004 : 0.004);
    if (!setting?.visible) return;
    sails?.(seconds);
    turns?.(living ? seconds : undefined);
  } };
}
