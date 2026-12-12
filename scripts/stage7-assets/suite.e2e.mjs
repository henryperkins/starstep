// Explicit offline suite with the isolated Khronos and JPEG dependencies installed.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { digest } from "./manifest.mjs";
import { suite } from "./suite.mjs";
import { controls } from "./controls.mjs";
import { invalid } from "./invalid-fixtures.mjs";

test("all exported fixtures are reproducible and checked with Khronos and the Pip contract", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "starstep-fixtures-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = await suite({ out: dir });
  assert.equal(result.ok, true);
  assert.equal(result.passed, controls.length);
  assert.equal(result.rejected, invalid.length);
  assert.ok(result.standardOnlyPasses > 0);
  const rerun = await suite();
  assert.deepEqual(result, rerun);
  for (const c of result.cases) {
    const buffer = readFileSync(join(dir, c.file));
    assert.equal(digest(buffer), c.sha256);
    assert.ok(c.standards.version);
    if (c.expected === "pass") {
      assert.equal(c.standards.numErrors, 0);
      assert.equal(c.standards.numWarnings, 0);
      assert.equal(c.measurements.usableClips, 18);
    } else assert.ok(c.findings.some((f) => f.code === c.expected));
  }
});
