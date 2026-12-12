import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { parseCsv } from "../asset-contract-check.mjs";
import { makeMap, files, evidenceDir } from "./map.mjs";
import { plan } from "./plan.mjs";
import { states, profiles, signed, checkScene, verifyHud } from "./checks.mjs";

const load = (name) => readFileSync(join(evidenceDir, name), "utf8");
const evidence = load("capture-manifest.json");
const m = JSON.parse(evidence);
const verification = JSON.parse(load("verification.json"));
const map = makeMap();
test("the evidence map round trips to the contract and every M2 asset link", () => {
  const result = files(map);
  for (const [file, data] of Object.entries(result)) assert.equal(load(file), data, file);
  assert.equal(map.groups.length, 22);
  assert.equal(parseCsv(result["art-evidence.csv"]).length, 23);
  const rows = parseCsv(result["asset-links.csv"]);
  assert.equal(new Set(rows.map((r) => r.asset)).size, 57);
  assert.equal(new Set(rows.map((r) => r.asset + "/" + r.shot)).size, 146);
  assert.equal(new Set(map.cases.flatMap((c) => c.proposedDeferrals)).size, 7);
  assert.deepEqual(
    new Set(map.cases.flatMap((c) => c.coverageGaps)),
    new Set(["M2-G01", "M2-G02", "M2-G03", "M2-G05"]),
  );
  assert.ok(map.cases.every((c) => c.productionApproval === "open"));
});
test("both practice cases are mandatory and camera aliases cannot substitute for art", () => {
  const geometry = (id) => map.cases.find((c) => c.id === "ART/" + id).geometry;
  assert.deepEqual(geometry("SK-V07a"), ["GEOM/SK-V04"]);
  assert.deepEqual(geometry("SK-V07b"), ["GEOM/SK-V05"]);
  assert.deepEqual(geometry("SK-V05"), ["GEOM/SK-V06"]);
  assert.deepEqual(geometry("MR-V08"), ["GEOM/MR-V06"]);
  assert.deepEqual(map.geometry.find((g) => g.geometry === "GEOM/SK-V06").captures, []);
  assert.equal(map.geometry.flatMap((g) => g.captures).length, 90);
  assert.throws(() => makeMap(plan.filter((c) => c.id !== "ART/SK-V07b")));
  assert.throws(() =>
    makeMap(plan.map((c) => (c.id === "ART/SK-V07a" ? { ...c, id: "ART/SK-V07b" } : c))),
  );
});
test("the recorded study preserves the signed pose, journal and saved progress on reload", () => {
  assert.equal(m.revision, signed);
  assert.equal(createHash("sha256").update(evidence).digest("hex"), verification.manifestSha256);
  for (const p of Object.keys(profiles)) {
    const { worlds, ui } = m.profiles[p];
    for (const key of Object.keys(states)) {
      const s = worlds[key];
      checkScene(s, worlds.empty, m.ids);
      assert.ok(s.inlay.reversionMatched);
      for (const d of Object.values(s.deltas)) {
        assert.equal(d.outside, 0);
        assert.deepEqual(d.observed, d.targets);
      }
    }
    for (const key of [...Object.keys(states), "reload"]) {
      const actual = verifyHud(worlds[key === "reload" ? "saved" : key], ui.outcomes[key]);
      const expected = verification.findings.find((f) => f.profile === p && f.key === key);
      assert.deepEqual(actual.covered, expected.occluded);
      assert.equal(actual.maxDriftPx, 0);
      assert.equal(
        actual.covered.length,
        p === "portrait" ? (["pending", "denied"].includes(key) ? 6 : 1) : 0,
      );
      assert.ok(
        !actual.covered.some((x) => ["beacon", "keep-courtyard", "keep-lookout"].includes(x.id)),
      );
    }
  }
});
test("a false saved seal, lost warning, unlit beacon or shifted camera invalidates a denied return", () => {
  const { worlds, ui } = m.profiles.desktop;
  for (const change of [
    (s) => (s.seals[2].face = "lit"),
    (s) => (s.warning = null),
    (s) => (s.beacon.finish = "pending"),
    (s) => (s.render.eye[2] += 0.01),
  ]) {
    const s = structuredClone(worlds.denied);
    change(s);
    assert.throws(() => checkScene(s, worlds.empty, m.ids));
  }
  const hud = structuredClone(ui.outcomes.denied);
  hud.journal.find((r) => r.id === "keep-lookout").text = "Lookout Lesson · Saved";
  assert.throws(() => verifyHud(worlds.denied, hud));
});
