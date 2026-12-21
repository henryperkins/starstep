import assert from "node:assert/strict";
import test from "node:test";
import { observedAssets, sha } from "./m3-evidence.mjs";
import { requirePasses, stageNames, studyVerdict, testCounts, browserCases, profileCheck, verificationEnvironment } from "./m3-verify.mjs";

const success = () => stageNames.map(name => ({ name, status: "pass" }));
const exception = { name: "production-import", status: "skipped (study-pip override)" };

test("D18 retains a failed M2 baseline even when every current-candidate check succeeds", () => {
  const checks = success();
  assert.ok(checks.some(c => c.name === "baseline"));
  assert.ok(checks.some(c => c.name === "d11-tests"));
  assert.ok(checks.some(c => c.name === "mixed"));
  assert.ok(checks.some(c => c.name === "browser"));
  studyVerdict([...checks, exception]);
  for (const item of checks) {
    assert.throws(() => studyVerdict([...checks.filter(c => c !== item), exception]));
    for (const status of ["fail", "blocked", "skipped", "skipped (study-pip override)", undefined]) {
      assert.throws(() => studyVerdict([...checks.map(c => c === item ? { ...c, status } : c), exception]));
    }
  }
  assert.throws(() => studyVerdict(checks));
  assert.throws(() => studyVerdict([...checks, { ...exception, status: "pass" }]));
  assert.throws(() => studyVerdict([...checks, exception, checks[0]]));
  assert.throws(() => requirePasses([{ name: "lint", status: "blocked" }], ["lint"]));
  assert.throws(() => requirePasses([], ["browser-m1"]));
});

test("D18 requires both browser modes, every journey and the ordinary production control", () => {
  const full = browserCases.map(name => ({ name, status: "pass" }));
  assert.equal(full.length, 27);
  for (const name of ["dev/crown-interruption", "integrated/crown-interruption",
    "dev/mixed", "integrated/no-reds", "integrated/no-mastery",
    "dev/completionist", "integrated/lost", "dev/written", "dev/rollback", "integrated/rollback", "m2/ordinary"]) {
    assert.throws(() => requirePasses(full.filter(c => c.name !== name), browserCases));
  }
  requirePasses(full, browserCases);
});

test("D18 rejects empty and partial TAP reports including skips", () => {
  const pass = "TAP version 13\n1..7\n# tests 7\n# suites 1\n# pass 7\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n";
  assert.deepEqual(testCounts(pass + pass, 2), [7, 7]);
  for (const invalid of ["", pass + pass, pass.slice(0, -10), pass.replace("pass 7", "pass 6"),
    pass.replace("skipped 0", "skipped 1"), pass.replace("todo 0", "todo 1"), pass.replaceAll("7", "0")]) {
    assert.throws(() => testCounts(invalid, 1));
  }
});

test("O07 study permission cannot be silently applied to production Pip or another M2 revision", () => {
  const study = "818a15d210df061628972b24aa0c5ea58cad14a0";
  profileCheck("study", study);
  assert.throws(() => profileCheck("study", "1".repeat(40)));
  assert.throws(() => profileCheck("production", study), /O06/);
  assert.throws(() => profileCheck("anything", study));
});

test("a fallback, missing request, unrelated host, altered bytes or cancellation alone cannot verify a bound asset", () => {
  const origin = "http://127.0.0.1:12345";
  const hero = { path: "study/pip-craft.glb", sha256: sha("Pip"), bytes: 3 };
  const module = { path: "art/ring.ts", sha256: sha("source") };
  const urls = ["/assets/pip-craft-A.glb", "/assets/ring-B.js"];
  const inventory = urls.map((path, i) => ({ path, bytes: i === 0 ? 3 : 4, brotli: 2 }));
  const observed = urls.map(path => [origin + path, 200, 100]);
  const bytes = path => Buffer.from(path === urls[0] ? "Pip" : "code");
  const check = (sources, data, read = bytes) => observedAssets(sources, { files: inventory }, origin, data, read);
  const result = check([hero, module], [[observed[0][0], 0, 0], ...observed]);
  assert.deepEqual(result.map(a => a.path), urls);
  assert.deepEqual(result.map(a => a.sha256), [sha("Pip"), sha("code")]);
  for (const sample of [[], [[observed[0][0], 0, 0]], [[observed[0][0], 404, 100]],
    [["https://example.invalid" + urls[0], 200, 100]]]) assert.throws(() => check([hero], sample));
  assert.throws(() => check([hero], observed, () => Buffer.from("bad")));
  assert.throws(() => check([{ ...hero, path: "study/missing.glb" }], observed));
});

test("D18 runs the extension injector tests with the ordinary build defaults and keeps browser overrides local", () => {
  const server = Object.freeze({ VITE_GROK_EXTENSIONS: "0", VITE_AUTH_ENABLED: "false", STARSTEP_QA_DIR: "old" });
  const gate = verificationEnvironment(server, "local-run");
  assert.equal(gate.STARSTEP_D18_RUN, "local-run");
  assert.equal(gate.STARSTEP_D18_STUDY, "1");
  assert.equal(gate.VITE_GROK_EXTENSIONS, "1");
  assert.equal(gate.VITE_AUTH_ENABLED, undefined);
  assert.equal(gate.STARSTEP_QA_DIR, undefined);
  assert.equal(server.VITE_GROK_EXTENSIONS, "0");
  assert.equal(server.VITE_AUTH_ENABLED, "false");
});

test("M3 production requires the exact observed public hero, even beside a hashed study file", () => {
  const origin = "http://127.0.0.1:8081";
  const hero = { path: "public/assets/hero/pip.glb", sha256: sha("Pip"), bytes: 3 };
  const path = "/assets/hero/pip.glb", other = "/assets/pip-craft-B.glb";
  const files = [path, other].map(p => ({ path: p, bytes: 3 }));
  const check = (url, status = 200, bytes = "Pip") =>
    observedAssets([hero], { files }, origin, [[origin + url, status, 357]], () => Buffer.from(bytes));
  assert.equal(check(path)[0].source, hero.path);
  assert.throws(() => check(other));
  assert.throws(() => check(path, 404));
  assert.throws(() => check(path, 200, "bad"));
});
