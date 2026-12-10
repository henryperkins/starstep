import assert from "node:assert/strict";
import { test } from "node:test";
import { clipView, cameraFrame } from "@/game/view-clip";

const wall = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: 0, maxZ: 1 };
test("target inside or at a wall escapes to a camera position outside every solid", () => {
  const boxes = [wall, { ...wall, minZ: -0.2, maxZ: 0.2 }];
  for (const z of [0, 0.1, 0.5]) {
    const point = clipView({ x: 0, y: 1, z }, { x: 0, y: 1, z: 0.8 }, boxes);
    assert.equal(boxes.some((b) => point.x >= b.minX && point.x <= b.maxX && point.y >= b.minY && point.y <= b.maxY && point.z >= b.minZ && point.z <= b.maxZ), false);
  }
});
test("shake is presentation-only and the final position remains clipped", () => {
  const from = { x: 0, y: 1, z: -2 };
  const base = { x: 0, y: 1, z: -1 };
  let current = base;
  for (let i = 0; i < 100; i++) {
    const frame = cameraFrame(from, current, { x: 0.1, y: 0.15, z: 0 }, [wall]);
    assert.deepEqual(frame.base, base);
    current = frame.base;
    assert.notDeepEqual(frame.shown, frame.base);
  }
  const near = cameraFrame(from, { x: 0, y: 1, z: -0.05 }, { x: 0, y: 0, z: 0.5 }, [wall]);
  assert.ok(near.shown.z < 0);
});
