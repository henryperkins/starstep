import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3, Vector4 } from "three";
import { CLIMB_TUNE, mantlePose } from "@/game/climb";
import { buildIntegratedContext } from "@/game/content/review-context";
import { courseFixture } from "@/game/m2-test-fixture";
import { CONTACT_TUNE, TUNE } from "@/game/sim";
import { timberLip } from "./palm.ts";

test("A caught lip stays at the same height under both paws, behind the deck the eye remains clear", t => {
  const { sim, input } = courseFixture("meadow", undefined, buildIntegratedContext());
  t.after(() => input.dispose());
  const p = sim.player, v = new Vector4(), eye = new Vector3();
  assert.equal(timberLip(v, p, eye), undefined);
  for (const [nx, nz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const d = TUNE.halfX + CONTACT_TUNE.separation;
    const hang = { x: nx * d, y: 3 + TUNE.halfY - CLIMB_TUNE.hangFeet, z: nz * d };
    const stand = { x: 0, y: 3 + TUNE.halfY + CONTACT_TUNE.ledgeSeparation, z: 0 };
    p.wallX = nx; p.wallZ = nz; p.grounded = false;
    for (const action of ["ledge", "mantle", "lower"] as const) {
      p.action = action;
      for (const phase of action === "ledge" ? [0] : [0, .1, .25, .4, .5, 1]) {
        p.actionT = CLIMB_TUNE.mantleSeconds * (action === "lower" ? 1 - phase : phase);
        Object.assign(p.pos, mantlePose(hang, stand, phase));
        const r = timberLip(v, p, eye.set(nx * 4, 6, nz * 4));
        if (phase >= .45) { assert.equal(r, undefined); continue; }
        assert.ok(r && Math.hypot(r.x, r.y - 3, r.z) < 1e-6);
        if (phase < .27) assert.equal(r.w, 1);
        else assert.ok(r.w > 0 && r.w < 1);
        assert.equal(timberLip(v, p, eye.set(-nx * 4, 6, -nz * 4))?.w, 0);
        if (phase < .27) assert.equal(timberLip(v, p, eye.set(-nx, 7, -nz))?.w, 1);
        assert.equal(timberLip(v, p, eye.set(nx * 4, 2, nz * 4))?.w, 0);
      }
    }
  }
});
