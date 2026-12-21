import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { buildRingArt } from "@/game/art/ring";
import { buildEmberArt } from "@/game/art/ember";
import { Inlay } from "@/game/art/inlay";
import { edgePaint, isleFinish, streamers } from "@/game/art/isle-finish";
import { hewn } from "@/game/art/quarry";

const levels = buildIntegratedContext().levels;
const ring = levels.clouds!, pool = new T.Texture();

for (const style of ["clouds", "ember"] as const) {
  test(style + " face charts preserve every original corner, normal, contact and pigment", () => {
    const art = style === "clouds" ? buildRingArt(ring, pool) : buildEmberArt(levels.ember!, pool);
    const parts = art.supports.filter(m => m.name !== "ember-engraving");
    const attr = (m: T.Mesh) => [m.geometry.attributes.position, m.geometry.attributes.normal, m.geometry.attributes.color]
      .map(a => Array.from(a.array));
    const before = parts.map(attr);
    const sheet = new T.Texture();
    let releases = 0;
    sheet.addEventListener("dispose", () => ++releases);
    const finish = hewn(style, parts, sheet);
    for (const m of parts) {
      const { uv, position: p } = m.geometry.attributes;
      assert.equal(uv.count, p.count);
      let tiles = 0, sides = 0, seams = 0;
      for (let i = 0; i < p.count; i += 6) {
        const x = Math.floor(4 * uv.getX(i)), y = Math.floor(2 * uv.getY(i));
        for (let j = i; j < i + 6; j++) {
          const u = uv.getX(j) * 4, v = uv.getY(j) * 2;
          assert.ok(u > x && u < x + 1 && v > y && v < y + 1);
          assert.ok(u < 4 && v < 2);
        }
        if (y === 0 && x === 3) seams++;
        else if (y === 0) sides++;
        else tiles++;
      }
      assert.ok(tiles > 0 && sides > 0 && seams > 0);
    }
    for (const on of [true, false, true]) {
      finish.show(on);
      for (const m of parts) assert.equal((m.material as T.MeshToonMaterial).map, on ? sheet : null);
    }
    finish.dispose();
    for (const m of parts) {
      const mat = m.material as T.MeshToonMaterial;
      assert.equal(mat.map, null);
      assert.ok(mat.color.equals(new T.Color(0xffffff)));
    }
    assert.deepEqual(parts.map(attr), before);
    assert.equal(releases, 1);
    art.dispose();
  });
}

test("Ring corner fans and brass fascia fit the real surfaces. Vapor stays below recovery", () => {
  let faces = 0;
  for (const [i, s] of ring.solids.entries()) {
    const b = new Inlay();
    edgePaint(b, s);
    const g = b.geometry(), p = g.attributes.position;
    faces += g.index!.count / 3;
    for (let j = 0; j < p.count; j++) {
      const xyz = [p.getX(j), p.getY(j), p.getZ(j)];
      assert.ok(xyz.every((x, dim) => x >= s.min[dim] - 0.00001 && x <= s.max[dim] + 0.00001), "island " + i);
      assert.ok(xyz.some((x, dim) => Math.abs(x - s.min[dim]) < 0.00001 || Math.abs(x - s.max[dim]) < 0.00001));
    }
    g.dispose();
  }
  assert.ok(faces < 12000);
  const { position } = streamers(ring).geometry.attributes;
  for (let j = 0; j < position.count; j++) assert.ok(position.getY(j) < ring.killY);
});

test("The shuttle seam follows both extremes and the exact runtime offset even with scenery frozen", () => {
  const art = buildRingArt(ring, pool), root = new T.Group();
  const cover: T.Mesh[] = [];
  const finish = isleFinish(root, ring, pool, art.supports, (...p) => cover.push(...p), new T.Texture());
  const trim = root.getObjectByName("shuttle-rim")!;
  const mist = root.getObjectByName("ring-vapor")!;
  const moving = ring.solids.findIndex(s => s.move);
  const shuttle = art.root.getObjectByName("ring-shuttle-" + moving)!;
  const solids = ring.solids.map(() => ({ ox: 0, oy: 0, oz: 0 }));
  const amp = ring.solids[moving].move!.amp;
  assert.ok(cover.includes(trim as T.Mesh));
  for (const dx of [-amp, -0.17, 0, amp]) {
    solids[moving].ox = dx;
    art.sync(solids, 0, false);
    finish.show(true, true, true, true, 0);
    assert.ok(trim.position.equals(shuttle.position));
    assert.equal(trim.position.x, dx);
    assert.equal(mist.position.x, 0);
    assert.ok(root.children.every(m => m.visible));
  }
  finish.show(false, false, false, false, 1);
  assert.ok(root.children.every(m => !m.visible));
  finish.dispose();
  art.dispose();
});
