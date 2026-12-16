import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkUiPair, claimRun, commonCases, devCases, sourceDigest } from "./m2-ui-pair.mjs";

test("a changed imported study, runtime manifest or ignored receipt invalidates the UI build", t => {
  const root = mkdtempSync(join(tmpdir(), "m2-source-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet", root]);
  writeFileSync(join(root, ".gitignore"), "qa/\n");
  for (const file of ["docs/preproduction/specimens/pip-craft/pip-craft.glb",
    "docs/preproduction/specimens/moss-study/atlas.mjs", "assets/manifest.json", "qa/pip-import.json"]) {
    const path = join(root, file);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, "a");
    const before = sourceDigest(root);
    writeFileSync(path, "b");
    assert.notEqual(sourceDigest(root), before, file);
  }
});

test("a new UI pair cannot overwrite earlier evidence", t => {
  const root = mkdtempSync(join(tmpdir(), "m2-pair-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = claimRun(join(root, "run"));
  writeFileSync(join(dir, "evidence"), "first");
  assert.throws(() => claimRun(dir), /EEXIST/);
});

test("a stale, partial, differently built or mislabelled preview cannot qualify", () => {
  const keep = { course: "keep", model: "craft", skykeep: "illustrated" };
  const result = name => ({ name, passed: true, titleArt: keep, hudArt: keep });
  const scenarios = commonCases.map(result);
  const dev = { mode: "dev", complete: true, passed: true, journeys: false,
    scenarios: [...scenarios, ...devCases.map(result)].map(s => s.name.startsWith("layout-1280x")
      ? { ...s, hudArt: { model: "craft", course: "meadow", skykeep: null } } : s) };
  const prod = { ...dev, mode: "production", scenarios };
  assert.doesNotThrow(() => checkUiPair(dev, prod));
  for (const [name, field, art] of [
    ["layout-390x844", "titleArt", { ...keep, model: "procedural" }],
    ["layout-1280x800", "hudArt", { ...keep, skykeep: "fallback" }],
    ["loading-and-title", "titleArt", undefined],
  ]) {
    const tampered = scenarios.map(s => s.name === name ? { ...s, [field]: art } : s);
    assert.throws(() => checkUiPair(dev, { ...prod, scenarios: tampered }), /artwork/);
  }
  assert.throws(() => checkUiPair(dev, prod, "production"), /artwork/);
  const noSound = scenarios.filter(row => row.name !== "sound-settings-reload");
  assert.throws(() => checkUiPair({ ...dev, scenarios: dev.scenarios.filter(row => row.name !== "sound-settings-reload") },
    { ...prod, scenarios: noSound }), /missing sound-settings-reload/);
  assert.throws(() => checkUiPair({ ...dev, scenarios }, prod));
  assert.throws(() => checkUiPair({ ...dev, scenarios: dev.scenarios.slice(0, -1) }, prod));
  assert.throws(() => checkUiPair({ ...dev, scenarios: dev.scenarios.slice(1) }, { ...prod, scenarios: scenarios.slice(1) }));
  for (const bad of [
    { mode: "dev" }, { complete: false }, { journeys: true }, { passed: false },
    { scenarios: scenarios.slice(1) }, { scenarios: scenarios.slice(0, 1) },
    { scenarios: [...scenarios, scenarios[0]] },
    { scenarios: [scenarios[0], { ...scenarios[1], passed: false }] },
  ]) assert.throws(() => checkUiPair(dev, { ...prod, ...bad }));
});
