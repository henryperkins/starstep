import assert from "node:assert/strict";
import { test } from "node:test";
import { landscape } from "@/game/art/horizon";
import { lawnGeometry } from "@/game/art/skykeep-paving";
import { addTerrain } from "@/game/art/terrain";
import { paints } from "@/game/art/terrain-paint";
import { courseFixture } from "@/game/m2-test-fixture";
import { originalScenery, sceneryDefaults } from "@/game/scenery";
import * as T from "three";

test("the active preset supplies independent session choices and leaves Start immediate", () => {
  const light = sceneryDefaults("performance");
  const regular = sceneryDefaults("balanced");
  const rich = sceneryDefaults("high");
  assert.deepEqual(light, { ...originalScenery, halos: true, spring: true, glints: true, soundscape: true });
  assert.deepEqual(regular, {
    ...light, horizon: true, haze: true, shadows: true, palette: true,
    wind: true, wildlife: true, reflections: true, terrain: true,
  });
  assert.deepEqual(rich, { ...regular, heat: true, shafts: true });
  assert.equal(rich.introductions, false);
  regular.wind = false;
  assert.ok(sceneryDefaults("balanced").wind);
  assert.ok(Object.values(originalScenery).every(value => !value));
});

test("each skyline stays beyond the level and uses one bounded draw with no texture", () => {
  for (const id of ["keep", "meadow", "clouds", "ember"] as const) {
    for (const high of [false, true]) {
      const { geometry, material } = landscape(id, high);
      const { position, color } = geometry.attributes;
      assert.ok(material.forceSinglePass && !material.depthWrite && !material.map);
      assert.equal(color.count, position.count);
      assert.ok(geometry.index && geometry.index.count / 3 < 9000);
      assert.ok(position.array.every(Number.isFinite));
      for (let i = 0; i < position.count; i++) {
        assert.ok(Math.hypot(position.getX(i), position.getZ(i)) >= 64);
      }
      geometry.dispose();
      material.dispose();
    }
  }
});

test("the cheaper lawn retains the full K00 footprint and dense spring rim", () => {
  const lawn = lawnGeometry();
  lawn.computeBoundingBox();
  assert.deepEqual(lawn.boundingBox!.min.toArray(), [-24, 0, -19]);
  assert.deepEqual(lawn.boundingBox!.max.toArray(), [24, 0, 23]);
  assert.ok(lawn.index && lawn.index.count / 3 <= 5200);
  const p = lawn.attributes.position;
  const rim = Array.from({ length: p.count }, (_, i) => i)
    .filter(i => p.getZ(i) === 10 && Math.abs(p.getX(i)) <= 3).map(i => p.getX(i));
  assert.deepEqual(rim, Array.from({ length: 13 }, (_, i) => (i - 6) / 2));
  lawn.dispose();
});

test("return visits reuse the carving without keeping a shaded mesh or an old lawn", t => {
  for (const role of Object.keys(paints) as (keyof typeof paints)[])
    t.mock.method(paints, role, () => ({ width: 512, height: 512 }));
  const { input, sim } = courseFixture("meadow");
  t.after(() => input.dispose());
  const ramp = new T.Texture();
  const visit = (grass?: T.Texture) => {
    const group = new T.Group();
    const enemy = addTerrain(group, sim, ramp, undefined, grass);
    const shrub = group.getObjectByName("orchard-Shrub") as T.InstancedMesh;
    const floor = group.getObjectByName("terrain-meadow") as T.Mesh<T.BufferGeometry, T.MeshToonMaterial>;
    assert.deepEqual(enemy?.morphTargetDictionary, { StepLeft: 0, StepRight: 1 });
    assert.ok(shrub.geometry.userData.leafCount > 0);
    assert.equal(floor.material.map === grass, !!grass);
    return shrub.geometry;
  };
  const first = visit();
  const red = first.attributes.color.getX(0);
  first.attributes.color.setX(0, -1);
  first.dispose();
  const second = visit(new T.Texture());
  assert.notEqual(first, second);
  assert.equal(second.attributes.color.getX(0), red);
  assert.equal(first.attributes.position.count, second.attributes.position.count);
});
