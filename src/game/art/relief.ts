import type { Inlay, Point } from "@/game/art/inlay";

// A shallow dressed face with a recessed bed joint and a top catching light.
// Works on all four sides in the local coordinates supplied by edges().
export function courseBlock(
  b: Inlay, x: number, y: number, w: number, h: number, z: number,
  base: number, shade: number, sun: number, cut = Math.min(0.055, h * 0.17),
) {
  const l = x - w / 2, r = x + w / 2, foot = y - h / 2, top = y + h / 2;
  const back = z - cut * 0.53;
  const a: Point = [l + cut, foot + cut * 1.3, z], d: Point = [l + cut, top - cut, z];
  const c: Point = [r - cut, top - cut, z], f: Point = [r - cut, foot + cut * 1.3, z];
  b.quad([l, foot, back], [r, foot, back], f, a, shade, base);
  b.quad(a, f, c, d, base, sun);
  b.quad([r, foot, back], [r, top, back], c, f, shade, base);
  b.quad([l, top, back], [l, foot, back], a, d, base, sun);
  b.quad(d, c, [r, top, back], [l, top, back], sun);
}

export function strap(b: Inlay, x: number, y: number, endX: number, endY: number,
  width: number, z: number, shadow: number, light: number) {
  const dx = endX - x, dy = endY - y, scale = width / (2 * Math.hypot(dx, dy));
  const x1 = -dy * scale, y1 = dx * scale;
  b.quad([x - x1, y - y1, z], [endX - x1, endY - y1, z],
    [endX + x1, endY + y1, z], [x + x1, y + y1, z], shadow, light);
}

export function rivet(b: Inlay, x: number, y: number, r: number, z: number,
  brass = 0xdca561, shade = 0x4f3230) {
  b.rim(x, y, 0, r, z, shade, 6);
  b.rim(x, y - 0.06 * r, 0, r * 0.68, z + 0.015, 0xffedbd, 6, 0, Math.PI * 2, z + 0.004, brass);
}
