import { type Inlay, type Point, turn } from "@/game/art/inlay";

const field = 0x162b49, deep = 0x233f5e, shade = 0x416281, bronze = 0xb48250;
const sun = 0xebca8b, dusk = 0x74a9b4, pearl = 0xb9d7d7;

// The marks belong to the wall. A rose at the plaza, a lens on the far
// landing, a changing moon on the high arc and a comet on the long jumps.
// Keep the entire relief on one sloping course below the original brass.
export function starChart(brush: Inlay, index: number, w: number, h: number) {
  const r = Math.min(w * .111, h * .193), mid = -.447 * h;
  const half = Math.min(w * .291, 2.51), far = half / r;
  const p = (x: number, y: number): Point => [r * x, mid + r * y, 0];
  const sky = index >= 6 && index <= 8;
  const star = (x: number, y: number, size: number, elongate = 1) => {
    const c = p(x, y);
    for (let i = 0; i < 4; ++i) {
      const t = turn * i * .25, end = p(x + size * Math.cos(t), y + size * Math.sin(t) * elongate);
      for (const side of [-1, 1]) {
        const a = t + side * turn / 8;
        const foot = p(x + size * .369 * Math.cos(a), y + size * .369 * Math.sin(a));
        brush.tri(c, foot, end, side > 0 ? sun : bronze, i > 1 ? bronze : pearl, sun);
      }
    }
  };
  // Cut into blue slate. Faceted metal only touches the lower and upper
  // cheeks. There is no complete round gold silhouette below a jump.
  for (const d of [-1, 1]) {
    brush.quad(p(0, .93), p(1.18 * d, .359), p(1.055 * d, -.354), p(0, -.886), deep, field);
    for (let j = 0; j < 3; j++) {
      const x = d * (.762 + .19 * j), y = .457 - .254 * j;
      const edge = d * (far - (2 - j) * .416);
      brush.quad(p(x, y + .086), p(edge, y + .02), p(edge - .234 * d, y - .088),
        p(x + .211 * d, y - .065), sky ? dusk : j === 1 ? sun : bronze, j === 1 ? bronze : shade);
    }
    brush.tri(p(0, .94), p(d * .937, .685), p(d * 1.198, .333), pearl, dusk, shade);
    brush.tri(p(0, -.938), p(d * .951, -.661), p(d * 1.202, -.339), bronze, shade, field);
    const x = d * (far * .671);
    brush.jewel(x * r, mid + .105 * r, .096 * r, .19 * r, 0, pearl, shade);
  }
  if (index === 3) {
    for (let i = 0; i < 4; ++i)
      brush.rim(0, mid, r * .603, r * .744, 0, dusk, 5, .18 + i * turn / 4, 1.211, 0, shade);
    star(0, 0, .959, .911);
  } else if (index === 5) {
    const lens = (x: number, y: number) => p(x * .916 - y * .403, y * .916 + x * .403);
    brush.quad(lens(-.74, -.104), lens(.63, -.228), lens(.63, .228), lens(-.74, .104), dusk, pearl);
    for (const [x, y] of [[-.73, .166], [.186, .22], [.58, .314]])
      brush.quad(lens(x, -y), lens(x + .128, -y), lens(x + .128, y), lens(x, y), bronze, sun);
    for (const s of [-1, 1])
      brush.tri(p(-.13, -.02), p(.053, -.02), p(.431 * s, -.604), sun, bronze, dusk);
    star(-.487, .431, .195);
  } else if (sky) {
    const phase = (index - 6) * .217;
    const moon = (n: number, inner: boolean) => {
      const a = .308 * Math.PI + n * Math.PI * 1.384 / 12;
      const x = Math.cos(a) * .642, y = Math.sin(a) * .761;
      return p(inner ? x * (.4 - phase) + (.6 + phase) * Math.cos(.308 * Math.PI) * .642 : x, y);
    };
    brush.tri(moon(0, false), moon(1, false), moon(1, true), pearl, pearl, sun);
    for (let i = 1; i < 11; i++)
      brush.quad(moon(i, false), moon(i + 1, false), moon(i + 1, true), moon(i, true), i < 6 ? pearl : dusk, sun);
    brush.tri(moon(11, false), moon(12, false), moon(11, true), dusk, dusk, sun);
    star(.446, .153, .283, 1.398);
    brush.jewel(-.848 * r, mid + .426 * r, .105 * r, .165 * r, 0, pearl, bronze);
  } else {
    const slope = index === 10 ? -.258 : .297;
    for (const j of [-1, 0, 1]) {
      const y = slope + j * .172;
      brush.tri(p(-1.009 + j * .138, -y), p(.52, y + .092), p(.29, y - .049), shade, pearl, dusk);
    }
    brush.quad(p(.575, slope + .346), p(.969, slope), p(.56, slope - .36), p(.156, slope), sun, bronze);
    brush.jewel(.58 * r, mid + slope * r, .177 * r, .182 * r, 0, pearl, dusk);
    star(-.516, .411, .192);
  }
}
