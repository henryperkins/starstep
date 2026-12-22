import * as T from "three";
import type { Level } from "@/game/levels";
import { seedStream } from "@/game/presentation";
import { rolling } from "@/game/art/cloud-roll";

const { PI, sin, cos, sqrt, max } = Math;

// Reuse the routes through the lower mist. Each row describes the spine of
// a wind-swept bank. Keep the gaps between banks and break up the near edge.
const stations = [
  [-12, -2.8, 5, 5], [13, -3.4, -4, 7], [-19, -4, -15, 8], [18, -4, -26, 7],
  [-32, -3.5, -33, 7], [24, -3.2, -44, 8], [-25, -3.4, -51, 8], [20, -3.6, -58, 5],
  [-7, -5.8, -66, 8], [6, -6, -26, 6],
];

export function billows(level: Level, low: boolean) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const plume = new T.Color(0xfffbec), light = new T.Color(0xe9f2ff);
  const dusk = new T.Color(0x9eb7e1), azure = new T.Color(0xbacdf0), tint = new T.Color();
  const dice = seedStream(7683);
  for (const [a, below, b, size] of stations) {
    const height = level.killY + below, d = .44 + dice() * .21, phase = dice() * PI;
    const rotation = .21 + sin(phase * 5) * .46;
    const x0 = .46 + dice() * .22, z0 = .338 * cos(phase);
    const count = low ? 13 : 25, steps = low ? 5 : 6;
    const origin = positions.length / 3;
    for (let i = 0; i <= count; ++i) {
      const t = i / count, u = t * 2 - 1;
      const arc = sqrt(max(0, 1 - u * u));
      // Three unequal lobes share a hollow leeward edge. Wash the ends
      // to clear air, with a thin warm rim around the sun-facing ridge.
      const curl = sin(16 * t + phase) * .68 + cos(23 * t - phase) * .32;
      const swale = d * arc * (.653 + curl * .154);
      const elbow = Math.exp(-(((t - x0) * 6) ** 2));
      const cheek = .32 + .411 * elbow + .154 * curl;
      for (let j = 0; j <= steps; ++j) {
        const v = j / steps, angle = PI * (v - .5);
        const across = sin(angle), lift = Math.pow(max(0, cos(angle)), .82);
        const x = 1.15 * u + .074 * across + .04 * sin(phase + 7 * v) * arc;
        const z = z0 * (1 - u * u) + .171 * cos(5.3 * t + phase) + swale * across;
        const y = (.286 * lift * cheek + .027 * sin(11 * v - phase) - .046) * arc - .141 * u * u;
        positions.push(a + size * (x * cos(rotation) - z * sin(rotation)),
          height + size * y, b + size * (x * sin(rotation) + z * cos(rotation)));
        const rim = Math.pow(max(0, .91 - 1.8 * Math.abs(v - .276)), 1.3);
        tint.copy(dusk).lerp(azure, .4 * (1 + u)).lerp(light, (1 - v) * .84);
        tint.lerp(plume, rim * (.661 + .164 * curl + .147 * elbow));
        const fade = j === 0 || j === steps || i === 0 || i === count ? 0 :
          Math.min(1, .148 + 1.35 * arc) * (.379 + lift * .268 + rim * .354);
        colors.push(tint.r, tint.g, tint.b, fade);
        if (i && j) {
          const k = origin + i * (steps + 1) + j, prev = k - steps - 1;
          indices.push(prev - 1, prev, k, prev - 1, k, k - 1);
        }
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Uint8BufferAttribute(colors.map(c => Math.round(c * 255)), 4, true));
  geometry.setIndex(indices);
  return geometry;
}

// The authoring mesh already receives the wind transform. Swap its paint
// in place and give back the original resources before course disposal.
export function cloudWash(deck: T.Mesh, level: Level, low: boolean) {
  const mist = deck.parent?.getObjectByName("ring-wisps");
  if (!(mist instanceof T.Mesh)) throw Error("Missing Ring Isles wisp layer");
  const { material, geometry, renderOrder } = mist;
  const paint = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexColors: true });
  paint.forceSinglePass = true;
  const shape = billows(level, low);
  const show = (active: boolean) => {
    mist.material = active ? paint : material;
    mist.geometry = active ? shape : geometry;
    mist.renderOrder = active ? -9 : renderOrder;
  };
  return { show, roll: rolling(paint, "banks"), dispose() {
    show(false);
    paint.dispose();
    shape.dispose();
  } };
}
