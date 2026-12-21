import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { Inlay } from "./inlay.ts";
import { goldPiece, mint, rubyPiece, sprigs } from "./medallions.ts";
import { waymarks, waystone } from "./waymarks.ts";
import { LEVELS } from "@/game/levels";
import type { Sim } from "@/game/sim";

test("The brush maps both board axes and depth onto the requested outward face", () => {
  const b = new Inlay();
  for (const f of ["front", "back", "left", "right", "top", "bottom"] as const)
    b.at(f, 0, 0, 0).rect(0, 0, 1, 1, 1, 0xffffe9);
  const g = b.geometry();
  const normals = [[0,0,1],[0,0,-1],[-1,0,0],[1,0,0],[0,1,0],[0,-1,0]];
  const p = new T.Vector3();
  for (let i = 0; i < g.attributes.position.count; i++) {
    p.fromBufferAttribute(g.attributes.position, i);
    const normal = new T.Vector3().fromBufferAttribute(g.attributes.normal, i);
    assert.ok(normal.equals(new T.Vector3(...normals[i >> 2])));
    assert.equal(p.dot(normal), 1);
  }
  g.dispose();
});

test("A mint change keeps the coin radii, open ruby and instance buffers", () => {
  const gold = goldPiece(), ruby = rubyPiece();
  const stone = new T.Vector3();
  for (const [geo, max] of [[gold, 0.26], [ruby, 0.30]] as const) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      stone.fromBufferAttribute(pos, i);
      if (geo === gold) stone.set(stone.x, -stone.z, stone.y);
      assert.ok(Math.hypot(stone.x, stone.y) < max + 0.00001);
      assert.ok(stone.z <= 0.04501 && stone.z >= -0.03501);
      if (geo === ruby) assert.ok(Math.abs(stone.x) + Math.abs(stone.y) >= 0.11299);
    }
  }
  const metal = new T.MeshBasicMaterial();
  const first = new T.InstancedMesh(gold, metal, 12), red = new T.InstancedMesh(ruby, metal, 8);
  const a = first.instanceMatrix, b = red.instanceMatrix;
  const batch = mint(first, red, []);
  batch.show(true);
  assert.notEqual(first.geometry, gold);
  assert.notEqual(red.geometry, ruby);
  assert.equal(first.instanceMatrix, a);
  assert.equal(red.instanceMatrix, b);
  const stamped = first.geometry;
  batch.show(false);
  assert.equal(red.geometry, ruby);
  assert.equal(first.material, metal);
  batch.show(true);
  assert.equal(first.geometry, stamped);
  let released = 0;
  stamped.addEventListener("dispose", () => ++released);
  batch.dispose();
  assert.equal(released, 1);
  assert.equal(first.geometry, gold);
  assert.equal(red.geometry, ruby);
  first.dispose(); red.dispose(); metal.dispose(); gold.dispose(); ruby.dispose();
});

test("One, two and three rank tiles stay inside the original disc", () => {
  for (const rank of [1, 2, 3]) for (const lit of [false, true]) {
    const tile = waystone(rank, lit);
    const p = tile.geometry.attributes.position;
    assert.ok(p.count > 100);
    for (let i = 0; i < p.count; i++) {
      assert.ok(Math.hypot(p.getX(i), p.getY(i)) < 0.68001);
      assert.ok(p.getZ(i) >= 0 && p.getZ(i) < 0.011);
    }
    tile.geometry.dispose();
    tile.material.dispose();
  }
});

test("Changing the waymarks follows rank and leaves portal eligibility and origin alone", () => {
  const root = new T.Group(), portal = new T.Group(), prior = new T.Group();
  root.add(portal);
  portal.add(prior);
  portal.visible = false;
  const initial = { level: LEVELS.meadow, solids: LEVELS.meadow.solids, checkpointRank: 0, camYaw: 0.3 } as Sim;
  for (const cp of initial.level.checkpoints) {
    const marker = new T.Group();
    marker.name = cp.id;
    root.add(marker);
  }
  const display = waymarks(root, initial, portal, () => {});
  for (const rank of [0, 1, 2, 0]) {
    initial.checkpointRank = rank;
    for (const after of [true, false, true]) {
      display(after, initial, 0);
      for (const cp of initial.level.checkpoints) {
        const active = root.getObjectByName("checkpoint-" + cp.rank + "-lit")!;
        const fresh = root.getObjectByName("checkpoint-" + cp.rank + "-open")!;
        assert.equal(active.visible, after && rank >= cp.rank);
        assert.equal(fresh.visible, after && rank < cp.rank);
        assert.equal(root.getObjectByName(cp.id)!.visible, !after);
        assert.equal(active.position.y, initial.solids[cp.supportIndex].max[1] + 0.013);
      }
      assert.equal(portal.visible, false);
      assert.equal(prior.visible, !after);
      assert.deepEqual(portal.getObjectByName("home-beacon")!.position.toArray(), initial.level.returnPortal!.anchor);
    }
  }
  root.traverse(obj => { if (obj instanceof T.Mesh) { obj.geometry.dispose(); obj.material.dispose(); } });
});

test("A reduced-motion critter rests on the original posture", () => {
  const root = new T.Group();
  const body = new T.Group();
  root.add(body);
  const ramp = new T.Texture();
  const show = sprigs([root], ramp)!;
  const sim = { enemies: [{ alive: true }], reducedMotion: false } as unknown as Sim;
  show(true, sim, 0.21);
  assert.notEqual(body.rotation.z, 0);
  show(true, { enemies: sim.enemies, reducedMotion: true } as Sim, 0.21);
  assert.equal(body.rotation.z, 0);
  assert.equal(root.children[1].rotation.z, 0);
  show(false, sim, 0.21);
  assert.equal(root.children[1].visible, false);
  assert.equal(body.rotation.z, 0);
  const sprout = root.children[1] as T.Mesh<T.BufferGeometry, T.Material>;
  sprout.geometry.dispose(); sprout.material.dispose(); ramp.dispose();
});
