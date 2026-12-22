import * as T from "three";
import { breath, breezeAt } from "@/game/presentation";

type XY = [number, number];

/** A run of vertices in a painted panorama that moves on its own. `at` gives
 * the angle and height of the i-th one after some seconds of air. */
export type Moving = {
  first: number; count: number;
  /** The farthest any of them goes from where it is painted, in world units. */
  travel: number;
  at(i: number, air: number): XY;
};

/** Redraw only those runs, always from absolute air, so a held breeze uploads
 * nothing. Without air, the painted vertices come back exactly. */
export function slowTurns(mesh: T.Mesh, parts: readonly Moving[], radius: number) {
  const p = mesh.geometry.getAttribute("position") as T.BufferAttribute;
  const painted = parts.map(({ first, count }) => p.array.slice(first * 3, (first + count) * 3));
  let last: number | undefined;
  return (air: number | undefined) => {
    // At zero the whole panorama is at rest, as it is painted.
    const now = air || undefined;
    if (last === now) return;
    if (last === undefined) p.setUsage(T.DynamicDrawUsage);
    last = now;
    p.clearUpdateRanges();
    parts.forEach(({ first, count, at }, k) => {
      if (now === undefined) p.array.set(painted[k], first * 3);
      else for (let i = 0; i < count; i++) {
        const [a, y] = at(i, now);
        p.setXYZ(first + i, Math.sin(a) * radius, y * radius, -Math.cos(a) * radius);
      }
      p.addUpdateRange(first * 3, count * 3);
    });
    p.needsUpdate = true;
  };
}

/** The half width of a ring that turns about its long axis. It opens, closes
 * to a line and opens again. Far off, the ring looks the same from its other
 * side, so its lit edge can stay on top. `narrow` is the width it is painted. */
export function turning(long: number, narrow: number, speed: number) {
  const start = Math.asin(narrow / long);
  return (air: number) => long * Math.abs(Math.sin(start + speed * air * breath(air)));
}

/** Fly a flag on a pole at angle `pole`. Every flag is painted streaming the
 * same way. With the first second of air it swings round to the wind. `out` is
 * how far from the pole a vertex is, from 0 to 1, and `length` the flag's own. */
export function flagAt(pole: number, radius: number, length: number, out: number, y: number, air: number): XY {
  const open = breath(air), gust = open * Math.max(0, breezeAt(Math.sin(pole) * radius, -Math.cos(pole) * radius, air));
  // The wind's own bearing along the panorama. Seen end on, a flag is a little
  // shorter, but still a flag.
  const lee = 0.83 * Math.cos(pole) + 0.42 * Math.sin(pole);
  const downwind = Math.sign(lee) * Math.max(0.8, Math.abs(lee)) * (0.88 + 0.22 * gust);
  const run = length * out * (open * downwind - (1 - open));
  const sag = 0.62 * length * out * out * (open - gust);
  return [pole + run, y - sag + out * length * (0.05 + 0.13 * gust) * Math.sin(5.2 * air - 4.4 * out)];
}
