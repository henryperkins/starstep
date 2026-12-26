import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { m3Campaign } from "@/game/content/campaign";
import { buildIntegratedContext } from "@/game/content/integrated";
import { castleSupport } from "@/game/content/castle";
import { LEVELS, type Level } from "@/game/levels";
import { sealSurround } from "@/game/restoration";
import { sceneryDefaults } from "@/game/scenery";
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
  let high = 0;
  for (let i = pos(plain, "garden-coping").count; i < stones.count; i++) {
    const x = stones.getX(i), y = stones.getY(i), z = stones.getZ(i);
    if (y > 11 && z > -33 && z < -32.68 && Math.abs(x) < 4.5) high++;
    if (x > 7 && x < 10 && y > 8 && y < 10.4) assert(z < -20 || z > -19);
  }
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
