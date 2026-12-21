#!/usr/bin/env node
// Run from the clean campaign checkout. Both builds must be local and
// unlinked. A V1 fixture is never written to the installed player's profile.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import "./game-test-register.mjs";
import { buildStudy, git, isolated, m2Study } from "./study-build.mjs";
import { baselineReport, evidenceDirectory, identity, versions, write } from "./m3-evidence.mjs";
import { oneOrigin } from "./m3-browser/origin.mjs";

const { values } = parseArgs({ options: { m2: { type: "string" }, m3: { type: "string" } } });
assert.ok(values.m2 && values.m3, "Pass --m2 <comparison checkout> --m3 <candidate checkout>");
const old = isolated(values.m2);
const current = isolated(values.m3);
assert.equal(realpathSync(current.checkout), realpathSync(resolve(import.meta.dirname, "..")));
assert.equal(realpathSync(current.checkout), realpathSync("."));
assert.equal(old.sha, m2Study);
assert.notEqual(old.sha, current.sha);
assert.equal(git(old.checkout, "rev-parse", "HEAD:src/game/save.ts"),
  git(current.checkout, "rev-parse", "HEAD:src/game/save.ts"), "V1 writer changed");
const { cases, mixedCase } = await import("./m3-browser/mixed.mjs");
const out = evidenceDirectory(current, "mixed");
const report = { passed: false, started: new Date().toISOString(), versions: versions(),
  baseline: identity(old), candidate: identity(current), builds: {}, cases: [] };
const checkpoint = () => write(join(out, "mixed.json"), report);
let server;
try {
  const { inventory, out: baseline } = baselineReport(old, process.env.STARSTEP_D18_BASELINE);
  report.comparison = baseline;
  const entries = { m2: { candidate: old, inventory } };
  report.builds.m2 = inventory;
  checkpoint();
  for (const stage of ["integrated", "ring", "ember"]) {
    console.log("Building " + stage);
    const inventory = buildStudy(current, stage, join(out, "build-" + stage + ".log"));
    entries[stage] = { candidate: current, inventory };
    report.builds[stage] = inventory;
    checkpoint();
  }
  server = await oneOrigin(entries, out);
  report.origin = server.origin;
  for (const name of cases) {
    const folder = join(out, name);
    mkdirSync(folder);
    const status = { name, passed: false, started: new Date().toISOString() };
    try {
      const result = mixedCase({ origin: server.origin, out: folder }, name, { m2: old.sha, m3: current.sha });
      assert.equal(result.name, name);
      write(join(folder, "result.json"), result);
      status.passed = true;
    } catch (error) { status.error = error.stack; }
    status.finished = new Date().toISOString();
    report.cases.push(status);
    checkpoint();
    console.log(name, status.error ?? "pass");
  }
  const requests = readFileSync(join(out, "requests.jsonl"), "utf8").trim().split("\n").map(line => JSON.parse(line));
  assert.ok(requests.every(r => r.status === 200), "Unexpected response on the isolated origin");
  for (const kind of Object.keys(entries)) {
    assert.ok(requests.some(r => r.kind === kind && r.path === "/"));
    assert.ok(requests.some(r => r.kind === kind && r.path.endsWith(".js")));
  }
  assert.deepEqual(identity(old), report.baseline);
  assert.deepEqual(identity(current), report.candidate);
  assert.deepEqual(report.cases.filter(c => c.passed).map(c => c.name), cases);
  report.passed = true;
} catch (error) {
  report.error = error.stack;
  console.error(error);
  process.exitCode = 1;
} finally {
  await server?.close();
  report.finished = new Date().toISOString();
  checkpoint();
}
