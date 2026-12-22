import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { buildIntegratedContext } from "@/game/content/review-context";
import { CROWN } from "@/game/content/crown";
import { enamel, lightPass, solarHeart } from "./beacon.ts";

test("A finale saved while the wind is held lights the Sunwing at once, and a live one still sweeps", () => {
  const held = lightPass();
  assert.equal(held(false, 40, false), -1);
  assert.equal(held(true, 40, false), 1);
  assert.equal(held(true, 40, false), 1);
  // Letting the wind back in does not replay the ceremony.
  assert.equal(held(true, 40.02, true), 1);
  const live = lightPass();
  live(false, 40, true);
  assert.equal(live(true, 40, true), 0);
  assert.ok(live(true, 40.3, true) > 0.2);
  // Holding it midway finishes the sweep.
  assert.equal(live(true, 40.3, false), 1);
});

test("Only a fresh confirmation sends light outwards, still and restored entries go straight to the end", () => {
  const drive = lightPass();
  assert.equal(drive(false, 0), -1);
  assert.equal(drive(false, 15), -1);
  assert.equal(drive(true, 20), 0);
  assert(Math.abs(drive(true, 20.345) - 0.5) < 1e-6);
  assert.equal(drive(true, 21), 1);
  assert.equal(drive(false, 22), -1);
  assert.equal(drive(true, null), 1);
  assert.equal(drive(true, 22.01), 1);
  assert.equal(lightPass()(true, 0), 1);
  assert.equal(lightPass()(false, null), -1);
});

test("The sun fits behind the open wheel, with air between every ray and the gilt rim", () => {
  const floor = buildIntegratedContext().levels.crown!.solids[CROWN.summit];
  const heart = solarHeart(floor), p = heart.geometry.attributes.position;
  assert.equal(heart.material.depthWrite, true);
  assert.equal(heart.material.transparent, false);
  for (let i = 0; i < p.count; i++) {
    assert(p.getZ(i) < floor.min[2] - 5.7);
    assert(Math.hypot(p.getX(i), p.getY(i) - floor.max[1] + 0.38 * 0.86) < 2.36 * 0.774 - 0.14);
  }
});

test("The existing sculpt has two enamel channels and unlit pennants", async () => {
  const file = readFileSync("src/game/art/assets/crown-sunwing.glb");
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(new Uint8Array(file).buffer, "");
  const clock = scene.getObjectByName("CrownBeacon") as T.Mesh;
  enamel(clock.geometry);
  const { color, sunCut } = clock.geometry.attributes;
  const tint = new T.Color();
  let face = 0, plumes = 0, flag = 0;
  for (let i = 0; i < color.count; i++) {
    const weight = sunCut.getX(i);
    const ink = tint.fromBufferAttribute(color, i).getHex();
    if (weight > 0.5) plumes++;
    else if (weight) face++;
    if ([0xee6545, 0xff9566, 0xc64038, 0x992e35].includes(ink)) {
      assert.equal(weight, 0);
      flag++;
    }
  }
  assert.equal(flag, 136);
  assert(face > 120 && plumes > 240);
});
