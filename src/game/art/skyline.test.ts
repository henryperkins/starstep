import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { bands, courseLight } from "./course-light.ts";
import { skyline, wisps, wispTime } from "./skyline.ts";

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

test("The simple sky's clouds travel downwind, hold with the wind and keep their old path in the earlier view", () => {
  const cloud = new Function("n", "uTime", "const { sin } = Math; return " + wisps) as (n: object, uTime: number) => number;
  const here = { x: 0.3, y: 0.2, z: -0.8 };
  // Nine seconds of wind carry a cloud east and toward the courtyard.
  const there = { x: 0.3 + 0.04, y: 0.2, z: -0.8 + 9 * 0.03 / 7 };
  assert.ok(Math.abs(cloud(here, wispTime(50, 20)) - cloud(there, wispTime(80, 29))) < 1e-9);
  assert.equal(wispTime(95, 29), wispTime(80, 29));
  assert.equal(wispTime(80), 80);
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

test("The Keep's high cloud banks have feathered edges, pale undersides and closed tips", () => {
  const { group } = skyline("keep", false, false, true);
  const clouds = group.children[0] as T.Mesh;
  const { position, color } = clouds.geometry.attributes;
  let tips = 0, bellies = 0;
  // The main banks are painted in five rows on the outermost cylinder.
  for (let i = 0; i < position.count; i++) {
    if (Math.hypot(position.getX(i), position.getZ(i)) < 145.5) continue;
    assert.equal(color.getW(i), 0, "the sunlit edge should soften into the sky");
    assert.equal(color.getW(i + 4), 0);
    for (let j = i; j < i + 4; j++) {
      assert.ok(position.getY(j) >= position.getY(j + 1), "crossed paint layers at a cloud tip");
    }
    if (color.getW(i + 1) === 0) {
      assert.equal(position.getY(i), position.getY(i + 4));
      tips++;
    } else if (color.getW(i + 3) > 0.8) {
      assert.ok(color.getX(i + 3) > 0.44 && color.getZ(i + 3) > color.getX(i + 3));
      bellies++;
    }
    i += 4;
  }
  assert.equal(tips, 2 * 14);
  assert.ok(bellies > 100);
  assert.ok(clouds.geometry.index!.count / 3 <= 5104 + 250);
  for (const mesh of group.children as T.Mesh<T.BufferGeometry, T.Material>[]) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test("The Keep's existing cloud batch frames both sides of the spire in clear blue on arrival", () => {
  for (const rich of [false, true]) {
    const { group } = skyline("keep", rich, false, true);
    assert.equal(group.children.length, 2);
    const clouds = group.children[0] as T.Mesh;
    const { position, color } = clouds.geometry.attributes;
    const banks = [0, 0];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i);
      if (z > -100 || color.getW(i) < 0.8) continue;
      const bearing = Math.atan2(x, -z);
      const rise = (position.getY(i) - 4.6) / (26.2 - z);
      if (Math.abs(bearing) < 0.16) assert.ok(rise < 0.17, "clear sky around the central flag");
      if (Math.abs(bearing) < 0.6 && rise > 0.27) banks[Number(x > 0)]++;
    }
    assert.ok(banks.every(n => n >= 5), "sunlit edges on each side " + banks.join("/"));
    for (const mesh of group.children as T.Mesh<T.BufferGeometry, T.Material>[]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});
