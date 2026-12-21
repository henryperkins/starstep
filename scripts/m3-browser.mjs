#!/usr/bin/env node
// Hardware Chrome via agent-browser. All origins, saves and profiles are
// disposable. The production check uses a distinct local integrated build.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { buildInventory } from "./device-harness/server.mjs";
import { buildStudy, isolated, localEnv, serve } from "./study-build.mjs";
import { evidenceDirectory, identity, json, observedAssets, requireIntegrated, sha, versions, write } from "./m3-evidence.mjs";
import { resolveHero } from "./stage7-assets/hero-profile.mjs";
import { campaignTrips } from "@/game/m3-routes";
import { browser } from "./m3-browser/driver.mjs";
import { checkDiagnostics, drive, enter } from "./m3-browser/session.mjs";
import { checkControls } from "./m3-browser/controls.mjs";
import { lastIsle, uncertainIsle, interruptedIsle } from "./m3-browser/recovery.mjs";
import { crownInterruptions } from "./m3-browser/crown-interruption.mjs";
import { journey } from "./m3-browser/journey.mjs";

const candidate = isolated(".");
const out = evidenceDirectory(candidate, "browser");
const screenshots = join(candidate.checkout, "screenshots", basename(dirname(out)));
mkdirSync(screenshots, { recursive: true });
const proposal = json("docs/verification/m3-campaign-freeze.json");
// The archived D18 study has an M2 regression control. Current production
// evidence uses only the complete M3 campaign on both servers.
const historic = process.env.STARSTEP_D18_STUDY === "1";
const hero = historic ? proposal.hero : {
  ...json("qa/pip-import.json").runtime,
  model: resolveHero("m3-production", candidate.checkout).model,
};
const startUrl = origin => origin + (historic ? "/?p5=before" : "/");
const report = { candidate: identity(candidate), versions: versions(), passed: false, started: new Date().toISOString(),
  profile: historic ? "study-pip" : "production-pip", hero, modes: {}, cases: [], screenshots };
const checkpoint = () => write(join(out, "browser.json"), report);
const smoke = (kind, origin) => {
  const png = join(screenshots, kind + ".png");
  const args = ["scripts/browser-smoke.mjs", startUrl(origin), png];
  if (kind === "integrated") args.push("--baseline", join(screenshots, "dev.json"));
  const result = spawnSync(process.execPath, args, {
    env: { ...localEnv(candidate), STARSTEP_QA_BUILD: "integrated", BROWSER_SMOKE_TIMEOUT_MS: "90000" },
    windowsHide: true, timeout: 240000, encoding: "utf8",
  });
  writeFileSync(join(out, kind + "-smoke.log"), [result.stdout, result.stderr, result.error?.message].join("\n"));
  assert.equal(result.status, 0, result.stderr);
  const verdict = json(join(screenshots, kind + ".json"));
  assert.equal(verdict.url, startUrl(origin));
  assert.deepEqual(verdict.brandWarnings, []);
  for (const name of ["desktop", "mobile"]) {
    const view = verdict.viewports[name];
    assert.ok(view.hasCanvas && view.bodyTextLen > 0 && !view.horizontalOverflow);
    assert.equal(view.status, 200);
    assert.deepEqual(view.pageErrors, []);
    assert.deepEqual(view.consoleErrors, []);
    assert.ok(readFileSync(view.screenshot).length > 2000);
  }
  if (kind === "integrated") assert.equal(verdict.divergesFromBaseline, false, verdict.baselineReasons?.join("\n"));
  return verdict;
};

function ordinary(options) {
  const b = browser(options);
  try {
    b.launch();
    const start = b.open();
    assert.equal(start.assets.campaign, undefined);
    assert.equal(start.assets.pipModel, "craft");
    assert.equal(start.raw, null);
    assert.deepEqual(start.s.found, []);
    assert.ok(b.page("typeof window.__controlsTest.pose === 'undefined'"));
    enter(b);
    const view = drive(b, campaignTrips("mixed").before[1].frames.slice(0, -1));
    assert.match(view.text, /1 of 11 crests · Saved/);
    assert.equal(view.raw, null);
    const v1 = b.page("localStorage.getItem('starstep-save-v1')");
    assert.deepEqual(JSON.parse(v1), { v: 1, stars: ["keep-courtyard"], muted: false });
    b.screen("first-crest");
    const diagnostics = b.diagnostics();
    b.evidence("m2", { start, view, v1, diagnostics });
    checkDiagnostics(diagnostics);
    b.close();
    b.launch();
    const resumed = b.open();
    assert.deepEqual(resumed.s.durableFound, ["keep-courtyard"]);
    assert.equal(resumed.raw, null);
    assert.equal(b.page("localStorage.getItem('starstep-save-v1')"), v1);
    checkDiagnostics(b.diagnostics());
    b.evidence("result", { v1, resumed });
  } finally { b.close(); }
}

const journeys = [
  ["mixed", "watch", true, false], ["no-reds", "skip", false, true],
  ["no-mastery", "reduced", false, false], ["completionist", "skip", false, true],
];
const matrix = [
  ["desktop", false, checkControls], ["touch", true, checkControls],
  ["crown-interruption", false, crownInterruptions],
  ["last-isle", false, o => lastIsle(o)], ["context-loss", true, o => lastIsle(o, true)],
  ["interruption", false, interruptedIsle], ["rollback", false, o => uncertainIsle(o, true, true)],
  ["written", false, o => uncertainIsle(o, true)], ["lost", false, o => uncertainIsle(o, false)],
  ...journeys.map(([name, mode, recover, mobile]) => [name, mobile, async o => {
    const run = await journey(o, name, mode, recover);
    const reference = proposal.routes.find(r => r.name === name);
    assert.equal(run.route, reference.recording);
    assert.deepEqual(run.final.stars, reference.outcome.save.stars);
    assert.deepEqual(run.first.stars, reference.awards.slice(0, name === "completionist" ? 16 : 13).map(a => a.id));
  }]),
];

async function runMode(kind) {
  const mode = report.modes[kind] = { passed: false };
  let server;
  try {
    server = await serve(candidate, kind, out);
    mode.origin = server.origin;
    if (kind !== "m2") {
      try { mode.smoke = smoke(kind, server.origin); }
      catch (error) { mode.smokeError = error.stack; console.error(error); }
      checkpoint();
    }
    const scenarios = kind === "m2" ? [["ordinary", false, ordinary]] : matrix;
    for (const [name, mobile, run] of scenarios) {
      const dir = join(out, kind + "-" + name);
      mkdirSync(dir);
      const trial = { name, kind, mobile, dir, passed: false, started: new Date().toISOString() };
      console.log("Starting", kind, name, trial.started);
      try {
        await run({ origin: mode.origin, out: dir, mobile });
        const result = json(join(dir, "result.json"));
        if (kind !== "m2") {
          const title = json(join(dir, "title.json"));
          assert.deepEqual(JSON.parse(title.assets.campaign), proposal.identity);
          assert.equal(title.assets.pipModel, hero.model);
          assert.equal(title.assets.pipDigest, hero.sha256);
          assert.ok(result.renderer && !/SwiftShader|llvmpipe|softpipe|Basic Render/i.test(result.renderer));
          trial.renderer = result.renderer;
        }
        trial.passed = true;
      } catch (error) { trial.error = error.stack; }
      trial.finished = new Date().toISOString();
      report.cases.push(trial);
      checkpoint();
      console.log(kind, name, trial.error ?? "pass");
    }
    const complete = report.cases.filter(c => c.kind === kind && c.passed).map(c => c.name);
    assert.deepEqual(complete, scenarios.map(([name]) => name));
    if (kind !== "m2") assert.ok(mode.smoke);
    mode.passed = true;
  } catch (error) {
    mode.error = error.stack;
    console.error(error);
  } finally { await server?.stop(); checkpoint(); }
}

try {
  if (historic) {
    report.ordinary = buildInventory(candidate.checkout).digest;
    await runMode("m2");
  }
  await runMode("dev");
  const receipt = process.env.STARSTEP_D18_MIXED;
  const inventory = receipt ? requireIntegrated(candidate, receipt) :
    buildStudy(candidate, "integrated", join(out, "build-integrated.log"));
  report.integrated = inventory.digest;
  if (historic) assert.notEqual(inventory.digest, report.ordinary);
  await runMode("integrated");
  const resources = report.cases.filter(c => c.kind === "integrated").flatMap(({ dir }) =>
    readdirSync(dir).filter(file => file.endsWith(".json")).flatMap(file => json(join(dir, file)).observed?.resources ?? []));
  const path = "src/game/music/foley.mp3";
  const audio = readFileSync(path);
  const bindings = [hero, ...proposal.assets, { path, bytes: audio.length, sha256: sha(audio) }];
  report.assets = observedAssets(bindings, inventory, report.modes.integrated.origin, resources);
  if (historic) assert.equal(buildInventory(candidate.checkout).digest, report.ordinary, "Ordinary build changed during QA");
  assert.deepEqual(identity(candidate), report.candidate);
  assert.ok((historic ? ["m2", "dev", "integrated"] : ["dev", "integrated"]).every(k => report.modes[k]?.passed));
  report.passed = true;
} catch (error) {
  report.error = error.stack;
  console.error(error);
  process.exitCode = 1;
} finally { report.finished = new Date().toISOString(); checkpoint(); }
