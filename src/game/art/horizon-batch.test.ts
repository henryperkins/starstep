import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { skyline } from "./skyline.ts";

// Independent clip-plane rejection per triangle. A triangle omitted by
// the batch must be wholly beyond one plane, even if it spans the eye.
function outside(p: Float32Array, a: number, b: number, c: number) {
  for (let i = 0; i < 6; ++i)
    if (p[6 * a + i] < 0 && p[6 * b + i] < 0 && p[6 * c + i] < 0) return true;
  return false;
}

test("Horizon clipping respects the lens, phone rotation, moving clouds and original brush order", () => {
  const camera = new T.PerspectiveCamera(54, 1.6, .05, 280);
  const point = new T.Vector4();
  const view = new T.Matrix4();
  const rotate = new T.Matrix4().makeRotationZ(Math.PI / 2);
  let submitted = 0, base = 0;
  for (const area of ["keep", "meadow", "clouds", "ember", "crown"] as const) {
    for (const rich of [false, true]) {
      const art = skyline(area, rich);
      art.local(true);
      for (const mesh of art.group.children as T.Mesh[]) {
        const prepare = (lens: T.Camera) => Reflect.apply(mesh.onBeforeRender, mesh, [null, null, lens]);
        const g = mesh.geometry, live = g.index!, source = live.array.slice();
        const prior = g.drawRange.count;
        const vertices = g.attributes.position;
        const distances = new Float32Array(vertices.count * 6);
        for (let i = 0; i < 13; i++) {
          camera.aspect = [390 / 844, 1.6, 844 / 390][i % 3];
          camera.position.set(Math.cos(i) * 17, 5 + 1.45 * i, 23 - i * 6);
          camera.rotation.set(i % 2 ? -.51 : .17, i * .54, 0, "YXZ");
          camera.updateProjectionMatrix();
          if (i % 4 === 0) camera.projectionMatrix.premultiply(rotate);
          camera.updateMatrixWorld();
          art.drift(i * 13, true);
          art.group.updateMatrixWorld();
          view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
          for (let j = 0; j < vertices.count; j++) {
            point.set(vertices.getX(j), vertices.getY(j), vertices.getZ(j), 1).applyMatrix4(view);
            const { x, y, z, w } = point;
            const k = 6 * j;
            distances[k] = w + x; distances[k + 1] = w - x;
            distances[k + 2] = w + y; distances[k + 3] = w - y;
            distances[k + 4] = w + z; distances[k + 5] = w - z;
          }
          prepare(camera);
          const version = live.version;
          prepare(camera);
          assert.equal(live.version, version);
          const drawn = Math.min(g.drawRange.count, source.length);
          submitted += drawn;
          base += source.length;
          let at = 0;
          for (let j = 0; j < source.length; j += 3) {
            const a = source[j], b = source[j + 1], c = source[j + 2];
            if (at < drawn && live.array[at] === a && live.array[at + 1] === b && live.array[at + 2] === c) at += 3;
            else assert(outside(distances, a, b, c), mesh.name + " visible triangle " + j / 3);
          }
          assert.equal(at, drawn);
        }
        art.drift(0, false);
        prepare(camera);
        assert.deepEqual(live.array, source);
        assert.equal(g.drawRange.count, prior);
        g.dispose();
        (mesh.material as T.Material).dispose();
      }
    }
  }
  assert(submitted < base * .64);
});

test("Only the three sail clusters move in the orchard batch. Rest and Performance stay exact", () => {
  for (const [high, low] of [[true, false], [false, false], [false, true]]) {
    const art = skyline("meadow", high, low);
    art.local(true);
    const mesh = art.group.getObjectByName("meadow-outskirts") as T.Mesh;
    assert(mesh);
    const pos = mesh.geometry.attributes.position as T.BufferAttribute;
    const rest = pos.array.slice(), k = pos.version;
    art.drift(6, true);
    if (low) {
      assert.equal(pos.version, k);
      assert.deepEqual(pos.array, rest);
    } else {
      assert.equal(pos.updateRanges.length, 3);
      const count = pos.updateRanges.reduce((n, range) => n + range.count, 0);
      assert.equal(count, 3 * 3 * 4 * 4 * (high ? 6 : 3));
      for (let i = 0; i < pos.array.length; ++i) {
        if (!pos.updateRanges.some(({ start, count }) => start <= i && i < start + count))
          assert.equal(pos.array[i], rest[i]);
      }
      const turn = pos.array.slice();
      assert.notDeepEqual(turn, rest);
      art.drift(6);
      assert.equal(pos.version, k + 1);
      art.local(false);
      art.drift(9);
      assert.deepEqual(pos.array, turn);
      art.local(true);
      art.drift(0);
      assert.deepEqual(pos.array, rest);
      art.drift(6);
      assert.deepEqual(pos.array, turn);
    }
    assert.equal(art.group.children.length, 3);
  }
});
