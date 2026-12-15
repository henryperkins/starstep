import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { PhotoCamera, photoLimits } from "@/game/photo-camera";
import { nearPlaneRect, nearRectIntersectsAabb, sightlineClear } from "@/game/view-clip";
import type { Aabb } from "@/game/sim";

function lens(aspect = 1.6) {
  const camera = new PerspectiveCamera(52, aspect, 0.12, 240);
  camera.position.set(0, 2.79, 5.41);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld();
  return camera;
}

const body = { x: 0, y: 0.58, z: 0 };
const floor = { minX: -10, maxX: 10, minY: -2, maxY: 0, minZ: -20, maxZ: 20 };

function assertSafe(camera: PerspectiveCamera, boxes: Aabb[]) {
  const eye = camera.position;
  const look = eye.clone().add(camera.getWorldDirection(new Vector3()));
  const rect = nearPlaneRect(eye, look, { aspect: camera.aspect, fovDeg: camera.fov, near: camera.near });
  const pivot = { ...body, y: body.y + 0.31 };
  assert.ok(eye.distanceTo(new Vector3(pivot.x, pivot.y, pivot.z)) <= photoLimits.radius + 1e-6);
  assert.ok(Number.isFinite(eye.x + eye.y + eye.z));
  assert.ok(sightlineClear(pivot, eye, boxes));
  for (const b of boxes) assert.ok(!nearRectIntersectsAabb(rect, b), JSON.stringify({ eye, b }));
  for (const p of rect.corners) assert.ok(sightlineClear(pivot, p, boxes));
}

test("photo controls leave the gameplay camera untouched and restore their own starting composition", () => {
  const live = lens();
  const original = live.toJSON();
  const photo = new PhotoCamera(live, body, [floor]);
  const at = photo.camera.matrixWorld.clone();
  photo.move("orbit", 0.5, 0.25);
  assert.ok(!photo.camera.matrixWorld.equals(at));
  const after = photo.camera.quaternion.clone();
  photo.move("pan", 0.2, 0.12);
  assert.ok(!photo.camera.quaternion.equals(after));
  photo.move("zoom", 2);
  assert.ok(photo.camera.fov < live.fov);
  photo.move("reset");
  assert.ok(at.equals(photo.camera.matrixWorld));
  for (const v of [NaN, Infinity, -Infinity]) photo.move("orbit", v, v);
  assert.ok(at.equals(photo.camera.matrixWorld));
  assert.deepEqual(live.toJSON(), original);
});

test("padded lens and every corner stay clear through orbit, maximum pan, ceiling, hedge and viewport changes", () => {
  const walls = [
    floor,
    { minX: 0.8, maxX: 2.1, minY: -1, maxY: 4, minZ: -6, maxZ: 6 },
    { minX: -5, maxX: 5, minY: -1, maxY: 2.2, minZ: -1.3, maxZ: -0.7 },
    { minX: -5, maxX: 4, minY: 2.05, maxY: 2.4, minZ: -2, maxZ: 2 },
    { minX: -1.7, maxX: -1.2, minY: 0, maxY: 1.5, minZ: 0.1, maxZ: 4 },
  ];
  const camera = new PhotoCamera(lens(), body, walls);
  for (const aspect of [390 / 844, 844 / 390, 16 / 9]) {
    camera.resize(aspect);
    assertSafe(camera.camera, walls);
    for (let i = 0; i < 120; i++) {
      camera.move("orbit", Math.PI / 24, Math.sin(i / 7));
      camera.move("zoom", i % 2 ? -4 : 4);
      camera.move("pan", (i & 2) ? 8 : -8, (i & 4) ? -8 : 8);
      assertSafe(camera.camera, walls);
    }
  }
});

test("a still introduction has one framing and uses a separate camera", () => {
  const camera = lens(), before = camera.toJSON();
  const shot = new PhotoCamera(camera, body, [floor]);
  shot.intro("meadow", 0, true);
  const t0 = shot.camera.matrixWorld.clone();
  shot.intro("meadow", 2, true);
  assert.ok(t0.equals(shot.camera.matrixWorld));
  shot.intro("meadow", 2, false);
  assert.ok(!t0.equals(shot.camera.matrixWorld));
  assert.deepEqual(camera.toJSON(), before);
});

test("inside a decorative hedge the lens stays on the side from which gameplay was viewing it", () => {
  const hedge = { minX: -3, maxX: 3, minY: 0, maxY: 3, minZ: -0.4, maxZ: 0.4 };
  for (const side of [1, -1]) {
    const live = lens();
    live.position.z *= side;
    live.lookAt(0, 1, 0);
    const shot = new PhotoCamera(live, body, [floor, hedge]);
    const initial = shot.camera.matrixWorld.clone();
    shot.move("orbit", 0.24, 0);
    assert.ok(!initial.equals(shot.camera.matrixWorld), "orbit must still work");
    for (const aspect of [0.44, 2.4]) {
      shot.resize(aspect);
      for (let i = 0; i < 90; i++) {
        shot.move("orbit", Math.PI / 16, 0);
        shot.move("pan", i % 2 ? -4 : 4, i % 3 ? -4 : 4);
        const eye = shot.camera.position;
        const look = eye.clone().add(shot.camera.getWorldDirection(new Vector3()));
        const rect = nearPlaneRect(eye, look, { aspect, fovDeg: shot.camera.fov, near: shot.camera.near });
        assert.ok(eye.z * side > 0.4);
        assert.ok(!nearRectIntersectsAabb(rect, hedge));
        assert.ok(eye.distanceTo(new Vector3(0, body.y + 0.31, 0)) <= photoLimits.radius + 1e-6);
      }
    }
  }
});

test("a close wall on the initial ray cannot leave the cloned camera on its far side", () => {
  const box = { minX: -2, maxX: 2, minY: 0, maxY: 6, minZ: 0.23, maxZ: 0.48 };
  const shot = new PhotoCamera(lens(), body, [floor, box]);
  assertSafe(shot.camera, [floor, box]);
  shot.move("reset");
  assertSafe(shot.camera, [floor, box]);
});
