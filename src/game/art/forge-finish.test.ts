import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { buildEmberArt } from "@/game/art/ember";
import { caldera, firelight, forgeEdge, forgeFinish, hotPlates, molten } from "@/game/art/forge-finish";
import { Inlay } from "@/game/art/inlay";
import { workingFace } from "@/game/art/metalwork";
import { bellows, transmission } from "@/game/art/bellows";

const ember = buildIntegratedContext().levels.ember!;

test("The broken rock faces preserve the original perimeter and fit the existing caldera draw", () => {
  const plain = caldera(ember);
  const scratch = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (const lite of [false, true]) {
    const rock = caldera(ember, lite);
    const g = rock.geometry, range = rock.userData.plain;
    assert.equal(range, plain.geometry.index!.count);
    assert.deepEqual(g.index!.array.subarray(0, range), plain.geometry.index!.array);
    for (const name of ["position", "color"]) {
      const original = plain.geometry.getAttribute(name).array;
      assert.deepEqual(g.getAttribute(name).array.subarray(0, original.length), original);
    }
    const count = (g.index!.count - range) / 3;
    assert.ok(lite ? count === 1173 : count > 2000 && count <= 3000);
    const area = new T.Triangle(...scratch);
    for (let i = range; i < g.index!.count; i += 3) {
      for (let j = 0; j < 3; j++) scratch[j].fromBufferAttribute(g.attributes.position, g.index!.getX(i + j));
      assert.ok(area.getArea() > .000001, "Degenerate fracture at " + i);
    }
    rock.geometry.dispose();
    rock.material.dispose();
  }
  plain.geometry.dispose();
  plain.material.dispose();
});

test("The stamped floor and two iron heads stay within the existing Vault", () => {
  const original = JSON.stringify(ember);
  const hearth = new Inlay();
  workingFace(hearth, ember);
  const g = hearth.geometry(), p = g.attributes.position;
  const gate = ember.returnPortal!, deck = ember.solids[gate.supportIndex];
  assert.equal(gate.supportIndex, 9);
  const posts = ember.props.filter(q => q.k === "post");
  assert.equal(posts.length, 2);
  const heads = new Set<number>();
  let flat = 0;
  for (let i = 0; i < p.count; ++i) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), offset = y - deck.max[1];
    assert(x > deck.min[0] && x < deck.max[0] && z > deck.min[2] && z < deck.max[2]);
    assert(offset > -.00001 && offset < .96001);
    if (offset < .00001) { flat++; continue; }
    const k = posts.findIndex(q => Math.max(Math.abs(x - q.x), Math.abs(z - q.z)) <= .28501);
    assert(k !== -1, "outside an existing post at " + [x, y, z].join());
    heads.add(k);
    assert(Math.hypot(x - gate.base[0], z - gate.base[2]) > gate.radius);
  }
  assert.equal(heads.size, 2);
  assert(flat > 0);
  assert.equal(JSON.stringify(ember), original);
  g.dispose();
});

test("The crank, chain and fixed rod meet through two turns, including the held pose", () => {
  const drive = new T.Vector4();
  for (let i = 0; i <= 1440; ++i) {
    transmission(i * 4 * Math.PI / (1440 * 0.52), drive);
    const x = 4.037 - 0.809 * Math.sin(drive.y);
    const y = 5.811 + 0.809 * Math.cos(drive.y);
    const tip = new T.Vector2(5.591, 5.338).rotateAround(new T.Vector2(9.04, 4.263), drive.w);
    assert(Math.abs(tip.distanceTo(new T.Vector2(x, y)) - 2.61) < 1e-6);
    assert(drive.z >= 0 && drive.z < 0.344);
    assert(Math.abs(16 * drive.x + 10 * drive.y - Math.PI) < 1e-6);
  }
});

test("Basalt and the working forge remain outside the travel area. Motion off removes exhaust", () => {
  for (const low of [true, false]) {
    const rocks = caldera(ember, low), root = new T.Group();
    const show = bellows(root, low);
    assert.equal(root.children.length, low ? 1 : 2);
    show(true, null);
    assert.equal(root.children[0].visible, true);
    if (!low) assert.equal(root.children[1].visible, false);
    show(true, 0.21);
    assert(root.children.every(m => m.visible));
    const works = root.children[0] as T.InstancedMesh;
    const pos = new T.Vector3(), matrix = new T.Matrix4();
    for (const m of [works, rocks]) {
      const p = m.geometry.attributes.position;
      for (let k = 0; k < (m === works ? works.count : 1); ++k) {
        if (m === works) works.getMatrixAt(k, matrix);
        else matrix.identity();
        for (let i = 0; i < p.count; i++) {
          pos.fromBufferAttribute(p, i).applyMatrix4(matrix);
          const distance = Math.min(...ember.solids.map(s => Math.hypot(
            Math.max(0, s.min[0] - pos.x, pos.x - s.max[0]), Math.max(0, s.min[2] - pos.z, pos.z - s.max[2]))));
          assert(distance > 4.5, [m.name, distance, pos.x, pos.z].join());
        }
      }
    }
    show(false, 4);
    assert(root.children.every(m => !m.visible));
    root.add(rocks);
    root.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
});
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

test("Furnace faces stay inside the masonry and retain every contact surface and top decoration", () => {
  for (const [index, s] of ember.solids.entries()) {
    const wall = walls.find(w => w.index === index);
    const buffers = [false, true].map(wrought => {
      const b = new Inlay();
      forgeEdge(b, s, index, !!wall, wrought);
      const g = b.geometry(), { position: p, color } = g.attributes;
      const cap = [], plate = [];
      for (let j = 0; j < p.count; j++) {
        const a = [p.getX(j), p.getY(j), p.getZ(j)];
        assert(a[1] >= 0.079 && a.every((u, k) => u >= s.min[k] - 0.0001 && u <= s.max[k] + 0.0001),
          [index, ...a].join());
        const entry = [...a, color.getX(j), color.getY(j), color.getZ(j)];
        if (close(a[1], s.max[1])) cap.push(entry);
        if (wall && close(wall.x, a[0]) && Math.abs(a[2] - wall.z) < 2.999) plate.push(entry);
      }
      g.dispose();
      return { cap, plate };
    });
    assert.deepEqual(buffers[0], buffers[1]);
  }
});

test("Magma works below the knee of the walls and gallery colour stays on the back of the recess", () => {
  const art = buildEmberArt(ember, new T.Texture());
  const wall = art.supports[0];
  const { color, position: p, normal: n } = wall.geometry.attributes;
  const base = color.array.slice();
  const show = firelight(wall, ember);
  const cavity = ember.solids[13];
  for (const mode of ["molten", "gallery", "soot"]) {
    show(false, mode === "molten", mode === "soot", mode === "gallery");
    let changed = 0;
    for (let i = 0; i < p.count; i++) {
      if (color.array[i * 3] === base[i * 3]) continue;
      changed++;
      assert(Math.abs(n.getY(i)) < 0.0001, mode);
      if (mode === "molten") assert(p.getY(i) < 1.452);
      if (mode === "gallery") {
        assert(close(p.getX(i), cavity.min[0]) && n.getX(i) < -0.98);
        assert(p.getZ(i) >= cavity.min[2] && p.getZ(i) <= cavity.max[2]);
      }
      if (mode === "soot") assert(Math.abs(n.getZ(i)) > 0.98);
    }
    assert(changed > 0, mode);
  }
  show(false);
  assert.deepEqual(color.array, base);
  art.dispose();
});
