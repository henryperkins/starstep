import * as T from "three";
import { Inlay, type Point, turn } from "@/game/art/inlay";

// Jets launch in the direction of the four rim stones. Ballistic height
// and a constant horizontal speed keep each bead on its own curved stream.
// A low fan leaves open space between the water and the courtyard coin.
export function springFans() {
  const bowl = new Inlay().at("top", 0, 0.956, 10);
  const drops: { start: number; a: number; offset: number; flight: number }[] = [];
  const at = (a: number, t: number, side: number, lift: number): Point => {
    const r = 0.086 + 0.832 * t;
    const h = 1.47 * t * (1 - t);
    return [Math.cos(a) * r - Math.sin(a) * side, Math.sin(a) * r + Math.cos(a) * side, h + lift];
  };
  bowl.rim(0, 0, 0.046, 0.235, 0.078, 0xfffee6, 14, 0, turn, -0.003, 0x60e7d9);
  for (let j = 0; j < 4; j++) {
    const a = (j + 0.5) * turn / 4;
    for (let k = 0; k < 14; k++) {
      const t = k / 14, u = (k + 1) / 14;
      const w = (k: number) => 0.047 - k * 0.022;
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
    for (let i = 0; i < 5; i++) {
      const start = drops.length * 12;
      drops.push({ start, a, offset: i * 0.2 + j * 0.369, flight: 0.72 + j * 0.033 });
    }
  }
  const beads = new Inlay();
  for (const _ of drops) beads.jewel(0, 0, 0.027, 0.046, 0, 0xffffff, 0x9bebdf, 0.026);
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
    for (const { start, a, offset, flight } of drops) {
      const t = (time / flight + offset) % 1;
      const side = 0.083 * Math.sin(5.31 * offset) * t;
      const scale = 4 * t * (1 - t);
      const [x, z, h] = at(a, t, side, (0.075 + 0.045 * Math.cos(12 * offset)) * scale);
      for (let i = start; i < start + 12; i++) {
        const dx = template[i * 3] * scale, dy = template[i * 3 + 1] * scale;
        pos.setXYZ(i, x + dx, h + dy, -z + template[i * 3 + 2] * scale);
      }
    }
    pos.needsUpdate = true;
  }
  return { jet, spray, show };
}
