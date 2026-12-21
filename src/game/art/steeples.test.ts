import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { buildIntegratedContext } from "@/game/content/review-context";
import { CROWN } from "@/game/content/crown";
import { coronation } from "./crown-finish.ts";
import { skyline } from "./skyline.ts";

test("Belfry paint keeps both fly seams fixed and all three cuts of each window in depth order", async () => {
  const glb = readFileSync("src/game/art/assets/crown-sunwing.glb");
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(new Uint8Array(glb).buffer, "");
  const clock = scene.getObjectByName("CrownBeacon") as T.Mesh;
  const tower = scene.getObjectByName("CrownBelfry") as T.Mesh;
  const glaze = new T.MeshToonMaterial({ vertexColors: true });
  clock.material = glaze;
  const bells = new T.InstancedMesh(tower.geometry, glaze, 12);
  bells.name = "crown-belfries";
  const trim = new T.Group(), art = new T.Group();
  art.add(clock, bells);
  const supports = [CROWN.west, CROWN.east].map(index => {
    const m = new T.Mesh();
    m.name = "crown-shuttle-" + index;
    return m;
  });
  const { levels, campaign } = buildIntegratedContext();
  coronation(trim, levels.crown!, new T.Texture(), art, supports, () => {}, campaign.finale!);
  const { position, bannerWave, crownCut, bellInset } = bells.geometry.attributes;
  assert(bellInset.normalized);
  assert.equal(bellInset.count, position.count);
  const layers = Array.from({ length: 9 }, () => [] as number[]);
  let sewn = 0;
  for (let i = 0; i < position.count; i++) {
    const k = crownCut.getW(i);
    if (k === 6 || k === 7) {
      const t = position.getY(i) * 19.06 - 12.94;
      assert(Math.abs(bellInset.getY(i) * .75 - (t + 3.89)) < .0031);
    } else assert.equal(Math.abs(bellInset.getX(i)) + Math.abs(bellInset.getY(i)), 0);
    if (k === 1 && bannerWave.getX(i) === 0) {
      assert.deepEqual([crownCut.getX(i), crownCut.getY(i), crownCut.getZ(i)], [0, 0, 0]);
      sewn++;
    }
    const x = position.getX(i) * 19.06 + crownCut.getX(i) / 1000;
    const z = position.getZ(i) * 19.06 + crownCut.getZ(i) / 1000;
    const a = Math.round(Math.atan2(z, x) * 4 / Math.PI) * Math.PI / 4;
    layers[k].push(x * Math.cos(a) + z * Math.sin(a));
  }
  assert(sewn > 0 && sewn < 30);
  assert.deepEqual(layers.slice(1, 8).map(l => l.length), [30, 480, 168, 168, 168, 168, 168]);
  for (const [i, j] of [[3, 4], [4, 5], [5, 7], [7, 6]]) assert(Math.max(...layers[i]) < Math.min(...layers[j]));
  assert.equal(clock.geometry.hasAttribute("crownCut"), false);
});

test("Distant steeples flank the open wheel and reuse a single stationary layer", () => {
  let last = 2500;
  for (const [high, low] of [[true, false], [false, false], [false, true]]) {
    const { group, local, drift } = skyline("crown", high, low);
    local(true);
    const towers = group.children[2] as T.Mesh;
    const p = towers.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      assert(Math.abs(r - 98) < 0.001);
      assert(Math.abs(Math.atan2(p.getX(i), -p.getZ(i))) > 0.08);
    }
    const faces = towers.geometry.index!.count / 3;
    assert(faces < last && faces > 1000);
    last = faces;
    for (const i of towers.geometry.index!.array) assert(i >= 0 && i < p.count);
    assert(towers.geometry.attributes.color.array.some((v, i) => i % 4 === 3 && v === 0));
    local(false);
    assert.equal(towers.visible, false);
    drift(17);
    local(true);
    assert.equal(group.children.length, 3);
    assert.equal(towers.rotation.y, 0);
    assert(towers.visible);
  }
});
