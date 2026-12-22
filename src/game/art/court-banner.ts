import * as T from "three";
import { Inlay, type Point } from "@/game/art/inlay";
import type { FacadeLayout } from "../catalog";
import type { Level } from "../levels";
import { breath, breezeAt } from "@/game/presentation";

// Embroidery hangs from the existing arch capitals. The badge and its
// unlock text are separate, with nothing moving over the lettering.
const silks = {
  meadow: [0x104f49, 0x22937a, 0x9ad892],
  clouds: [0x213963, 0x447dc1, 0x86dae2],
  ember: [0x882335, 0xde5033, 0xff9e48],
  crown: [0x3d2758, 0x744a91, 0xd4a2cb],
};
const honey = 0xf7b750, ivory = 0xffebae;

export function archSilk(level: Level, ramp: T.Texture) {
  const b = new Inlay();
  for (const { x, z, course } of level.doors) {
    const [dark, dye, sheen] = silks[course];
    for (const s of [-1, 1]) {
      b.at("front", x + s * 1.47, 2.279, z + (course === "crown" ? 0.179 : 0.22));
      b.quad([-0.376 * s, 0, -0.2], [-0.289 * s, 0, -0.2], [-0.289 * s, 0, 0.047], [-0.376 * s, 0, 0.047], 0x6a3222, honey);
      b.rect(-0.113 * s, 0.024, 0.738, 0.053, 0.049, 0x6a3222, honey);
      b.jewel(s * 0.258, 0.023, 0.059, 0.089, 0.05, ivory, 0xc98032, 0.026);
      const h = course === "ember" ? 0.923 : course === "crown" ? 1.173 : 1.047;
      for (let i = 0; i < 6; i++) {
        const y = -i * h / 6 - 0.003, v = y - h / 6, e = i ? dye : dark;
        b.quad([-0.207, v, 0], [0, v, 0.034], [0, y, 0.034], [-0.207, y, 0], dark, e);
        b.quad([0, v, 0.034], [0.207, v, 0], [0.207, y, 0], [0, y, 0.034], dye, i === 1 ? sheen : e);
        for (const side of [-1, 1])
          b.rect(0.177 * side, (y + v) / 2, 0.026, y - v, 0.014, honey, ivory);
      }
      // Different hems as well as dyes. Meadow ends in a leaf tip, Ring
      // has a fork, Ember a flame, Crown a pair of cut tails.
      if (course === "meadow") {
        b.tri([-0.207, -h, 0], [0, -h - 0.336, 0.031], [0.207, -h, 0], dark, honey, dye);
        b.quad([-0.132, -0.716, 0.054], [0.06, -0.569, 0.054],
          [0.132, -0.282, 0.054], [-0.073, -0.437, 0.054], honey, ivory);
        b.tri([-0.143, -0.821, 0.057], [0.062, -0.39, 0.057], [-0.056, -0.665, 0.057], dark);
      } else {
        for (const side of [-1, 1]) {
          b.tri([0.207 * side, -h, 0], [0, -h, 0.034],
            [side * (course === "crown" ? 0.133 : 0.207), -h - 0.239, 0.026], dye, dye, honey);
        }
        if (course === "clouds") {
          b.rim(0, -0.522, 0.076, 0.125, 0.059, ivory, 16);
          b.quad([-0.157, -0.61, 0.063], [0.142, -0.491, 0.063], [0.161, -0.435, 0.063],
            [-0.136, -0.554, 0.063], honey, ivory);
        } else if (course === "ember") {
          for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
            const y = -0.36 - j * 0.17;
            b.quad([0, y, 0.054], [0.126 * side, y - 0.086, 0.054],
              [0.126 * side, y - 0.008, 0.054], [0, y + 0.09, 0.054], honey, ivory);
          }
          b.tri([-0.121, -h, 0.039], [0, -h - 0.312, 0.038], [0.121, -h, 0.039], honey, dye, honey);
        } else {
          for (const j of [-1, 0, 1]) b.tri([j * 0.083 - 0.06, -0.633, 0.058],
            [j * 0.083 + 0.06, -0.633, 0.058], [j * 0.147, j === 0 ? -0.316 : -0.399, 0.058], honey, honey, ivory);
          b.rect(0, -0.679, 0.268, 0.046, 0.058, honey, ivory);
        }
      }
      b.rect(0, -0.039, 0.427, 0.046, 0.054, honey, ivory);
      b.jewel(0, -0.133, 0.046, 0.065, 0.051, ivory, honey);
    }
  }
  const mesh = b.mesh("arch-embroidery", ramp);
  const p = mesh.geometry.attributes.position as T.BufferAttribute;
  p.setUsage(T.DynamicDrawUsage);
  const flat = Float32Array.from(p.array);
  const wind = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) wind[i] = T.MathUtils.smoothstep(2.245 - p.getY(i), 0, 1.39);
  // Each banner fills as the shared gust reaches its own arch.
  const rails = level.doors.flatMap(d => [-1, 1].map(s => ({ x: d.x + s * 1.47, z: d.z, swell: 1, lean: 0 })));
  const bay = Uint8Array.from({ length: p.count }, (_, i) => {
    const away = rails.map(r => Math.hypot(r.x - p.getX(i), r.z - p.getZ(i)));
    return away.indexOf(Math.min(...away));
  });
  let last = -1, lined = false, shared = false;
  return { mesh, wave(time: number, tailored = false, gusts = false) {
    if (last === time && tailored === lined && gusts === shared) return;
    last = time;
    lined = tailored;
    shared = gusts;
    const open = gusts ? breath(time) : 0;
    const calm = 1 - 0.4 * open;
    for (const rail of rails) {
      const gust = Math.max(0, breezeAt(rail.x, rail.z, time));
      rail.swell = calm + open * 0.9 * gust;
      rail.lean = open * gust * 0.06;
    }
    for (let i = 0; i < p.count; i++) {
      const w = wind[i], x = flat[i * 3], z = flat[i * 3 + 2];
      if (w === 0) continue;
      const weight = !tailored ? 1 : x > 5 ? 0.84 : x < -5 ? 1.2 : 1.08;
      const a = time * 2.25 * weight - w * 3.5 + x * 0.78;
      const tug = tailored ? w * w * Math.sin(a * 1.7 - w * 2.7) : 0;
      const { swell, lean } = rails[bay[i]];
      // A gust adds only outward swing, and cloth that leans with it lifts off
      // the wall. Neither can carry a hem into the pier behind it.
      const bulge = w * weight * 0.068 * Math.sin(a) + 0.045 * tug;
      p.setXYZ(i, x + swell * (w * 0.066 * Math.cos(a) + 0.029 * tug) + lean * w * w,
        flat[i * 3 + 1] + swell * (0.013 * w * Math.cos(2 * a) + 0.039 * tug),
        z + w * 0.042 + bulge * (bulge > 0 ? swell : calm) + 0.5 * lean * w * w);
    }
    p.needsUpdate = true;
  } };
}

// Emboss one feather per manifest ID on the high lintel. Each receives
// color only from its own durable record. A reordered or equal-size save
// changes the corresponding segments without replaying any ceremony.
export function featherLedger(ids: readonly string[], layout: FacadeLayout, ramp: T.Texture) {
  const b = new Inlay();
  const [, y, z] = layout.beacon;
  const half = Math.ceil(ids.length / 2);
  const pitch = (4.36 - 0.66) / half;
  const keys = ids.map((id, i) => {
    const side = i < half ? -1 : 1, j = i % half, t = j / half;
    const x = (0.52 + pitch * j) * side;
    const base = 0.024 + 0.23 * t * t;
    const p = (u: number, v: number, depth = 0): Point => [x + pitch * side * u, y + v + base, z + depth];
    const bottom = p(0.024, -0.06), tip = p(1.25, 0.635);
    const mid = p(0.564, 0.162, 0.047), left = p(0.498, 0.358), right = p(0.96, 0.09);
    b.tri(bottom, mid, left, 0x2c3841, 0x87816e, 0x62706c);
    b.tri(mid, tip, left, 0x66817d, 0xd2bf91, 0x878978);
    b.tri(bottom, right, mid, 0x383539, 0x423b3a, 0x5c5751);
    b.tri(mid, right, tip, 0x59554c, 0x34303a, 0x817b60);
    return id;
  });
  const mesh = b.mesh("ledger-feathers", ramp);
  const ink = mesh.geometry.attributes.color as T.BufferAttribute;
  ink.setUsage(T.DynamicDrawUsage);
  const unlit = Uint8Array.from(ink.array);
  const lit = [0xf99819, 0xffeca4, 0xffe856, 0xffed92, 0xfffee4, 0xffd039,
    0xc15919, 0xed921c, 0xffbc36, 0xffc249, 0xed861e, 0xffeb94]
    .flatMap(c => new T.Color(c).toArray().map(v => Math.round(v * 255)));
  const state = keys.map(() => false);
  return { mesh, show(durable: ReadonlySet<string>) {
    let changed = false;
    for (let i = 0; i < keys.length; i++) {
      const on = durable.has(keys[i]);
      if (state[i] === on) continue;
      state[i] = on;
      const k = i * lit.length;
      ink.array.set(on ? lit : unlit.subarray(k, k + lit.length), k);
      changed = true;
    }
    if (changed) ink.needsUpdate = true;
  } };
}
