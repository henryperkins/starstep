#!/usr/bin/env node
// Independent of the release review. Start only our own loopback servers.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { verifyPreview } from "./build-proof.mjs";
import { git, localEnv, serve } from "./integrated-build.mjs";
import { projectRoot } from "./with-app-env.mjs";

const checkout = projectRoot();
const candidate = { checkout, sha: git(checkout, "rev-parse", "HEAD") };
const proof = verifyPreview(checkout);
const shots = join(checkout, "screenshots");
mkdirSync(shots, { recursive: true });
const dir = mkdtempSync(join(shots, "integrated-"));
console.log(JSON.stringify({ dir, digest: proof.digest, revision: candidate.sha }));
for (const kind of ["dev", "integrated"]) {
  const server = await serve(candidate, kind, dir);
  try {
    const args = ["scripts/browser-smoke.mjs", server.origin + "/", join(dir, kind + ".png")];
    if (kind === "integrated") args.push("--baseline", join(dir, "dev.json"));
    const { stdout } = await promisify(execFile)(process.execPath, args, {
      env: { ...localEnv(candidate), BROWSER_SMOKE_TIMEOUT_MS: "90000" },
      cwd: checkout, windowsHide: true, timeout: 240000,
    });
    console.log(stdout);
    const result = JSON.parse(readFileSync(join(dir, kind + ".json"), "utf8"));
    assert.equal(result.url, server.origin + "/");
    assert.deepEqual(result.brandWarnings, []);
    if (kind === "integrated") assert.equal(result.divergesFromBaseline, false, result.baselineReasons?.join("\n"));
    for (const view of ["desktop", "mobile"]) {
      const v = result.viewports[view];
      assert.ok(v.hasCanvas && v.bodyTextLen > 0 && !v.horizontalOverflow);
      assert.equal(v.status, 200);
      assert.deepEqual(v.consoleErrors, []);
      assert.deepEqual(v.pageErrors, []);
      assert.ok(statSync(v.screenshot).size > 2000);
    }
  } finally {
    await server.stop();
  }
}
assert.deepEqual(verifyPreview(checkout), proof);
