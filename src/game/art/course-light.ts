import * as T from "three";
import type { CourseId } from "../levels";

// The R2 material samples eight constant bands. A High map can use the
// same lookup by repeating each band. Never replace a texture already held
// by an asynchronously loaded actor, the camera cover or a terrain brush.
export const toonA = [62, 62, 108, 148, 196, 228, 255, 255];
const highStudy = [34, 34, 42, 54, 67, 84, 104, 126, 150, 174, 196, 214, 230, 244, 252, 255];
const highToon = toonA.flatMap(v => [v, v]);

export function bands(high: boolean, production: boolean) {
  return high ? (production ? highToon : highStudy) : toonA;
}

// Same key direction as the shadow stabilizer. Keep the fill bright enough
// to separate the boots from basalt and the ivory mask from the lit stone.
type Light = Readonly<{
  sun: number; sky: number; up: number; key: number; bounce: number;
}>;

const lighting = {
  keep:   { sun: 0xffefd6, sky: 0xbddeff, up: 0xc8a197, key: 2.58, bounce: 1.02 },
  meadow: { sun: 0xfff6e4, sky: 0xd7f0ff, up: 0x8d6a42, key: 2.35, bounce: 1.15 },
  clouds: { sun: 0xfff5df, sky: 0xc3defe, up: 0xc5b8ec, key: 2.46, bounce: 1.01 },
  ember:  { sun: 0xffdfbf, sky: 0xcecdff, up: 0xff865e, key: 2.48, bounce: 1.17 },
  crown:  { sun: 0xffebc5, sky: 0xe3dcff, up: 0xe6aec3, key: 2.53, bounce: 1.12 },
} satisfies Record<CourseId, Light>;

// Preserve the eight ink values, exposure and projected shadow direction.
// The cooler fill gives each warm key a readable unlit side. The forge's
// brightest bounce belongs below the stone, never on the landing stripe.
export const reflected = {
  keep:   { sun: 0xffe5b9, sky: 0xd0e6ff, up: 0xdb9a6b, key: 2.90, bounce: 1.18 },
  meadow: { ...lighting.meadow, sky: 0xcaedff, up: 0x8d8560 },
  clouds: { ...lighting.clouds, sun: 0xfff4e1, sky: 0xbddbff, up: 0xadb0f6, bounce: 1.11 },
  ember:  { ...lighting.ember, sun: 0xffeacf, sky: 0xa4acf0, up: 0xff7652, bounce: 1.14 },
  crown:  { ...lighting.crown, sun: 0xffefd3, sky: 0xd6ddff, up: 0xc1a4de, bounce: 1.16 },
} satisfies Record<CourseId, Light>;

export function courseLight(
  fill: T.HemisphereLight, sun: T.DirectionalLight, ramp: T.DataTexture, high: boolean,
) {
  const original = {
    sun: sun.color.getHex(), sky: fill.color.getHex(), up: fill.groundColor.getHex(),
    key: sun.intensity, bounce: fill.intensity,
  };
  let current: Light = original;
  return (course: CourseId, enabled: boolean, local = false) => {
    const recipe = enabled ? (local ? reflected : lighting)[course] : original;
    if (recipe === current) return;
    if (high && (current === original || recipe === original)) {
      (ramp.image.data as Uint8Array).set(bands(true, enabled));
      ramp.needsUpdate = true;
    }
    current = recipe;
    sun.color.setHex(recipe.sun);
    sun.intensity = recipe.key;
    fill.color.setHex(recipe.sky);
    fill.groundColor.setHex(recipe.up);
    fill.intensity = recipe.bounce;
    // The smaller normal bias keeps the shadow rooted on tight steps.
    sun.shadow.normalBias = enabled ? 0.025 : 0.04;
    const court = recipe === reflected.keep;
    sun.shadow.radius = court ? 2.57 : enabled ? 1.32 : 1;
    sun.shadow.intensity = court ? .82 : 1;
  };
}
