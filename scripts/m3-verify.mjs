#!/usr/bin/env node
// All builds, browser storage and logs are local to the two isolated QA
// checkouts. The reference may fail. Still collect independent current results.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { closeSync, existsSync, openSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { buildInventory } from "./device-harness/server.mjs";
import { checkUiPair } from "./m2-ui-pair.mjs";
import { baselineReport, evidenceDirectory, identity, json, requireIntegrated, sha, versions, write } from "./m3-evidence.mjs";
import { isolated, localEnv, m2Study, signed, studyRoot, windows } from "./study-build.mjs";
import { isMainModule } from "./with-app-env.mjs";

// These registers are intentionally independent of the scripts under test.
const m2Checks = [
  "install", "validator-install", "typecheck", "lint", "test", "game", "build", "browser-install",
  "browser-dev", "browser-production", "browser-m1", "course-check", "freeze-check", "browser-m2-camera",
  "browser-m2-ui-dev", "browser-m2-ui-production", "browser-m2-pair",
];
const mixedCases = ["migration", "after-readback", "background", "closed", "denied", "transient", "eight", "eleven"];
const routes = ["mixed", "no-reds", "no-mastery", "completionist"];
export const browserCases = ["m2/ordinary", ...["dev", "integrated"].flatMap(mode =>
  ["desktop", "touch", "last-isle", "context-loss", "crown-interruption", "interruption", "rollback", "written", "lost", ...routes].map(id => mode + "/" + id))];
export const stageNames = [
  "baseline", "d11-routes", "d11-course", "d11-freeze", "d11-tests", "focused", "m3-course", "m3-freeze",
  "study-pip", "validator-install", "typecheck", "lint", "test", "build", "mixed", "browser", "identity",
];
const skip = "skipped (study-pip override)";
export function profileCheck(profile, baseline) {
  assert.ok(["study", "production"].includes(profile), "Choose --profile study or production");
  // No O06 recovery SHA or production-bound proposal has been approved.
  assert.equal(profile, "study", "Production blocked pending O06 recovery SHA, D06 import and production bindings");
  assert.equal(baseline, m2Study, "Wrong pre-M3 comparison commit");
}

export function requirePasses(checks, names) {
  assert.deepEqual(checks.map(c => c.name).sort(), [...names].sort(), "Missing, extra or duplicate checks");
  const problems = checks.filter(c => c.status !== "pass").map(c => c.name + " " + c.status);
  assert.deepEqual(problems, [], "Required checks failed or incomplete: " + problems.join(", "));
}

export function studyVerdict(checks) {
  assert.deepEqual(checks.filter(c => c.name === "production-import"), [{ name: "production-import", status: skip }]);
  requirePasses(checks.filter(c => c.name !== "production-import"), stageNames);
}

export function testCounts(text, groups) {
  const totals = (name) => {
    const rows = Array.from(text.matchAll(new RegExp("^# " + name + " (\\d+)\\r?$", "gm")), match => Number(match[1]));
    assert.equal(rows.length, groups, "Incomplete TAP summaries for " + name);
    return rows;
  };
  const tests = totals("tests");
  assert.ok(tests.every(n => n > 0));
  assert.deepEqual(totals("pass"), tests);
  for (const name of ["fail", "cancelled", "skipped", "todo"]) assert.ok(totals(name).every(n => n === 0), name);
  return tests;
}

function verifyLog(text, expected) {
  for (const key of expected)
    assert.ok(text.split(/\r?\n/).some(line => /^ok \d+ - /.test(line) && line.includes(key)), "Missing test: " + key);
}
function logJSON(text) {
  return JSON.parse(text.slice(text.indexOf("{")));
}
function captureOld(old, log, report, prior) {
  const lines = [...log.matchAll(/^Evidence: (.+)$/gm)];
  assert.equal(lines.length, 1, "Missing or ambiguous M2 evidence path");
  const dir = resolve(lines[0][1].trim());
  assert.equal(dirname(dir), join(old.checkout, "artifacts", "game-qa"));
  assert.ok(basename(dir).startsWith(old.sha + "-") && !prior.includes(basename(dir)), "Stale baseline");
  const { summary, inventory } = baselineReport(old, dir);
  const record = report.comparison = { dir, output: inventory.digest, checks: summary.checks,
    backend: summary.uiBackend, passed: summary.passed };
  assert.equal(summary.checkoutUnchanged, true);
  assert.ok(Date.parse(summary.startedAt) >= Date.parse(report.started) && Date.parse(summary.finishedAt) <= Date.now());
  record.logs = {};
  for (const check of summary.checks) {
    if (check.name === "browser-m2-pair" || check.status === "blocked") continue;
    assert.equal(check.log, check.name + ".log");
    const bytes = readFileSync(join(dir, check.log));
    // playwright install may be silent on a cache hit.
    assert.ok(bytes.length || check.name === "browser-install", "Empty log " + check.name);
    record.logs[check.name] = sha(bytes);
    if (check.status === "pass") assert.equal(check.exitCode, 0);
  }
  const m1 = json(join(dir, "m1-browser-summary.json"));
  requirePasses(m1.checks, ["storage", "touch-portrait", "touch-landscape", "controller", "context-loss", "background-audio", "camera", "resources"]);
  if (summary.checks.some(c => c.name === "browser-m2-pair" && c.status === "pass")) {
    const ui = mode => json(join(dir, "m2-ui-" + mode, "m2-ui-summary.json"));
    checkUiPair(ui("dev"), ui("production"), "craft");
    record.uiPair = true;
  }
  requirePasses(summary.checks, m2Checks);
  assert.equal(summary.passed, true);
}

function verifyCases(receipt, names, out, isBrowser = false) {
  requirePasses(receipt.cases.map(c => ({
    name: isBrowser ? c.kind + "/" + c.name : c.name,
    status: c.passed === true && !c.error ? "pass" : "fail",
  })), names);
  for (const c of receipt.cases) {
    const dir = join(out, isBrowser ? c.kind + "-" + c.name : c.name);
    const result = json(join(dir, "result.json"));
    if (!isBrowser) assert.equal(result.name, c.name);
    else if (c.kind !== "m2") {
      assert.equal(result.renderer, c.renderer);
      assert.ok(result.renderer);
      if (c.name === "crown-interruption") {
        assert.deepEqual(result.visits.map(v => [v.aborted, v.delivered]), [[true, true], [true, true], [false, true]]);
        for (const phase of ["checkpoint", "jump"]) {
          const { before, restored, play } = json(join(dir, phase + ".json"));
          assert.equal(restored.raw, before.raw);
          assert.equal(play.raw, before.raw);
          assert.equal(play.s.checkpointRank, 1);
          assert.equal(play.s.mode, "play");
        }
      }
      if (routes.includes(c.name)) {
        assert.equal(result.name, c.name);
        assert.equal(result.first.stars.length, c.name === "completionist" ? 16 : 13);
        assert.equal(result.final.stars.length, 16);
        assert.equal(result.final.completed, true);
      }
    }
  }
  assert.equal(receipt.passed, true);
}

// Only local browser servers disable the platform extension. As in verify:m2,
// unit tests check the ordinary injector and the release-shaped build uses it.
export function verificationEnvironment(local, run) {
  const env = { ...local, VITE_GROK_EXTENSIONS: "1", STARSTEP_D18_RUN: run, STARSTEP_D18_STUDY: "1",
    PLAYWRIGHT_SKIP_BROWSER_GC: "1", npm_config_audit: "false", npm_config_fund: "false", NO_COLOR: "1" };
  delete env.VITE_AUTH_ENABLED;
  delete env.STARSTEP_D18_BASELINE;
  delete env.STARSTEP_D18_MIXED;
  delete env.STARSTEP_QA_DIR;
  delete env.STARSTEP_HERO_PROFILE;
  return env;
}

function main() {
  const { values } = parseArgs({ options: {
    m2: { type: "string" }, profile: { type: "string", default: "study" },
    "accelerated-ui": { type: "boolean", default: false },
  } });
  assert.ok(values.m2, "Pass --m2 <isolated pre-M3 checkout>");
  const candidate = isolated(".");
  const old = isolated(values.m2);
  assert.equal(realpathSync(candidate.checkout), realpathSync(resolve(import.meta.dirname, "..")));
  assert.notEqual(old.sha, candidate.sha);
  profileCheck(values.profile, old.sha);
  const out = evidenceDirectory(candidate, "verify");
  const root = dirname(out);
  const report = { started: new Date().toISOString(), passed: false, profile: values.profile,
    candidate: identity(candidate), baseline: identity(old), checks: [] };
  const checkpoint = () => write(join(out, "summary.json"), report);
  const env = verificationEnvironment(localEnv(candidate), basename(root).slice(candidate.sha.length + 5));
  const check = (name, run) => {
    const result = { name, status: "running", started: new Date().toISOString() };
    report.checks.push(result);
    checkpoint();
    console.log(name, result.started);
    try {
      run(result);
      result.status = "pass";
    } catch (error) {
      result.status = "fail";
      result.error = error.stack;
      console.error(result.error);
    }
    result.finished = new Date().toISOString();
    console.log(name, result.status);
    checkpoint();
    return result;
  };
  // Only fixed npm script names run via the Windows command shim. All user
  // paths are cwd or individual arguments to Node without shell quoting.
  const stage = (name, bin, args, validate, target = candidate, extra = {}) =>
    check(name, result => {
      const npm = bin === "npm";
      const file = join(out, name + ".log");
      result.command = [bin, ...args];
      result.cwd = target.checkout;
      result.log = file;
      const fd = openSync(file, "wx");
      let child;
      try {
        child = spawnSync(npm && windows ? "npm.cmd" : bin, args, {
          cwd: target.checkout, env: { ...env, STARSTEP_QA_SHA: target.sha, VITE_STARSTEP_REVISION: target.sha, ...extra },
          windowsHide: true, shell: npm && windows, stdio: ["ignore", fd, fd],
        });
      } finally { closeSync(fd); }
      result.exitCode = child.status;
      result.signal = child.signal;
      result.logSHA256 = sha(readFileSync(file));
      if (child.error) throw child.error;
      validate?.(readFileSync(file, "utf8"), result);
      assert.equal(child.status, 0, file);
      assert.ok(target.clean(), "Checkout changed during " + name);
    });
  const npmRun = (name, args, validate) => stage(name, "npm", ["run", ...args], validate);
  const flags = ["--experimental-strip-types", "--import", "./scripts/game-test-register.mjs"];
  const tests = (name, files, expected = []) => stage(name, process.execPath,
    [...flags, "--test", ...files.map(f => "src/game/" + f + ".test.ts")], (log, result) => {
      result.tests = testCounts(log, 1);
      verifyLog(log, expected);
    });
  const course = (name, m3) => npmRun(name, m3 ? ["course:check", "--", "--campaign", "m3"] : ["course:check"], log => {
    const data = logJSON(log);
    assert.equal(data.ok, true);
    assert.equal(data.revision, candidate.sha);
    assert.equal(data.checkoutDirty, false);
    assert.deepEqual(data.findings, []);
    assert.equal(data.totalCrests, m3 ? 16 : 11);
    assert.deepEqual(data.reachable, ["keep", "meadow", "clouds", "ember", ...(m3 ? ["crown"] : [])]);
    if (m3) assert.deepEqual(data.campaign, json("docs/verification/m3-campaign-freeze.json").identity);
  });

  report.checks.push({ name: "production-import", status: skip });
  console.log("production-import", skip);
  const priorDir = join(old.checkout, "artifacts", "game-qa");
  const prior = existsSync(priorDir) ? readdirSync(priorDir) : [];
  stage("baseline", "npm", ["run", "verify:m2", ...(values["accelerated-ui"] ? ["--", "--accelerated-ui"] : [])],
    log => captureOld(old, log, report, prior), old);
  stage("d11-routes", "git", ["diff", "--exit-code", signed, "--",
    ...["alpha-route", "roof-route", "meadow-route", "ring-route", "ember-route", "m2-routes"].map(s => "src/game/" + s + ".ts")]);
  course("d11-course", false);
  npmRun("d11-freeze", ["freeze:graybox"], log => {
    assert.deepEqual(logJSON(log), { freeze: "unchanged", courses: 4, legalReplays: 14, routes: "unchanged" });
  });
  tests("d11-tests", ["graybox-freeze", "m2-replay", "camera-campaign", "tests/runtime/replay", "tests/runtime/replay-recording"],
    ["all 14 signed M2 fixtures", "all-eight replay crosses", "v2 round-trip of existing legal eight-crest",
      "earns and reloads all 11 unique crests", "smart: four courses, all 11 crests", "free: four courses, all 11 crests",
      "keeps both accepted Recording V2 content fingerprints", "mutated copy of an M2 support"]);
  tests("focused", ["tests/runtime/save-events", "tests/runtime/m3-persistence", "tests/runtime/save-v2",
    "tests/interface/campaign", "tests/simulation/crown", "tests/simulation/victory"]);
  course("m3-course", true);
  npmRun("m3-freeze", ["freeze:m3"], log => {
    const rows = log.trim().split(/\r?\n/).filter(line => line.startsWith("{")).map(line => JSON.parse(line));
    const last = rows.pop();
    assert.ok(last?.matched && last.profile === "study-pip" && last.courses === 5 && last.routes === 4);
    assert.equal(last.sha256, report.candidate.proposal);
    assert.deepEqual(rows.map(r => r.name), routes);
    report.recordings = rows;
  });
  check("study-pip", result => {
    const proposal = json("docs/verification/m3-campaign-freeze.json");
    const path = "docs/preproduction/specimens/pip-craft/pip-craft.glb";
    const digest = "86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81";
    assert.equal(proposal.profile, "study-pip");
    assert.equal(proposal.hero.model, "craft");
    assert.equal(proposal.hero.path, path);
    assert.equal(proposal.hero.sha256, digest);
    assert.equal(sha(readFileSync(path)), digest);
    result.hero = proposal.hero;
  });
  stage("validator-install", "npm", ["ci", "--prefix", "scripts/stage7-assets", "--ignore-scripts"]);
  npmRun("typecheck", ["typecheck"]);
  npmRun("lint", ["lint"]);
  stage("test", "npm", ["test"], (log, result) => {
    result.tests = testCounts(log, 3);
    verifyLog(log, ["a superseded Last Isle reread", "focus before immediate reload", "terminal storage replacement",
      "commit and delivery order are distinct", "readback ambiguity, actual reopen and interruption",
      "proposed M3 identity detects", "reject changed input, fingerprints", "rereading an absent V2",
      "clouds-far · focus success batched", "crown-finale · mute success after denial",
      "a browser departure asks for confirmation", "an older acknowledgement cannot undo newer seals",
      "Twin Chimneys needs the clean long jump", "integrated climbing is confined",
      "a Keep solid edited inside an assembled M3 context", "additional live shader programs fail",
      "the ordinary illustrated scene keeps 6+5", "D18 legacy signs and journal",
      ...["meadow · threshold", "clouds · threshold", "clouds · meadow-summit", "ember · threshold",
        "ember · clouds-far", "crown · threshold", "crown · meadow-summit", "crown · clouds-far",
        "crown · ember-vault"].map(name => "entry and 8+8 seals · " + name),
      "retire placeholders on successful install", "only the already compiled fallback program"]);
  });
  const built = stage("build", "npm", ["run", "build"], (log, result) => {
    assert.match(log, /DATABASE_URL not set/);
    if (result.exitCode === 0) report.ordinary = buildInventory(candidate.checkout).digest;
  }, candidate, { VITE_AUTH_ENABLED: "false" });

  const mixed = join(root, "mixed", "mixed.json");
  const browser = join(root, "browser", "browser.json");
  if (report.comparison) {
    stage("mixed", process.execPath, ["scripts/mixed-version-tabs.mjs", "--m2", old.checkout, "--m3", candidate.checkout],
      () => {
        const data = json(mixed);
        assert.equal(data.comparison, report.comparison.dir);
        assert.deepEqual(data.baseline, report.baseline);
        assert.deepEqual(data.candidate, report.candidate);
        assert.equal(data.builds.m2.digest, report.comparison.output);
        assert.deepEqual(data.versions, versions());
        for (const study of ["ring", "ember", "integrated"]) {
          assert.equal(data.builds[study].digest, buildInventory(studyRoot(candidate, study)).digest);
        }
        report.mixed = { path: mixed, digest: sha(readFileSync(mixed)), integrated: data.builds.integrated.digest };
        verifyCases(data, mixedCases, dirname(mixed));
      }, candidate, { STARSTEP_D18_BASELINE: report.comparison.dir });
  } else check("mixed", () => assert.fail("Missing verified fresh M2 comparison build"));

  if (built.status === "pass") {
    stage("browser", process.execPath, [...flags, "scripts/m3-browser.mjs"], () => {
      const data = json(browser);
      assert.deepEqual(data.candidate, report.candidate);
      assert.deepEqual(data.versions, versions());
      assert.equal(data.profile, "study-pip");
      const proposal = json("docs/verification/m3-campaign-freeze.json");
      assert.deepEqual(data.assets.map(a => a.source),
        [proposal.hero.path, ...proposal.assets.map(a => a.path), "src/game/music/foley.mp3"]);
      assert.equal(data.ordinary, report.ordinary);
      assert.equal(data.integrated, buildInventory(studyRoot(candidate, "integrated")).digest);
      if (report.mixed) assert.equal(data.integrated, requireIntegrated(candidate, mixed).digest);
      report.browser = { path: browser, digest: sha(readFileSync(browser)), integrated: data.integrated };
      for (const kind of ["dev", "integrated"]) {
        const mode = data.modes[kind];
        assert.equal(mode.passed, true);
        assert.deepEqual(mode.smoke, json(join(data.screenshots, kind + ".json")));
        for (const screen of ["desktop", "mobile"]) {
          const evidence = mode.smoke.viewports[screen];
          assert.ok(evidence.hasCanvas && statSync(evidence.screenshot).size > 2000);
          assert.deepEqual(evidence.consoleErrors, []);
          assert.deepEqual(evidence.pageErrors, []);
        }
      }
      assert.equal(data.modes.m2.passed, true);
      verifyCases(data, browserCases, dirname(browser), true);
    }, candidate, report.mixed ? { STARSTEP_D18_MIXED: mixed } : {});
  } else check("browser", () => assert.fail("Missing fresh ordinary build"));
  check("identity", () => {
    assert.deepEqual(identity(candidate), report.candidate);
    assert.deepEqual(identity(old), report.baseline);
    assert.equal(report.baseline.signedFreeze, report.candidate.signedFreeze);
    assert.equal(buildInventory(candidate.checkout).digest, report.ordinary);
    assert.equal(buildInventory(old.checkout).digest, report.comparison?.output);
  });
  try {
    studyVerdict(report.checks);
    report.passed = true;
  } catch (error) {
    report.error = error.message;
    console.error(report.error);
    process.exitCode = 1;
  } finally {
    report.finished = new Date().toISOString();
    checkpoint();
    console.log("Evidence: " + out);
  }
}
if (isMainModule(import.meta.url)) main();
