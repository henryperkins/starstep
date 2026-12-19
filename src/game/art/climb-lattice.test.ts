// src/game/art/climb-lattice.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { latticeGeometry } from "@/game/art/climb-lattice";
import { plat, type Solid } from "@/game/levels";

test("a lattice covers each climbable face, stands just proud of it and marks nothing else", () => {
  const plain = plat(0, 3, 0, 4, 4, 3, "stone");
  assert.equal(latticeGeometry([plain]), null);
  const trellis: Solid = { ...plat(-21, 6.4, 3.8, 3, 2.4, 6.4, "wood"), climb: ["+z"] };
  const geometry = latticeGeometry([plain, trellis])!;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const e = 1e-4;                                                     // geometry stores 32-bit floats
  assert.ok(min.z >= 5 - e && max.z <= 5 + 0.12, "on the south face");
  assert.ok(min.x >= -22.5 - e && max.x <= -19.5 + e && min.y >= -e && max.y <= 6.4 + e, "inside the face");
  assert.ok(max.x - min.x > 2.4 && max.y - min.y > 5.4, "it spans the face");
  const two = latticeGeometry([{ ...trellis, climb: ["+z", "-x"] }])!;
  two.computeBoundingBox();
  assert.ok(two.boundingBox!.min.x < -22.5 && two.boundingBox!.min.x >= -22.62);
});
