import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { quickTests, verificationPlan } from "./qa-plan.mjs";
import { buildInputs, inputDigest, lastPass, simulationInputs } from "./qa-inputs.mjs";

const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));

test("Quick selects companion and system tests without exhaustive journeys or a build", () => {
  const files = quickTests(["src/game/camera.ts", "src/game/foo.test.ts", "src/game/m3-replay.ts", "scripts/desktop-soak/checks.mjs"],
    ["src/game/foo.test.ts", "scripts/desktop-soak/checks.test.mjs", "src/game/m3-replay.test.ts", "src/game/campaign-freeze.release.ts"]);
  assert.ok(files.includes("src/game/foo.test.ts"));
  assert.ok(files.includes("src/game/tests/controls/camera.test.ts"));
  assert.ok(files.includes("src/game/tests/runtime/m3-persistence.test.ts"));
  assert.ok(!files.some(file => /release|freeze|m3-replay|desktop-soak/.test(file)));
  assert.equal(files.length, new Set(files).size);
  assert.deepEqual(verificationPlan("qa:quick", ["--quick"]), {
    checks: ["typecheck", "lint", "targeted"], certification: [], browser: null,
  });
});

test("Quick checks deferred artwork and selects budget regressions without release reviews", () => {
  const exports = quickTests(["src/game/art/assets/skykeep/hall/glass.webp"], []);
  assert.ok(exports.includes("scripts/skykeep/pack.test.mjs"));
  assert.ok(exports.includes("scripts/skykeep/review.test.mjs"));
  const meter = quickTests(["scripts/m3-browser/webgl.mjs"], []);
  assert.ok(meter.includes("scripts/art-contract.test.mjs"));
  assert.ok(meter.includes("scripts/device-harness/transfer-budget.test.mjs"));
  assert.ok(!exports.concat(meter).some(file => /release|freeze/.test(file)));
});

test("Standard and both integrated aliases use one build, one smoke and only technical checks", () => {
  const plan = verificationPlan("qa:standard", []);
  assert.equal(plan.browser, "smoke:game");
  assert.deepEqual(plan.certification, []);
  assert.equal(plan.checks.filter(step => step === "build").length, 1);
  assert.equal(new Set(plan.checks).size, plan.checks.length);
  assert.ok(plan.checks.includes("asset:check") && plan.checks.includes("test:game"));
  for (const name of ["verify:game", "verify:m3", "qa:standard"]) {
    assert.equal(scripts[name], "node scripts/game-verify.mjs");
    assert.deepEqual(verificationPlan(name, []), plan);
    assert.throws(() => verificationPlan(name, ["--release"]));
  }
  const workflow = readFileSync(new URL("../.github/workflows/integrated.yml", import.meta.url), "utf8");
  assert.match(workflow, /npm run qa:standard/);
  assert.doesNotMatch(workflow, /freeze:m3|release:art|verify:release|test:release/);
  for (const step of plan.checks) assert.doesNotMatch(scripts[step], /freeze|release|--production/);
});

test("explicit certification retains both approvals, renderer and legal completion", () => {
  const release = verificationPlan("verify:release", ["--release"]);
  assert.equal(scripts["verify:release"], "node scripts/game-verify.mjs --release");
  assert.ok(release.checks.includes("test:assets"));
  assert.deepEqual(release.certification, ["test:release", "release:art", "freeze:m3"]);
  assert.match(scripts["release:art"], /--production --manifest qa\/pip-import.json/);
  assert.match(scripts["freeze:m3"], /campaign-freeze.mjs/);
  assert.equal(release.browser, "verify:browser");
  assert.ok(!release.checks.includes("smoke:game")); // Already inside the matrix.
});

test("content reuse detects same-length edits, untracked files, corrupt cache and changes during a check", t => {
  const root = mkdtempSync(join(tmpdir(), "starstep-input-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, "vite.config.ts");
  const fingerprint = () => buildInputs(root);
  const lookup = () => lastPass(root, "test", fingerprint);
  const empty = fingerprint();
  writeFileSync(path, "first");
  assert.notEqual(fingerprint(), empty);
  const first = lookup();
  first.save({ passed: 1 });
  assert.deepEqual(lookup().hit, { passed: 1 });
  writeFileSync(path, "other");
  assert.equal(lookup().hit, undefined);
  assert.throws(() => first.save({ passed: 2 }), /Inputs changed/);
  writeFileSync(path, "first");
  writeFileSync(join(root, "node_modules/.cache/starstep/test.json"), "{");
  assert.equal(lookup().hit, undefined);
  assert.notEqual(inputDigest(root, [], "old"), inputDigest(root, [], "new"));
});

test("changes outside src invalidate the corresponding build and simulation receipts", t => {
  const root = mkdtempSync(join(tmpdir(), "starstep-external-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, simulated] of [["scripts/game-entry.mjs", true], ["scripts/sign-out-plan.mjs", false],
    ["scripts/install-page.html", false], ["docs/preproduction/specimens/field-study/paint.mjs", true]]) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, "first");
    const build = buildInputs(root), simulation = simulationInputs(root, {});
    writeFileSync(file, "other");
    assert.notEqual(buildInputs(root), build, path);
    assert.equal(simulationInputs(root, {}) !== simulation, simulated, path);
  }
});
