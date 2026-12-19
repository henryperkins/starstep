import assert from "node:assert/strict";
import { test } from "node:test";
import { canMantle, climbFeet, climbs, faceOf, faceSpan, fits, grabPose, hangPose, mantlePose, normalOf, resolveClearPose, standPose, type Box } from "@/game/climb";

const body = { halfX: 0.32, halfY: 0.58, gap: 0.001, lift: 0.002 };
const box = (minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): Box => ({ minX, minY, minZ, maxX, maxY, maxZ });
const floor = box(-20, -2, -20, 20, 0, 20);
const block = (top = 3.2) => box(-2, 0, -8, 2, top, -4);                       // south face at z -4
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const at = (feet: number, x = 0) => ({ x, y: feet + 0.58, z: -4 + 0.321 });
const grab = (boxes: Box[], feet: number, x = 0) => grabPose(boxes[1], boxes, 0, 1, at(feet, x), 1.15, body);

test("faces and normals agree", () => {
  for (const face of ["+x", "-x", "+z", "-z"] as const) {
    const { nx, nz } = normalOf(face);
    assert.equal(faceOf(nx, nz), face);
    assert.equal(climbs({ climb: [face] }, nx, nz), true);
    assert.equal(climbs({ climb: [face] }, -nx, -nz), false);
  }
  assert.equal(climbs({}, 0, 1), false);
});

test("hang, stand and pull-up poses sit on the gripped face", () => {
  const hang = hangPose(block(), 0, 1, 0.5, body), stand = standPose(block(), 0, 1, 0.5, body);
  assert.ok(near(hang.x, 0.5) && near(hang.y, 3.2 - 1.4 + 0.58) && near(hang.z, -4 + 0.321));
  assert.ok(near(stand.x, 0.5) && near(stand.y, 3.2 + 0.58 + 0.002) && near(stand.z, -4 - 0.37));
  const west = hangPose(block(), -1, 0, -6, body);
  assert.ok(near(west.x, -2 - 0.321) && near(west.z, -6));
  assert.deepEqual(mantlePose(hang, stand, 0), hang);
  const turn = mantlePose(hang, stand, 0.6);
  assert.ok(near(turn.y, stand.y) && near(turn.z, hang.z));
  assert.deepEqual(mantlePose(hang, stand, 1), stand);
  assert.deepEqual(faceSpan(block(), 0, 1, body), { min: -2 + 0.32, max: 2 - 0.32 });
  assert.deepEqual(climbFeet(block()), { min: 0 - 1.4, max: 3.2 - 1.4 });
});

test("an edge is caught only between 1.15 and 1.65 above the feet", () => {
  const boxes = [floor, block()];
  assert.ok(grab(boxes, 1.8));
  assert.ok(grab(boxes, 3.2 - 1.65));
  assert.equal(grab(boxes, 3.2 - 1.66), null);
  assert.equal(grab(boxes, 3.2 - 1.15), null);
  assert.equal(grab(boxes, 1.8, 2.1), null, "past the corner there is nothing to stand on");
});

test("Pip never hangs with his boots near the ground: the edge must be 2.0 up", () => {
  assert.ok(grab([floor, block(2.0)], 0.6));
  assert.equal(grab([floor, block(1.99)], 0.6), null);
});

test("a narrow marked face still has a usable centre along its span", () => {
  assert.deepEqual(faceSpan(box(-0.1, 0, -8, 0.1, 6, -4), 0, 1, body), { min: 0, max: 0 });
});

test("no catch where the pull-up is blocked or the ledge is too thin to stand on", () => {
  assert.equal(grab([floor, block(), box(-2, 3.2, -5, 2, 4.2, -4)], 1.8), null, "a crate on the edge");
  assert.equal(grab([floor, block(), box(-2, 3.0, -4, 2, 3.5, -3)], 1.8), null, "a slab over the hang");
  assert.equal(grab([floor, box(-2, 2.9, -4.3, 2, 3.2, -4)], 1.8), null, "a shelf 0.3 deep");
  assert.ok(grab([floor, box(-2, 2.9, -4.4, 2, 3.2, -4)], 1.8), "a shelf 0.4 deep");
  const hang = hangPose(block(), 0, 1, 0, body), stand = standPose(block(), 0, 1, 0, body);
  assert.equal(canMantle([floor, block()], hang, stand, body), true);
  assert.equal(fits(hang, [floor, block()], body), true);
  assert.equal(fits({ ...hang, z: -4 }, [floor, block()], body), false);
});

test("opposing squeeze blockers require a clear escape along another axis", () => {
  const boxes = [floor, box(-2, 0, -0.65, -0.1, 6, 0.65), box(0.1, 0, -0.65, 2, 6, 0.65)];
  const centre = { x: 0, y: 2, z: 0 };
  assert.equal(fits(centre, boxes, body), false);
  const clear = resolveClearPose(centre, boxes, body);
  assert.ok(clear);
  assert.equal(clear.x, centre.x);
  assert.ok(near(clear.z, -0.65 - body.halfX - body.gap));
  assert.ok(fits(clear, boxes, body));
});

test("a mover pushing after release can separate Pip by at most one body height", () => {
  // Translating the same squeeze can round the exit distance just above 1.16.
  for (const x of [0, 10, -10]) {
    const centre = { x, y: 2, z: 0 };
    // After release there is no pre-carry pose. The nearest exit is the +x face.
    const push = (edge: number) => resolveClearPose(centre, [box(x - 4, 0, -4, x + edge, 6, 4)], body);
    const clear = push(0.839); // 0.839 + half-width + gap = 1.16
    assert.ok(clear && near(clear.x - x, 2 * body.halfY), `at x=${x}`);
    assert.equal(push(0.84), null);
  }
});
