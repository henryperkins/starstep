import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { movedAfterRetry, runM2UiChecks } from "./m2-ui-check.mjs";

test("Retry save accepts a fresh run after Smart Follow turns west", () => {
  const start = { mode: "play", course: "keep", grounded: true, x: -9.61, z: 14.38, action: "idle" };
  const run = { ...start, action: "run", x: -10.20, z: 14.35 };
  assert.equal(movedAfterRetry(start, run), true);
  assert.equal(movedAfterRetry(start, { ...run, x: start.x, z: 13.9 }), true);
  for (const other of [
    { x: -9.7 }, { grounded: false }, { action: "idle" }, { course: "meadow" }, { mode: "pause" },
  ]) assert.equal(movedAfterRetry(start, { ...run, ...other }), false);
});

test("an interrupted UI suite retains the earlier failure and identifies the unfinished case", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "starstep-m2-ui-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  let calls = 0;
  const browser = {
    async newContext() {
      if (++calls === 2) throw Error("interrupted");
      return {
        newPage: async () => ({
          setDefaultTimeout() {}, on() {}, async screenshot() {},
          async addInitScript() { throw Error("first case failed"); },
        }),
        async close() {},
      };
    },
  };
  await assert.rejects(runM2UiChecks({ browser, dir, origin: "http://localhost", mode: "dev" }), /interrupted/);
  const report = JSON.parse(readFileSync(join(dir, "m2-ui-summary.json"), "utf8"));
  assert.equal(report.complete, false);
  assert.equal(report.passed, false);
  assert.equal(report.mode, "dev");
  assert.equal(report.journeys, false);
  assert.equal(report.studies, false);
  assert.equal(report.accelerated, false);
  assert.equal(report.running, "loading-and-title");
  assert.equal(report.scenarios.length, 1);
  assert.equal(report.scenarios[0].name, "meadow-c2-damage-respawn");
  assert.equal(report.scenarios[0].passed, false);
  assert.match(report.scenarios[0].error, /first case failed/);
  assert.ok(report.scenarios[0].elapsedMs >= 0);
});
