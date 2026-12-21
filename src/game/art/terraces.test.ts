import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { addTerrain, terrainGeometry } from "@/game/art/terrain";
import { paints } from "@/game/art/terrain-paint";
import { meadowContactLayout } from "@/game/art/surface-shading";
import { terraces, grassTops } from "@/game/art/terraces";
import type { Sim } from "../sim";

const near = (a: number, b: number) => Math.abs(a - b) < 0.00001;

test("The M3 fitted artwork reaches each exact corner without growing the supporting box", () => {
  const level = buildIntegratedContext().levels.meadow!;
  const solids = level.solids;
  const before = JSON.stringify(solids);
  const batches = terrainGeometry(level.id, solids, false, true);
  const corners: T.Vector3[] = [];
  for (const geo of batches.values()) {
    const { normal, position } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
      if (normal.getY(i) === 1) corners.push(new T.Vector3().fromBufferAttribute(position, i));
    }
    geo.dispose();
  }
  for (const [i, { min, max }] of solids.entries()) {
    for (const x of [min[0], max[0]]) for (const z of [min[2], max[2]]) {
      assert.ok(corners.some(p => near(p.x, x) && near(p.y, max[1]) && near(p.z, z)), "support " + i);
    }
  }
  assert.equal(JSON.stringify(solids), before);
});

test("The turf stays on the correct folded map and uses only real grass at both densities", () => {
  const level = buildIntegratedContext().levels.meadow!;
  const fitted = terrainGeometry(level.id, level.solids, false, true);
  const chart = fitted.get("meadow")!;
  for (const pitch of [0.52, 0.78]) {
    if (pitch === 0.52) chart.setAttribute("uv1", new T.Float32BufferAttribute(meadowContactLayout(chart).uv, 2));
    else chart.deleteAttribute("uv1");
    const turf = grassTops(chart, level, pitch);
    const { position: p, uv, uv1, color } = turf.attributes;
    assert.equal(p.count, uv.count);
    assert.equal(color.count, p.count);
    if (pitch === 0.52) {
      assert.equal(p.count, uv1.count);
      assert.ok(uv1.array.every(x => x >= 0 && x <= 1));
    } else assert.equal(uv1, undefined);
    assert.ok(turf.index!.array.every(i => i < p.count));
    const pts = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
    for (let i = 0; i < turf.index!.count; i += 3) {
      pts.forEach((v, j) => v.fromBufferAttribute(p, turf.index!.getX(i + j)));
      assert.ok(level.solids.some(({ min, max, mat }) => mat === "grass" &&
        pts.every(v => near(v.y, max[1]) && v.x >= min[0] - 1e-5 && v.z >= min[2] - 1e-5 &&
          v.x <= max[0] + 1e-5 && v.z <= max[2] + 1e-5)));
      assert.ok(T.Triangle.getNormal(pts[0], pts[1], pts[2], new T.Vector3()).y > 0.99);
    }
    turf.dispose();
  }
  for (const g of fitted.values()) g.dispose();
});

test("The M03 pivot is fixed while the new trunk contacts grass, and Before returns its exact mesh", t => {
  const level = buildIntegratedContext().levels.meadow!;
  for (const role of Object.keys(paints) as (keyof typeof paints)[])
    t.mock.method(paints, role, () => ({ width: 512, height: 512 }));
  const root = new T.Group(), ramp = new T.Texture();
  addTerrain(root, { level, solids: level.solids, enemies: [] } as unknown as Sim, ramp);
  const tree = root.getObjectByName("orchard-Tiered") as T.InstancedMesh;
  const old = tree.geometry;
  const matrices = Array.from(tree.instanceMatrix.array);
  const objects: T.Mesh[] = [];
  const studio = terraces(root, level, ramp, false, m => objects.push(m));
  const m = new T.Matrix4(), anchor = new T.Vector3();
  let contacts = 0;
  for (const after of [false, true, false, true]) {
    studio.show(after, after, after);
    assert.equal(objects.length, 2);
    assert.ok(objects.every(o => o.visible === after));
    assert.deepEqual(Array.from(tree.instanceMatrix.array), matrices);
    if (!after) { assert.equal(tree.geometry, old); continue; }
    const p = tree.geometry.attributes.position;
    for (let i = 0; i < tree.count; i++) {
      tree.getMatrixAt(i, m);
      anchor.setFromMatrixPosition(m);
      if (!near(anchor.y, 3.4)) continue;
      assert.ok(near(anchor.x, -6) && near(anchor.z, -19));
      for (let j = 0; j < p.count; j++) {
        if (p.getY(j) > 0) continue;
        const v = new T.Vector3().fromBufferAttribute(p, j).applyMatrix4(m);
        assert.ok(v.x >= -6 && v.z >= -20.6 && near(v.y, 3.4));
        contacts++;
      }
    }
  }
  assert.ok(contacts > 0);
  studio.dispose();
  assert.equal(tree.geometry, old);
  root.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
  ramp.dispose();
});
