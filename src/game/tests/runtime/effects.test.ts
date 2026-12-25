import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { pickupGlints } from "@/game/art/glints";
import { heat } from "@/game/art/heat";
import { animateBurst, burst, retireCrests, type Particle } from "@/game/art/surface-bursts";
import { debris, imprintScale, terrainTracks } from "@/game/art/tracks";
import { meadowTufts } from "@/game/art/wind";
import { castleArt } from "@/game/art/skykeep-castle";
import { wildlife } from "@/game/art/wildlife";
import { SPRING, surfaceContact, type Contact } from "@/game/contact";
import { buildEmber } from "@/game/content/ember";
import { buildIntegratedContext } from "@/game/content/review-context";
import { LEVELS } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import { density, seedStream } from "@/game/presentation";
import { levelFor } from "@/game/progression";
import { ambience } from "@/game/soundscape";

const presets = ["performance", "balanced", "high"] as const;
const zero = { x: 0, y: 0, z: 0 };
const impact: Contact = {
  kind: "impact", course: "keep", surface: "stone", support: 3,
  x: SPRING.x, z: SPRING.z, y: 1, yaw: 0,
  velocity: { ...zero, y: -12 }, relative: { ...zero, y: -12 },
};

function at(mesh: T.InstancedMesh, i: number) {
  const matrix = new T.Matrix4();
  mesh.getMatrixAt(i, matrix);
  return new T.Vector3().setFromMatrixPosition(matrix);
}

test("the surface and incoming speed choose a response, including silent steps and shallow water", () => {
  const step = { ...impact, kind: "footstep", relative: zero } as const;
  const light = { ...impact, relative: { ...zero, y: -3 } };
  assert.equal(debris(step, false), null);
  assert.equal(debris(step, true), null);
  assert.equal(debris(light, false), null);
  assert.equal(debris(light, true), null);
  assert.equal(debris(impact, true), "droplet");
  assert.equal(debris(impact, false), "stone");
  assert.equal(debris({ ...light, surface: "grass" }, false), "grass");
  assert.equal(debris({ ...step, surface: "sand" }, false), "dust");
  assert.equal(debris({ ...step, surface: "wood" }, false), null);
  assert.equal(debris({ ...light, surface: "wood" }, false), "dust");
  assert.equal(debris({ ...step, surface: "cloud" }, false), null);
  assert.equal(debris({ ...impact, surface: "cloud", kind: "departure" }, false), "mist");
});

test("a saturated burst never steals a live slot and droplets stop before crossing either rim", () => {
  const pool: Particle[] = Array.from({ length: 4 }, () => ({
    mesh: new T.Mesh(new T.OctahedronGeometry(0.05), new T.MeshBasicMaterial()),
    vel: new T.Vector3(), life: 0, span: 0, dust: false,
  }));
  for (const radius of [SPRING.fallback, SPRING.illustrated]) {
    burst(pool, "droplet", impact, seedStream(1));
    assert.ok(pool.every(p => p.reaction === "droplet" && p.life > 0));
    burst(pool, "dust", impact, seedStream(2));
    assert.ok(pool.every(p => p.reaction === "droplet"));
    for (const part of pool) {
      part.mesh.position.x = radius - 0.06;
      animateBurst(part, "droplet", 0.01, radius);
      assert.equal(part.mesh.visible, true);
      part.mesh.position.x = radius - 0.01;
      animateBurst(part, "droplet", 0.01, radius);
      assert.equal(part.life, 0);
      assert.equal(part.mesh.visible, false);
    }
  }
});

test("M06 prints and plank accents fit on their own support, expire and reuse the same batch", () => {
  const { sim, input } = courseFixture("meadow");
  const contact = (mat: "sand" | "wood") => {
    const i = sim.solids.findIndex(s => s.mat === mat);
    assert.ok(i >= 0);
    const solid = sim.solids[i];
    return surfaceContact("impact", "meadow", i, solid,
      (solid.min[0] + solid.max[0]) / 2, (solid.min[2] + solid.max[2]) / 2, 0.71, impact.velocity, 1 / 60);
  };
  const sand = contact("sand"), timber = contact("wood");
  const box = sim.colliders[sand.support];
  assert.equal(imprintScale({ ...sand, x: box.maxX }, box), 0);
  assert.equal(imprintScale({ ...sand, z: box.minZ - 0.3 }, box), 0);
  assert.ok(imprintScale({ ...sand, z: box.minZ + 0.1 }, box) < 0.071);
  for (const preset of presets) {
    const group = new T.Group();
    const tracks = terrainTracks(group, preset);
    const batch = group.children[0] as T.InstancedMesh;
    for (let i = 0; i < 64; i++) tracks.add(sand, sim, 1);
    tracks.show(1.1);
    assert.equal(batch.count, density[preset].marks);
    assert.ok(at(batch, 0).distanceTo(at(batch, 1)) > 0.2);
    for (let i = 0; i < batch.count; i++) {
      const { x, y, z } = at(batch, i);
      assert.ok(x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ);
      assert.ok(Math.abs(y - sand.y - 0.013) < 0.00001);
    }
    tracks.show(3.26);
    assert.equal(batch.count, 0);
    tracks.add({ ...timber, kind: "departure" }, sim, 4);
    tracks.show(4.1);
    assert.equal(batch.count, 0);
    tracks.add(timber, sim, 5);
    tracks.show(5.1);
    assert.equal(batch.count, 1);
    tracks.show(5.2);
    assert.equal(batch.count, 0);
    tracks.add(sand, sim, 6);
    tracks.clear();
    tracks.show(6);
    assert.equal(batch.count, 0);
    assert.equal(group.children.length, 1);
  }
  input.dispose();
});

test("pickup trails are bounded, fixed when held, static with reduced motion and cleared on exit", () => {
  for (const preset of presets) {
    const group = new T.Group(), camera = new T.PerspectiveCamera();
    const glints = pickupGlints(group, preset);
    const batch = group.children[0] as T.InstancedMesh;
    for (let i = 0; i < 12; i++) glints.add({ x: i, y: 1, z: 0 }, i % 2 === 1, 1);
    glints.show(zero, camera, 1.15, false);
    assert.equal(batch.count, preset === "performance" ? 12 : 24);
    const snapshot = batch.instanceMatrix.array.slice();
    glints.show(zero, camera, 1.15, false);
    assert.deepEqual(batch.instanceMatrix.array, snapshot);
    glints.show(zero, camera, 1.16, true);
    assert.equal(batch.count, 4);
    assert.equal(at(batch, 0).x, 8);
    glints.show(zero, camera, 1.3, true);
    assert.equal(batch.count, 2);
    glints.show(zero, camera, 1.46, false);
    assert.equal(batch.count, 0);
    glints.add(zero, true, 2);
    glints.clear();
    glints.show(zero, camera, 2.05, false);
    assert.equal(batch.count, 0);
  }
});

test("a caught crest takes back only its own sparkle, never a coin's", () => {
  for (const preset of presets) {
    const group = new T.Group(), camera = new T.PerspectiveCamera();
    const glints = pickupGlints(group, preset);
    const batch = group.children[0] as T.InstancedMesh;
    const shown = (time: number) => {
      glints.show(zero, camera, time, true);
      return Array.from({ length: batch.count }, (_, i) => at(batch, i).x);
    };
    glints.add({ x: 1, y: 1, z: 0 }, false, 1);
    glints.add({ x: 2, y: 1, z: 0 }, true, 1);
    glints.add({ x: 3, y: 1, z: 0 }, false, 1);
    glints.add({ x: 4, y: 1, z: 0 }, true, 1);
    assert.deepEqual(shown(1), [1, 2, 3, 4]);
    glints.retireCrests();
    assert.deepEqual(shown(1), [1, 3]);
    glints.add({ x: 5, y: 1, z: 0 }, true, 1.1);
    assert.deepEqual(shown(1.1), [1, 3, 5], "a later crest still sparkles");
  }
});

test("a caught crest takes back only its own burst, even after its slots are reused", () => {
  const slot = (crest?: boolean): Particle => ({
    mesh: new T.Mesh(new T.OctahedronGeometry(0.05), new T.MeshBasicMaterial()),
    vel: new T.Vector3(), life: 0.45, span: 0.45, dust: false, crest,
  });
  const [star, coin, idle] = [slot(true), slot(false), slot()];
  idle.life = 0;
  const pool = [star, coin, idle];
  burst(pool, "stone", impact, seedStream(1));
  assert.ok(idle.life > 0);
  retireCrests(pool);
  assert.deepEqual([star.life, star.mesh.visible], [0, false]);
  assert.ok(coin.life > 0 && coin.mesh.visible && idle.life > 0 && idle.mesh.visible);
  burst(pool, "stone", impact, seedStream(2));
  assert.ok(star.life > 0, "the debris takes the freed slot");
  retireCrests(pool);
  assert.ok(star.life > 0 && star.mesh.visible, "which is no longer the crest's");
});

test("wind stays inset on grass and all heat sources avoid the Ember treads", () => {
  for (const preset of presets) {
    const grass = meadowTufts(LEVELS.meadow, preset);
    assert.ok(grass.count > 0);
    for (let i = 0; i < grass.count; i++) {
      const { x, y, z } = at(grass, i);
      assert.ok(LEVELS.meadow.solids.some(s => s.mat === "grass" &&
        Math.abs(s.max[1] + 0.004 - y) < 0.0001 &&
        x >= s.min[0] + 0.35 && x <= s.max[0] - 0.35 &&
        z >= s.min[2] + 0.35 && z <= s.max[2] - 0.35));
    }
  }
  const group = new T.Group();
  const show = heat(group, LEVELS.ember);
  const air = group.children[0] as T.InstancedMesh;
  show(1, true);
  assert.ok(air.visible && air.count > 0);
  for (let i = 0; i < air.count; i++) {
    const { x, z } = at(air, i);
    assert.ok(!LEVELS.ember.solids.some(s => x > s.min[0] - 0.99 && x < s.max[0] + 0.99 &&
      z > s.min[2] - 0.99 && z < s.max[2] + 0.99));
  }
  show(1, false);
  assert.equal(air.visible, false);
  const m3Group = new T.Group();
  heat(m3Group, buildEmber().level);
  const m3Air = m3Group.children[0] as T.InstancedMesh;
  assert.equal((air.material as T.ShaderMaterial).uniforms.centerZ.value, 0);
  assert.equal((m3Air.material as T.ShaderMaterial).uniforms.centerZ.value, -22);
});

test("the castle leaves every tuft on the lawn where it was, and plants its own grass as thickly", () => {
  const castle = levelFor(buildIntegratedContext(), "keep");
  const keep = { ...castle, solids: castle.solids.slice(0, 17), castle: undefined };
  const strips = castle.solids.slice(17).filter(s => s.mat === "grass");
  for (const preset of presets) {
    const before = meadowTufts(keep, preset), after = meadowTufts(castle, preset);
    assert.deepEqual(after.instanceMatrix.array.slice(0, before.count * 16), before.instanceMatrix.array.slice(0, before.count * 16));
    const thickness = (from: number, to: number) => {
      let n = 0;
      for (let i = 0; i < after.count; i++) {
        const { x, z } = at(after, i);
        if (Math.abs(x) < 23 && z > from && z < to) n++;
      }
      return n / (to - from);
    };
    const match = thickness(23.4, 26.4) / thickness(15.6, 22.6);
    assert.ok(match > 0.7 && match < 1.4, `${preset}: ${match.toFixed(2)} times as thick as the lawn beside it`);
    for (let i = before.count; i < after.count; i++) {
      const { x, y, z } = at(after, i);
      assert.ok(strips.some(s => x > s.min[0] && x < s.max[0] && z > s.min[2] && z < s.max[2]) && Math.abs(y - 0.004) < 1e-6);
      assert.ok(!castle.solids.some(s => s.max[1] > 0 && x > s.min[0] - 0.29 && x < s.max[0] + 0.29 && z > s.min[2] - 0.29 && z < s.max[2] + 0.29));
      assert.ok(Math.abs(x) > 3, "the way in through the gatehouse stays clear");
    }
  }
});

test("visitors require open flower beds and repeated gusts reuse both pools", () => {
  for (const preset of presets) {
    const root = new T.Group(), eye = new T.Vector3(0, 2, 14);
    const show = wildlife(root, LEVELS.keep, preset);
    show(0, true, false, 0, zero, eye);
    assert.equal(root.children.length, 0);
    show(1, true, true, 6, zero, eye);
    const visitors = root.getObjectByName("garden-visitors") as T.InstancedMesh;
    const drift = root.getObjectByName("wind-seeds") as T.InstancedMesh;
    assert.ok(visitors.count > 0 && visitors.count <= density[preset].visitors);
    assert.ok(drift.count <= density[preset].motes);
    show(2, false, false, 6, zero, eye);
    assert.equal(visitors.count, 0);
    assert.equal(drift.visible, false);
    for (let i = 3; i <= 30; i++) show(i, true, true, 6, zero, eye);
    assert.equal(root.children.length, 2);
    assert.equal(root.getObjectByName("garden-visitors"), visitors);
    assert.equal(root.getObjectByName("wind-seeds"), drift);
  }
});

test("seeds ride the shared air while birds and bees keep their own time", () => {
  const eye = new T.Vector3(0, 2, 14);
  const poses = (time: number, air?: number) => {
    const root = new T.Group();
    wildlife(root, LEVELS.keep, "balanced")(time, true, true, 6, zero, eye, air);
    return ["wind-seeds", "garden-visitors"].map(name =>
      Array.from((root.getObjectByName(name) as T.InstancedMesh).instanceMatrix.array));
  };
  const [seeds, visitors] = poses(9, 5);
  assert.deepEqual(seeds, poses(5)[0]);
  assert.notDeepEqual(seeds, poses(9)[0]);
  assert.deepEqual(visitors, poses(9)[1]);
});

test("over the castle the birds fly clear of its towers, its flags and any lens there, and elsewhere as before", () => {
  const eye = new T.Vector3(0, 2, 14), castle = buildIntegratedContext().levels.keep!;
  const [before, after] = [LEVELS.keep, castle].map(level => {
    const root = new T.Group(), show = wildlife(root, level, "balanced"), path = new T.Box3();
    // Once round and a little more.
    for (let time = 0; time < 40; time += 0.1) {
      show(time, true, false, 6, zero, eye);
      const mesh = root.getObjectByName("garden-visitors") as T.InstancedMesh;
      for (const bird of [2, 5]) path.expandByPoint(at(mesh, bird));
    }
    return path;
  });
  assert.deepEqual([before.min, before.max].map(p => p.toArray().map(n => Math.round(n * 10) / 10)), [[-31, 11.6, -33], [31, 14, -21]]);
  assert.ok(after.max.x - after.min.x > 61, "the birds still circle");
  const flags = castleArt(castle, new T.Texture()).geometry;
  flags.computeBoundingBox();
  assert.ok(after.min.y > flags.boundingBox!.max.y + 0.3);
  // The camera trails Pip by six at most, wherever he stands.
  for (const { min, max } of castle.solids) {
    const [x, y, z] = after.min.toArray().map((low, k) => Math.max(0, min[k] - after.max.getComponent(k), low - max[k]));
    assert.ok(Math.hypot(x, y, z) > 7, `${min} to ${max}`);
  }
});

test("environment levels follow height above the lava, passing clouds and the local breeze", () => {
  assert.ok(ambience("ember", zero, 0).gain > 0);
  assert.equal(ambience("ember", { ...zero, y: 7 }, 0).gain, 0);
  assert.ok(ambience("clouds", zero, 2).gain > ambience("clouds", zero, 0).gain);
  assert.ok(ambience("meadow", zero, 1).gain > ambience("meadow", zero, 0).gain);
});
