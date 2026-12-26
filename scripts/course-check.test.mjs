import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { contract } from "./build-proof.mjs";

const cwd = resolve(import.meta.dirname, "..");
function run(args = [], env = {}) {
  return spawnSync(process.execPath, ["--experimental-strip-types", "--import", "./scripts/game-test-register.mjs",
    "scripts/course-check.mjs", ...args], { cwd, encoding: "utf8", env: { ...process.env, ...env }, windowsHide: true });
}

test("ordinary course checks use all illustrated areas, real bindings and the production hero", () => {
  const { status, stdout, stderr } = run();
  assert.equal(status, 0, stderr || stdout);
  const report = JSON.parse(stdout);
  const { identity, hero } = contract(cwd);
  assert.deepEqual(report.campaign, identity);
  assert.ok(report.ok && report.totalCrests === 16 && report.saveVersion === 2);
  assert.equal(report.assets.find(a => a.file === hero.path).sha256, hero.sha256);
});

test("old stage, treatment and environment selections fail with guidance", () => {
  for (const args of [["--review","ember","--art","illustrated"],["--campaign","other"],["keep","fixture.json"]]) {
    assert.match(run(args).stderr, /Use npm run course:check/);
  }
  assert.match(run([], { VITE_STARSTEP_REVIEW_STAGE: "ring" }).stderr, /Remove VITE_STARSTEP_REVIEW_STAGE/);
});
