import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { makeMap, root, evidenceDir, files } from "./map.mjs";
import { signed, freezeSha, pipSha, checkScene, verifyHud, states, profiles } from "./checks.mjs";

function hash(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}
const here = dirname(fileURLToPath(import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(path));
export function verify(art, geom) {
  const m = readJson(join(art, "manifest.json")),
    g = readJson(join(geom, "summary.json")),
    h = readJson(join(geom, "m2-camera-hud.json"));
  assert.equal(m.shot, "ART/SK-V05");
  assert.equal(m.revision, signed);
  assert.equal(Object.keys(m.files).length, 96);
  assert.equal(new Set(m.ids).size, 11);
  assert.equal(m.freezeSha, freezeSha);
  assert.equal(hash(join(root, "docs/verification/m2-graybox-freeze.json")), freezeSha);
  assert.equal(m.pipSha, pipSha);
  assert.equal(hash(join(root, m.reference)), pipSha);
  for (const [name, digest] of Object.entries(m.harness))
    assert.equal(hash(join(here, name)), digest, name);
  for (const [name, digest] of Object.entries(m.files))
    assert.equal(hash(join(art, name)), digest, name);
  const map = makeMap();
  for (const [name, data] of Object.entries(files(map)))
    assert.equal(readFileSync(join(evidenceDir, name), "utf8"), data);
  assert.equal(g.uniqueSightlines, 13);
  assert.equal(g.scenariosChecked, 26);
  assert.equal(g.violations, 0);
  assert.equal(g.wallLaneViolations, 0);
  assert.ok(g.mp04LandingOk && g.mp00bLandingOk && h.passed);
  assert.deepEqual([...g.errors, ...h.errors, ...h.issues], []);
  assert.equal(h.captures, 64);
  const cameras = map.geometry.flatMap((a) => a.captures);
  assert.equal(new Set(cameras).size, 90);
  assert.deepEqual(
    g.cases.map((c) => "GEOM/" + c.file).sort(),
    cameras.filter((f) => !f.includes("-hud-")).sort(),
  );
  const geometryHashes = Object.fromEntries(cameras.map((f) => [f, hash(join(geom, f.slice(5)))]));
  const findings = [];
  for (const [profile, dims] of Object.entries(profiles)) {
    const { worlds, ui, errors } = m.profiles[profile];
    assert.deepEqual(errors, []);
    assert.deepEqual(readJson(join(art, profile, "observations.json")), m.profiles[profile]);
    assert.deepEqual(
      ui.writes.map((w) => w.denied),
      [true, true, false, true, true],
    );
    for (const key of Object.keys(states)) {
      const w = worlds[key];
      assert.equal(w.key, key);
      checkScene(w, worlds.empty, m.ids);
      assert.equal(w.dpr, 1);
      assert.equal(w.mobile, profile !== "desktop");
      assert.deepEqual(w.profile.buffer, dims);
      assert.deepEqual(
        w.replay.writes.map((w) => w.blocked),
        { empty: [], pending: [true], saved: [false], denied: [false, true] }[key],
      );
      assert.deepEqual(w.viewport, dims);
      assert.ok(w.inlay.reversionMatched);
      assert.ok(Math.abs(w.inlay.sole) < 1e-5);
      for (const mode of ["signed", "study"]) {
        const file = w.images[mode];
        assert.equal(file, "ART-SK-V05-" + key + "-" + mode + ".png");
        assert.ok(
          m.files[profile + "/" + file] &&
            m.files[profile + "/" + file.replace(".png", "-gray.png")],
        );
        const diff = w.deltas[mode];
        assert.equal(diff.outside, 0);
        assert.deepEqual(diff.targets, diff.observed);
        assert.deepEqual(diff.targets, [...w.found, ...(key === "empty" ? [] : ["beacon"])].sort());
      }
    }
    for (const k of [...Object.keys(states), "reload"]) {
      const hud = ui.outcomes[k],
        w = worlds[k === "reload" ? "saved" : k];
      assert.equal(hud.journal.length, 11);
      const measurement = verifyHud(w, hud);
      assert.deepEqual(measurement, hud.visibility);
      for (const view of ["hud", "journal", ...(w.warning ? ["crest", "warning"] : [])]) {
        assert.equal(ui.files[k + "-" + view], "ART-SK-V05-" + k + "-" + view + ".png");
        assert.ok(m.files[profile + "/" + ui.files[k + "-" + view]]);
      }
      findings.push({
        profile,
        key: k,
        occluded: measurement.covered,
        drift: measurement.maxDriftPx,
      });
    }
  }
  return {
    shot: m.shot,
    signed,
    freezeSha,
    pipSha,
    manifestSha256: hash(join(art, "manifest.json")),
    findings,
    summary: {
      cases: map.cases.length,
      groups: map.groups.length,
      assets: new Set(map.cases.flatMap((c) => c.assetIds)).size,
      links: map.cases.flatMap((c) => c.assetIds).length,
      geometryViews: g.scenariosChecked,
      geometryHud: h.captures,
      matchedWorlds: Object.values(m.profiles).flatMap((p) => Object.keys(p.worlds)).length,
      studyReversions: Object.values(m.profiles)
        .flatMap((p) => Object.values(p.worlds))
        .filter((w) => w.inlay.reversionMatched).length,
      journals: findings.length,
      productionApprovals: map.cases.filter((c) => c.productionApproval !== "open").length,
    },
    geometryHashes,
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = verify(process.argv[2], process.argv[3]);
  if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(result, null, 2) + "\n");
  console.log(result.summary);
  for (const r of result.findings)
    console.log(r.profile, r.key, r.occluded.length, "HUD collisions", r.drift, "px drift");
}
