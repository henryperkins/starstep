import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { CROWN } from "@/game/content/crown";
import { vaultFace } from "./arcade.ts";
import { undercarriage } from "./crown-finish.ts";
import { Inlay } from "./inlay.ts";

const { levels } = buildIntegratedContext();
const level = levels.crown!;

test("Every bay covers the exact wall, faces outward and cuts only into the masonry", () => {
  const angles = [0, Math.PI / 2, -Math.PI / 2, Math.PI];
  for (const { min, max, move } of level.solids) {
    if (move) continue;
    for (const angle of angles) {
      const axis = Math.abs(Math.sin(angle)) > 0.5 ? 2 : 0;
      const w = max[axis] - min[axis], h = max[1] - min[1];
      const plane = new T.PlaneGeometry(w, h);
      const uv = plane.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(w / 5)), uv.getY(i) * Math.max(1, Math.round(h / 8)));
      }
      plane.rotateY(angle).translate(-8, 11, 12);
      const arch = vaultFace(plane);
      arch.translate(8, -11, -12).rotateY(-angle);
      const p = arch.attributes.position, ix = arch.getIndex()!;
      let deepest = 0, area = 0;
      for (let i = 0; i < p.count; i++) {
        assert(Math.abs(p.getX(i)) <= w / 2 + 1e-5 && Math.abs(p.getY(i)) <= h / 2 + 1e-5);
        assert(p.getZ(i) <= 1e-5 && p.getZ(i) >= -0.28001);
        deepest = Math.min(deepest, p.getZ(i));
        assert(arch.attributes.normal.getZ(i) > 0);
      }
      for (let i = 0; i < ix.count; i += 3) {
        const a = ix.getX(i), b = ix.getX(i + 1), d = ix.getX(i + 2);
        const double = (p.getX(b) - p.getX(a)) * (p.getY(d) - p.getY(a))
          - (p.getX(d) - p.getX(a)) * (p.getY(b) - p.getY(a));
        assert(double > 0);
        area += double * 0.5;
      }
      assert(deepest < -0.125);
      assert(Math.abs(area - w * h) < 0.0001);
    }
  }
});

test("Both sets of pegs fit below the arrows at full travel without extending the deck", () => {
  for (const index of [CROWN.west, CROWN.east]) {
    const deck = level.solids[index], b = new Inlay();
    undercarriage(b, deck);
    const p = b.geometry().attributes.position;
    assert(p.count > 240);
    for (let i = 0; i < p.count; i++) {
      assert(p.getY(i) < deck.max[1] - 0.414 && p.getY(i) > deck.min[1]);
      for (const dx of [-2.45, 0, 2.45]) {
        assert(p.getX(i) + dx >= deck.min[0] + dx - 0.032 && p.getX(i) + dx <= deck.max[0] + dx + 0.032);
        assert(p.getZ(i) >= deck.min[2] - 0.032 && p.getZ(i) <= deck.max[2] + 0.032);
      }
    }
  }
});
