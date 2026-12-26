import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import test from "node:test";
import { gameEntry } from "./game-entry.mjs";
import { gameOutput, previewOutput } from "./game-build.mjs";
import { assertLoaded, contract, outputDigest, verifyOutput, verifyPreview } from "./build-proof.mjs";

const repo = resolve(import.meta.dirname, "..");
const build = { command: "build", mode: "production" };
const dev = { command: "serve", mode: "development" };
const preview = { command: "serve", isPreview: true, mode: "production" };
const rev = "1".repeat(40);
const qa = { STARSTEP_QA_BUILD: "integrated", VITE_AUTH_ENABLED: "false",
  STARSTEP_QA_SHA: rev, VITE_STARSTEP_REVISION: rev };
const hosted = { VERCEL: "1", VERCEL_ENV: "production" };

test("dev, preview, local, isolated and hosted builds resolve the same complete campaign", () => {
  for (const flags of [dev, build, preview]) assert.equal(gameEntry({}, flags), "integrated");
  for (const env of [qa, hosted]) {
    assert.equal(gameEntry(env, build), "integrated");
    assert.equal(gameEntry(env, preview), "integrated");
  }
  assert.equal(gameOutput(repo, {}, "production"), join(repo, ".output"));
  assert.equal(gameOutput(repo, qa, "production"), join(repo, ".output"));
  assert.equal(gameOutput(repo, hosted, "production"), join(repo, ".vercel/output"));
  assert.throws(() => gameOutput(repo, hosted, "development"), /production mode/);
  const { scripts } = JSON.parse(readFileSync(join(repo, "package.json")));
  assert.equal(scripts.build, "node scripts/production-build.mjs");
  assert.equal(scripts["dev:m3"], "npm run dev --");
  assert.equal(scripts["build:m3"], "npm run build --");
  assert.equal(JSON.parse(readFileSync(join(repo, "vercel.json"))).buildCommand, "npm run build");
});

test("obsolete selectors cannot silently change the campaign, even in isolated QA", () => {
  for (const key of ["STARSTEP_GAME_ENTRY", "STARSTEP_M3_BUILD", "VITE_STARSTEP_ENTRY",
    "VITE_STARSTEP_REVIEW_STAGE", "VITE_STARSTEP_REVIEW_ART", "STARSTEP_D18_STUDY",
    "STARSTEP_D18_MIXED", "STARSTEP_HERO_PROFILE", "STARSTEP_BUDGET_PROFILE", "STARSTEP_GAME", "STARSTEP_ART"]) {
    for (const flags of [dev, build, preview]) {
      assert.throws(() => gameEntry({ [key]: "obsolete" }, flags), new RegExp("Remove " + key));
    }
  }
  assert.throws(() => gameEntry({}, { ...dev, mode: "starstep-ember" }), /Remove --mode/);
  for (const conflict of [{ STARSTEP_QA_BUILD: "ember" }, hosted, { VITE_AUTH_ENABLED: "true" },
    { VITE_STARSTEP_REVISION: "2".repeat(40) }, { DATABASE_URL: "unavailable" }]) {
    assert.throws(() => gameEntry({ ...qa, ...conflict }, build), /Clear STARSTEP_QA_BUILD/);
  }
  assert.throws(() => gameEntry(qa, dev), /isolated/);
});

test("live evidence requires course order, all distinct crests, illustration, production actor and V2", () => {
  const expected = contract(repo);
  const id = expected.identity;
  const data = { campaign: JSON.stringify(id), skykeep: "illustrated", saveVersion: "2",
    pipModel: "production", pipDigest: expected.hero.sha256 };
  assertLoaded(data, expected);
  for (const change of [{ campaign: "partial" }, { stage: "ember" }, { treatment: "graybox" },
    { courses: id.courses.slice().reverse() }, { includedIds: id.includedIds.slice(0, -1) },
    { includedIds: id.includedIds.map(() => id.includedIds[0]) }, { content: "changed" }, { assetDigest: "" }]) {
    assert.throws(() => assertLoaded({ ...data, campaign: JSON.stringify({ ...id, ...change }) }, expected));
  }
  for (const change of [{ skykeep: "fallback" }, { saveVersion: "1" }, { pipModel: "procedural" }, { pipDigest: "" }]) {
    assert.throws(() => assertLoaded({ ...data, ...change }, expected));
  }
});

const live = contract(repo);
function fixture(t, hostedOutput = false) {
  const root = mkdtempSync(join(tmpdir(), "starstep-proof-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const output = gameOutput(root, hostedOutput ? hosted : {}, "production");
  const put = (file, data) => {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof data === "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data));
  };
  const link = join(root, "node_modules/.nitro/last-build.json");
  put(link, { outputDir: relative(link, output) });
  put(join(root, "scripts/game-test-register-sync.mjs"), "");
  put(join(root, "scripts/campaign-data.mjs"), "console.log(" + JSON.stringify(JSON.stringify(live)) + ")");
  for (const f of ["qa/pip-import.json"]) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    copyFileSync(join(repo, f), join(root, f));
  }
  const { identity, hero } = contract(root);
  put(join(output, "config.json"), { version: 3, routes: [{ src: "/(.*)", dest: "/__server" }] });
  const server = join(output, "functions/__server.func");
  put(join(server, ".vc-config.json"), { handler: "index.mjs" });
  put(join(server, "index.mjs"), 'export default { fetch: () => new Response(\'<script src="/assets/index-a.js"></script>\') }');
  const asset = file => join(output, "static/assets", file);
  put(asset("index-a.js"), 'import("./routes-b.js")');
  put(asset("routes-b.js"), 'import { boot } from "./campaign-boot-c.js"');
  put(asset("campaign-boot-c.js"), ['import("./ring-d.js")', 'import("./ember-e.js")', 'import("./crown-f.js")',
    'export const boot = ' + JSON.stringify([identity, "starstep-save-v2", hero.sha256, "/assets/hero/pip.glb"])].join(";\n"));
  for (const mod of ["ring-d", "ember-e", "crown-f"]) put(asset(mod + ".js"), "export {}");
  put(asset("hero/pip.glb"), readFileSync(join(repo, hero.path)));
  return { root, output, asset, put, link };
}

test("only the served graph can prove a build and preview detects a changed server, payload or stamp", async t => {
  for (const hostedOutput of [false, true]) {
    const { root, output, put, asset, link } = fixture(t, hostedOutput);
    assert.equal(previewOutput(root), output);
    assert.throws(() => verifyPreview(root), /Run npm run build/);
    const receipt = await verifyOutput(root);
    put(join(root, "node_modules/.nitro/starstep-integrated.json"), receipt);
    assert.deepEqual(verifyPreview(root), receipt);
    assert.equal(receipt.digest, outputDigest(output));
    assert.throws(() => verifyPreview(root, undefined, "0".repeat(40)), /Stale/);
    assert.throws(() => verifyPreview(root, { ...process.env, VITE_STARSTEP_GRAPHICS_DEFAULT: "changed" }), /Stale/);
    const extra = join(root, "src/untracked.ts");
    put(extra, "a");
    assert.throws(() => verifyPreview(root), /Stale/);
    rmSync(extra);
    assert.deepEqual(verifyPreview(root), receipt);
    for (const file of ["static/starstep-build.json", "functions/__server.func/index.mjs", "static/assets/crown-f.js"]) {
      const path = join(output, file);
      const bytes = readFileSync(path);
      put(path, file.endsWith(".json") ? "{}" : "changed");
      assert.throws(() => verifyPreview(root), /Run npm run build/);
      put(path, bytes);
    }
    assert.deepEqual(verifyPreview(root), receipt);
    put(asset("routes-b.js"), "export {}");
    await assert.rejects(verifyOutput(root), /Missing integrated import campaign-boot/);
    put(link, { outputDir: "../../../unverified" });
    assert.throws(() => previewOutput(root), /Unexpected preview output/);
  }
});

test("a missing save writer marker, lost objective or wrong actor fails assembly", async t => {
  const { root, put, asset } = fixture(t);
  const path = asset("campaign-boot-c.js");
  const code = readFileSync(path, "utf8");
  for (const value of ["starstep-save-v2", "crown-finale", "illustrated", "/assets/hero/pip.glb"]) {
    put(path, code.replaceAll(value, "absent"));
    await assert.rejects(verifyOutput(root), /Missing integrated client identity/);
  }
  put(path, code);
  const actor = readFileSync(asset("hero/pip.glb"));
  actor[30] ^= 1;
  put(asset("hero/pip.glb"), actor);
  await assert.rejects(verifyOutput(root), assert.AssertionError);
});
