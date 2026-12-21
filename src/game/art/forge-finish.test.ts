import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { buildEmberArt } from "@/game/art/ember";
import { caldera, firelight, forgeEdge, forgeFinish, hotPlates, molten } from "@/game/art/forge-finish";
import { Inlay } from "@/game/art/inlay";

const ember = buildIntegratedContext().levels.ember!;
const walls = ember.props.flatMap(p => p.k === "marker" && p.kind === "wall-cue" && p.walls ?
  p.walls.map((index, j) => ({ s: ember.solids[index], index,
    x: j ? ember.solids[index].min[0] : ember.solids[index].max[0],
    y: p.y + (j ? 4.45 : 1.95), z: p.z })) : []);
const close = (x: number, y: number) => Math.abs(x - y) < 0.00001;

test("The kiln fronts, pale treads and rivets all sit on the original Ember support bounds", () => {
  const bounds = JSON.stringify(ember.solids);
  let triangles = 0;
  for (const [i, solid] of ember.solids.entries()) {
    const b = new Inlay();
    forgeEdge(b, solid, i, walls.some(w => w.index === i));
    const g = b.geometry(), p = g.attributes.position;
    triangles += g.index!.count / 3;
    const { min, max } = solid;
    for (let j = 0; j < p.count; j++) {
      const pos = [p.getX(j), p.getY(j), p.getZ(j)];
      assert.ok(pos.every((t, axis) => t >= min[axis] - 0.00001 && t <= max[axis] + 0.00001),
        "Outside support " + i + " at " + pos);
      assert.ok(pos.some((t, axis) => close(t, min[axis]) || close(t, max[axis])));
      assert.ok(pos[1] >= 0.08 - 0.00001);
    }
    g.dispose();
  }
  assert.ok(triangles < 12000);
  assert.equal(JSON.stringify(ember.solids), bounds);
});

test("All six hot plates stay on distinct inward wall faces and leave the chevron center clear", () => {
  const plates = hotPlates(ember).geometry();
  const p = plates.attributes.position, counts = new Set<number>();
  for (let j = 0; j < p.count; j++) {
    const hits = walls.filter(w => close(w.x, p.getX(j)) && Math.abs(w.z - p.getZ(j)) < 1.54 &&
      p.getY(j) >= w.s.min[1] && p.getY(j) < w.s.max[1] && Math.abs(p.getY(j) - w.y) <= 0.92);
    assert.equal(hits.length, 1);
    const wall = hits[0];
    if (Math.abs(p.getZ(j) - wall.z) < 1) assert.ok(p.getY(j) < wall.y + 0.111);
    counts.add(wall.index);
  }
  assert.equal(counts.size, 6);
  plates.dispose();
});

test("Independent forge comparisons leave the original engraving and positions in place", () => {
  const root = new T.Group(), ramp = new T.Texture(), sheet = new T.Texture();
  const original = buildEmberArt(ember, ramp);
  const active: T.Mesh[] = [];
  const forge = forgeFinish(root, ember, ramp, original.supports, (...m) => active.push(...m), sheet);
  const wall = original.root.getObjectByName("ember-masonry") as T.Mesh<T.BufferGeometry, T.MeshToonMaterial>;
  assert.deepEqual(root.children.slice(0, 3), active);
  assert.equal(original.supports.length, 2);
  assert.ok(active.every(m => !Array.isArray(m.material) && !m.material.depthWrite && m.renderOrder === 1));
  for (let i = 0; i < 3; i++) {
    forge.show(i === 0, i === 1, i === 2);
    assert.deepEqual(active.filter(m => m.visible), [active[i]]);
    assert.equal(wall.material.map, i ? null : sheet);
    assert.ok(original.supports.every(m => m.visible));
  }
  forge.dispose();
  assert.equal(wall.material.map, null);
  const both = molten(original.lavaPaint!);
  assert.equal(both.match(/vec3 lavaAt\(/g)?.length, 1);
  assert.match(both, /return furnace \? glazedLava\(uv, time\) : earlierLava\(uv, time\)/);
  assert.equal(both.match(/vec3 (earlier|glazed)Lava\(/g)?.length, 2);
  original.dispose();
});

test("Firelight follows the bottom course of brick. The far bank stays well beyond the last tread", () => {
  const art = buildEmberArt(ember, new T.Texture());
  const attr = art.supports[0].geometry.attributes;
  const original = Float32Array.from(attr.color.array);
  const apply = firelight(art.supports[0]);
  apply(true);
  let heated = 0;
  for (let j = 0; j < attr.position.count; j++) {
    if (attr.color.getX(j) === original[3 * j]) continue;
    assert.equal(attr.position.getY(j), 0);
    heated++;
  }
  assert.ok(heated > 0);
  apply(false);
  assert.deepEqual(attr.color.array, original);
  const hills = caldera(ember), p = hills.geometry.attributes.position;
  for (let j = 0; j < p.count; j++) {
    const d = Math.max(Math.abs(p.getX(j)), Math.abs(p.getZ(j) + 22));
    assert.ok(d > 38.5 && d < 45);
  }
  art.dispose();
});
