import * as T from "three";
import type { Sim } from "@/game/sim";
import type { Level } from "@/game/levels";
import { Inlay } from "@/game/art/inlay";
import { archSilk, featherLedger } from "@/game/art/court-banner";
import { springFans } from "@/game/art/spring-fans";
import { edges } from "@/game/art/terraces";

const suede = 0x85482e, brass = 0xf3ae42, flax = 0xffdf95;
const sea = 0x16595c, glass = 0x4c9484, ink = 0x2e3c48;

// Enamel sits inside the course's existing coping. The stepped facets
// repeat the folds of the Sunwing rather than a collectible silhouette.
function tiles(b: Inlay, count: number, dx: number, y: number, d: number) {
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5 - count / 2) * dx;
    b.rect(x, y, dx - 0.041, 0.179, d, ink, sea);
    b.rect(x, y - 0.081, dx - 0.042, 0.033, d + 0.009, suede, brass);
    for (const k of [-1, 1]) {
      const u = x + k * (dx * 0.5 - 0.023);
      b.tri([x, y - 0.053, d + 0.012], [u, y + 0.074, d + 0.013],
        [x, y + 0.074, d + 0.012], sea, glass, 0x9fceab);
    }
    b.jewel(x, y + 0.012, 0.097, 0.096, d + 0.014, flax, brass, 0.024);
  }
}

export function keepCraft(level: Level, ramp: T.Texture) {
  const b = new Inlay();
  const [, wall, tower] = level.solids;
  edges(b, wall, (face, w, _h, side) => {
    if (side === 0) {
      tiles(face, 20, w / 20, -0.242, 0.194);
      face.rect(0, -0.518, w - 0.05, 0.083, 0.12, 0x704631, 0xc28251);
    } else {
      const n = Math.round(w / 1.3);
      face.rect(0, -0.323, w, 0.491, 0.014, 0xab7a50, 0xffebc2);
      tiles(face, n, w / n, -0.255, 0.021);
    }
  });
  edges(b, tower, (face, w) => {
    for (const y of [5.34, 10.35]) {
      tiles(face, 4, w / 4 + 0.067, y - tower.max[1], 0.16);
    }
  });
  // Recessed trim on K07, the three practice risers, the jump pads,
  // wall-kick pair, practice catch and trellis. Never cover action paint.
  // The castle's pieces come after 16 and have their own finish.
  for (let i = 7; i <= 16; i++) {
    const crate = level.solids[i].mat === "wood", roof = i === 7;
    const first = i >= 8 && i <= 10;
    edges(b, level.solids[i], (face, w, h, side) => {
      if (i === 16 && side === 0) return;
      if ((i === 13 && side === 1) || (i === 14 && side === 3)) return;
      const top = roof ? 0xc15c45 : crate ? 0x99512b : 0xffedc7;
      face.rect(0, -0.172, w, 0.093, 0.012, crate || roof ? 0x552c2d : 0xa4724c, top);
      face.rect(0, -0.039, w, 0.065, 0.012, crate || roof ? 0xe49356 : 0xe0bc84, top);
      if (w <= 1) return;
      for (const k of [-1, 1]) {
        const x = (w * 0.5 - 0.162) * k;
        face.rect(x, -0.205, 0.175, 0.385, 0.021, crate ? ink : suede, crate ? sea : brass);
        face.jewel(x, -0.16, 0.069, 0.094, 0.023, flax, brass, 0.018);
        face.tri([x - 0.087, -0.391, 0.021], [x, -0.528, 0.023],
          [x + 0.087, -0.391, 0.021], crate ? ink : suede);
      }
      if (first) {
        face.rect(0, -0.152, w - 0.54, 0.098, 0.022, ink, glass);
        for (let n = 0; n < i - 7; n++) {
          const x = (n - (i - 8) * 0.5) * 0.294;
          for (const q of [-1, 1]) {
            face.quad([x, -0.072, 0.031], [x + q * 0.12, -0.158, 0.031],
              [x + q * 0.12, -0.229, 0.032], [x, -0.129, 0.032], flax, brass);
          }
        }
      }
      if (h > 1) face.rect(0, 0.093 - h, w, 0.186, 0.011, 0x835543, crate ? 0xb37548 : 0xcca576);
    });
  }
  return b.mesh("court-enamel", ramp);
}

export function courtFinish(root: T.Group, sim: Pick<Sim, "context" | "level" | "manifest">, ramp: T.Texture, cover: (...mesh: T.Mesh[]) => void) {
  const { facade: layout, finale } = sim.context.campaign;
  const stone = keepCraft(sim.level, ramp);
  const silk = archSilk(sim.level, ramp);
  const records = featherLedger(sim.manifest, layout, ramp);
  const fan = springFans();
  let dressed: ReturnType<typeof springFans> | undefined;
  const parts = [stone, silk.mesh, records.mesh, fan.jet, fan.spray];
  root.add(...parts);
  cover(...parts);
  return function show(
    eyeZ: number, time: number, durable: ReadonlySet<string>,
    building: boolean, flags: boolean, ledger: boolean, water: boolean, wind: boolean, flow: boolean,
    spring = false, garden = false, air?: number,
  ) {
    stone.visible = building;
    silk.mesh.visible = flags;
    if (flags) silk.wave(air ?? (wind ? time : 0), garden, air !== undefined);
    // A confirmed finale replaces the small record with the sculpted Sunwing.
    records.mesh.visible = ledger && !(finale && durable.has(finale)) && eyeZ > layout.beacon[2] + 0.35;
    if (records.mesh.visible) records.show(durable);
    if (water && spring && !dressed) {
      dressed = springFans(true);
      root.add(dressed.jet, dressed.spray);
      cover(dressed.jet, dressed.spray);
    }
    fan.show(water && !spring, flow, time);
    dressed?.show(water && spring, flow, time);
  };
}
