import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { bands, courseLight } from "./course-light.ts";
import { skyline } from "./skyline.ts";

const areas = ["keep", "meadow", "clouds", "ember", "crown"] as const;

test("Toon A is sampled identically at all qualities and Before restores its own material and lights", () => {
  const expected = [62, 62, 108, 148, 196, 228, 255, 255];
  for (const high of [false, true]) {
    const map = bands(high, true);
    for (let i = 0; i < 512; i++) {
      assert.equal(map[Math.floor(i * map.length / 512)], expected[i >> 6]);
    }
    const fill = new T.HemisphereLight(0xcceeff, 0xcb8066, 0.7);
    const key = new T.DirectionalLight(0xffebcc, 3.1);
    key.shadow.normalBias = 0.04;
    const original = bands(high, false);
    const ramp = new T.DataTexture(new Uint8Array(original), original.length, 1, T.RedFormat);
    const grade = courseLight(fill, key, ramp, high);
    for (const area of areas) {
      grade(area, true);
      assert.deepEqual(Array.from(ramp.image.data as Uint8Array), map);
      if (area === "meadow") {
        assert.equal(key.intensity, 2.35);
        assert.equal(fill.intensity, 1.15);
      }
      const version = ramp.version;
      grade(area, true);
      assert.equal(ramp.version, version);
      grade(area, false);
      assert.deepEqual(Array.from(ramp.image.data as Uint8Array), original);
      assert.deepEqual([fill.color.getHex(), fill.groundColor.getHex(), key.color.getHex()], [0xcceeff, 0xcb8066, 0xffebcc]);
      assert.deepEqual([fill.intensity, key.intensity, key.shadow.normalBias, key.shadow.radius], [0.7, 3.1, 0.04, 1]);
    }
    ramp.dispose();
    key.shadow.dispose();
  }
});

test("Clouds ahead of Pip travel downwind, as slowly as before, and hold where they are", () => {
  for (const area of areas) {
    const { group, drift } = skyline(area, false);
    const [clouds, land] = group.children;
    drift(19);
    const earlier = clouds.rotation.y;
    drift(19, false, true);
    assert.equal(clouds.rotation.y, -earlier);
    // Plants lean toward +x. A cloud straight ahead at -z goes the same way.
    const ahead = new T.Vector3(0, 0, -100).applyEuler(clouds.rotation);
    assert.ok(ahead.x > 7 && ahead.x < 8, area + " " + ahead.x);
    assert.equal(land.rotation.y, 0);
    drift(19, true, true);
    assert.equal(clouds.rotation.y, -earlier);
    group.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
});

test("The two painted skyline batches remain beyond the route, with only cloud ink drifting", () => {
  for (const area of areas) for (const rich of [true, false]) {
    const { group, drift } = skyline(area, rich);
    assert.equal(group.children.length, 2);
    let faces = 0;
    for (const obj of group.children) {
      assert.ok(obj instanceof T.Mesh);
      const { geometry, material } = obj;
      assert.equal(material.depthWrite, false);
      assert.equal(material.forceSinglePass, true);
      assert.equal(obj.castShadow, false);
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        assert.ok(Math.hypot(p.getX(i), p.getZ(i)) >= 78.9);
        assert.ok(Number.isFinite(p.getY(i)));
      }
      assert.equal(p.count, geometry.attributes.color.count);
      for (const index of geometry.index!.array) assert.ok(index < p.count);
      faces += geometry.index!.count / 3;
      geometry.dispose();
      material.dispose();
    }
    assert.ok(faces < 27000, area + " triangles " + faces);
    drift(19);
    assert.notEqual(group.children[0].rotation.y, 0);
    assert.equal(group.children[1].rotation.y, 0);
    drift(0);
    assert.equal(group.children[0].rotation.y, 0);
  }
});
