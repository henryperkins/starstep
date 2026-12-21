import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { buildIntegratedContext } from "@/game/content/review-context";
import { frameRestoration, revealSeconds, constellationProgress } from "@/game/victory";
import { constellationFit, diademCuts, starThread } from "./home-sky.ts";

test("Both ends of the restored sky stay in the presentation lens, even at narrow widths", () => {
  const { facade } = buildIntegratedContext().campaign;
  const p = starThread().geometry.attributes.position, v = new T.Vector3();
  for (const aspect of [0.42, 390 / 844, 0.5, 0.68, 0.92, 1.2, 1.6, 844 / 390, 2.5]) {
    const camera = new T.PerspectiveCamera(48, aspect, 0.12, 210);
    const fit = constellationFit(aspect);
    for (let t = 0; t <= 64; t++) {
      frameRestoration(camera, facade, revealSeconds * t / 64);
      camera.updateMatrixWorld(true);
      const reach = 18 * constellationProgress(camera);
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getX(i)) > reach) continue;
        v.set(p.getX(i) * fit, (p.getY(i) - 13.3) * fit + 13.3, p.getZ(i)).project(camera);
        assert(Math.abs(v.x) < 0.985 && Math.abs(v.y) < 0.996, [aspect, t, i, v.x, v.y].join(" "));
      }
    }
  }
});

test("Confirmed diadem carries an outward light with reversible still and original colours", async () => {
  const file = readFileSync("src/game/art/assets/restored-sky.glb");
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(new Uint8Array(file).buffer, "");
  const mesh = scene.getObjectByName("SunwingDiadem") as T.Mesh;
  const { color } = mesh.geometry.attributes;
  const get = () => Array.from(color.array);
  const start = get(), run = diademCuts(mesh);
  run(0);
  const first = get();
  run(0.45);
  const mid = get();
  run(1);
  const end = get();
  const difference = (a: number[], b: number[]) => a.filter((v, i) => v !== b[i]).length;
  assert(difference(first, mid) > 120 && difference(mid, end) > 120);
  assert(difference(start, end) > 200);
  run(-1);
  assert.deepEqual(start, get());
  run(1);
  assert.deepEqual(end, get());
});
