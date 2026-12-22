import { seedStream } from "@/game/presentation";
import type { Ink } from "@/game/art/skyline";
import { windmill, type Mill } from "@/game/art/windmill";
import { flagAt, type Moving } from "@/game/art/slow-turns";

// Draw in angular coordinates. The distance between two ends of a roof is
// measured along the cylinder, so looking west never uncovers a cut edge.
export function panoramaBrush(ink: Ink, radius: number) {
  type P = [number, number];
  const point = ([x, y]: P, c: number, alpha = 1) => ink.point(x, radius, y, c, alpha);
  function quad(a: P, b: P, c: P, d: P, lo: number, hi = lo, fade = 1) {
    const i = point(a, lo, fade);
    point(b, lo, fade);
    point(c, hi);
    point(d, hi);
    ink.tri(i, i + 1, i + 2);
    ink.tri(i, i + 2, i + 3);
    return i;
  }
  function tri(a: P, b: P, c: P, lo: number, hi = lo) {
    ink.tri(point(a, lo), point(b, lo), point(c, hi));
  }
  function wash(x: number, y: number, w: number, h: number, lo: number, hi = lo, fade = 1) {
    quad([x - w, y], [x + w, y], [x + w, y + h], [x - w, y + h], lo, hi, fade);
  }
  return { tri, quad, wash };
}

type Brush = ReturnType<typeof panoramaBrush>;
type Point = [number, number];
const slate = 0x557898, blue = 0x86aac3, pearl = 0xc5d3c9, shade = 0x8cafb7;
const eaves = 0x608497, sun = 0xf0d7a0, cloud = 0xb2d4d5;

// Turn the house about its ridge. Paint the wall returns, lintels and lit
// cheeks before laying the slate, so the eaves cast one continuous shadow.
function cottage(b: Brush, x: number, y: number, h: number, tower: boolean, rich: boolean, low: boolean,
  flags?: Moving[]) {
  const { tri, quad, wash } = b;
  const seed = Math.floor(x * 127 + h * 91), flip = seed & 1 ? -1 : 1;
  const w = h * (tower ? .149 : .5 + .06 * Math.sin(seed));
  const p = (u: number, v: number): Point => [x + flip * w * u, y + h * v];
  const line = (a: number, t: number, r: number, height: number, c: number, lit = c) =>
    wash(x + flip * w * a, y + h * t, w * r, h * height, c, lit);
  const left = flip === 1 ? 0x7499a9 : 0x9ebbbd;
  const cheek = flip === 1 ? pearl : 0xaac2c2;
  const roof = tower ? .615 : .53, ridge = tower ? -.23 : -.3;
  quad(p(-1, 0), p(ridge, 0), p(ridge, roof - .034), p(-1, roof), left, flip === 1 ? shade : pearl);
  quad(p(ridge, 0), p(1, 0), p(1, roof), p(ridge, roof - .034), shade, cheek);
  quad(p(-1, roof - .045), p(ridge, roof - .082), p(ridge, roof), p(-1, roof), left, eaves);
  quad(p(ridge, roof - .082), p(1, roof - .045), p(1, roof), p(ridge, roof), shade, eaves);
  const lit = !low && seed % 4 === 0;
  if (tower) {
    const helm = seed & 2 ? 1 : .92;
    for (const s of [-.63, .12, .62]) {
      const c = s === .62 && lit ? sun : 0x52768b;
      line(s, .424, .108, .084, eaves, c);
      if (!low) tri(p(s - .108, .508), p(s + .108, .508), p(s, .539), c);
    }
    line(0, .382, 1.045, .021, eaves, cheek);
    if (!low) {
      line(-.24, 0, .052, .38, left, 0xb2c7c3);
      line(.41, .16, .119, .102, eaves);
      line(.41, .238, .125, .018, shade, cheek);
      line(0, .372, 1.084, .011, slate);
      for (const s of [-.844, -.14, .84]) line(s, .344, .072, .034, eaves, shade);
    }
    const peak = p(0, helm), base = p(ridge, roof - .031);
    const l = p(-.832, roof + .056), m = p(-.157, roof + .032), r = p(.845, roof + .056);
    const face = flip === 1 ? 0x6796b6 : 0x6089a7;
    quad(p(-1.26, roof), base, m, l, slate, 0x7096ad);
    quad(base, p(1.26, roof), r, m, face, blue);
    tri(l, m, peak, slate, blue);
    tri(m, r, peak, face, 0xb8d4da);
    if (!low) {
      tri(m, p(-.03, roof + .045), peak, 0x8fb7c8, pearl);
      tri(p(-1.23, roof), l, p(-.34, roof + .021), slate, 0x7094a6);
      line(0, helm - .021, .112, .019, 0xb78d75, sun);
    }
    if (seed % 3 !== 0) {
      const pole = x, cap = y + h * helm;
      wash(pole, cap - .001, .00078, .021, eaves);
      const cloth: Point[] = [[0, .008], [.011, .006], [.011, .016], [0, .019], [.01, .016], [.01, .006], [.026, .009]];
      const [k, l, m, n, o, q, r] = cloth.map(([u, v]): Point => [pole - u, cap + v]);
      const first = quad(k, l, m, n, 0xbc7a6b, 0xe6b38b);
      tri(o, q, r, 0xa7696a, 0xf0d299);
      flags?.push({ first, count: cloth.length, travel: 5, at: (i, air) =>
        flagAt(pole, 74, .026, cloth[i][0] / .026, cap + cloth[i][1], air) });
    } else if (!low) {
      line(0, helm - .01, .046, .049, slate, sun);
    }
  } else {
    const gable = p(.293, 1), corner = p(ridge, roof - .035);
    const hue = seed % 3 === 0 ? 0x668696 : slate;
    quad(p(-1.165, roof), corner, gable, p(-.58, .97), hue, flip === 1 ? blue : 0xa0b9c9);
    tri(corner, p(1.12, roof), gable, cheek, 0x95b4bd);
    tri(corner, p(-.153, roof - .015), gable, eaves, slate);
    tri(gable, p(1.04, roof - .014), p(1.195, roof + .01), slate, blue);
    line(.31, .592, .084, .127, eaves, slate);
    if (!low) {
      line(.07, .206, .091, .155, eaves, lit ? sun : slate);
      line(.706, .212, .094, .16, eaves, lit ? sun : slate);
      line(.37, .402, .631, .023, eaves, 0xa8bdb6);
      line(ridge, .02, .048, .392, eaves, 0x7695a1);
      line(.944, .093, .038, .291, eaves);
      tri(p(-.66, .933), gable, p(-.54, .991), blue, pearl);
      // Broken strokes follow the slope of the roof.
      tri(p(-.976, .641), p(-.189, .62), p(-.63, .66), hue, blue);
      tri(p(-.862, .766), p(-.059, .728), p(-.285, .768), 0x6a91ab, blue);
    }
    if (rich) {
      line(-.78, .28, .084, .087, eaves);
      line(.304, .561, .16, .029, 0x98acab, pearl);
      tri(p(.157, .741), p(.45, .741), p(.31, .84), shade, cheek);
      line(.34, .038, .139, .243, left, eaves);
    }
    if (!(seed & 4)) {
      line(-.7, .725, .11, .38, shade, pearl);
      if (!low) {
        line(-.75, .71, .047, .379, eaves, shade);
        line(-.7, 1.061, .151, .058, 0x7491a0, pearl);
      }
    }
  }
}

// The village sits below the high valley rim, separated from K07 by a
// wash of air and steep pine slopes. Keep the middle of the seal wall clear.
export function hilltown(ink: Ink, rich: boolean, low = false) {
  const b = panoramaBrush(ink, 74), rng = seedStream(4107), flags: Moving[] = [];
  for (const x of [-0.71, 0.74, 1.61, 2.5, 3.32, 4.13, 4.94]) {
    const y = -0.073 + rng() * 0.049;
    const fold = (t: number) => y + 0.053 * (1 - t * t) + 0.008 * Math.sin(9 * t + x);
    for (let i = 0; i <= 32; ++i) {
      const t = i / 16 - 1, a = x + t * 0.362, h = fold(t);
      const k = ink.point(a, 75, h, 0x629a9c, 1 - t ** 8);
      ink.point(a, 75, h - 0.06, 0x6597a2, 1 - t ** 8);
      ink.point(a, 75, h - 0.206, cloud, 0);
      if (i) ink.link(k, 3);
    }
    for (const u of [-0.48, 0.17, 0.47]) {
      const height = (u === 0.17 ? 0.129 : 0.086) + rng() * 0.044;
      cottage(b, x + u * 0.35, fold(u) - 0.024, height, true, rich, low, flags);
    }
    for (let i = 0; i < (rich ? 12 : 8); ++i) {
      const t = ((i % 6) - 2.5) * 0.26 + rng() * 0.071, a = x + t * 0.36;
      cottage(b, a, fold(t) - (i < 6 ? 0.017 : 0.046), 0.044 + 0.033 * rng(), false, rich, low);
    }
    for (let i = 0; i <= 40; i++) {
      const t = i / 20 - 1, a = x + t * 0.39;
      const h = fold(t) - 0.023 - 0.012 * Math.cos(5 * t), alpha = 1 - t ** 8;
      const k = ink.point(a, 73, h, 0x639291, alpha);
      ink.point(a, 73, h - 0.054, 0x6496a1, alpha);
      ink.point(a, 73, h - 0.14, cloud, 0);
      if (i) ink.link(k, 3);
    }
    // A switchback in the haze, narrow where it meets the gables.
    if (!low) for (let i = 0; i <= 17; i++) {
      const t = i / 17, a = x + .051 * Math.sin(x * 9 + 5.8 * t);
      const y = fold((a - x) / .39) - .033 - t * .108;
      const w = .002 + t * .011, alpha = .43 * (1 - t);
      const k = ink.point(a - w, 73, y, 0xe6d9ab, alpha);
      ink.point(a + w, 73, y, 0xd5cca7, alpha);
      if (i) ink.link(k, 2);
    }
    // Finish linking the entire strip before emitting any pine triangles.
    for (let i = -15; i <= 15; i += rich ? 2 : 3) {
      const t = i / 20, a = x + t * 0.39 + 0.01 * rng();
      const h = fold(t) - 0.019 - 0.012 * Math.cos(5 * t), top = h + rng() * 0.037 + 0.007;
      const w = .005 + .163 * (top - h);
      b.tri([a - w, h], [a, h - 0.014], [a, top], 0x567f87, 0x537682);
      b.tri([a, h - 0.014], [a + w, h], [a, top], 0x58848a, 0x70a399);
      if (!low) {
        const y = h + .32 * (top - h);
        b.tri([a - w * .88, y], [a, y - .004], [a, top], 0x547884, 0x5e8789);
        b.tri([a, y - .004], [a + w * .84, y], [a, top], 0x65958f, 0x8ab49e);
      }
    }
  }
  return flags;
}

export function farmBelt(ink: Ink, rich: boolean, low = false) {
  const b = panoramaBrush(ink, 77), rand = seedStream(29145);
  const mills: Mill[] = [];
  const hill = (t: number, j: number) => -0.098 + 0.128 * (1 - t * t) +
    0.028 * Math.cos(4.37 * t + j) + 0.006 * Math.sin(t * 14 + j);
  for (let j = 0; j < 6; j++) {
    const x = 0.584 + j * Math.PI / 3, y = hill(0, j);
    if (j % 2 === 1) {
      const a = x + 0.018;
      cottage(b, x - 0.054, y - 0.013, 0.076, false, rich, low);
      cottage(b, x + 0.092, y - 0.018, 0.055, false, rich, low);
      b.quad([a - 0.037, y - 0.021], [a + 0.036, y - 0.021],
        [a + 0.019, y + 0.091], [a - 0.019, y + 0.091], 0x6e958d, 0xc8d8bf);
      b.tri([a - 0.031, y + 0.086], [a + 0.032, y + 0.086], [a, y + 0.126], slate, blue);
      b.quad([a - .036, y - .018], [a - .016, y - .018],
        [a - .011, y + .087], [a - .02, y + .087], 0x5e8b81, 0x83a9a0);
      b.wash(a, y + .082, .028, .004, 0x607b7d, slate);
      b.wash(a, y + .021, .005, .021, 0x5e837f, 0x537675);
      b.wash(a, y + .046, .009, .003, 0xa6baab, pearl);
      const mill = windmill(ink, a, y + .076, 77, low, rich);
      if (!low) mills.push(mill);
      b.wash(a, y + .071, .005, .01, 0x5e7974, 0xa8b397);
      b.wash(a, y + .075, .003, .004, 0xa88c65, sun);
    }
    const n = rich ? 48 : 32;
    for (let i = 0; i <= n; i++) {
      const t = i * 2 / n - 1, a = x + t * 0.513, y = hill(t, j), f = 1 - t ** 6;
      const k = ink.point(a, 76, y, 0x94b37b, f);
      ink.point(a, 76, y - 0.023, 0x79a48b, f);
      ink.point(a, 76, y - 0.067 - t * 0.012, 0x4d897b, f);
      ink.point(a, 76, y - 0.076 - t * 0.012, 0x9dbb8c, f);
      ink.point(a, 76, y - 0.142, 0x699b8e, f * 0.92);
      ink.point(a, 76, y - 0.216, cloud, 0);
      if (i) ink.link(k, 6);
    }
    // Stagger planting so the last field fades into the mist. Keep these
    // muted fruit trees far from the crisply edged crowns of the true route.
    for (let row = 0; row < 2; row++) {
      for (let i = -7; i <= 7; i += rich ? 1 : 2) {
        const t = (i + 0.46 * row) / 9, a = x + t * 0.493, h = hill(t, j) - 0.027 - row * 0.068;
        const r = 0.013 + rand() * 0.01 + 0.004 * row;
        const shadow = row ? 0x43796d : 0x53806c;
        const light = i % 3 ? 0x95b970 : 0xb4c57a;
        const p = (u: number, v: number): Point => [a + r * u, h + r * v];
        // A cool pool of shade ties each trunk to the curve of its field.
        b.quad(p(-1.46, -.04), p(-.21, -.181), p(.64, .04), p(-.26, .14), shadow, 0x629479);
        b.quad(p(-.14, -.015), p(.107, -.015), p(.08, 1.13), p(-.047, 1.14), 0x547666, 0x758465);
        const lean = .193 * Math.cos(i * 7 + row * 3 + j);
        const n = low ? 7 : rich ? 14 : 11;
        const pivot = ink.point(a, 77, h + 1.65 * r, 0x69936b);
        let last = 0;
        for (let k = 0; k < n; ++k) {
          const phase = Math.PI * 2 * k / n, s = Math.sin(phase), c = Math.cos(phase);
          const size = 1 + .097 * Math.cos(phase * 5 + i) + .068 * Math.sin(phase * 3 + row);
          const v = ink.point(a + r * (s * size + lean), 77, h + r * (1.66 + .97 * c * size),
            shadow, 1, light, Math.max(0, .43 + .42 * c + .23 * s));
          if (k) ink.tri(last, v, pivot);
          last = v;
        }
        ink.tri(last, pivot + 1, pivot);
        if (!low) {
          b.tri(p(-.59, 2), p(.21, 2.34), p(.803, 1.955), 0x7da35f, light);
          b.tri(p(.13, 1.4), p(.37, 1.84), p(.977, 1.62), 0x6f9c64, 0x92b271);
          b.tri(p(-.42, .842), p(-.71, 1.47), p(.087, 1.03), shadow, 0x639667);
          if ((i + row) % 2) {
            b.wash(a + .34 * r, h + 1.892 * r, r * .115, r * .227, 0xb37958, 0xe4b176);
            if (rich) b.wash(a - .23 * r, h + 1.44 * r, r * .119, r * .24, 0xbb795d, 0xe6bc7f);
          }
        }
      }
    }
  }
  return mills;
}
