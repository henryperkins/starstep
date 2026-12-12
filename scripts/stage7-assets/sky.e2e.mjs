import assert from "node:assert/strict";
import test from "node:test";
import { skyAudit } from "./sky.mjs";
import { loadInventoryInputs } from "./catalog.mjs";

test("regenerate the archived study digest and check its real local cold response against the M2 texture line", async () => {
  const { review } = loadInventoryInputs();
  const scenario = review.gaps.find((g) => g.handle === "M2-G02").sky;
  const r = await skyAudit({ art: process.env.STARSTEP_ART });
  assert.equal(r.sha256, scenario.rasterSha256);
  assert.deepEqual(r.dimensions, [2048, 1024]);
  assert.equal(r.rawBytes, 357183);
  assert.equal(r.runs.length, 3);
  for (const run of r.runs) {
    assert.equal(run.decoded, r.rawBytes);
    assert.equal(run.encoded, r.gzip9);
    assert.ok(run.transfer >= run.encoded);
  }
  assert.equal(r.gzip9, scenario.localGzipBytes);
});
