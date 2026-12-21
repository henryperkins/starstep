import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { Inlay } from "./inlay.ts";
import { banks } from "./cut-banks.ts";
import { joinDeck } from "./timber-kit.ts";
import { grassWash } from "./grass-wash.ts";
import { buildIntegratedContext } from "@/game/content/review-context";
import { edges } from "@/game/art/terraces";
import { wildflowers, clusterVerge } from "./wildflowers.ts";
import { orchardAnchors } from "@/game/art/terrain";
import { fruitTrees } from "./fruitwood.ts";
import { sprigs } from "./medallions.ts";
import type { Sim } from "@/game/sim";

const level = buildIntegratedContext().levels.meadow!;

test("The fruit batches reuse five supported trunks and every re-cut flower stays rooted", () => {
  const root = new T.Group();
  const trees = orchardAnchors(level).filter(t => t.name !== "Hedge" && t.name !== "Shrub");
  assert.equal(trees.length, 5);
  assert(trees.some(p => p.x === -6 && p.z === -19 && p.y === 3.4));
  assert(!trees.some(p => p.x === 7.2 && p.z === -8 || p.x === 7.4 && p.z === -14));
  for (const role of new Set(trees.map(t => t.name))) {
    const group = trees.filter(t => t.name === role);
    const tree = new T.InstancedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial(), group.length);
    tree.name = "orchard-" + role;
    group.forEach((p, i) => tree.setMatrixAt(i, new T.Matrix4().makeScale(p.scale, p.scale, p.scale).setPosition(p.x, p.y, p.z)));
    root.add(tree);
  }
  const works: T.Mesh[] = [];
  const set = fruitTrees(root, level, false, m => works.push(m));
  for (const m of works) {
    if (!(m instanceof T.InstancedMesh)) continue;
    const trunk = root.getObjectByName(m.name.replace("fruit-", "")) as T.InstancedMesh;
    assert.deepEqual(m.instanceMatrix.array, trunk.instanceMatrix.array);
  }
  const stems = wildflowers(level.solids);
  root.add(stems);
  const scatter = clusterVerge(root)!;
  const original = stems.instanceMatrix.array.slice();
  const p = new T.Vector3(), m = new T.Matrix4();
  for (const on of [false, true, false]) {
    set(on);
    scatter(on);
    assert(works.every(m => m.visible === on));
    if (!on) assert.deepEqual(stems.instanceMatrix.array, original);
    for (let j = 0; j < stems.count; j++) {
      stems.getMatrixAt(j, m);
      p.setFromMatrixPosition(m);
      const support = level.solids[j < 12 ? 0 : j < 24 ? 4 : j < 33 ? 5 : 6];
      assert(Math.abs(support.max[1] - p.y) < 0.0001 && p.x > support.min[0] && p.x < support.max[0] &&
        p.z > support.min[2] && p.z < support.max[2], p.toArray().join());
    }
  }
  root.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
});

test("Patrol posture anticipates a turn, rests under reduced motion and never writes to the enemy", () => {
  const e = { alive: true, deadT: 0, speed: 1, axis: "x" };
  const sim = { time: 0.1, enemies: [e], reducedMotion: false } as unknown as Sim;
  const root = new T.Group(), ramp = new T.Texture();
  root.add(new T.Group());
  const show = sprigs([root], ramp)!;
  show(true, sim, 0.1, true);
  assert(root.rotation.y > 0.7);
  sim.time = Math.PI / 2 - 0.04;
  show(true, sim, sim.time, true);
  assert(root.rotation.y < 0);
  root.scale.setScalar(1);
  root.rotation.y = 0.4;
  show(true, { enemies: sim.enemies, time: sim.time, reducedMotion: true } as Sim, 0, true);
  assert.deepEqual(root.scale.toArray(), [1, 1, 1]);
  assert.equal(root.rotation.y, 0.4);
  assert.equal(root.children[0].rotation.z, 0);
  assert.deepEqual(e, { alive: true, deadT: 0, speed: 1, axis: "x" });
  const leaves = root.children[1] as T.Mesh<T.BufferGeometry, T.Material>;
  leaves.geometry.dispose(); leaves.material.dispose(); ramp.dispose();
});

test("Grass filtering retains the daylight grade, sampler count, UV and cover branch on both sides", () => {
  const m = new T.MeshToonMaterial();
  m.onBeforeCompile = s => { s.fragmentShader = "cover\n#include <map_fragment>\nmeadowGrade"; };
  const frame = grassWash(m, false);
  const shader = { uniforms: {}, fragmentShader: "" } as Parameters<typeof m.onBeforeCompile>[0];
  m.onBeforeCompile(shader, {} as T.WebGLRenderer);
  assert.match(shader.fragmentShader, /cover[\s\S]+texture2D\(map, vMapUv[\s\S]+meadowGrade/);
  assert.equal((shader.fragmentShader.match(/texture2D/g) ?? []).length, 1);
  const key = m.customProgramCacheKey();
  for (const enabled of [false, true, false]) {
    frame(enabled);
    assert.equal(shader.uniforms.softGrass.value, Number(enabled));
    assert.equal(m.customProgramCacheKey(), key);
  }
});

test("Twelve joined decks retain plain tops, and the cut-bank finish sits below the five upper lips", () => {
  const signed = JSON.stringify(level);
  const decks = level.solids.filter(s => s.mat === "wood" && !s.move);
  assert.equal(decks.length, 12);
  for (const support of decks) {
    const b = new Inlay();
    edges(b, support, (face, w, h, side) => joinDeck(face, w, h, side));
    const g = b.geometry();
    g.computeBoundingBox();
    assert(g.boundingBox!.max.y < support.max[1] - 0.023);
    assert(g.boundingBox!.min.y > support.min[1] + 0.023);
    g.dispose();
  }
  for (const low of [true, false]) {
    const cut = banks(level, low);
    const p = cut.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      assert(level.solids.slice(1, 6).some(({ min: a, max: b }) =>
        Math.abs(x - (a[0] + b[0]) / 2) <= (b[0] - a[0]) / 2 + 0.05 &&
        Math.abs(z - (a[2] + b[2]) / 2) <= (b[2] - a[2]) / 2 + 0.05 &&
        y >= a[1] && y < b[1] - 0.105), [x, y, z].join());
    }
    cut.geometry.dispose();
    cut.material.dispose();
  }
  assert.equal(JSON.stringify(level), signed);
});
