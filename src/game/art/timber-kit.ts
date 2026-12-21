import type { Inlay } from "@/game/art/inlay";
import { courseBlock, rivet, strap } from "@/game/art/relief";

// Local carpentry only. Both traveling and fixed decks are defined in the
// support's rest coordinates. Never extrude above the cap or past either end.
export function joinDeck(b: Inlay, w: number, height: number, side: number, royal = false, odd = false) {
  const walnut = royal ? 0x49314d : 0x563224, dark = royal ? 0x292039 : 0x36212a;
  const oak = royal ? 0x935638 : odd ? 0x7b4025 : 0x995634;
  const cut = royal ? 0xf2b966 : odd ? 0xd7944e : 0xe9ad66;
  const iron = royal ? 0x503a58 : 0x4a4041;
  const face = b;
  const h = Math.min(height, royal ? 0.51 : 0.41);
  const depth = royal ? 0.023 : 0.012;
  const top = -0.071, base = -h + 0.067;
  const panel = w - (royal ? 0.79 : 0.49);
  const center = (top + base) * 0.5, wall = top - base;
  const bays = Math.max(2, Math.round(panel / 0.88));
  const span = panel / bays;
  face.rect(0, center, panel, wall, depth, walnut, dark);
  for (let j = 0; j < bays; j++) {
    const x = -panel * 0.5 + span * j;
    const alt = (j + side + (odd ? 1 : 0)) % 2;
    const a = (alt ? top - 0.04 : base + 0.04), c = (alt ? base + 0.04 : top - 0.04);
    strap(face, x + 0.037, a, x + span - 0.037, c, 0.071, depth + 0.006, oak, cut);
    if (j !== 0) {
      courseBlock(face, x, center, 0.114, wall, depth + 0.022, oak, dark, cut, 0.018);
      rivet(face, x, center, 0.038, depth + 0.025, royal ? 0xffcc6b : 0xc89757, iron);
    }
  }
  for (const [y, scale] of [[top, 1], [base, -1]]) {
    const depth0 = depth + 0.011;
    face.rect(0, y, panel, 0.041, depth0, walnut, cut);
    for (let j = 0; j < bays; j++) {
      const a = -panel * 0.5 + j * span + 0.094;
      face.tri([a, y, depth0 + 0.003], [a + span * 0.64, y + scale * 0.014, depth0 + 0.003],
        [a + 0.124, y - scale * 0.009, depth0 + 0.003], oak, walnut, oak);
    }
  }
}
