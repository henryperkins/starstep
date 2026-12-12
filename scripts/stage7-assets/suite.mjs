import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { controls, makeControl } from "./controls.mjs";
import { invalid } from "./invalid-fixtures.mjs";
import { specifications } from "./fixtures.mjs";
import { digest } from "./manifest.mjs";
import { inspectGlbContract } from "./glb.mjs";
import { standardReport } from "./standards.mjs";

function writeOnce(dir, path, content) {
  const file = join(dir, path);
  mkdirSync(dirname(file), { recursive: true });
  try {
    writeFileSync(file, content, { flag: "wx" });
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
    assert.equal(
      digest(readFileSync(file)),
      digest(content),
      "Use a new evidence directory. Different file exists at " + file,
    );
  }
}
export async function suite({ out } = {}) {
  const req = createRequire(import.meta.url);
  for (const dep of ["jpeg-js", "gltf-validator"]) {
    try {
      req.resolve(dep);
    } catch {
      throw Error("Run npm ci --prefix scripts/stage7-assets --ignore-scripts first.");
    }
  }
  const spec = specifications();
  const tests = [...controls.map(([name]) => [name, "pass", () => makeControl(name)]), ...invalid];
  assert.equal(tests.length, new Set(tests.map((t) => t[0])).size, "Duplicate fixture name");
  const cases = [];
  for (const [name, expected, make] of tests) {
    const buffer = make(),
      valid = expected === "pass";
    const file = (valid ? "positive/" : "negative/") + name + ".glb";
    const r = inspectGlbContract(buffer, spec),
      standards = await standardReport(buffer);
    assert.equal(r.ok, valid, file + " " + JSON.stringify(r.findings));
    assert.ok(standards.version, "Khronos validator did not run");
    if (valid) {
      assert.equal(standards.status, "passed", file + " " + JSON.stringify(standards.messages));
      assert.equal(standards.numWarnings, 0, file);
    } else
      assert.ok(
        r.findings.some((f) => f.code === expected),
        file + " did not report " + expected,
      );
    if (out) writeOnce(out, file, buffer);
    cases.push({
      file,
      bytes: buffer.length,
      sha256: digest(buffer),
      expected,
      contract: r.ok ? "passed" : "rejected",
      findings: r.findings,
      ...(valid ? { measurements: r.measurements } : {}),
      standards,
    });
  }
  const report = {
    ok: true,
    productionCertified: false,
    description:
      "Offline diagnostic triangles with synthetic channel data. Never install these files as hero.pip.",
    passed: controls.length,
    rejected: invalid.length,
    standardOnlyPasses: cases.filter(
      (c) => c.contract === "rejected" && c.standards.status === "passed",
    ).length,
    cases,
  };
  if (out) writeOnce(out, "results.json", JSON.stringify(report, null, 2) + "\n");
  return report;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { out: { type: "string" } } });
  const { ok, passed, rejected, standardOnlyPasses } = await suite(values);
  console.log(JSON.stringify({ ok, passed, rejected, standardOnlyPasses }));
}
