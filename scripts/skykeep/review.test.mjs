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
  openingBudget,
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
test("the opening counts the basin, lawn, stone, yard, school, valley and plants once per unique file", () => {
  const asset = (name) => fileURLToPath(new URL("../../src/game/art/assets/" + name, import.meta.url));
  const files = openingFiles();
  for (const name of ["basin.glb", "greensward.webp", "stonework.webp", "packed-earth.webp", "courier.webp", "blue-valley.webp", "post-garden.webp"])
    assert.ok(files.includes(asset(name)), "missing opening art " + name);
  assert.equal(uniqueBytes([asset("basin.glb"), asset("basin.glb")]), 192528);
  assert.equal(openingBudget().used, uniqueBytes(files));
});

test("the opening allows a full decimal MB of unique art and rejects one byte over", (t) => {
  const dir = scratch(t);
  const entry = join(dir, "opening.ts");
  const extra = join(dir, "detail.webp");
  writeFileSync(entry, [
    "import model from './model.glb?url';",
    "import tile from './detail.webp?inline';",
    "import reused from './same.glb?url';",
  ].join("\n"));
  const model = Buffer.alloc(600_000, 127);
  writeFileSync(join(dir, "model.glb"), model);
  writeFileSync(join(dir, "same.glb"), model);
  writeFileSync(extra, Buffer.alloc(400_000, 42));
  const files = openingFiles(entry);
  assert.deepEqual(files, [join(dir, "model.glb"), extra, join(dir, "same.glb")]);
  assert.deepEqual(openingBudget(files), { used: 1_000_000, limit: 1_000_000, remaining: 0 });
  writeFileSync(extra, Buffer.alloc(400_001, 42));
  assert.throws(() => openingBudget(files), /1000001.*1000000/);
});
