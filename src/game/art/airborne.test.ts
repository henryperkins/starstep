import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import type { Level } from "@/game/levels";
import { density } from "@/game/presentation";
import { airborne } from "@/game/art/airborne";

const { levels } = buildIntegratedContext();
const courses = ["ember", "clouds", "crown"] as const;
const up = new T.Vector3();

function fly(level: Level, preset: "performance" | "balanced" | "high" = "balanced") {
  const root = new T.Group(), show = airborne(root, level, preset)!;
  const eye = new T.Vector3();
  const at = (air: number, pip: T.Vector3) => {
    eye.copy(pip).add(up.set(0, 3.4, 7.2));
    show(air, true, pip, eye);
    const mesh = root.children[0] as T.InstancedMesh, m = new T.Matrix4();
    return Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, m);
      return { p: new T.Vector3().setFromMatrixPosition(m), size: new T.Vector3().setFromMatrixColumn(m, 0).length() };
    });
  };
  return { root, show, at, eye };
}

// Pip walks the whole course, a coin at a time.
function* walk(level: Level, seconds: number, step: number) {
  const stops = level.coins.map(c => new T.Vector3(c.x, c.y - 0.42, c.z)), pip = new T.Vector3();
  for (let t = 1; t < seconds; t += step) {
    const f = t / seconds * (stops.length - 1), i = Math.floor(f);
    yield [t, pip.lerpVectors(stops[i], stops[i + 1], f - i)] as const;
  }
}

test("Embers belong to Ember, ice to the isles and petals to the Crown, in one small draw", () => {
  for (const id of ["keep", "meadow"] as const) assert.equal(airborne(new T.Group(), levels[id]!, "high"), undefined);
  for (const id of courses) {
    const sizes = (["performance", "balanced", "high"] as const).map(preset => {
      const { root, show, at, eye } = fly(levels[id]!, preset), pip = new T.Vector3(0, 6, -20);
      assert.equal(root.children.length, 0, "Nothing is built before the wind first blows");
      show(0, false, pip, eye);
      assert.equal(root.children.length, 0);
      at(3, pip);
      show(4, false, pip, eye);
      assert.equal(root.children.length, 1);
      const mesh = root.children[0] as T.InstancedMesh;
      assert.equal(mesh.visible, false);
      assert.ok(!mesh.castShadow && !mesh.receiveShadow);
      assert.ok(mesh.geometry.attributes.position.count <= 12);
      assert.ok(mesh.count >= density[preset].motes && mesh.count <= 216);
      return mesh.count;
    });
    assert.ok(sizes[0] < sizes[1] && sizes[1] < sizes[2], sizes.join());
  }
});

test("No fleck crosses Pip, the lens or a landing, and an ember only ever rises from open lava", () => {
  for (const id of courses) {
    const level = levels[id]!, { at, eye } = fly(level, "high");
    const chest = new T.Vector3(), near = new T.Vector3(), line = new T.Line3();
    let drawn = 0;
    for (const [t, pip] of walk(level, 600, 0.9)) {
      for (const { p, size } of at(t, pip)) {
        if (size < 1e-4) continue;
        drawn++;
        line.set(eye, chest.copy(pip).setY(pip.y + 0.7));
        const gap = line.closestPointToPoint(p, true, near).distanceTo(p);
        assert.ok(gap > 1.1, `${id} fleck ${gap.toFixed(2)} from Pip or the view of Pip`);
        for (const s of level.solids) {
          const sweep = (k: 0 | 2) => s.move && s.move.axis === (k ? "z" : "x") ? s.move.amp : 0;
          const over = p.x > s.min[0] - sweep(0) && p.x < s.max[0] + sweep(0) && p.z > s.min[2] - sweep(2) && p.z < s.max[2] + sweep(2);
          if (!over || p.y < s.min[1]) continue;
          assert.notEqual(id, "ember", "An ember drifted over a floor");
          assert.ok(p.y - s.max[1] > 2.2, `${id} fleck ${(p.y - s.max[1]).toFixed(2)} above a floor`);
        }
        if (id === "ember") assert.ok(p.y > 0.08);
      }
    }
    assert.ok(drawn > 1500, id + " looks empty: " + drawn);
  }
});

test("Flecks ride the wind, never blink, and stay far smaller than a coin or a gem", () => {
  for (const id of courses) {
    const { at, root } = fly(levels[id]!, "high"), pip = new T.Vector3(0, 6.2, -22);
    let last = at(40, pip), most = 0, jump = 0;
    const mean = new T.Vector3();
    let moves = 0;
    for (let i = 1; i < 2400; i++) {
      const next = at(40 + i / 60, pip);
      next.forEach(({ p, size }, k) => {
        most = Math.max(most, size);
        jump = Math.max(jump, Math.abs(size - last[k].size));
        if (size > 0.01 && last[k].size > 0.01) { mean.add(p.clone().sub(last[k].p)); moves++; }
      });
      last = next;
    }
    assert.ok(jump < most / 10, `${id} blinks by ${(jump / most).toFixed(3)} in one frame`);
    mean.multiplyScalar(60 / moves);
    assert.ok(mean.x > 0.1 && mean.z > 0.05 && mean.x > mean.z, "Upwind: " + mean.toArray());
    assert.ok(id === "ember" ? mean.y > 0.3 : mean.y < -0.05, "Rise " + mean.y);
    const { geometry } = root.children[0] as T.InstancedMesh, p = geometry.attributes.position;
    let area = 0;
    const face = new T.Triangle();
    for (let i = 0; i < p.count; i += 3) {
      face.setFromAttributeAndIndices(p, i, i + 1, i + 2);
      area += face.getArea() * most * most;
    }
    // A coin or a gem is about 0.21 square units from the front.
    assert.ok(area > 0.0005 && area < 0.21 / 6, "Largest fleck " + area);
  }
});

test("Held air draws the same flecks again, and they grow in from nothing", () => {
  const { at } = fly(levels.clouds!), pip = new T.Vector3(0, 1, -12);
  assert.ok(at(0, pip).every(f => f.size === 0));
  const one = JSON.stringify(at(33.3, pip));
  at(35, pip);
  assert.equal(JSON.stringify(at(33.3, pip)), one);
});
