import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

const run = (args, env = {}) => spawnSync(process.execPath,
  ["--experimental-strip-types", "--import", "./scripts/game-test-register.mjs", "scripts/course-check.mjs", ...args],
  { encoding: "utf8", env: { ...process.env, VITE_STARSTEP_REVIEW_STAGE: "", VITE_STARSTEP_REVIEW_ART: "", ...env } });

test("a review check names a known stage and treatment", () => {
  const stage = run(["--review", "integrated", "--art", "graybox"]);
  assert.notEqual(stage.status, 0);
  assert.match(stage.stderr, /review stage/);
  const art = run(["--review", "ring", "--art", "photo"]);
  assert.notEqual(art.status, 0);
  assert.match(art.stderr, /review treatment/);
  const usage = run(["--review", "ring"]);
  assert.notEqual(usage.status, 0);
  assert.match(usage.stderr, /--review <ring\|ember\|crown> --art <graybox\|illustrated>/);
});

test("a review check refuses build inputs that disagree with its flags", () => {
  const stage = run(["--review", "ring", "--art", "graybox"], { VITE_STARSTEP_REVIEW_STAGE: "ember", VITE_STARSTEP_REVIEW_ART: "graybox" });
  assert.notEqual(stage.status, 0);
  assert.match(stage.stderr, /VITE_STARSTEP_REVIEW_STAGE/);
  const art = run(["--review", "ring", "--art", "graybox"], { VITE_STARSTEP_REVIEW_STAGE: "ring", VITE_STARSTEP_REVIEW_ART: "illustrated" });
  assert.notEqual(art.status, 0);
  assert.match(art.stderr, /VITE_STARSTEP_REVIEW_ART/);
});

test("the default check stays the signed M2 check and rejects review build inputs", () => {
  const m2 = run([]);
  assert.equal(m2.status, 0, m2.stderr);
  const report = JSON.parse(m2.stdout.slice(m2.stdout.indexOf("{")));
  assert.equal(report.ok, true);
  assert.equal(report.totalCrests, 11);
  assert.deepEqual(report.reachable, ["keep", "meadow", "clouds", "ember"]);
  const flagged = run([], { VITE_STARSTEP_REVIEW_STAGE: "ring", VITE_STARSTEP_REVIEW_ART: "graybox" });
  assert.notEqual(flagged.status, 0);
  assert.match(flagged.stderr, /VITE_STARSTEP_REVIEW/);
});
