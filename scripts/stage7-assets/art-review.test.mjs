import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { artReviewPending, inventoryLock, pins, repo } from "./catalog.mjs";

const hash = (text) => createHash("sha256").update(text).digest("hex");
const reviewed = {
  "src/game/render.ts": hash("draw\n"),
  "src/game/art/sky.ts": hash("sky\n"),
};
const matching = { "src/game/render.ts": "draw\n", "src/game/art/sky.ts": "sky\n" };

function checkout(t, files) {
  const root = mkdtempSync(join(tmpdir(), "starstep-art-review-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

test("no review is pending when the files match, whatever their line endings", (t) => {
  const root = checkout(t, {
    ...matching,
    "src/game/render.ts": "draw\r\n",
    "src/game/art/sky.test.ts": "tests are not art\n",
    "src/game/art/shims.d.ts": "nor are type shims\n",
  });
  assert.equal(artReviewPending(root, reviewed), false);
});

test("a changed, deleted or added art file leaves a review pending and is named", (t) => {
  const { "src/game/render.ts": _, ...withoutRenderer } = matching;
  for (const [files, path] of [
    [{ ...matching, "src/game/render.ts": "draw more\n" }, "src/game/render.ts"],
    [withoutRenderer, "src/game/render.ts"],
    [{ ...matching, "src/game/art/rain.ts": "rain\n" }, "src/game/art/rain.ts"],
    [{ ...matching, "src/game/art/assets/rain.webp": "rain" }, "src/game/art/assets/rain.webp"],
  ]) {
    assert.equal(
      artReviewPending(checkout(t, files), reviewed),
      "art review pending: 1 changed or new file(s), e.g. " + path,
    );
  }
});

test("the lockfile counts as reviewed exactly when the inventory accepts it", (t) => {
  const path = "package-lock.json";
  const root = checkout(t, {});
  copyFileSync(join(repo, path), join(root, path));
  const signed = pins.gameFiles[path];
  assert.equal(
    artReviewPending(root, { [path]: signed }) === false,
    inventoryLock(root, path, signed).verified,
  );
});
