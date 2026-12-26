import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import {
  claimOutput,
  verifyCapture,
  verifyFrames,
  digest,
  uniqueBytes,
  openingFiles,
  casesFor,
} from "./review.mjs";

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), "skykeep-review-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("candidate identity rejects stale art, fallback, errors and missing or duplicate frames", () => {
  const hash = "ab".repeat(32);
  const good = {
    sha: "ca".repeat(20),
    expected: hash,
    observed: hash,
    hero: "craft",
    keep: "illustrated",
    errors: [],
    frames: ["start.png", "turn.png"],
    required: ["start.png", "turn.png"],
  };
  const study = { model: "craft" };
  const delivery = { model: "production", sha256: "b".repeat(64) };
  const production = { ...good, hero: "production", heroSha256: delivery.sha256 };
  assert.throws(() => verifyCapture(good, study));
  verifyCapture(production, delivery);
  assert.throws(() => verifyCapture(good, delivery));
  assert.throws(() => verifyCapture(production, study));
  for (const heroSha256 of [undefined, "a".repeat(64)])
    assert.throws(() => verifyCapture({ ...production, heroSha256 }, delivery));
  for (const delta of [
    { sha: "" },
    { observed: "cd".repeat(32) },
    { hero: "fallback" },
    { keep: "loading" },
    { keep: "fallback" },
    { frames: [] },
    { frames: ["start.png"] },
    { frames: [...good.frames, "turn.png"] },
    { errors: ["console"] },
  ]) {
    assert.throws(() => verifyCapture({ ...production, ...delta }, delivery), JSON.stringify(delta));
  }
});
test("the on-disk frame set must contain both unmodified members of every pair", (t) => {
  const dir = scratch(t);
  const labels = ["turn", "arrival"];
  const pairs = labels.map((label) => {
    const pair = {};
    for (const suffix of ["", "-gray"]) {
      const file = "west-390x844-" + label + suffix + ".png";
      writeFileSync(join(dir, file), file);
      pair[file] = digest(file);
    }
    return { pair };
  });
  verifyFrames(dir, "west-390x844", labels, pairs);
  assert.throws(() => verifyFrames(dir, "west-390x844", labels, pairs.slice(1)));
  assert.throws(() => verifyFrames(dir, "west-390x844", labels, [...pairs, pairs[1]]));
  writeFileSync(join(dir, "west-390x844-turn-gray.png"), "changed");
  assert.throws(() => verifyFrames(dir, "west-390x844", labels, pairs), /turn-gray/);
});

test("case and output selection reject unknown cases and existing evidence, even empty folders", (t) => {
  const out = join(scratch(t), "run");
  assert.equal(claimOutput(out), out);
  assert.throws(() => claimOutput(out), /exist/i);
  assert.throws(() => casesFor(""), /case/i);
  assert.throws(() => casesFor("not-a-case"), /case/i);
  assert.deepEqual(casesFor("all"), ["west", "gates", "return", "roof", "practice"]);
});
test("the opening budget includes a fourth import and deduplicates identical bytes", (t) => {
  const dir = scratch(t);
  const basin = fileURLToPath(new URL("../../src/game/art/assets/basin.glb", import.meta.url));
  const extra = join(dir, "fourth.webp");
  writeFileSync(extra, Buffer.alloc(8927, 127));
  assert.equal(uniqueBytes([basin, basin]), 192528);
  const yard = fileURLToPath(new URL("../../src/game/art/assets/packed-earth.webp", import.meta.url));
  const original = openingFiles().filter((file) => file !== yard);
  assert.equal(uniqueBytes(original), 491074);
  assert.equal(uniqueBytes([...original, extra]), 500001);
  assert.ok(openingFiles().includes(yard), "also count the embedded yard painting");
  assert.equal(uniqueBytes(openingFiles()), uniqueBytes([...original, yard]));
  const entry = join(dir, "opening.ts");
  writeFileSync(entry, "import detail from './fourth.webp?url';");
  assert.deepEqual(openingFiles(entry), [extra]);
  writeFileSync(entry, "import detail from './fourth.webp?inline';");
  assert.deepEqual(openingFiles(entry), [extra]);
});
