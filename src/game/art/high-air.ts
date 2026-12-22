import { seedStream } from "@/game/presentation";
import type { Ink } from "@/game/art/skyline";
import type { CourseId } from "../levels";

// The stroke has a lit cut, a cooler belly and a transparent trailing edge.
// The first and last sections taper to a point. Heights are slopes from
// the course origin, on cylinders well beyond the reach of a jump.
function stroke(ink: Ink, a: number, y: number, width: number, height: number, curve: number,
                warm: number, cool: number, density: number, n: number, radius: number, sway = 0) {
  for (let j = 0; j <= n; ++j) {
    const t = j / n, x = a + width * (t - .5);
    const fade = Math.sin(Math.PI * t), swell = fade * (.42 + t);
    const v = y + curve * ((t - .74) ** 2 - .14);
    const edge = v + height * swell * (.49 + .23 * Math.sin(14 * t + a));
    const alpha = density * fade;
    const k = ink.point(x, radius, edge + .002, warm, 0);
    ink.point(x, radius, edge, warm, alpha);
    ink.point(x, radius, v - height * swell * .27, cool, alpha * .66, warm, .17);
    ink.point(x, radius, v - height * swell * .81, cool, 0);
    if (sway) ink.lift(k, sway * fade, sway * fade, sway * fade, sway * fade);
    if (j) ink.link(k, 4);
  }
}

const air = {
  keep: [0xffebbd, 0xc5e0df],
  meadow: [0xfff5c9, 0xc9dbab],
  clouds: [0xfffbec, 0xaab9f0],
  ember: [0xffb27a, 0x924758],
  crown: [0xffecbf, 0xf1a5ac],
} satisfies Record<CourseId, [number, number]>;

// Two existing layers. Long, fine cirrus moves with the cloud canopy.
// Slower banks of reflected light remain locked to the mountain folds,
// except over a sea of cloud, where they roll with it.
export function highAir(course: CourseId, sky: Ink, land: Ink, high: boolean, low: boolean) {
  const [warm, cool] = air[course];
  const rng = seedStream(4817);
  const forge = course === "ember", clouds = course === "clouds", crown = course === "crown";
  const n = low ? 8 : high ? 16 : 12;
  const groups = low ? 6 : 10;
  for (let i = 0; i < groups; ++i) {
    const a = (i + rng() * .41) * Math.PI * 2 / groups;
    const sign = i % 2 ? -1 : 1;
    const height = .055 + .119 * rng();
    const w = .41 + rng() * .37;
    const bend = sign * (forge ? .055 : .083);
    // A cut curl under the bow of the longer stroke.
    stroke(sky, a, height, w, forge ? .047 : .025, bend, warm, cool, .62, n, 136);
    if (!low) stroke(sky, a + .057, height - .021, w * .73, .008, bend * .63, warm, cool, .77, n, 135);
    if (high) stroke(sky, a - .117, height + .028, w * .38, .006, bend * .39, warm, cool, .67, 9, 134);
    const y = (clouds || crown ? -.057 : .045) - .09 * rng();
    const sea = clouds || crown ? 1 : 0;
    stroke(land, a - .25, y, w * 1.27, .036, -.038, warm, cool, forge ? .41 : .28, n, 86, .4 * sea);
    if (!low) stroke(land, a - .18, y - .013, w * .61, .009, -.021, warm, cool, .36, 10, 85, .4 * sea);
    if (sea) stroke(land, a + .14, y - .249, w * 1.74, .084, .074, warm, cool, .52, n, 81, .8);
  }
}
