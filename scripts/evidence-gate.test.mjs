import assert from "node:assert/strict";
import test from "node:test";
import { requirePasses, testCounts, browserCases, requiredTests, verifyTests } from "./evidence-gate.mjs";

test("require both browser modes and every journey without duplicate evidence", () => {
  const results = browserCases.map(name => ({ name, status: "pass" }));
  assert.equal(browserCases.length, 28);
  requirePasses(results, browserCases);
  for (const row of results) {
    assert.throws(() => requirePasses(results.filter(c => c !== row), browserCases));
    assert.throws(() => requirePasses([...results, row], browserCases));
    assert.throws(() => requirePasses(results.map(c => c === row ? { ...c, status: "skip" } : c), browserCases));
  }
});

test("the gate rejects empty and partial TAP reports including skips", () => {
  const pass = "TAP version 13\n1..7\n# tests 7\n# suites 1\n# pass 7\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n";
  assert.deepEqual(testCounts(pass + pass, 2), [7, 7]);
  for (const invalid of ["", pass + pass, pass.slice(0, -10), pass.replace("pass 7", "pass 6"),
    pass.replace("skipped 0", "skipped 1"), pass.replace("todo 0", "todo 1"), pass.replaceAll("7", "0")]) {
    assert.throws(() => testCounts(invalid, 1));
  }
});

test("counts alone cannot certify a run missing a named regression", () => {
  const summary = "# tests 1\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n";
  const lines = requiredTests.map((title, i) => "ok " + (i + 1) + " - " + title + "\n");
  const full = lines.join("") + summary.repeat(3);
  assert.deepEqual(verifyTests(full), [1, 1, 1]);
  for (const line of lines) assert.throws(() => verifyTests(full.replace(line, "")), /Missing test/);
});
