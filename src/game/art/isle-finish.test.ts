import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { buildRingArt } from "@/game/art/ring";
import { buildEmberArt } from "@/game/art/ember";
import { Inlay } from "@/game/art/inlay";
import { edgePaint, isleFinish, streamers } from "@/game/art/isle-finish";
import { hewn } from "@/game/art/quarry";
import { cirrus } from "@/game/art/observatory";
import { astrolabe } from "@/game/art/astrolabe";
import { billows, cloudWash } from "@/game/art/billows";

const levels = buildIntegratedContext().levels;
const ring = levels.clouds!, pool = new T.Texture();

test("Cloud banks fade below recovery and borrow only the existing mist draw", () => {
  const art = buildRingArt(ring, pool);
  const mist = art.root.getObjectByName("ring-wisps") as T.Mesh;
  const original = mist.geometry, mat = mist.material, order = mist.renderOrder;
  const originalCount = art.root.children.length;
  for (const low of [false, true]) {
    const shape = billows(ring, low);
    const p = shape.attributes.position, color = shape.attributes.color;
    assert.equal(color.itemSize, 4);
    assert.equal(p.count, color.count);
    shape.computeBoundingBox();
    assert(shape.boundingBox!.max.y < ring.killY - .48);
    assert.equal(shape.index!.count / 3, low ? 1300 : 3000);
    assert(shape.index!.count <= original.index!.count);
    let faint = 0, dense = 0;
    for (let j = 0; j < color.count; j++) {
      const a = color.getW(j);
      assert(Number.isFinite(p.getX(j) + p.getY(j) + p.getZ(j) + a));
      if (a === 0) faint++;
      else if (a > .74) dense++;
    }
    assert(faint > 0 && dense > 0);
    shape.dispose();
    const borrowed = cloudWash(art.supports[0], ring, low);
    borrowed.show(true);
    assert.equal(art.root.children.length, originalCount);
    const wash = mist.geometry, stroke = mist.material as T.MeshBasicMaterial;
    assert(stroke.transparent && !stroke.depthWrite && stroke.forceSinglePass);
    assert.notEqual(wash, original);
    const released: string[] = [];
    wash.addEventListener("dispose", () => released.push("wash"));
    stroke.addEventListener("dispose", () => released.push("stroke"));
    borrowed.show(false);
    assert.equal(mist.geometry, original);
    assert.equal(mist.material, mat);
    assert.equal(mist.renderOrder, order);
    borrowed.show(true);
    assert.equal(mist.geometry, wash);
    borrowed.dispose();
    assert.deepEqual(released.sort(), ["stroke", "wash"]);
    assert.equal(mist.geometry, original);
    assert.equal(mist.material, mat);
  }
  art.dispose();
});

test("Nimbus and plaza instruments miss the rank and the sockets. Both cloud densities stay below recovery", () => {
  for (const low of [false, true]) {
    const geo = cirrus(ring, low);
    geo.computeBoundingBox();
    assert(geo.boundingBox!.max.y < ring.killY);
    const tint = geo.attributes.color;
    assert.equal(tint.itemSize, 4);
    for (let i = 0; i < tint.count; ++i) {
      const step = Math.floor(i / 3) % (low ? 10 : 15);
      if (i % 3 !== 1 || step === 0 || step === (low ? 9 : 14)) assert.equal(tint.getW(i), 0);
      else assert(tint.getW(i) > 0 && tint.getW(i) < 1);
    }
    geo.dispose();
  }
  const b = new Inlay();
  astrolabe(b, ring);
  const g = b.geometry();
  const p = g.attributes.position;
  const cp = ring.checkpoints[1];
  const red = ring.stars.find(s => s.reds)!;
  for (let i = 0; i < p.count; ++i) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    assert(Math.hypot(x - cp.x, z - cp.z) > 0.69);
    assert(Math.hypot(x - red.x, z - red.z) > 1.12);
    assert([3, 5, 8].some(k => {
      const s = ring.solids[k];
      return x > s.min[0] && x < s.max[0] && z > s.min[2] && z < s.max[2] &&
        y >= s.max[1] - 0.00001 && y <= s.max[1] + (k === 5 ? 0.96 : 0.00001);
    }), [x,y,z].join());
  }
  g.dispose();
});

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

test("Hanging vaults retain the exact charted deck and join every side and bottom edge in pairs", () => {
  const art = buildRingArt(ring, pool), root = new T.Group();
  const study = isleFinish(root, ring, pool, art.supports, () => {}, new T.Texture());
  const original = art.supports.map(m => m.geometry);
  const live = ring.solids.map(() => ({ ox: 0, oy: 0, oz: 0 }));
  for (const x of [-3.9, -0.064, 0, 1.3, 3.9]) {
    live[4].ox = x;
    art.sync(live, 0, false);
    study.show(true, true, true, true, 0, true, true);
    assert.equal(root.getObjectByName("shuttle-rim")!.position.x, x);
    assert.equal(art.supports[1].position.x, x);
  }
  for (const [i, m] of art.supports.entries()) {
    const g = m.geometry, old = original[i];
    assert.notEqual(g, old);
    const { position: p, normal: n } = g.attributes;
    const count = ring.solids.filter(s => Boolean(s.move) === (i === 1)).length;
    assert.equal(p.count, old.attributes.position.count + 42 * count);
    const unique = new Map<string, number>();
    const key = (j: number) => [p.getX(j), p.getY(j), p.getZ(j)].map(x => Math.round(x * 10000)).join();
    for (let j = 0; j < p.count; j += 3) {
      if (j < old.attributes.position.count && old.attributes.normal.getY(j) > 0.99) {
        for (const k of ["position", "normal", "color", "uv"]) {
          const a = g.attributes[k], b = old.attributes[k];
          const start = a.itemSize * j, end = start + a.itemSize * 3;
          assert.deepEqual(a.array.slice(start, end), b.array.slice(start, end));
        }
        continue;
      }
      assert(n.getY(j) <= 0.0001);
      for (let k = 0; k < 3; k++) {
        const a = key(j + k), b = key(j + (k + 1) % 3);
        const edge = a < b ? a + "/" + b : b + "/" + a;
        unique.set(edge, (unique.get(edge) ?? 0) + 1);
      }
    }
    // The only free edges are the four top segments of each of four faces.
    assert.equal([...unique.values()].filter(n => n === 1).length, count * 16);
    assert([...unique.values()].every(n => n <= 2));
  }
  study.show(true, true, true, true, 0, false, true);
  assert.equal(art.supports[0].geometry, original[0]);
  assert.notEqual(art.supports[1].geometry, original[1]);
  study.dispose();
  for (const [i, mesh] of art.supports.entries()) assert.equal(mesh.geometry, original[i]);
  art.dispose();
});

// Firefox and Safari refuse a whole draw when one attribute runs out before its
// vertices do. Every island then vanishes, while Chromium shows nothing wrong.
test("Hanging vaults give each vertex every attribute and mark no new plate for cloud shade", () => {
  const art = buildRingArt(ring, pool), root = new T.Group();
  const original = art.supports.map(m => m.geometry);
  const study = isleFinish(root, ring, pool, art.supports, () => {}, new T.Texture());
  study.show(true, true, true, true, 0, true, true);
  for (const [i, m] of art.supports.entries()) {
    const { position, tread } = m.geometry.attributes, charted = original[i].attributes.tread;
    assert.notEqual(m.geometry, original[i]);
    for (const [name, a] of Object.entries(m.geometry.attributes)) assert.equal(a.count, position.count, m.name + " " + name);
    for (let j = 0; j < tread.count; j++) assert.equal(tread.getX(j), j < charted.count ? charted.getX(j) : 0);
  }
  study.dispose();
  art.dispose();
});

test("Every carved panel fits beneath the matching brass and preserves the surface paint", () => {
  let faces = 0;
  for (const [i, solid] of ring.solids.entries()) {
    const cap = (cut: boolean) => {
      const brush = new Inlay();
      edgePaint(brush, solid, cut ? i : undefined);
      const g = brush.geometry();
      if (cut) faces += g.index!.count / 3;
      const p = g.attributes.position, c = g.attributes.color;
      const points: number[][] = [];
      for (let j = 0; j < p.count; ++j) {
        const xyz = [p.getX(j), p.getY(j), p.getZ(j)];
        assert(xyz.every((v, k) => v >= solid.min[k] - .00001 && v <= solid.max[k] + .00001), i + " at " + xyz);
      }
      // Vertical trim meets the cap at a shared edge. Compare complete
      // horizontal triangles, including paint order and all three colors.
      const indices = g.index!.array;
      for (let j = 0; j < indices.length; j += 3) {
        const tri = [indices[j], indices[j + 1], indices[j + 2]];
        if (tri.every(k => Math.abs(p.getY(k) - solid.max[1]) < .00001))
          for (const v of tri) points.push([p.getX(v), p.getY(v), p.getZ(v), c.getX(v), c.getY(v), c.getZ(v)]);
      }
      g.dispose();
      return points;
    };
    const top = cap(false);
    assert(top.length > 0);
    assert.deepEqual(cap(true), top);
  }
  assert(faces < 12000, "faces " + faces);
});
