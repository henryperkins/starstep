import * as T from "three";
import type { Solid } from "@/game/levels";
import { Inlay, type Point, turn } from "@/game/art/inlay";

// Use only the existing enamel and feather folds from scripts/skykeep/sunwing.py.
// Meshopt stores the two cap flags and the crown on this same surface.
export function enamel(clock: T.BufferGeometry) {
  const { position: p, color } = clock.attributes;
  const cuts = new Uint8Array(p.count * 2);
  const tint = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i) * 16.3395), y = (p.getY(i) * 16.3395 - 10.9855) - 0.62;
    const ink = tint.fromBufferAttribute(color, i).getHex();
    const radius = Math.hypot(x, y);
    let weight = 0;
    if (radius > 2.12 && radius < 2.93 && (ink === 0x162a4f || ink === 0x224778 || ink === 0x164555)) {
      weight = 96;
    } else if (x > 3.16) {
      if (ink === 0xffdc85) weight = 212;
      if (ink === 0x2eb4a0 || ink === 0x267e8a) weight = 255;
    }
    cuts[i * 2] = weight;
    cuts[i * 2 + 1] = Math.round(T.MathUtils.clamp((x - 2.2) / 5.68, 0, 1) * 255);
  }
  clock.setAttribute("sunCut", new T.Uint8BufferAttribute(cuts, 2, true));
}

export const glazeLight = /* glsl */ `
  #ifdef USE_INSTANCING
    sunWash=vec3(0.);
  #else
    if (sunPass > -1.5) {
      float mask = sunCut.x;
      float flight = smoothstep(-.26,.04,sunPass - .90*sunCut.y);
      float gleam = 1. - smoothstep(.01,.27,abs(sunPass - .86 * sunCut.y - .02));
      vColor.rgb *= 1.-.65*mask*(1.-flight);
      sunWash = mask * flight * (mix(vec3(.018,.44,.35),vec3(.53,.91,.67),smoothstep(.82,.99,mask))
        + gleam*vec3(.95,.64,.31));
    } else sunWash=vec3(0.);
  #endif
`;

// A heraldic sun suspended behind the open wheel, well beyond the walkable
// edge. Short alternating rays leave the sky visible all around it.
export function solarHeart(summit: Solid) {
  const b = new Inlay();
  b.at("front", 0, summit.max[1] - 0.38 * 0.86, summit.min[2] - 5.9);
  const point = (a: number, r: number, z = 0): Point => [Math.cos(a) * r, Math.sin(a) * r, z];
  const pale = 0xfff9d5, honey = 0xffc45d;
  const line = 0x723640;
  for (let i = 0; i < 16; i++) {
    const a = i * turn / 16, r = i % 2 ? 1.188 : 1.651;
    const l = point(a - 0.147, 0.632), k = point(a, 0.771), tip = point(a, r);
    const q = point(a + 0.147, 0.632);
    b.tri(l, tip, q, line);
    b.tri(point(a - 0.101, 0.691, 0.009), point(a, r - 0.075, 0.009), k, honey, pale, pale);
    b.tri(point(a + 0.101, 0.691, 0.009), point(a, r - 0.075, 0.009), k, 0xc6692e, honey, honey);
  }
  b.rim(0, 0, 0.43, 0.698, 0.013, honey, 48, 0, turn, 0.013, 0x904325);
  b.rim(0, 0, 0.48, 0.648, 0.027, 0xf79f31, 48, 0, turn, 0.021, pale);
  b.rim(0, 0, 0, 0.561, 0.108, 0xffffff, 48, 0, turn, 0.035, 0xffec9e);
  // An open aperture has no face behind the paint. Write our own
  // depth so distant transparent cloud layers stay behind the sun.
  const mesh = b.mesh("sunwing-first-light");
  mesh.material.fog = false;
  return mesh;
}

// Observe confirmation even when another treatment is selected. Camera,
// rewards, retry and level transitions must never depend on the pulse.
export function lightPass() {
  let previous: boolean | undefined, origin = -Infinity;
  // While the air is held the clock cannot carry a sweep. Finish it.
  return (saved: boolean, now: number | null, live = true) => {
    const time = live ? now : null;
    if (saved && previous === false && time !== null) origin = time;
    previous = saved;
    if (time === null || !saved) origin = -Infinity;
    if (!saved) return -1;
    const amount = time === null ? 1 : T.MathUtils.smoothstep(time - origin, 0, 0.69);
    if (amount === 1) origin = -Infinity;
    return amount;
  };
}
