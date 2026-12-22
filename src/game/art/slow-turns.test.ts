import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { skyline } from "./skyline.ts";

const cases = [
  // Seven ringed globes. High paints a second ring inside each.
  { area: "clouds", rich: false, low: false, parts: 7 }, { area: "clouds", rich: true, low: false, parts: 14 },
  { area: "clouds", rich: false, low: true, parts: 7 },
  // Every flag the village is painted with. High lays the town out afresh.
  { area: "keep", rich: false, low: false, parts: 18 }, { area: "keep", rich: true, low: false, parts: 14 },
  { area: "keep", rich: false, low: true, parts: 18 },
] as const;

function open({ area, rich, low }: (typeof cases)[number]) {
  const art = skyline(area, rich, low);
  art.local(true);
  const mesh = art.group.getObjectByName(area + "-outskirts") as T.Mesh;
  return { art, mesh, p: mesh.geometry.attributes.position as T.BufferAttribute };
}

// Angle around the course and height, as the panorama is painted. Measure the
// angle from `near`, so nothing breaks across the seam behind the course.
const flat = (a: ArrayLike<number>, i: number, near = 0) => {
  const r = Math.hypot(a[i * 3], a[i * 3 + 2]), t = Math.atan2(a[i * 3], -a[i * 3 + 2]) - near;
  return [near + Math.atan2(Math.sin(t), Math.cos(t)), a[i * 3 + 1] / r];
};

test("Only the far rings and the village flags move, and today's painting comes back byte for byte", () => {
  for (const c of cases) {
    const { art, p } = open(c), rest = p.array.slice(), { version } = p;
    art.drift(9, true, true);
    assert.equal(p.version, version, "The earlier view was redrawn");
    art.drift(0, true, true, true);
    assert.deepEqual(p.array, rest, "Not at rest at zero");
    art.drift(31, true, true, true);
    const ranges = p.updateRanges.map(({ start, count }) => [start, start + count]);
    assert.equal(ranges.length, c.parts, c.area + " parts");
    let moved = 0;
    for (let i = 0; i < p.array.length; i++) {
      if (p.array[i] === rest[i]) continue;
      moved++;
      assert.ok(ranges.some(([a, b]) => i >= a && i < b), "Something else moved");
    }
    assert.ok(moved > 40, c.area + " moved " + moved);
    const held = p.version;
    art.drift(31, true, true, true);
    assert.equal(p.version, held, "Held air was uploaded again");
    art.drift(31, true, true);
    assert.deepEqual(p.array, rest, "Before kept a turned ring or a stirred flag");
  }
});

test("Each ring turns about its own long axis, so it never leaves its globe", () => {
  const { art, p } = open(cases[0]), rest = p.array.slice();
  art.drift(12, true, true, true);
  assert.equal(p.updateRanges.length, 7);
  for (const { start, count } of p.updateRanges.map(r => ({ ...r }))) {
    const [side] = flat(rest, start / 3);
    const at = (a: ArrayLike<number>) => Array.from({ length: count / 3 }, (_, i) => flat(a, start / 3 + i, side));
    const center = (points: number[][]) => [0, 1].map(k => points.reduce((sum, q) => sum + q[k], 0) / points.length);
    const reach = (points: number[][], [x, y]: number[]) => Math.max(...points.map(([a, b]) => Math.hypot(a - x, b - y)));
    // Twice the signed area of each piece of the band. Its sign is the side it shows.
    const band = (q: number[][]) => Array.from({ length: q.length / 4 }, (_, i) => {
      const [a, , c, d] = q.slice(i * 4, i * 4 + 4), b = q[i * 4 + 1];
      return (c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0]);
    });
    const before = at(rest), home = center(before), size = reach(before, home);
    const painted = band(before), facing = Math.sign(painted[0]);
    const whole = Math.abs(painted.reduce((sum, v) => sum + v, 0));
    let widest = 0;
    for (let t = 1; t < 90; t += 4) {
      art.drift(t, true, true, true);
      const now = at(p.array), here = center(now);
      assert.ok(Math.hypot(here[0] - home[0], here[1] - home[1]) < size * 0.12, "A ring wandered at " + t);
      assert.ok(Math.abs(reach(now, home) / size - 1) < 0.12, "A ring changed length at " + t);
      const pieces = band(now);
      assert.ok(pieces.every(v => v * facing > -1e-9), "A ring turned inside out at " + t);
      assert.ok(Math.abs(pieces.reduce((sum, v) => sum + v, 0)) > whole * 0.6, "A ring thinned to a hair at " + t);
      widest = Math.max(widest, ...now.map(([a, b], i) => Math.hypot(a - before[i][0], b - before[i][1])));
    }
    assert.ok(widest > size * 0.5, "A ring barely turns");
  }
});

test("Every village flag stays on its pole and flies downwind, on both sides of the valley", () => {
  const { art, p } = open(cases[3]), rest = p.array.slice();
  const sides = new Set<number>();
  for (const t of [7, 40.3, 95.1]) {
    art.drift(t, true, true, true);
    for (const { start, count } of p.updateRanges) {
      const from = start / 3, [pole] = flat(rest, from);
      let tip = 0, painted = 0;
      for (let i = from; i < from + count / 3; i++) {
        const [a] = flat(rest, i, pole), [b] = flat(p.array, i, pole);
        painted = Math.max(painted, Math.abs(a - pole));
        if (Math.abs(a - pole) < 1e-5) assert.ok(Math.abs(b - pole) < 1e-5, "A flag left its pole");
        else if (Math.abs(b - pole) > Math.abs(tip)) tip = b - pole;
      }
      // Along the panorama, the wind blows this way at the flag's own bearing.
      const lee = 0.83 * Math.cos(pole) + 0.42 * Math.sin(pole);
      assert.equal(Math.sign(tip), Math.sign(lee), "A flag flies upwind at " + pole.toFixed(2));
      assert.ok(Math.abs(tip) > painted * 0.65, "A flag shrank to a stub at " + pole.toFixed(2));
      sides.add(Math.sign(tip));
    }
  }
  assert.equal(sides.size, 2);
});

test("Every part leaves its painted place gently", () => {
  for (const c of cases) {
    const { art, p } = open(c);
    let last = p.array.slice(), most = 0;
    for (let air = 1 / 60; air < 1.5; air += 1 / 60) {
      art.drift(air, true, true, true);
      for (let i = 0; i < last.length; i += 3)
        most = Math.max(most, Math.hypot(...[0, 1, 2].map(k => p.array[i + k] - last[i + k])));
      last = p.array.slice();
    }
    // A flag is 1.9 long and swings around its pole within the first second.
    assert.ok(most > 0 && most < 0.14, c.area + " jumped " + most.toFixed(3) + " in one frame");
  }
});

test("A turning ring or a stirred flag never vanishes at the edge of the view", () => {
  const camera = new T.PerspectiveCamera(54, 0.6, 0.05, 280), view = new T.Matrix4(), v = new T.Vector4();
  for (const c of [cases[0], cases[3]]) {
    const { art, mesh, p } = open(c), live = mesh.geometry.index!, source = live.array.slice(), rest = p.array.slice();
    for (let i = 0; i < 60; i++) {
      art.drift(3 + i * 2.9, true, true, true);
      camera.position.set(1, 5, 3); camera.rotation.set(0.12, i * 0.21, 0, "YXZ");
      camera.updateMatrixWorld();
      art.group.updateMatrixWorld();
      assert.notDeepEqual(p.array, rest);
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
      Reflect.apply(mesh.onBeforeRender, mesh, [null, null, camera]);
      const drawn = Math.min(mesh.geometry.drawRange.count, source.length);
      const out = (id: number) => {
        v.set(p.getX(id), p.getY(id), p.getZ(id), 1).applyMatrix4(view);
        return [v.w + v.x, v.w - v.x, v.w + v.y, v.w - v.y, v.w + v.z, v.w - v.z].map(d => d < 0);
      };
      let at = 0;
      for (let j = 0; j < source.length; j += 3) {
        if (at < drawn && [0, 1, 2].every(k => live.array[at + k] === source[j + k])) { at += 3; continue; }
        const [a, b, d] = [0, 1, 2].map(k => out(source[j + k]));
        assert.ok(a.some((off, k) => off && b[k] && d[k]), c.area + " lost a visible piece at " + i);
      }
    }
  }
});
