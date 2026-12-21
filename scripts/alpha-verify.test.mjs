import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { canShareChecks } from "./alpha-checks.mjs";

const wrappers = {
  test: "npm run test:scripts && npm run test:lib && npm run test:game",
  "verify:game": "node scripts/game-verify.mjs",
};

test("additional commands and npm lifecycle hooks require the full wrappers", () => {
  for (const override of [
    { test: wrappers.test + " && npm run extra" },
    { "verify:game": "node another-check.mjs" },
    { pretest: "node setup.mjs" },
    { posttest: "node extra.mjs" },
    { "preverify:game": "node prep.mjs" },
    { "postverify:game": "node extra.mjs" },
  ]) {
    assert.equal(canShareChecks({ ...wrappers, ...override }), false);
  }
});

// Exercise the actual runner and npm lifecycle in a tiny, offline Git checkout.
// Only the expensive application commands and browser are fixtures.
function verify(t, fail = "", env = {}) {
  const root = mkdtempSync(join(tmpdir(), "starstep-verify-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (file, text) => writeFileSync(join(root, file), text);
  const childEnv = {
    ...process.env,
    FAIL_STEP: fail,
    npm_config_offline: "true",
    npm_config_audit: "false",
    STARSTEP_QA_PORT: "",
    CHECK_PAIR: "",
    ...env,
  };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete childEnv[key];
  const git = (...args) => execFileSync("git", args, { cwd: root, env: childEnv, stdio: "pipe" });
  mkdirSync(join(root, "scripts"));
  mkdirSync(join(root, "browser"));
  put(".gitignore", "artifacts/\nnode_modules/\n");
  for (const name of ["game-verify.mjs", "with-app-env.mjs"]) {
    copyFileSync(new URL(name, import.meta.url), join(root, "scripts", name));
  }
  put(
    "scripts/alpha-browser.mjs",
    `
    import { writeFileSync, existsSync } from "node:fs";
    import { setTimeout as delay } from "node:timers/promises";
    const mode = process.argv.includes("--production") ? "preview" : "dev";
    const dir = process.env.STARSTEP_QA_DIR;
    console.log(mode);
    if (process.env.CHECK_PAIR) {
      writeFileSync(dir + "/" + mode, "");
      const other = dir + (mode === "preview" ? "/dev" : "/preview");
      for (let i = 0; i < 100 && !existsSync(other); i++) await delay(20);
      if (!existsSync(other)) process.exit(1);
    }
  `,
  );
  const browser = { name: "playwright", version: "1.0.0", bin: { playwright: "cli.js" } };
  put("browser/package.json", JSON.stringify(browser));
  put("browser/cli.js", '#!/usr/bin/env node\nconsole.log("installed", ...process.argv.slice(2));');
  chmodSync(join(root, "browser/cli.js"), 0o755);
  const dependencies = { playwright: "file:browser" };
  put(
    "package-lock.json",
    JSON.stringify({
      lockfileVersion: 3,
      packages: {
        "": { dependencies },
        browser,
        "node_modules/playwright": { resolved: "browser", link: true },
      },
    }),
  );
  put(
    "step.mjs",
    `
    import { appendFileSync } from "node:fs";
    const step = process.env.npm_lifecycle_event;
    appendFileSync(process.env.STARSTEP_QA_DIR + "/calls.txt", step + "\\n");
    console.log("executed " + step);
    if (step === process.env.FAIL_STEP) process.exit(1);
  `,
  );
  const scripts = { ...wrappers };
  for (const step of ["typecheck", "lint", "test:scripts", "test:lib", "test:game", "build"]) {
    scripts[step] = "node step.mjs";
  }
  git("init", "-q");
  put("package.json", JSON.stringify({ private: true, scripts, dependencies }));
  git("add", ".");
  git(
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.invalid",
    "-c",
    "commit.gpgSign=false",
    "commit",
    "-qm",
    "fixture",
  );
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("alpha-verify.mjs", import.meta.url))],
    {
      cwd: root,
      encoding: "utf8",
      timeout: 60000,
      env: childEnv,
    },
  );
  const dir = result.stdout.match(/^Evidence: (.+)$/m)?.[1];
  assert.ok(dir, result.error?.message || result.stderr || result.stdout);
  const read = (file) => readFileSync(join(dir, file), "utf8");
  const summary = JSON.parse(read("summary.json"));
  const checks = Object.fromEntries(summary.checks.map((c) => [c.name, c]));
  assert.equal(summary.checkoutUnchanged, true, git("status", "--porcelain").toString());
  assert.equal(checks.install.status, "pass", read("install.log"));
  assert.equal(checks["browser-install"].status, "pass", read("browser-install.log"));
  return {
    code: result.status,
    checks,
    summary,
    read,
    calls: read("calls.txt").trim().split("\n"),
  };
}

test("alpha runs shared checks once and keeps both complete logs", (t) => {
  const { code, summary, read, calls } = verify(t, "", {
    CHECK_PAIR: availableParallelism() >= 16 ? "yes" : "",
  });
  assert.equal(code, 0, JSON.stringify(summary.checks));
  assert.equal(summary.passed, true);
  assert.deepEqual(calls.sort(), [
    "build",
    "lint",
    "test:game",
    "test:lib",
    "test:scripts",
    "typecheck",
  ]);
  for (const step of ["test:scripts", "test:lib", "test:game"])
    assert.ok(read("test.log").includes("executed " + step));
  for (const step of ["typecheck", "test:lib", "test:game"])
    assert.ok(read("game.log").includes("executed " + step));
  assert.ok(read("game.log").includes(summary.sha));
  assert.match(read("browser-dev.log"), /dev/);
  assert.match(read("browser-production.log"), /preview/);
});

test("a failed script suite leaves the library and game results in the same test log", (t) => {
  const { code, checks, read, calls } = verify(t, "test:scripts");
  assert.equal(code, 1);
  assert.equal(checks.test.status, "fail");
  assert.equal(checks.game.status, "pass");
  assert.match(read("test.log"), /executed test:game/);
  assert.equal(calls.filter((step) => step === "test:lib").length, 1);
});

test("a failed shared library check fails both gates and still exercises the game", (t) => {
  const { code, checks, calls } = verify(t, "test:lib");
  assert.equal(code, 1);
  assert.equal(checks.test.status, "fail");
  assert.equal(checks.game.status, "fail");
  assert.equal(calls.filter((step) => step === "test:lib").length, 1);
  assert.ok(calls.includes("test:game"));
});

test("a failed build blocks only the production preview", (t) => {
  const { code, checks } = verify(t, "build");
  assert.equal(code, 1);
  assert.equal(checks.build.status, "fail");
  assert.equal(checks["browser-dev"].status, "pass");
  assert.equal(checks["browser-production"].status, "blocked");
});
