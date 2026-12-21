import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { restoredCourt, sealSurround } from "@/game/restoration";
import { courtyardBlooms } from "./courtyard-blooms.ts";
import { homeLight } from "./home-light.ts";

test("All seventeen saved counts and the independent finale use only confirmed court thresholds", () => {
  const { campaign } = buildIntegratedContext();
  const ids = campaign.objectives.map(o => o.id), finale = campaign.finale!;
  const ordinary = ids.filter(id => id !== finale);
  assert.equal(ordinary.length, 15);
  const ring = sealSurround(ids.length, campaign.facade), art = homeLight(campaign.facade, ring);
  const points = art.mesh.geometry.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    assert(Math.abs(points.getZ(i) - campaign.facade.facadeZ - 0.154) < 0.001, "the whole ornament lies on the facade");
    assert(Math.abs(points.getX(i)) <= ring.half + 0.25);
    assert(points.getY(i) >= ring.bottom - 0.25 && points.getY(i) <= ring.top + 0.36);
  }
  const group = new T.Group(), beds = courtyardBlooms(group);
  const petals = group.getObjectByName("courtyard-blooms") as T.InstancedMesh;
  const steps = [1, 4, 6, 8, 10, 12, 14, 16];
  for (const n of [...Array.from({ length: 17 }, (_, i) => i), 13, 12, 0]) {
    for (const won of [false, true]) {
      if (won ? n < 13 : n === 16) continue;
      const confirmed = new Set(ordinary.slice(0, won ? n - 1 : n));
      if (won) confirmed.add(finale);
      const before = [...confirmed];
      const q = restoredCourt(confirmed, { ids, finale });
      beds(q, 0, true, true);
      art.show(q, true);
      assert.equal(petals.count, steps.filter(t => t <= n).length * 9);
      assert.equal(q.banners, [6, 11, 16].filter(t => t <= n).length);
      assert.equal(q.finale, won);
      assert.equal(q.complete, n === 16);
      assert.equal(art.mesh.visible, n >= 2);
      const count = art.mesh.geometry.drawRange.count;
      assert.equal(count, n === 16 ? art.total : art.bands[Math.round(10 * q.glow)]);
      assert.equal(count === art.total, n === 16);
      art.show(q, false);
      assert(!art.mesh.visible);
      assert.deepEqual(before, [...confirmed]);
    }
  }
});
