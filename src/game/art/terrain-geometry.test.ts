import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { CameraCover, type CoverParts } from "@/game/camera-cover";
import { castleSupport } from "@/game/content/castle";
import { buildIntegratedContext } from "@/game/content/integrated";
import { LEVELS } from "@/game/levels";
import { courseFixture } from "@/game/test-fixture";
import { paints } from "@/game/art/terrain-paint";
import { towerTiles } from "@/game/art/skykeep-garden";
import { lawnGeometry } from "@/game/art/skykeep-paving";
import { addTerrain, orchardAnchors, terrainGeometry } from "@/game/art/terrain";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-5;

test("gate cover only fades a tablet or backing between the eye and Pip", () => {
  const cover = new CameraCover();
  const camera = new T.PerspectiveCamera(52);
  const { x, z } = LEVELS.keep.doors[0];
  const panel = new T.Mesh(new T.PlaneGeometry(1.91, 2.42), new T.MeshToonMaterial());
  panel.name = "gate-meadow";
  panel.position.set(x, 1.72, z + 0.128);
  const backing = new T.Mesh(
    new T.BoxGeometry(1.96, 2.74, 0.33).translate(x, 1.37, z),
    new T.MeshToonMaterial(),
  );
  backing.name = "gate-backing-meadow";
  cover.add(panel, backing);
  const locked = panel.material;
  const open = new T.MeshToonMaterial();
  for (const [bodyZ, eyeZ, obstructs] of [
    [z + 0.9, z + 6, false],
    [z - 1.5, z - 3, false],
    [z + 0.9, z - 3, true],
    [z - 1.5, z + 3, true],
  ] as const) {
    camera.position.set(x, 3.05, eyeZ);
    camera.lookAt(x, 1.1, bodyZ);
    for (const material of [locked, open]) {
      panel.material = material;
      const stone = backing.material;
      cover.update(camera, { x, y: 0.58, z: bodyZ });
      assert.equal(panel.material !== material, obstructs, "tablet");
      assert.equal(backing.material !== stone, obstructs, "backing");
      cover.restore();
      assert.equal(panel.material, material);
      assert.equal(backing.material, stone);
    }
  }
  cover.clear();
  for (const resource of [locked, open, backing.material, panel.geometry, backing.geometry])
    resource.dispose();
});

test("a batched mesh can fade its numbered parts whole, and every other cover compiles as before", () => {
  const cover = new CameraCover(), camera = new T.PerspectiveCamera(52, 1.6);
  const box = (x: number) => new T.Box3(new T.Vector3(x - 1.5, 2, -1.5), new T.Vector3(x + 1.5, 4, 1.5));
  const parts: CoverParts = { boxes: [box(0), box(10)], shown: { value: [1, 1] } };
  const batch = new T.Mesh(new T.BoxGeometry(), new T.MeshToonMaterial()), plain = new T.Mesh(batch.geometry, new T.MeshToonMaterial());
  batch.userData.coverParts = parts;
  cover.add(batch, plain);
  const { material } = batch;
  camera.position.set(0, 4.5, 8);
  camera.lookAt(0, 2.6, 0);
  cover.update(camera, { x: 0, y: 2.6, z: 0 });
  assert.deepEqual(parts.shown.value, [0, 1]);
  const [own, other] = [batch, plain].map(mesh => {
    const shader = { uniforms: {} as Record<string, T.IUniform>, vertexShader: "#include <project_vertex>", fragmentShader: "#include <clipping_planes_fragment>" };
    mesh.material.onBeforeCompile(shader as never, undefined as never);
    return { ...shader, key: mesh.material.customProgramCacheKey() };
  });
  assert.equal(own.uniforms.partShown, parts.shown);
  assert.match(own.vertexShader, /attribute float coverPart; uniform float partShown\[2\]/);
  assert.match(own.fragmentShader, /visibility = min\(visibility, objectVisibility\)/);
  assert.doesNotMatch(other.vertexShader + other.fragmentShader, /partShown|objectVisibility/);
  assert.deepEqual([own.key, other.key], ["pip-parts", "pip-detail"]);
  cover.restore();
  // The title and the ending have no Pip to clear.
  cover.update(camera, null);
  assert.deepEqual(parts.shown.value, [1, 1]);
  cover.clear();
  assert.equal(batch.material, material);
  for (const resource of [batch.geometry, batch.material, plain.material]) resource.dispose();
});

for (const level of [LEVELS.keep, LEVELS.meadow]) {
  test(level.name + " batches preserve every static walking surface and leave the moving deck to its own mesh", () => {
    const batches = terrainGeometry(level.id, level.solids);
    const corners: T.Vector3[] = [];
    for (const geo of batches.values()) {
      const { position, normal, uv } = geo.attributes;
      assert.ok(geo.index?.array.every((index) => index < position.count));
      assert.ok(uv.array.every(Number.isFinite));
      for (let i = 0; i < position.count; i++) {
        if (normal.getY(i) === 1) corners.push(new T.Vector3().fromBufferAttribute(position, i));
      }
      geo.dispose();
    }
    const scale = level.id === "meadow" ? 1.012 : 1;
    const ferry = level.id === "keep" ? castleSupport(86) : -1;
    for (const [i, { min, max, move }] of level.solids.entries()) {
      assert.equal(!!move, i === ferry, "unexpected motion on platform " + i);
      for (const x of [min[0], max[0]])
        for (const z of [min[2], max[2]]) {
          const dx = (x - (min[0] + max[0]) / 2) * (scale - 1);
          const dz = (z - (min[2] + max[2]) / 2) * (scale - 1);
          // A baked copy of the ferry would leave a phantom platform at mid-span.
          assert.equal(
            corners.some((p) => near(p.y, max[1]) && near(p.x, x + dx) && near(p.z, z + dz)),
            i !== ferry,
            "platform " + i,
          );
        }
    }
  });
}

test("the tiled hips reach all four corners of the Keep crown and stay below the flag", () => {
  const tower = LEVELS.keep.props.find((p) => p.k === "tower")!;
  const tiles = towerTiles(tower.r);
  const { position, normal, uv } = tiles.attributes;
  const corners = new Set<string>();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    assert.ok(Math.max(Math.abs(x), Math.abs(z)) <= tower.r);
    assert.ok(position.getY(i) >= 0 && position.getY(i) < 2.55);
    if (Math.min(Math.abs(x), Math.abs(z)) > 2.4) corners.add([Math.sign(x), Math.sign(z)].join());
  }
  assert.equal(corners.size, 4);
  assert.ok(normal.array.every(Number.isFinite) && uv.array.every(Number.isFinite));
  tiles.dispose();
});

test("crate tops are flat, unbraced and meet all twelve signed corners", () => {
  const batches = terrainGeometry("keep", LEVELS.keep.solids);
  const cap = batches.get("crateTop");
  assert.equal(cap?.index?.count, 18);
  assert.ok(cap);
  const normal = batches.get("crate")!.attributes.normal;
  for (let i = 0; i < normal.count; i++) assert.notEqual(normal.getY(i), 1);
  const positions = cap.attributes.position;
  const corners = Array.from({ length: positions.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(positions, i),
  );
  for (const { min, max } of LEVELS.keep.solids.slice(4, 7)) {
    for (const x of [min[0], max[0]])
      for (const z of [min[2], max[2]]) {
        assert.ok(corners.some((p) => near(p.x, x) && near(p.z, z) && near(p.y, max[1])));
      }
  }
  for (const geo of batches.values()) geo.dispose();
});

test("practice finishes only coat their signed walking and wall contact faces", () => {
  const batches = terrainGeometry("keep", LEVELS.keep.solids);
  for (const [role, quads] of [
    ["lookout", 3],
    ["pad", 3],
    ["wallContact", 2],
    ["roofTile", 1],
  ] as const) {
    const geo = batches.get(role);
    assert.equal(geo?.index?.count, quads * 6, role);
    assert.ok(geo);
    const { position, normal } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
      if (role === "wallContact") {
        const side = normal.getX(i);
        assert.ok(Math.abs(side) === 1 && near(position.getX(i), side > 0 ? 18.4 : 21.2));
      } else assert.equal(normal.getY(i), 1);
    }
  }
  for (const geo of batches.values()) geo.dispose();
});

test("The castle's extra grass meets the painted lawn corner for corner, and none of its boards look like a jump", () => {
  const before = terrainGeometry("keep", LEVELS.keep.solids.slice(0, 17));
  const castle = terrainGeometry("keep", LEVELS.keep.solids);
  // The painted lawn replaces this batch, so the original ground has to stay alone in it.
  for (const role of ["courtyard", "pad", "padEnd", "lookout"] as const) {
    assert.equal(castle.get(role)!.index!.count, before.get(role)!.index!.count, role);
  }
  assert.ok(!before.has("turf"));
  const turf = castle.get("turf")!, lawn = lawnGeometry(true), old = lawnGeometry();
  const corner = (geo: T.BufferGeometry, i: number) => ["position", "uv", "color"].flatMap(name => {
    const data = geo.attributes[name];
    return Array.from({ length: data.itemSize }, (_, k) => data.getComponent(i, k));
  });
  const grass = Array.from({ length: turf.attributes.position.count }, (_, i) => corner(turf, i));
  let joins = 0;
  for (let i = 0; i < lawn.attributes.position.count; i++) {
    const here = corner(lawn, i), [x, , z] = here;
    if (z !== 23 && (x !== -24 || z < -18)) continue;
    joins++;
    assert.ok(grass.some(there => there.every((n, k) => near(n, here[k]))), `a gap at ${x}, ${z}`);
    // Nothing falls away here any more, so the old cliff shadow has to go.
    if (z > -12) assert.ok(lawn.attributes.color.getX(i) > old.attributes.color.getX(i) + 0.1, `a stripe at ${x}, ${z}`);
  }
  assert.equal(joins, 55 + 47);
  // The one corner with no new ground keeps its shadow.
  assert.deepEqual(corner(lawn, 0), corner(old, 0));
  const { index } = turf, { position } = turf.attributes, at = [0, 1, 2].map(() => new T.Vector3());
  let area = 0;
  for (let i = 0; i < index!.count; i += 3) {
    at.forEach((p, k) => p.fromBufferAttribute(position, index!.getX(i + k)));
    const face = at[1].sub(at[0]).cross(at[2].sub(at[0]));
    assert.ok(face.y > 0 && at[0].y === 0);
    area += face.y / 2;
  }
  assert.ok(Math.abs(area - (6 * 5.2 + 4 * 2.8 + 4 * 40.4 + 73.4 * 7.4)) < 1e-3, "doubled or missing grass");
  for (const geo of [...before.values(), ...castle.values(), lawn, old]) geo.dispose();
});

test("The lean court lawn covers K00 once, preserving every edge and the spring's fine grid", () => {
  const lawn = lawnGeometry(true), index = lawn.index!, p = lawn.attributes.position;
  assert(index.count / 3 <= 3300, "too many lawn triangles");
  const touched = new Set<number>();
  let area = 0;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => {
      const j = index.getX(i + k);
      touched.add(j);
      return new T.Vector3().fromBufferAttribute(p, j);
    });
    const twice = b.sub(a).cross(c.sub(a)).y;
    assert(twice > 0, "degenerate or inverted face");
    area += twice / 2;
  }
  assert.equal(area, 48 * 42);
  const color = lawn.attributes.color;
  for (let i = 0; i < p.count; i++) {
    if (touched.has(i)) continue;
    const x = p.getX(i), z = p.getZ(i);
    assert(Math.abs(x) < 24 && z > -19 && z < 23);
    assert(Math.abs(x) > 3 || Math.abs(z - 10) > 3);
    assert(touched.has(i - 1) && touched.has(i + 1));
    for (let j = 0; j < 3; j++) {
      const value = (k: number) => color.getComponent(k, j);
      assert(Math.abs(value(i) - (value(i - 1) + value(i + 1)) / 2) <= 0.05);
    }
  }
  lawn.dispose();
});

test("The orchard holds both unsupported M05 trees and retains the M03 edge and M04 hedge", () => {
  const placements = orchardAnchors(LEVELS.meadow);
  assert.equal(placements.length, 8);
  assert.ok(!placements.some(({ x }) => x === 7.2 || x === 7.4));
  assert.ok(
    placements.some(({ x, y, z, name }) => x === -6 && y === 3.4 && z === -19 && name === "Tiered"),
  );
  assert.ok(placements.some(({ x, z, name }) => x === 8.5 && z === -4 && name === "Hedge"));
  assert.equal(orchardAnchors(LEVELS.keep).length, 7);
});

test("castle returns share fixed terrain buffers and start with unshaded colours", (t) => {
  for (const role of Object.keys(paints) as (keyof typeof paints)[]) {
    t.mock.method(paints, role, () => ({ width: 512, height: 512 }));
  }
  const { sim, input } = courseFixture("keep", undefined, buildIntegratedContext());
  t.after(() => input.dispose());
  const ramp = new T.Texture();
  sim.solids = structuredClone(sim.solids);
  function visit() {
    const root = new T.Group();
    addTerrain(root, sim, ramp);
    const terrain = root.children.filter(m => m.name.startsWith("terrain-"));
    const floor = terrainGeometry("keep", sim.solids, true);
    assert.deepEqual(terrain.map(m => m.name), [...floor.keys()].map(role => "terrain-" + role));
    const meshes = [...terrain, ...root.getObjectByName("basin-fallback")!.children] as T.Mesh[];
    const reference = [...floor.values(), ...terrainGeometry("keep", [sim.solids[3]]).values()];
    assert.equal(meshes.length, reference.length);
    for (const [i, { geometry }] of meshes.entries()) {
      assert.deepEqual(geometry.index!.array, reference[i].index!.array);
      assert.deepEqual(Object.keys(geometry.attributes), Object.keys(reference[i].attributes));
      for (const key of Object.keys(geometry.attributes)) {
        assert.deepEqual(geometry.attributes[key].array, reference[i].attributes[key].array, key);
      }
    }
    return meshes;
  }

  const first = visit();
  for (const { geometry } of first) {
    geometry.attributes.color.setXYZ(0, -1, -1, -1);
    geometry.setAttribute("uv1", geometry.attributes.uv);
    geometry.setDrawRange(0, 0);
    geometry.dispose();
  }
  sim.solids = structuredClone(sim.solids);
  for (const [i, { geometry, material }] of visit().entries()) {
    const prior = first[i].geometry;
    assert.notEqual(material, first[i].material);
    assert.notEqual(geometry, prior);
    assert.equal(geometry.drawRange.count, Infinity);
    assert.notEqual(geometry.index, prior.index);
    assert(geometry.index!.array === prior.index!.array, first[i].name);
    assert.notEqual(geometry.attributes.color.array, prior.attributes.color.array);
    for (const key of ["position", "normal", "uv"]) {
      assert.notEqual(geometry.attributes[key], prior.attributes[key]);
      assert(geometry.attributes[key].array === prior.attributes[key].array, key);
    }
  }

  const solids = sim.solids;
  solids[29].min[0] += 0.25;
  visit();
  solids[3].max[1] += 0.25;
  visit();
  solids[29].mat = "wood";
  visit();
  solids[29].move = { axis: "x", amp: 1, period: 4 };
  visit();
  [solids[7], solids[8]] = [solids[8], solids[7]];
  visit();
});

test("the seven courtyard plants keep their contacts and their single instanced atlas", (t) => {
  for (const role of Object.keys(paints) as (keyof typeof paints)[]) {
    t.mock.method(paints, role, () => ({ width: 512, height: 512 }));
  }
  const { sim, input } = courseFixture("keep");
  t.after(() => input.dispose());
  const root = new T.Group();
  addTerrain(root, sim, new T.Texture());
  const orchard = root.children.filter((o): o is T.InstancedMesh => o instanceof T.InstancedMesh);
  const expected = orchardAnchors(LEVELS.keep);
  assert.equal(
    orchard.reduce((n, o) => n + o.count, 0),
    7,
  );
  for (const obj of orchard) {
    const { geometry } = obj;
    const name = obj.name.slice("orchard-".length);
    assert.equal(obj.material, orchard[0].material);
    assert.ok(geometry.userData.leafCount >= 24, name + " is missing its leaf clusters");
    assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
    geometry.computeBoundingBox();
    assert.ok(near(geometry.boundingBox!.min.y, 0));
    assert.ok(geometry.boundingBox!.max.y <= (name === "Shrub" ? 0.56 : 1.86));
    for (let i = 0; i < obj.count; i++) {
      const transform = new T.Matrix4();
      obj.getMatrixAt(i, transform);
      const anchor = new T.Vector3().setFromMatrixPosition(transform);
      assert.ok(
        expected.some(
          (p) =>
            name === p.name && near(p.x, anchor.x) && near(p.y, anchor.y) && near(p.z, anchor.z),
        ),
      );
    }
  }
});

test("The playable Meadow uses one Orchard atlas with the original morph-ready Moss Critter", (t) => {
  // Exercise the real meshes and mounting path without a browser's canvas rasterizer.
  for (const role of Object.keys(paints) as (keyof typeof paints)[]) {
    t.mock.method(paints, role, () => ({ width: 512, height: 512 }));
  }
  const { sim } = courseFixture("meadow");
  const root = new T.Group(),
    ramp = new T.Texture();
  const critter = addTerrain(root, sim, ramp);
  assert.ok(critter);
  assert.equal(critter.name, "MossCritter");
  assert.equal(critter.geometry.index?.count, 864 * 3);
  assert.deepEqual(critter.morphTargetDictionary, { StepLeft: 0, StepRight: 1 });
  assert.ok(critter.material instanceof T.MeshToonMaterial);
  assert.equal(critter.material.gradientMap, ramp);
  assert.equal(critter.material.map?.flipY, false);
  const foliage = root.children.filter((o) => o instanceof T.InstancedMesh);
  assert.ok(foliage.every((o) => o.material === critter.material));
  assert.equal(
    foliage.reduce((n, o) => n + o.count, 0),
    8,
  );
});

test("in the illustrated keep only the two practice walls take the practice paint", () => {
  const { sim, input } = courseFixture("keep", undefined, buildIntegratedContext());
  input.dispose();
  const grey = new T.Color(0x9fa8ad);                                 // the practice walls' shaded side (terrain.ts:211)
  const tinted = (index: number) => {
    const { min, max } = sim.solids[index];
    for (const geo of terrainGeometry("keep", sim.solids, true).values()) {
      const pos = geo.getAttribute("position"), col = geo.getAttribute("color");
      for (let j = 0; j < pos.count; j++) {
        const inside = [pos.getX(j), pos.getY(j), pos.getZ(j)].every((v, k) => v >= min[k] - 1e-3 && v <= max[k] + 1e-3);
        if (inside && near(col.getX(j), grey.r) && near(col.getY(j), grey.g) && near(col.getZ(j), grey.b)) return true;
      }
    }
    return false;
  };
  assert.equal(tinted(13), true);
  assert.equal(tinted(15), false, "the catch block is ordinary stone");
  assert.equal(tinted(16), false, "the trellis top is an ordinary wood pad");
});
