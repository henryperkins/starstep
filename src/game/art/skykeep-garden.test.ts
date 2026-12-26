import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { m3Campaign } from "@/game/content/campaign";
import { buildIntegratedContext } from "@/game/content/integrated";
import { castleSupport } from "@/game/content/castle";
import { LEVELS, type Level } from "@/game/levels";
import { sealSurround } from "@/game/restoration";
import { sceneryDefaults } from "@/game/scenery";
import { townWorks } from "./gatehouse.ts";
import { addGateGarden } from "./skykeep-garden.ts";
import { forgetPaintings } from "./skykeep-paint.ts";
import { windField } from "./wind.ts";

const frame = sealSurround(m3Campaign.objectives.length, m3Campaign.facade);

function canvas(t: TestContext) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  const brush = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} };
  const createElement = () => ({ getContext: () => brush });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { createElement } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "document", original);
    else Reflect.deleteProperty(globalThis, "document");
  });
}

function visit(ramp: T.Texture, layout = frame, level?: Level) {
  const root = new T.Group(), arches = new T.Mesh(new T.BufferGeometry(), new T.MeshToonMaterial());
  arches.name = "skykeep-arches";
  root.add(arches);
  const curtain = addGateGarden(root, ramp, layout, level);
  return { root, curtain };
}

test("the gate garden keeps its full lit relief and casts only the raised foliage", t => {
  canvas(t);
  const { root, curtain } = visit(new T.Texture());
  assert.equal(root.children.length, 6);
  assert.equal(root.getObjectByName("garden-ivy-wall"), curtain);
  const patina = root.getObjectByName("garden-patina");
  assert(patina instanceof T.Mesh && patina.material instanceof T.MeshBasicMaterial);
  assert(patina.material.transparent && !patina.material.depthWrite);
  assert(!patina.castShadow && patina.geometry.attributes.position.count > 0);

  let shadowTriangles = 0;
  for (const [name, triangles] of [
    ["garden-coping", 8754], ["garden-inlay", 4122], ["garden-ivy", 4280], ["garden-ivy-wall", 3280],
  ] as const) {
    const mesh = root.getObjectByName(name);
    assert(mesh instanceof T.Mesh && mesh.receiveShadow, name);
    const geo = mesh.geometry, vertices = geo.attributes.position.count;
    assert.equal(vertices / 3, triangles, name);
    assert.deepEqual(geo.drawRange, { start: 0, count: Infinity }, name);
    const foliage = name.startsWith("garden-ivy");
    assert.equal(geo.hasAttribute("ivyFlex"), foliage);
    assert.equal(mesh.castShadow, foliage, name);
    if (!mesh.castShadow) continue;
    (mesh.onBeforeShadow as () => void)();
    const { start, count } = geo.drawRange;
    const cast = Math.min(count, vertices - start);
    shadowTriangles += cast / 3;
    (mesh.onAfterShadow as () => void)();
    assert.deepEqual(geo.drawRange, { start: 0, count: Infinity }, name);
    if (mesh === curtain) assert.equal(cast, vertices);
    if (name === "garden-ivy") {
      const p = geo.attributes.position;
      const heights = Array.from({ length: cast }, (_, i) => p.getY(start + i));
      assert(Math.min(...heights) < 0.01 && Math.max(...heights) > 10, "from Meadow palms to tower ivy");
    }
  }
  assert(shadowTriangles <= 6000, `${shadowTriangles} garden shadow triangles`);
});

test("garden returns reuse the current world's carving and plant buffers, with fresh paint and wind bindings", t => {
  canvas(t);
  const ramp = new T.Texture();
  function arrive(layout = frame) {
    const { root, curtain } = visit(ramp, layout);
    const mesh = (name: string) => root.getObjectByName(name) as T.Mesh;
    const patina = mesh("garden-patina").material as T.MeshBasicMaterial;
    const ivy = mesh("garden-ivy");
    assert.deepEqual(ivy.geometry.drawRange, { start: 0, count: Infinity });
    (ivy.onBeforeShadow as () => void)();
    assert(ivy.geometry.drawRange.start > 0);
    (ivy.onAfterShadow as () => void)();
    assert.equal(ivy.geometry.drawRange.start, 0);
    windField(root, LEVELS.keep, "balanced").show(sceneryDefaults("balanced"), 4, false, 4);
    assert.match(curtain.material.customProgramCacheKey(), /breeze\/ivyFlex/);
    return { mesh, curtain, map: patina.map! };
  }
  const first = arrive();
  first.curtain.visible = false;
  // Even an interrupted shadow pass must leave the next visit fully drawn.
  (first.mesh("garden-ivy").onBeforeShadow as () => void)();
  const names = ["garden-patina", "garden-coping", "garden-inlay", "garden-ivy", "garden-ivy-wall"];
  for (const name of names) first.mesh(name).geometry.dispose();
  first.map.dispose();
  const again = arrive({ ...frame });
  for (const name of names) {
    const a = first.mesh(name), b = again.mesh(name);
    assert.ok(a.geometry === b.geometry, name);
    assert.notEqual(a, b);
    assert.notEqual(a.material, b.material);
    assert(b.visible);
  }
  assert.notEqual(first.map, again.map);
  assert.equal(first.map.image, again.map.image);
  forgetPaintings(ramp);
  const restored = arrive();
  assert.notEqual(restored.map.image, again.map.image);
  assert.equal(restored.curtain.geometry, again.curtain.geometry);
  assert.notEqual(visit(new T.Texture()).curtain.geometry, again.curtain.geometry);
  const narrower = arrive(sealSurround(12, m3Campaign.facade));
  assert.notDeepEqual(narrower.curtain.geometry.attributes.position.array, again.curtain.geometry.attributes.position.array);
  assert.notEqual(arrive().curtain.geometry, again.curtain.geometry, "only one layout stays cached");
});

test("Roof and wall inlays sit flush on supported tops in the existing garden draw", t => {
  canvas(t);
  const level = buildIntegratedContext().levels.keep!, ramp = new T.Texture();
  const get = (root: T.Group) => (root.getObjectByName("garden-inlay") as T.Mesh).geometry.attributes.position;
  const plain = visit(ramp).root;
  const dressed = visit(ramp, frame, level).root;
  assert.deepEqual(dressed.children.map(m => m.name), plain.children.map(m => m.name));
  const start = get(plain).count, p = get(dressed);
  assert(p.count > start && (p.count - start) / 3 < 3000, "terrace inlay must fit its triangle budget");
  const touched = new Set<number>();
  for (let i = start; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const support = level.solids.findIndex(({ min, max }) =>
      x >= min[0] - 1e-5 && x <= max[0] + 1e-5 && z >= min[2] - 1e-5 && z <= max[2] + 1e-5 &&
      y > max[1] && y < max[1] + 0.04);
    assert(support >= 0, `unsupported decoration at ${x}, ${y}, ${z}`);
    touched.add(support);
  }
  for (const piece of [29, 30, 31, 33, 34, 39, 40, 46, 55, 56, 79, 82, 87, 88, 89]) {
    assert(touched.has(castleSupport(piece)), "unfaced walk " + piece);
  }
  assert(!touched.has(castleSupport(21)), "the sand yard stays plain");
});

test("Sunlit ashlar and wall ivy follow the tower and leave the high door and arch clear", t => {
  canvas(t);
  const level = buildIntegratedContext().levels.keep!, ramp = new T.Texture();
  const plain = visit(ramp).root, rich = visit(ramp, frame, level).root;
  const pos = (root: T.Group, name: string) => (root.getObjectByName(name) as T.Mesh).geometry.attributes.position;
  const stones = pos(rich, "garden-coping");
  const wall = level.solids[1];
  let high = 0, carving = 0;
  for (let i = pos(plain, "garden-coping").count; i < stones.count; i++) {
    const x = stones.getX(i), y = stones.getY(i), z = stones.getZ(i);
    if (z > wall.min[2] && z < wall.max[2] && y > 0 && y < wall.max[1] && x > wall.max[0] && x < wall.max[0] + 1) {
      assert(x - wall.max[0] <= 0.021 && y > 1.4 && y < 6, "keep the swifts flush with the east face");
      carving++;
    }
    if (y > 11 && z > -33 && z < -32.68 && Math.abs(x) < 4.5) high++;
    if (x > 7 && x < 10 && y > 8 && y < 10.4) assert(z < -20 || z > -19);
  }
  assert(carving > 0, "missing swift carving");
  assert(high > 100, "the main tower still has a flat, unjointed face");
  const mesh = rich.getObjectByName("garden-ivy") as T.Mesh;
  const surface = pos(rich, "garden-ivy");
  let left = 0, right = 0, north = 0;
  for (let i = 0; i < surface.count; i++) {
    const x = surface.getX(i), y = surface.getY(i), z = surface.getZ(i);
    if (z > -20 && z < -19.35 && y > 8) {
      assert(x <= 7 || x >= 10);
      if (x < 0) left++; else right++;
    }
    if (x > 22.6 && z > -8.4 && z < -7.8) north++;
  }
  assert(left && right && north, "the gallery and north wall need rooted runners");
  (mesh.onBeforeShadow as () => void)();
  assert.equal((surface.count - mesh.geometry.drawRange.start) / 3, 1916, "flat ivy has baked contact shading");
  (mesh.onAfterShadow as () => void)();
});

test("The Ring Isles orbit sits below the crest tiles on arrival and clears their centres on approach", t => {
  canvas(t);
  const level = buildIntegratedContext().levels.keep!;
  const { root } = visit(new T.Texture(), frame, level);
  townWorks(root, level, () => {});
  const { rowY, tileSize, facadeZ } = m3Campaign.facade;
  const ring = level.doors.find(d => d.course === "clouds")!;
  for (const name of ["carved-pediments", "garden-inlay", "garden-coping"]) {
    const mesh = root.getObjectByName(name);
    assert(mesh instanceof T.Mesh);
    const p = mesh.geometry.attributes.position;
    let count = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (Math.abs(x - ring.x) > 1.2 || Math.abs(z - ring.z) > 0.5 || y < 2.96) continue;
      const onWall = (eyeY: number, eyeZ: number) => y + (y - eyeY) * (z - facadeZ) / (eyeZ - z);
      assert(onWall(4.525, 26.38) < rowY[1] - tileSize[1] / 2 - 0.1, name + " competes with a lower seal");
      assert(onWall(2.02, 2.608) < rowY[1] - 0.1, name + " crosses the centre of a lower seal");
      count++;
    }
    assert(count, name + " has no relief above the arch");
  }
});

test("Carved paving only dresses supported roofs and walks, including the whole return route", t => {
  canvas(t);
  const ramp = new T.Texture(), level = buildIntegratedContext().levels.keep!;
  const coping = (root: T.Group) => (root.getObjectByName("garden-coping") as T.Mesh).geometry.attributes;
  const start = coping(visit(ramp).root).position.count;
  const { position: p, color, normal, uv } = coping(visit(ramp, frame, level).root);
  const tints = new Map<number, Set<number>>(), medallions = new Set<number>();
  for (let i = start; i < p.count; i += 3) {
    if (Math.abs(normal.getY(i)) < 0.999) continue;
    const support = level.solids.findIndex(({ min, max }) => [i, i + 1, i + 2].every(j =>
      p.getX(j) >= min[0] && p.getX(j) <= max[0] && p.getZ(j) >= min[2] && p.getZ(j) <= max[2] &&
      p.getY(j) > max[1] && p.getY(j) < max[1] + 0.04));
    assert.ok(support >= 0, "unsupported paver at " + [p.getX(i), p.getY(i), p.getZ(i)]);
    assert(normal.getY(i) > 0, "lit from above");
    if (p.getY(i) - level.solids[support].max[1] > 0.012) medallions.add(support);
    const a = new T.Vector3().fromBufferAttribute(p, i);
    for (const j of [i + 1, i + 2]) {
      const repeats = Math.hypot(uv.getX(j) - uv.getX(i), uv.getY(j) - uv.getY(i));
      const metres = a.distanceTo(new T.Vector3().fromBufferAttribute(p, j));
      assert(Math.abs(repeats * 2.3 - metres) < 0.0001, "directional stretch on " + support);
    }
    if (!tints.has(support)) tints.set(support, new Set());
    tints.get(support)!.add(Math.round(color.getY(i) * 255));
  }
  for (const id of [30, 31, 34, 39, 40, 55, 56, 57, 58, 82, 87, 88, 89]) {
    assert((tints.get(castleSupport(id))?.size ?? 0) >= 3, "stone tones on " + id);
  }
  assert(!tints.has(castleSupport(21)));
  assert.deepEqual(medallions, new Set(([40, 55, 56] as const).map(castleSupport)), "both compasses and the letter use cut limestone");
});

test("The outer wall, rear gallery and belfry have sloping foundations clear of the arch and the recovery walk", t => {
  canvas(t);
  const ramp = new T.Texture(), level = buildIntegratedContext().levels.keep!;
  const wall = (root: T.Group) => (root.getObjectByName("garden-coping") as T.Mesh).geometry.attributes.position;
  const from = wall(visit(ramp).root).count;
  const p = wall(visit(ramp, frame, level).root);
  for (const id of [31, 34, 52, 79]) {
    const { min, max } = level.solids[castleSupport(id)], east = id === 31 || id === 52;
    const depths: number[] = [];
    for (let i = from; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < 0.04 || y >= 0.7) continue;
      if (east ? z <= min[2] || z >= max[2] : x <= min[0] || x >= max[0]) continue;
      const depth = east ? x - max[0] : min[2] - z;
      if (depth <= 0 || depth > 1) continue;
      depths.push(depth);
    }
    assert(depths.length > 12, "missing plinth on " + id);
    assert(Math.max(...depths) <= 0.19 && Math.min(...depths) < 0.06, "a projecting step on " + id);
  }
});
