// Disposable writer check. Only source code and generated example records enter
// these browser contexts. Never open a user's game or migrate their storage.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { LEGACY_M1_CREST_IDS, M2_CREST_MANIFEST } from "../src/game/catalog.ts";
import { claimRun, sourceIdentity } from "./m2-ui-pair.mjs";

const m1 = "8cca79b118b1c0a1efdb1ca89b26e189375fa1ee";
const historical = execFileSync("git", ["show", m1 + ":src/game/save.ts"], { encoding: "utf8" });
const current = readFileSync("src/game/save.ts", "utf8");
const sha = value => createHash("sha256").update(value).digest("hex");
const dir = claimRun(resolve(process.env.STARSTEP_QA_DIR || "artifacts/game-qa/m2/rollback-" + Date.now()));
const report = { source: sourceIdentity(), m1, writers: [sha(historical), sha(current)], runs: [] };
const save = (name, value) => writeFileSync(join(dir, name), value, { flag: "wx" });
const browser = await chromium.launch();

async function profile(name, writer, ids, action, expectedPrefs = null) {
  const origin = "https://" + name + ".test";
  const context = await browser.newContext({ serviceWorkers: "block" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  // Route every request in-process. Different paths alone cannot isolate saves.
  await context.route("**/*", route => {
    switch (route.request().url()) {
      case origin + "/": return route.fulfill({ contentType: "text/html", body: "<title>Save test</title>" });
      case origin + "/writer.js": return route.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(writer) });
      default: return route.abort();
    }
  });
  const load = () => page.evaluate(async ids => {
    const { SaveRepository, SAVE_KEY } = await import("/writer.js");
    window.repo = new SaveRepository(ids);
    window.saveKey = SAVE_KEY;
    return { raw: localStorage.getItem(SAVE_KEY), loaded: window.repo.load() };
  }, ids);
  try {
    await page.goto(origin);
    assert.equal((await load()).raw, null);
    const beforeReload = await action(page);
    await page.reload();
    const after = await load();
    assert.equal(after.raw, beforeReload);
    assert.equal(await page.evaluate(() => localStorage.getItem("starstep-prefs-v1")), expectedPrefs);
    assert.equal(after.loaded.status, "loaded");
    assert.deepEqual([...after.loaded.save.stars].sort(), [...ids].sort());
    assert.deepEqual(errors, []);
    report.runs.push({ origin, count: ids.length, muted: after.loaded.save.muted, sha256: sha(after.raw) });
    return after.raw;
  } finally {
    await context.close();
  }
}

try {
  const original = await profile("original", historical, LEGACY_M1_CREST_IDS, page =>
    page.evaluate(stars => {
      if (!window.repo.save({ v: 1, stars, muted: false }).ok) throw Error("original write failed");
      return localStorage.getItem(window.saveKey);
    }, LEGACY_M1_CREST_IDS));
  save("m1.raw", original);
  const old = readFileSync(join(dir, "m1.raw"), "utf8");
  const prefs = JSON.stringify({ v: 1, volume: 0.5, reducedMotion: true, sensitivity: 1 });
  const backup = await profile("upgraded", current, M2_CREST_MANIFEST, async page => {
    const value = await page.evaluate(({ old, stars, prefs }) => {
      localStorage.setItem(window.saveKey, old);
      localStorage.setItem("starstep-prefs-v1", prefs);
      const prior = window.repo.load().save.stars;
      if (!window.repo.save({ v: 1, stars, muted: true }).ok) throw Error("upgrade failed");
      return { prior, raw: window.repo.readRaw(), prefs: localStorage.getItem("starstep-prefs-v1") };
    }, { old, stars: M2_CREST_MANIFEST.filter(id => !LEGACY_M1_CREST_IDS.includes(id)), prefs });
    assert.deepEqual(value.prior, [...LEGACY_M1_CREST_IDS]);
    assert.equal(value.prefs, prefs);
    return value.raw;
  }, prefs);
  save("m2.raw", backup);
  save("preferences.raw", prefs);
  const upgraded = readFileSync(join(dir, "m2.raw"), "utf8");
  assert.equal(upgraded, backup);
  await profile("legacy-restore", historical, LEGACY_M1_CREST_IDS, async page => {
    const value = await page.evaluate(old => {
      localStorage.setItem(window.saveKey, old);
      if (!window.repo.save({ v: 1, stars: [], muted: true }).ok) throw Error("legacy write failed");
      return localStorage.getItem(window.saveKey);
    }, old);
    assert.equal(JSON.parse(value).muted, true);
    return value;
  });
  await profile("m2-restore", current, M2_CREST_MANIFEST, async page => {
    const value = await page.evaluate(({ upgraded, prefs }) => {
      const ok = window.repo.restoreRaw(upgraded).ok;
      const rejected = ["{bad", '{"v":9}', '{"v":1,"stars":["unknown"],"muted":false}']
        .every(raw => !window.repo.restoreRaw(raw).ok && window.repo.readRaw() === upgraded);
      const separate = localStorage.getItem("starstep-prefs-v1") === null;
      localStorage.setItem("starstep-prefs-v1", prefs);
      return { ok, rejected, separate, raw: window.repo.readRaw() };
    }, { upgraded, prefs: readFileSync(join(dir, "preferences.raw"), "utf8") });
    assert.deepEqual(value, { ok: true, rejected: true, separate: true, raw: upgraded });
    return value.raw;
  }, prefs);
  assert.deepEqual(sourceIdentity(), report.source);
  save("rollback.json", JSON.stringify(report, null, 2) + "\n");
  console.log("Four isolated profiles passed", dir);
} finally {
  await browser.close();
}
