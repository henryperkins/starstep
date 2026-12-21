import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { crownBanks, cloudProfile, dawnSea } from "./crown-mist.ts";

const level = buildIntegratedContext().levels.crown!;

test("Dawn banks are closed, outward facing and cheaper than six separate puffs per row", () => {
  for (const low of [false, true]) {
    const geo = cloudProfile(low);
    const p = geo.attributes.position;
    const indices = geo.index!.array;
    assert(indices.length / 3 < (low ? 500 : 6 * 12 * 14));
    const edges = new Map<string, number>();
    const volume = new T.Vector3();
    let measure = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, indices[i + k]));
      measure += a.dot(volume.crossVectors(b, c)) / 6;
      assert(volume.crossVectors(b.sub(a), c.sub(a)).lengthSq() > 1e-14);
      for (let j = 0; j < 3; ++j) {
        const key = indices[i + j] + "/" + indices[i + (j + 1) % 3];
        assert(!edges.has(key));
        edges.set(key, 1);
      }
    }
    assert(measure > .35 && measure < 1.2);
    for (const k of edges.keys()) assert(edges.has(k.split("/").reverse().join("/")));
    geo.dispose();
  }
});

test("The moving sky clears both carriage sweeps and every fixed floor, including on reduced motion", () => {
  const rows = crownBanks(level.killY);
  for (const low of [false, true]) {
    const group = new T.Group(), old = new T.InstancedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial(), 84);
    const show = dawnSea(group, old, level, low);
    show(false, null);
    assert.equal(group.children.length, 0);
    assert(old.visible);
    show(true, 4);
    const bank = group.children[0] as T.InstancedMesh;
    assert.equal(bank.name, "crown-dawn");
    assert.equal(group.children.length, 1);
    assert.equal(bank.count, 14);
    assert.equal(old.visible, false);
    assert.equal(bank.position.length() === 0, low);
    assert.equal(bank.castShadow, false);
    const matrix = new T.Matrix4();
    bank.geometry.computeBoundingBox();
    for (let i = 0; i < bank.count; ++i) {
      bank.getMatrixAt(i, matrix);
      const [x, y, z] = rows[i];
      assert.deepEqual(new T.Vector3().setFromMatrixPosition(matrix).toArray(), [x, y, z]);
      const hull = bank.geometry.boundingBox!.clone().applyMatrix4(matrix).expandByVector(new T.Vector3(.41, .066, .112));
      if (y < level.killY - 5) assert(hull.max.y < level.killY - .88);
      for (const s of level.solids) {
        const travel = s.move?.amp ?? 0;
        assert(hull.max.y < level.killY || hull.max.z < s.min[2] - 1.44 || hull.min.z > s.max[2] + 1.44 ||
          hull.max.x < s.min[0] - travel - 1.44 || hull.min.x > s.max[0] + travel + 1.44);
      }
    }
    show(true, null);
    assert.equal(bank.position.length(), 0);
    show(false, 9);
    assert(old.visible && !bank.visible);
    show(true, 9);
    assert.equal(group.children.length, 1);
    assert.equal(group.children[0], bank);
  }
});
