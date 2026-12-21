import * as T from "three";
import type { Ink } from "@/game/art/skyline";

type XY = [number, number];
export type Mill = { x: number; y: number; first: number; offsets: XY[]; radius: number; speed: number };

// A tapered strip of linen against a dark spar. Keep its four blades
// contiguous inside the existing orchard batch, behind the front hill.
export function windmill(ink: Ink, x: number, y: number, radius: number, low: boolean, rich: boolean) {
  const offsets: XY[] = [];
  let first = -1;
  const start = .48 + .19 * Math.cos(x * 7);
  for (let i = 0; i < 4; ++i) {
    const angle = i * Math.PI * .5 + start;
    const c = Math.cos(angle), s = Math.sin(angle);
    const tip = (r: number, w: number, color: number) => {
      const u = r * c - w * s, v = r * s + w * c;
      offsets.push([u, v]);
      const k = ink.point(x + u, radius, y + v, color);
      if (first < 0) first = k;
      return k;
    };
    const panel = (a: number, b: number, w1: number, w2: number, dark: number, light: number) => {
      const j = tip(a, w1, dark);
      tip(b, w2, light);
      tip(b, 0, light);
      tip(a, 0, dark);
      ink.tri(j, j + 1, j + 2);
      ink.tri(j, j + 2, j + 3);
    };
    panel(.012, .083, -.005, -.014, 0x86a49a, 0xeee1b8);
    panel(0, .087, .002, .0016, 0x597e79, 0x769690);
    if (!low) {
      panel(.076, .078, -.014, -.014, 0xb39576, 0xc59c7c);
      if (rich) for (const d of [.036, .049, .062])
        panel(d, d + .001, -.004 - .125 * d, -.004 - .125 * d, 0x7d998a, 0x92ac98);
    }
  }
  return { x, y, radius, offsets, first, speed: .242 + .043 * Math.sin(5 * x) };
}

// Differential uploads cover the sails alone. Reconstruct from the source
// at absolute time, including a byte-identical rest pose at zero seconds.
export function turnSails(mesh: T.Mesh, mills: Mill[]) {
  const p = mesh.geometry.getAttribute("position") as T.BufferAttribute;
  p.setUsage(T.DynamicDrawUsage);
  let last = 0;
  return (time: number) => {
    if (last === time) return;
    last = time;
    p.clearUpdateRanges();
    for (const { x, y, radius, offsets, first, speed } of mills) {
      const theta = -time * speed, c = Math.cos(theta), s = Math.sin(theta);
      for (let i = 0; i < offsets.length; ++i) {
        const [u, v] = offsets[i], a = x + (c * u - s * v);
        p.setXYZ(first + i, Math.sin(a) * radius, (y + (s * u + c * v)) * radius, -Math.cos(a) * radius);
      }
      p.addUpdateRange(first * 3, offsets.length * 3);
    }
    p.needsUpdate = true;
  };
}
