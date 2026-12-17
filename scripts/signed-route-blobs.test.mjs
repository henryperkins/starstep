import assert from "node:assert/strict";
import { test } from "node:test";
import { compareSignedBlobs, SIGNED_FREEZE_COMMIT, SIGNED_ROUTE_FILES } from "./signed-route-blobs.mjs";

test("the six authored route modules match their blobs in the signed freeze commit", () => {
  const rows = compareSignedBlobs(SIGNED_FREEZE_COMMIT, SIGNED_ROUTE_FILES);
  assert.deepEqual(rows.map(({ path }) => path), [
    "src/game/alpha-route.ts", "src/game/roof-route.ts", "src/game/meadow-route.ts",
    "src/game/ring-route.ts", "src/game/ember-route.ts", "src/game/m2-routes.ts",
  ]);
  assert.deepEqual(rows.filter(({ same }) => !same), []);
});

test("a module edited since the signed commit is reported as different", () => {
  const [row] = compareSignedBlobs(SIGNED_FREEZE_COMMIT, ["src/game/sim.ts"]);
  assert.equal(row.same, false);
  assert.match(row.signed, /^[0-9a-f]{40}$/);
  assert.match(row.live, /^[0-9a-f]{40}$/);
});

test("an unknown commit or a missing file fails instead of passing", () => {
  assert.throws(() => compareSignedBlobs("0".repeat(40), SIGNED_ROUTE_FILES));
  assert.throws(() => compareSignedBlobs(SIGNED_FREEZE_COMMIT, ["src/game/no-such-route.ts"]));
});
