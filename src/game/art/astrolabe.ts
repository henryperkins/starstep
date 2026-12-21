import type { Level } from "@/game/levels";
import { Inlay, turn, type Point } from "@/game/art/inlay";

const ink = 0x294c65, slate = 0x7396a1, cloud = 0xc1d5d2, green = 0x4d8d8f;
const bronze = 0x905735, amber = 0xcb995b, sun = 0xf4d89f;
const { sin, cos, PI, atan2 } = Math;

// A four-point rose in the masonry. The short halves are deliberately
// twisted, unlike the shuttle's lateral chevrons. Leave the central rank
// circle and the landing spot inside the Nimbus ring clear.
function windrose(b: Inlay, r: number, angle: number, nimbus = false) {
  const at = (a: number, l: number, w: number): Point => [l * cos(a) - w * sin(a), l * sin(a) + w * cos(a), 0];
  for (let i = 0; i < 8; i++) {
    const a = angle + i * turn / 8, long = i % 2 === 0;
    const begin = nimbus ? 1.106 : 0.756;
    const tip = !nimbus && i === 4 ? 1.329 : r * (long ? i ? 0.956 : 1.042 : 0.783);
    const waist = nimbus ? 1.311 : 1.035;
    const broad = long ? 0.19 : 0.112;
    const left = at(a, waist, broad), right = at(a, waist, -broad);
    const end = at(a, tip, 0), foot = at(a, begin, 0), stem = at(a, waist - 0.043, -0.018);
    b.tri(foot, left, stem, cloud, nimbus ? amber : green, slate);
    b.tri(foot, stem, right, slate, cloud, green);
    b.tri(stem, left, end, nimbus ? sun : cloud, slate, i === 0 ? amber : green);
    b.tri(right, stem, end, ink, nimbus ? bronze : green, ink);
    const spoke = angle + (i + 0.5) * turn / 8;
    if (!nimbus && (i === 3 || i === 4)) continue;
    b.rim(0, 0, r * 0.747, r * 0.78, 0, slate, 5, a + 0.12, 0.526, 0, green);
    b.rim(0, 0, r * 0.811, r * 0.835, 0, amber, 5, a + 0.095, 0.591, 0, bronze);
    b.jewel(cos(spoke) * r * 0.824, sin(spoke) * r * 0.824, 0.053, 0.08, 0, sun, bronze);
    if (nimbus) {
      const x = cos(spoke) * 1.647, y = sin(spoke) * 1.647;
      b.rim(x, y, 0.195, 0.246, 0, green, 11, spoke - 1.82, 3.64, 0, 0x9bb3b6);
      b.rim(x + cos(spoke) * 0.12, y + sin(spoke) * 0.12, 0, 0.061, 0, amber, 7);
    }
  }
}

export function astrolabe(b: Inlay, level: Level) {
  const plaza = level.checkpoints.find(c => c.rank === 2)!;
  const y = level.solids[plaza.supportIndex].max[1];
  b.at("top", plaza.x, y, plaza.z);
  windrose(b, 1.932, PI / 2);
  const n = level.stars.find(s => s.id === "clouds-secret")!;
  const a = level.props.find(p => p.k === "halo" && p.x === n.x && p.z === n.z);
  if (a?.k !== "halo") throw Error("Nimbus needs its existing halo");
  b.at("top", a.x, a.y, a.z);
  const bearing = atan2(a.z - plaza.z, plaza.x - a.x);
  windrose(b, 2.089, bearing, true);
  for (const point of level.props) if (point.k === "post") {
    // A recessed half dial on either face, under the actual cap at 0.96.
    for (const face of ["front", "back"] as const) {
      b.at(face, point.x, point.y + 0.634, point.z);
      b.rim(0, 0, 0, 0.224, 0.179, ink, 18);
      b.rim(0, 0, 0.194, 0.237, 0.181, sun, 18, 0, turn, 0.139, bronze);
      for (let i = 0; i < 8; i++) {
        const x = i * PI / 4;
        b.rim(0, 0, i % 2 ? 0.135 : 0.116, 0.181, 0.184, 0xfcebbb, 1, x - 0.088, 0.176);
      }
      b.quad([-0.136, -0.105, 0.187], [-0.025, 0.045, 0.187], [0.145, 0.099, 0.187],
        [0.023, -0.048, 0.187], 0x87d6d0, sun);
      b.jewel(0, 0, 0.058, 0.058, 0.189, sun, bronze);
    }
    b.at("top", point.x, point.y, point.z);
    b.rim(0, 0, 0.294, 0.382, 0, ink, 12);
    b.rim(0, 0, 0.388, 0.416, 0, green, 12);
  }
  // Minute ticks sit outside the eight existing wells, never on top of a
  // counted red. The inner plate and home mark still come from waymarks.
  const reds = level.stars.find(s => s.reds)!;
  b.at("top", reds.x, y, reds.z);
  for (let i = 0; i < 32; i++) {
    const angle = i * turn / 32;
    if (sin(angle) > 0.764) continue;
    const tall = i % 4 === 0;
    b.rim(0, 0, 1.395, tall ? 1.638 : 1.49, 0, tall ? ink : slate, 1, angle - 0.024, 0.048);
  }
}
