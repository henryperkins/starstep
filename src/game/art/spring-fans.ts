import * as T from "three";
import { Inlay, type Point, turn } from "@/game/art/inlay";

// Jets launch in the direction of the four rim stones. Ballistic height
// and a constant horizontal speed keep each bead on its own curved stream.
// A low fan leaves open space between the water and the courtyard coin.
export function springFans(dressed = false) {
  const bowl = new Inlay().at("top", 0, 0.956, 10);
  type Drop = { start: number; a: number; offset: number; flight: number };
  const drops: Drop[] = [], splashes: Drop[] = [];
  const pitch = (a: number) => dressed ? 1.51 + 0.136 * Math.cos(a) - 0.113 * Math.sin(a) : 1.47;
  const at = (a: number, t: number, side: number, lift: number): Point => {
    const r = 0.086 + (0.832 + (dressed ? 0.048 * Math.cos(a * 3) : 0)) * t;
    const h = pitch(a) * t * (1 - t);
    return [Math.cos(a) * r - Math.sin(a) * side, Math.sin(a) * r + Math.cos(a) * side, h + lift];
  };
  if (dressed) {
    // Cold reflected stone and intermittent chalk at the inner waterline.
    // End the arcs before the rim of the existing 1.2-unit disk.
    bowl.rim(0, 0, 1.013, 1.182, -0.007, 0x438d8a, 52, 0, turn, 0.032, 0x285459);
    for (let i = 0; i < 27; i++) {
      const a = i * turn / 27, len = (0.082 + 0.043 * Math.sin(i * 1.67));
      const r = 1.135 + Math.sin(i * 5.05) * 0.021;
      bowl.rim(0, 0, r - 0.046, r, 0.026, 0x6faaa1, 4, a, len * 1.68, 0.036, 0xa3caa8);
      if (i % 4) bowl.rim(0, 0, r - 0.024, r, 0.038, 0xe8d6a4, 3, a, len);
    }
    bowl.rim(0, 0, 0.28, 0.336, 0.001, 0x58cfbe, 28, 0, turn, 0.005, 0xd5fff4);
  }
  bowl.rim(0, 0, 0.046, 0.235, 0.078, 0xfffee6, 14, 0, turn, -0.003, 0x60e7d9);
  for (let j = 0; j < 4; j++) {
    const a = (j + 0.5) * turn / 4;
    for (let k = 0; k < 14; k++) {
      const t = k / 14, u = (k + 1) / 14;
      const w = (k: number) => dressed ? 0.074 - k * 0.04 + 0.008 * Math.sin(a * 3) : 0.047 - k * 0.022;
      for (const s of [-1, 1]) {
        bowl.quad(at(a, t, s * w(t), -0.021), at(a, u, s * w(u), -0.021),
          at(a, u, 0, 0.002), at(a, t, 0, 0.002), s < 0 ? 0x1f909b : 0x44cdce, 0xc8fff9);
      }
      if (k % 4 !== 2)
        bowl.quad(at(a, t, -0.009, 0.003), at(a, u, -0.009, 0.003),
          at(a, u, 0.01, 0.003), at(a, t, 0.01, 0.003), 0x9ceceb, 0xf8ffee);
    }
    const [x, y] = at(a, 1, 0, 0);
    bowl.rim(x, y, 0.074, 0.159, 0.027, 0xd7fff7, 10, 0, turn, -0.002, 0x44d9ca);
    bowl.rim(x, y, 0.184, 0.207, 0.004, 0x91e3de, 11, a, 4.9);
    if (dressed) {
      bowl.rim(x, y, 0.037, 0.119, 0.016, 0x388a91, 12, a, turn, 0.064, 0xf2ffff);
      for (let i = 0; i < 4; i++) {
        splashes.push({ start: 240 + splashes.length * 12, a, offset: i * 0.25 + j * 0.427, flight: 0.582 + j * 0.029 });
      }
    }
    for (let i = 0; i < 5; i++) {
      const start = drops.length * 12;
      drops.push({ start, a, offset: i * 0.2 + j * 0.369, flight: 0.72 + j * 0.033 });
    }
  }
  const beads = new Inlay();
  for (const _ of drops) beads.jewel(0, 0, 0.027, 0.046, 0, 0xffffff, 0x9bebdf, 0.026);
  for (const _ of splashes) beads.jewel(0, 0, 0.025, 0.04, 0, 0xfffce1, 0x8dd9e8, 0.021);
  const jet = bowl.mesh("spring-fans"), spray = beads.mesh("spring-beads");
  spray.position.set(0, 0.956, 10);
  const pos = spray.geometry.attributes.position as T.BufferAttribute;
  pos.setUsage(T.DynamicDrawUsage);
  const template = Float32Array.from(pos.array);
  spray.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.19);
  function show(on: boolean, flow: boolean, time: number) {
    jet.visible = on;
    spray.visible = on && flow;
    if (!spray.visible) return;
    function write(start: number, x: number, z: number, h: number, scale: number) {
      for (let i = start; i < start + 12; i++) {
        const dx = template[i * 3] * scale, dy = template[i * 3 + 1] * scale;
        pos.setXYZ(i, x + dx, h + dy, -z + template[i * 3 + 2] * scale);
      }
    }
    for (const { start, a, offset, flight } of drops) {
      const t = (time / flight + offset) % 1;
      const side = 0.083 * Math.sin(5.31 * offset) * t;
      const scale = 4 * t * (1 - t);
      const [x, z, h] = at(a, t, side, ((dressed ? 0.059 : 0.075) + 0.045 * Math.cos(12 * offset)) * scale);
      write(start, x, z, h, scale);
    }
    for (const { start, a, offset, flight } of splashes) {
      const t = (time / flight + offset) % 1, scale = 4 * t * (1 - t);
      const [x, z] = at(a, 1, 0, 0);
      const rail = a + 7.09 * offset;
      write(start, x + Math.sin(rail) * 0.182 * t, z + Math.cos(rail) * 0.182 * t,
        0.019 + scale * (0.129 + 0.043 * Math.sin(14.41 * offset)), scale);
    }
    pos.needsUpdate = true;
  }
  return { jet, spray, show };
}
