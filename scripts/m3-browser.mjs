#!/usr/bin/env node
// Hardware Chrome via agent-browser. All origins, saves and profiles are
// disposable. The production check uses a distinct local integrated build.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { buildInventory } from "./device-harness/server.mjs";
import { buildIntegrated, isolated, localEnv, serve } from "./integrated-build.mjs";
import { evidenceDirectory, identity, json, observedAssets, sha, versions, write } from "./m3-evidence.mjs";
import { measurementHero } from "./stage7-assets/hero-profile.mjs";
import { browserCases, requirePasses } from "./evidence-gate.mjs";
import { integratedContext } from "@/game/levels";
import { campaignSummary } from "@/game/campaign-identity";
import { recordJourney } from "@/game/m3-replay";
import { contract, verifyPreview } from "./build-proof.mjs";
import { checkControls } from "./m3-browser/controls.mjs";
import { lastIsle, uncertainIsle, interruptedIsle } from "./m3-browser/recovery.mjs";
import { crownInterruptions } from "./m3-browser/crown-interruption.mjs";
import { migration } from "./m3-browser/migration.mjs";
import { journey } from "./m3-browser/journey.mjs";

const candidate = isolated(".");
const out = evidenceDirectory(candidate, "browser");
const screenshots = join(candidate.checkout, "screenshots", basename(dirname(out)));
mkdirSync(screenshots, { recursive: true });
const expected = contract(candidate.checkout, campaignSummary(integratedContext));
const traces = new Map();
const actor = measurementHero(candidate.checkout, result => write(join(out, "technical-pip.json"), result));
const hero = {
  ...json("qa/pip-import.json").runtime,
  model: actor.model,
};
assert.equal(hero.sha256, actor.sha256);
const startUrl = origin => origin + "/";
const report = { candidate: identity(candidate), versions: versions(), passed: false, started: new Date().toISOString(),
  profile: "production-pip", hero, modes: {}, cases: [], screenshots };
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

const journeys = [
  ["mixed", "watch", true, false], ["no-reds", "skip", false, true],
  ["no-mastery", "reduced", false, false], ["completionist", "skip", false, true],
];
const matrix = [
  ["desktop", false, checkControls], ["touch", true, checkControls],
  ["migration", false, migration],
  ["crown-interruption", false, crownInterruptions],
  ["last-isle", false, o => lastIsle(o)], ["context-loss", true, o => lastIsle(o, true)],
  ["interruption", false, interruptedIsle], ["rollback", false, o => uncertainIsle(o, true, true)],
  ["written", false, o => uncertainIsle(o, true)], ["lost", false, o => uncertainIsle(o, false)],
  ...journeys.map(([name, mode, recover, mobile]) => [name, mobile, async o => {
    // Share deterministic simulation inputs across the two independent browsers.
    if (!traces.has(name)) traces.set(name, await recordJourney(name));
    const trace = traces.get(name);
    assert.equal(trace.result, "resolved");
    assert.equal(trace.end.save?.completed, true);
    const run = await journey(o, name, mode, recover, trace);
    assert.deepEqual(run.final.stars, trace.end.save.stars);
    assert.deepEqual([...run.final.stars].sort(), [...expected.identity.includedIds].sort());
    const awards = trace.events.flatMap(e => e.award ?? []);
    assert.deepEqual(run.first.stars, awards.slice(0, name === "completionist" ? 16 : 13));
  }]),
];

async function runMode(kind) {
  const mode = report.modes[kind] = { passed: false };
  let server;
  try {
    server = await serve(candidate, kind, out);
    mode.origin = server.origin;
    mode.smoke = smoke(kind, server.origin);
    checkpoint();
    const scenarios = matrix;
    for (const [name, mobile, run] of scenarios) {
      const dir = join(out, kind + "-" + name);
      mkdirSync(dir);
      const trial = { name, kind, mobile, dir, passed: false, started: new Date().toISOString() };
      console.log("Starting", kind, name, trial.started);
      try {
        await run({ origin: mode.origin, out: dir, mobile });
        const result = json(join(dir, "result.json"));
        {
          const title = json(join(dir, "title.json"));
          assert.deepEqual(JSON.parse(title.assets.campaign), expected.identity);
          assert.equal(title.assets.pipModel, hero.model);
          assert.equal(title.assets.saveVersion, "2");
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
    assert.ok(mode.smoke);
    mode.passed = true;
  } catch (error) {
    mode.error = error.stack;
    console.error(error);
  } finally { await server?.stop(); checkpoint(); }
}

try {
  assert.ok(process.argv.length === 2 || (process.argv.length === 3 && process.argv[2] === "--reuse"), "Expected --reuse or no arguments");
  await runMode("dev");
  const inventory = process.argv[2] === "--reuse" ? buildInventory(candidate.checkout) :
    buildIntegrated(candidate, join(out, "build-integrated.log"));
  assert.equal(inventory.digest, verifyPreview(candidate.checkout, undefined, candidate.sha).digest);
  report.integrated = inventory.digest;
  await runMode("integrated");
  const resources = report.cases.filter(c => c.kind === "integrated").flatMap(({ dir }) =>
    readdirSync(dir).filter(file => file.endsWith(".json")).flatMap(file => json(join(dir, file)).observed?.resources ?? []));
  const { boundOrder, assets } = integratedContext;
  const paths = new Set([...boundOrder.flatMap(id => assets[id]), "src/game/music/foley.mp3",
    "src/game/art/assets/kingdom-journal.webp"]);
  paths.delete(hero.path);
  const runtime = [...paths].map(path => {
    const bytes = readFileSync(path);
    return { path, bytes: bytes.length, sha256: sha(bytes) };
  });
  const bindings = [hero, ...runtime];
  report.assets = observedAssets(bindings, inventory, report.modes.integrated.origin, resources);
  assert.deepEqual(identity(candidate), report.candidate);
  assert.ok(["dev", "integrated"].every(k => report.modes[k]?.passed));
  assert.equal(verifyPreview(candidate.checkout, undefined, candidate.sha).digest, report.integrated);
  requirePasses(report.cases.map(c => ({ name: c.kind + "/" + c.name, status: c.passed ? "pass" : "fail" })), browserCases);
  report.passed = true;
} catch (error) {
  report.error = error.stack;
  console.error(error);
  process.exitCode = 1;
} finally { report.finished = new Date().toISOString(); checkpoint(); }
