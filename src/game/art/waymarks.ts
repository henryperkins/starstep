import * as T from "three";
import { Inlay, turn } from "@/game/art/inlay";
import type { Sim } from "@/game/sim";
import type { CourseId } from "@/game/levels";

const navy = 0x1f3342, blue = 0x255466, gold = 0xf7b543, cream = 0xfff5cc, jade = 0x197d76;

// The original one, two or three rank chevrons remain countable. A dark
// centre and a full bright rim separate this mark from ice, grass and sand.
// Once reached, four diamonds fill and the rim becomes a continuous ring.
export function waystone(rank: number, reached: boolean) {
  const b = new Inlay();
  b.rim(0, 0, 0, 0.68, 0, navy, 32);
  b.rim(0, 0, 0.595, 0.638, 0.002, cream, 32);
  b.rim(0, 0, 0, 0.465, 0.004, reached ? jade : blue, 32, 0, turn, 0.004, navy);
  if (reached) b.rim(0, 0, 0.474, 0.574, 0.004, 0xdf762e, 32, 0, turn, 0.004, gold);
  for (let i = 0; i < 4; i++) {
    const a = turn * i / 4;
    const x = Math.cos(a) * 0.531, y = Math.sin(a) * 0.531;
    if (!reached) b.rim(0, 0, 0.501, 0.528, 0.004, 0x99c3c7, 7, a + 0.17, Math.PI / 2 - 0.34);
    b.jewel(x, y, 0.081, 0.081, 0.006, 0x102238, 0x102238);
    b.jewel(x, y, 0.065, 0.065, 0.008, cream, reached ? gold : 0x99c3c7);
    if (!reached) b.jewel(x, y, 0.035, 0.035, 0.01, navy, navy);
  }
  for (let i = 0; i < rank; i++) {
    const y = (i - (rank - 1) / 2) * 0.209;
    const edge = rank === 3 ? 0.261 : 0.31;
    for (const side of [-1, 1]) {
      const x = side * edge;
      b.quad([x, y - 0.133, 0.007], [0, y - 0.007, 0.007],
        [0, y + 0.133, 0.007], [x, y + 0.007, 0.007], reached ? gold : 0xd4ebfb, 0xffffdf);
    }
  }
  const tile = b.mesh("checkpoint-" + rank + (reached ? "-lit" : "-open"));
  tile.rotation.x = -Math.PI / 2;
  return tile;
}

function homeMark(isles: boolean) {
  // Preserve the cut gem the return hint names. The ivory home engraving
  // sits on its table. It is part of the same icon, never another pickup.
  const stone = new Inlay();
  stone.jewel(0, 0, 0.28, 0.28, -0.035, 0x142b44, 0x142b44);
  stone.jewel(0, 0, 0.256, 0.256, -0.031, 0x9dffdf, 0x119f9a, 0.049);
  stone.jewel(0, 0, 0.203, 0.203, -0.014, 0x154459, 0x143149, 0.058);
  const badge = stone.at("front", 0, 0, 0.05);
  for (const s of [-1, 1]) {
    badge.quad([0, 0.064, 0], [s * 0.095, -0.017, 0],
      [s * 0.119, 0.006, 0], [0, 0.111, 0], cream);
    badge.rect(s * 0.053, -0.042, 0.045, 0.093, 0.003, cream);
  }
  badge.rect(0, -0.012, 0.144, 0.031, 0.005, cream);
  badge.tri([-0.076, 0, 0.003], [0.076, 0, 0.003], [0, 0.064, 0.003], cream);
  const simple = badge.indexCount;
  if (isles) {
    badge.at("front", 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      // Brass on the four existing cuts. The outer sign remains a diamond.
      badge.rim(0, 0, 0.218, 0.256, 0.023, 0xa56338, 1, i * turn / 4, turn / 4, 0.022, cream);
    }
  }
  const sign = badge.mesh("home-beacon");
  sign.userData.simpleCount = simple;
  return sign;
}

function homeBand() {
  const b = new Inlay();
  b.rim(0, 0, 0.701, 1.034, 0.008, navy, 48);
  b.rim(0, 0, 0.962, 1.013, 0.01, 0xb77023, 48, 0, turn, 0.01, cream);
  b.rim(0, 0, 0.716, 0.764, 0.012, 0x57dcc0, 48, 0, turn, 0.012, 0xe7fff3);
  for (let i = 0; i < 8; i++) {
    const a = turn * i / 8;
    b.rim(0, 0, 0.824, 0.897, 0.013, 0x208382, 4, a + 0.147, 0.49, 0.013, 0x5ee8ca);
    b.jewel(0.864 * Math.cos(a), 0.864 * Math.sin(a), 0.097, 0.097, 0.014, cream, gold, 0.026);
  }
  const ring = b.mesh("home-inlay");
  ring.rotation.x = -Math.PI / 2;
  return ring;
}

// Mount on the existing octagon, behind the eight counted sockets.
function redMosaic() {
  const b = new Inlay();
  b.rim(0, 0, 0.98, 1.112, 0.002, 0x633429, 8, Math.PI / 8, turn, 0.002, 0xffc160);
  b.rim(0, 0, 1.004, 1.071, 0.003, 0xffebad, 8, Math.PI / 8);
  b.rim(0, 0, 0.491, 0.534, 0.003, 0xe3a14f, 16);
  b.rim(0, 0, 0.405, 0.461, 0.003, 0x34827b, 16);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * turn / 8;
    b.rim(0, 0, 0.55, 0.926, 0.003, 0x2d7976, 1, a - 0.012, 0.024);
    b.jewel(0.71 * Math.cos(a), 0.71 * Math.sin(a), 0.046, 0.046, 0.004, 0xc5e8c3, 0x41b9af);
  }
  return b.mesh("red-setting");
}

// Reuse the slotted platform, the eight live instance transforms and the
// counted gems. The contrasting empty well is behind each raised gem.
const settings = {
  keep: [0x203843, 0x458575, 0xc99a46],
  meadow: [0x552c28, 0x995327, 0xe39b4e],
  clouds: [0x151e43, 0x295173, 0xc69648],
  ember: [0x1f1829, 0x50384a, 0xb2734a],
  crown: [0x2b2244, 0x42526b, 0xe5b052],
} as const;

export function socketPlate(course: CourseId) {
  const b = new Inlay(), [low, mid, edge] = settings[course];
  b.rim(0, 0, 0, 1.112, 0.001, low, 8, Math.PI / 8, turn, 0.001, mid);
  b.rim(0, 0, 1.01, 1.112, 0.002, low, 8, Math.PI / 8, turn, 0.003, edge);
  for (let i = 0; i < 8; ++i) {
    const a = i * turn / 8, x = Math.sin(a), y = Math.cos(a);
    b.rim(0.78 * x, 0.78 * y, 0, 0.203, 0.006, 0x0b0e1e, 4);
    const angle = a + Math.PI / 8;
    b.jewel(0.922 * Math.sin(angle), 0.922 * Math.cos(angle), 0.049, 0.049, 0.005, cream, edge);
    if (course === "meadow") {
      b.quad([0.1*x,0.1*y,0.002],[0.37*x+0.09*y,0.37*y-0.09*x,0.003],
        [0.56*x,0.56*y,0.003],[0.34*x-0.07*y,0.34*y+0.07*x,0.003],low,edge);
    } else if (course === "clouds") {
      b.rim(0, 0, 0.41, 0.457, 0.004, 0x9dcddc, 5, a+0.06, 0.665);
      b.jewel(0.29*x, 0.29*y, 0.058, 0.065, 0.004, cream, edge);
    } else if (course === "ember") {
      // Tempered iron, cold at the centre. No red pigment in an empty
      // socket, and nothing higher than the frame behind the counter.
      b.rim(0, 0, .343, .528, .002, 0x3e3845, 2, a + .036, .712, .004, i % 2 ? 0x8a6956 : 0x715854);
      b.rim(0, 0, .28, .344, .003, 0x362235, 2, a + .033, .721, .004, 0x9f6541);
      const lug = (r: number, offset: number, z: number): [number, number, number] =>
        [x * r + offset * y, y * r - offset * x, z];
      b.quad(lug(.964, -.104, .004), lug(.964, .104, .004), lug(1.026, .14, .003),
        lug(1.026, -.14, .003), 0x342836, mid);
    } else {
      b.rim(0, 0, 0.34, 0.51, 0.002, low, 1, a+0.056, 0.68, 0.004, edge);
    }
  }
  if (course === "ember") {
    // Hammer and eye in the clear central octagon.
    b.quad([-.17, -.162, .005], [-.109, -.198, .005], [.086, .101, .005], [.027, .136, .005], 0x765952, 0xd69452);
    b.quad([-.125, .086, .006], [.189, -.095, .006], [.24, -.003, .006], [-.061, .187, .006], 0x8a7780, 0xd6ae7f);
    b.jewel(.06, .045, .04, .043, .007, 0x39283c, 0x654250);
  }
  return b.mesh("local-red-sockets");
}

function frame(course: CourseId, home: boolean, lit: boolean) {
  const b = new Inlay(), [low, mid, edge] = settings[course];
  const radius = home ? 1.012 : 0.602;
  for (let i = 0; i < 8; i++) {
    const a = turn * i / 8;
    const bright = lit || home;
    b.rim(0, 0, radius-0.055, radius+0.052, 0.016, bright ? gold : low, 5, a+0.08, 0.625, 0.016, bright ? cream : edge);
    if (!home && !(i%2)) continue;
    b.jewel(radius*Math.cos(a), radius*Math.sin(a), 0.061, 0.061, 0.017, bright ? cream : mid, low);
  }
  return b.mesh(home ? "return-bezel" : "checkpoint-bezel");
}

export function waymarks(
  root: T.Group, sim: Sim, portal: T.Group | null, cover: (mesh: T.Mesh) => void,
) {
  const stones = sim.level.checkpoints.map(cp => {
    const prior = root.getObjectByName(cp.id);
    const open = waystone(cp.rank, false), lit = waystone(cp.rank, true);
    const bezels = [frame(sim.level.id, false, false), frame(sim.level.id, false, true)];
    open.add(bezels[0]);
    lit.add(bezels[1]);
    const floor = sim.solids[cp.supportIndex].max[1];
    for (const stone of [open, lit]) {
      stone.position.set(cp.x, floor + 0.013, cp.z);
      root.add(stone);
      cover(stone);
    }
    return { rank: cp.rank, open, lit, prior, bezels };
  });
  const altar = root.getObjectByName(sim.level.id + "-red-altar");
  const setting = altar && redMosaic();
  const local = altar && socketPlate(sim.level.id);
  if (setting && local) altar!.add(setting, local);
  const gate = sim.level.returnPortal;
  const home = portal && gate ? (() => {
    const original = portal.children.slice();
    const band = homeBand(), mark = homeMark(sim.level.id === "clouds");
    const bezel = frame(sim.level.id, true, true);
    band.add(bezel);
    band.position.set(...gate.base);
    mark.position.set(...gate.anchor);
    portal.add(band, mark);
    cover(band);
    cover(mark);
    return { band, mark, bezel, original, anchor: gate.anchor };
  })() : null;
  return (enabled: boolean, state: Sim, time: number, crafted = false, dial = false) => {
    if (setting) setting.visible = enabled && !crafted;
    if (local) local.visible = enabled && crafted;
    for (const s of stones) {
      for (const bezel of s.bezels) bezel.visible = crafted;
      if (s.prior) s.prior.visible = !enabled;
      s.open.visible = enabled && state.checkpointRank < s.rank;
      s.lit.visible = enabled && state.checkpointRank >= s.rank;
    }
    if (!home) return;
    home.mark.geometry.setDrawRange(0, dial ? Infinity : home.mark.userData.simpleCount);
    home.bezel.visible = crafted;
    for (const mesh of home.original) mesh.visible = !enabled;
    home.band.visible = home.mark.visible = enabled;
    home.mark.position.y = home.anchor[1] + (state.reducedMotion ? 0 : Math.sin(time * 1.8) * 0.054);
    home.mark.rotation.set(-0.22, state.camYaw, 0, "YXZ");
  };
}
