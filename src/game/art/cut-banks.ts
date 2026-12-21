import type { Level } from "@/game/levels";
import { seedStream } from "@/game/presentation";
import { Inlay, type Point } from "@/game/art/inlay";
import { edges } from "@/game/art/terraces";

// Embedded clasts have an umber contact wedge and an ochre upper plane.
// All coordinates are below the original turf. The narrow edge facets
// turn the face into the joint instead of growing a ledge in front of it.
function clast(b: Inlay, x: number, y: number, w: number, h: number, pale: boolean) {
  const p = (u: number, v: number, z: number): Point => [x + u * w, y + v * h, z];
  const a = p(-1, -0.2, 0.012), c = p(-0.59, 0.75, 0.014), d = p(0.39, 1, 0.014);
  const e = p(0.95, 0.39, 0.013), f = p(0.67, -0.54, 0.016), g = p(-0.49, -0.73, 0.015);
  const near = p(-0.372, 0.168, 0.034), far = p(0.532, 0.21, 0.027);
  b.quad(p(-0.54, -1.14, 0.007), p(0.68, -0.89, 0.007), e, a, 0x975535, 0x572e25);
  b.quad(a, g, near, c, pale ? 0xaf7651 : 0x915638, 0xbe8b60);
  b.quad(g, f, far, near, 0x78503b, pale ? 0xd4a476 : 0xb8845c);
  b.quad(near, far, d, c, pale ? 0xe4b77c : 0xbe8754, pale ? 0xf3cc88 : 0xd19864);
  b.tri(far, e, d, 0xb9845c, 0x8a563b, 0xd5a675);
  b.tri(f, e, far, 0x6c4135, 0x9a684e, 0x966041);
}

function roots(b: Inlay, x: number, y: number, length: number, bend: number) {
  for (const s of [-1, 0, 1]) {
    const mid = x + bend * 0.44 + s * 0.039, base = x + bend * 0.97 + 0.138 * s;
    const k = y - length * 0.37, end = y - length * (s === 0 ? 1 : 0.72);
    const w = s === 0 ? 0.047 : 0.025;
    b.quad([mid - w * 0.48, k, 0.042], [mid + w * 0.79, k, 0.042],
      [x + 1.35 * w, y, 0.009], [x - w, y, 0.009], 0x874324, 0x512d20);
    b.tri([base, end, 0.025], [mid + w * 0.77, k, 0.041], [mid - w * 0.49, k, 0.041],
      0xc38449, 0x8b5028, 0x623323);
    b.tri([mid - 0.42 * w, k, 0.045], [mid + 0.35 * w, k, 0.045], [x, y - 0.007, 0.025],
      0xe5a855, 0xc5914f, 0x995e38);
    if (!s) b.tri([mid, k, 0.04], [base + 0.008, end + 0.091, 0.04], [base - 0.078, end - 0.041, 0.022],
      0x79432a, 0xa3562e, 0xbd7e43);
  }
}

export function banks(level: Level, low: boolean) {
  const b = new Inlay(), random = seedStream(884);
  for (const index of [1, 2, 3, 4, 5]) {
    const s = level.solids[index];
    edges(b, s, (face, w, h, side) => {
      // Omit the parting walls in the overlap with the ground and sand.
      if (side === 2 && index !== 3) return;
      if (side === 0 && index >= 4) return;
      const n = Math.ceil(w / 0.556);
      const strata = (t: number) => 0.589 + 0.067 * Math.sin(t * 2.92 + side) + 0.052 * Math.cos(t * 1.52 - index);
      const tuft = (t: number) => -0.216 + Math.sin(7.61 * t + index) * 0.031;
      for (let i = 0; i < n; i++) {
        const x = w * (i / n - 0.5), u = w * ((i + 1) / n - 0.5);
        const a = tuft(x), c = tuft(u);
        const d = -strata(x), f = -strata(u);
        face.quad([x, a - 0.134, 0.003], [u, c - 0.134, 0.003], [u, c, 0.024], [x, a, 0.024],
          0xab653b, 0x552e26);
        face.quad([x, a, 0.024], [u, c, 0.024], [u, c + 0.061, 0.008], [x, a + 0.061, 0.008],
          0x39512c, 0x639536);
        if (Math.cos(x * 1.393 + index) < 0.5) {
          face.quad([x, d - 0.067, 0.002], [u, f - 0.067, 0.002], [u, f, 0.007], [x, d, 0.007],
            0xbb8050, 0x865032);
          face.tri([x, d, 0.007], [u, f, 0.007], [u, f + 0.027, 0.006], 0xc58b56, 0xd09866, 0xe3ae72);
        }
      }
      for (let i = 0; i < Math.floor(w / (low ? 2.5 : 1.77)); ++i) {
        const x = -w * 0.5 + 0.52 + (w - 1.07) * (i + random() * 0.93) / Math.floor(w / (low ? 2.5 : 1.77));
        const y = Math.min(h - 0.4, 0.52 + random() * 0.299);
        clast(face, x, -y, 0.136 + random() * 0.167, 0.09 + random() * 0.096, i % 3 === 0);
        if (i % 2 === 0) clast(face, x + 0.326, -y - 0.08, 0.112, 0.061, false);
        if (i % 3 !== 1) roots(face, x - 0.186, tuft(x - 0.186) + 0.048,
          0.261 + random() * 0.302, Math.sin(i * 5.28 + index) * 0.147);
      }
    });
  }
  return b.mesh("meadow-cut-banks");
}
