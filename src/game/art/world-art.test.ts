import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { courseLight, toonA } from "./course-light.ts";
import { goldPiece, rubyPiece } from "./medallions.ts";
import { socketPlate, waymarks } from "./waymarks.ts";
import { buildIntegratedContext } from "@/game/content/integrated";
import type { Sim } from "@/game/sim";

const { levels } = buildIntegratedContext();

test("Local light never changes Toon A, the key position or its shadow camera", () => {
  const fill = new T.HemisphereLight(), key = new T.DirectionalLight();
  const grad = new T.DataTexture(new Uint8Array(16), 16, 1);
  const grade = courseLight(fill, key, grad, true), eye = key.position.clone();
  for (const zone of Object.values(levels)) {
    grade(zone.id, true);
    const sky = fill.color.getHex();
    grade(zone.id, true, true);
    assert.deepEqual(Array.from(grad.image.data as Uint8Array), toonA.flatMap(v => [v, v]));
    assert.notEqual(fill.color.getHex(), sky);
    if (zone.id === "keep") {
      assert(fill.groundColor.r > fill.groundColor.b, "warm reflected sandstone");
      assert(fill.color.b > fill.color.r, "cool skylight");
    }
    assert.deepEqual(eye, key.position);
    grade(zone.id, true);
    assert.equal(fill.color.getHex(), sky);
  }
  grad.dispose();
});

test("Coin relief remains inside the original cuts and preserves the open ruby", () => {
  for (const ruby of [false, true]) {
    const g = ruby ? rubyPiece(true) : goldPiece(true).rotateX(Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; ++i) {
      const x = p.getX(i), y = p.getY(i);
      assert.ok(Math.hypot(x, y) <= (ruby ? 0.30001 : 0.26001));
      if (ruby) assert.ok(Math.abs(x) + Math.abs(y) >= 0.11299);
    }
    g.dispose();
  }
});

test("All eight wells leave the counted gems visible, and no switch changes portal eligibility", () => {
  for (const course of ["meadow", "clouds", "ember"] as const) {
    const level = levels[course]!, root = new T.Group(), portal = new T.Group(), altar = new T.Group();
    const state = { level, solids: level.solids, checkpointRank: 0, camYaw: 0, reducedMotion: true } as Sim;
    const plate = socketPlate(course);
    plate.geometry.computeBoundingBox();
    assert.ok(plate.geometry.boundingBox!.max.z < 0.008);
    plate.geometry.dispose();
    plate.material.dispose();
    altar.name = course + "-red-altar";
    portal.visible = false;
    root.add(portal, altar);
    const set = waymarks(root, state, portal, () => {});
    for (const enabled of [true, false, true]) {
      set(true, state, 1.2, enabled);
      assert.equal(altar.getObjectByName("local-red-sockets")!.visible, enabled);
      assert.equal(altar.getObjectByName("red-setting")!.visible, !enabled);
      assert.equal(portal.visible, false);
      assert.deepEqual(portal.getObjectByName("home-beacon")!.position.toArray(), level.returnPortal!.anchor);
    }
    root.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
});

test("Ember iron keeps the eight wells at the game radius and behind their counted stones", () => {
  const plate = socketPlate("ember"), p = plate.geometry.attributes.position;
  const wells = new Set<number>();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    assert(z < .008 && z >= 0);
    assert(Math.hypot(x, y) <= 1.12);
    if (Math.abs(z - .006) > 1e-7 || Math.abs(Math.hypot(x, y) - .78) > 1e-6) continue;
    const id = (Math.round(Math.atan2(x, y) * 4 / Math.PI) + 8) % 8;
    assert(Math.abs(x - .78 * Math.sin(id * Math.PI / 4)) < 1e-6);
    assert(Math.abs(y - .78 * Math.cos(id * Math.PI / 4)) < 1e-6);
    wells.add(id);
  }
  assert.equal(wells.size, 8);
  plate.geometry.dispose();
  plate.material.dispose();
});
