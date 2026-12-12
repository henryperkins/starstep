// Read-only verifier. Does not need a browser, git checkout or npm install.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkCameraEvidence,
  checkGateLogs,
  checkView,
  checkReplay,
  checkedInput,
  runtime,
  study,
  toolsBase,
  freezeHash,
  pipHash,
} from "./checks.mjs";

const file = fileURLToPath(import.meta.url);

export function verify(dir) {
  const read = (name) => JSON.parse(readFileSync(join(dir, name), "utf8"));
  const report = read("manifest.json");
  assert.equal(report.runtime, runtime, "wrong revision");
  assert.equal(report.artRevision, study);
  assert.equal(report.toolsBase, toolsBase);
  assert.ok(report.studyOnly && !report.quick && report.cleanAtExit, "incomplete capture");
  assert.equal(report.inputHashes["pip-craft/pip-craft.glb"], pipHash);
  assert.equal(
    report.inputHashes["moss-study/Orchard.glb"],
    "b5c3266aa756c3dc834843aa9618caf1ba032c741a9f38f26757e757379e45e5",
  );
  assert.equal(report.sourceHashes["docs/verification/m2-graybox-freeze.json"], freezeHash);
  for (const name of ["capture.mjs", "scene.mjs", "look.mjs", "checks.mjs"])
    checkedInput(dirname(file), name, report.toolHashes[name]);
  const outputs = report.outputs;
  for (const [name, sha] of Object.entries(outputs)) {
    assert.match(name, /^[a-zA-Z0-9][a-zA-Z0-9_.-]+$/);
    checkedInput(dir, name, sha);
  }
  const logs = ["freeze.log", "course.log", "asset.log", "focused.log", "camera.log"];
  const [freeze, course, asset, focused, camera] = logs.map((name) =>
    checkedInput(dir, name, outputs[name]).toString(),
  );
  assert.match(freeze, /"freeze":"unchanged","courses":4,"legalReplays":14/);
  assert.ok(camera.includes(runtime));
  checkGateLogs(course, asset, focused);
  const evidence = [
    "GEOM-summary.json",
    "GEOM-m2-camera-hud.json",
    "GEOM-crest-browser-summary.json",
  ];
  checkCameraEvidence(...evidence.map(read));
  const replay = "ART-MR-V01-entry-inputs.json";
  assert.equal(
    outputs[replay],
    "ee1125e2f45a8989062dd37fa02350f311c86d624e9189e046ca2629b3428d41",
    "entry input changed",
  );
  const { tickInputs, startSave } = read(replay);
  assert.equal(startSave, null);
  assert.equal(tickInputs.length, 649);
  const expected = new Set([...logs, ...evidence, replay]);
  function png(name, size) {
    assert.ok(!expected.has(name), "repeated " + name);
    expected.add(name);
    const data = checkedInput(dir, name, outputs[name]);
    assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.deepEqual(
      [data.readUInt32BE(16), data.readUInt32BE(20)],
      size,
      "wrong dimensions for " + name,
    );
  }
  const views = { desktop: [1920, 1080], portrait: [390, 844], landscape: [844, 390] };
  const desktop = report.runs[0];
  assert.equal(
    desktop.terrainHash,
    "c2932fa96a375ca28fcff9e70e20c544006ad23b1b6193d11ee18a7f5e7163e9",
    "signed terrain changed",
  );
  assert.deepEqual(
    report.runs.map((r) => r.label),
    Object.keys(views),
  );
  let pairs = 0;
  for (const r of report.runs) {
    const phone = r.label !== "desktop";
    assert.deepEqual(r.profile.viewport, views[r.label]);
    assert.equal(r.profile.touch, phone);
    assert.equal(r.profile.ratio, phone ? 1.35 : 1);
    assert.deepEqual(
      r.profile.buffer,
      r.profile.viewport.map((n) => Math.floor(n * r.profile.ratio)),
    );
    assert.deepEqual(r.profile.shadowMap, phone ? [1024, 1024] : [2048, 2048]);
    assert.ok(r.profile.hudFonts.every((f) => f.status === "loaded"));
    assert.deepEqual(
      new Set(r.profile.hudFonts.map((f) => f.family)),
      new Set(["Baloo 2", "Outfit"]),
    );
    assert.ok(Object.keys(r.fontHashes).length >= 3);
    assert.deepEqual(r.fontHashes, desktop.fontHashes);
    for (const role of ["meadow", "timber", "grain", "sod", "bank", "sky"])
      assert.equal(r.paintAttempts[role].at(-1), report.paintHashes[role]);
    assert.equal(r.terrainHash, desktop.terrainHash);
    assert.deepEqual(
      r.frames.map((f) => f.state),
      desktop.frames.map((f) => f.state),
    );
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.disposed, { geometries: 0, textures: 0 });
    assert.deepEqual(
      r.frames.map((f) => f.tick),
      [0, 275, 305, 351, 365, 449, 547],
    );
    checkReplay(r.replay);
    const { samples, inside, firstCrop, firstOutside, firstReentry, firstReturn } = r.replay.patrol;
    assert.deepEqual(
      [samples, inside, firstCrop, firstOutside, firstReentry, firstReturn],
      r.label === "portrait" ? [375, 179, 351, 370, 528, 547] : [375, 375, null, null, null, null],
    );
    for (const f of r.frames) {
      checkView(f, r.profile);
      assert.deepEqual(f.input, f.tick ? tickInputs[f.tick - 1] : null);
      const shot = phone ? "V07-61adf95-" + r.label + "-" : "V01-61adf95-";
      const prefix = "ART-MR-" + shot + (f.tick ? "t" + f.tick : "rest") + "-";
      for (const mode of ["graybox", "A"]) {
        const v = f.variants[mode];
        assert.equal(v.terrace.obstructions.length, v.terrace.blockedByMesh);
        assert.equal(
          v.terrace.visible + v.terrace.blockedByMesh + v.terrace.blockedByHud,
          v.terrace.inFrame,
        );
        assert.equal(
          v.coinSightline.post + v.coinSightline.hero + v.coinSightline.clearOfBoth,
          v.coinSightline.hits,
        );
        assert.equal(v.file, prefix + mode + ".png");
        assert.equal(v.hudFile, prefix + mode + "-HUD.png");
        png(v.file, r.profile.buffer);
        png(v.hudFile, r.profile.viewport);
        assert.notEqual(outputs[v.file], outputs[v.hudFile]);
      }
      assert.notEqual(outputs[f.variants.graybox.file], outputs[f.variants.A.file]);
      if (!phone && !f.tick) {
        assert.equal(outputs[f.variants.graybox.file], report.independentBaseline);
        assert.equal(f.variants.fit.file, prefix + "fit.png");
        png(f.variants.fit.file, r.profile.buffer);
        assert.equal(
          report.historicalCheck.identical,
          report.historicalCheck.archived === outputs[f.variants.fit.file],
        );
      }
      pairs++;
    }
  }
  assert.deepEqual(new Set(Object.keys(outputs)), expected);
  return {
    pairs,
    images: pairs * 4 + 1,
    outputs: expected.size,
    revision: report.runtime,
    reference: outputs[report.runs[0].frames[0].variants.A.file],
  };
}
if (process.argv[1] && resolve(process.argv[1]) === file) {
  assert.ok(process.argv[2], "usage: node verify.mjs CAPTURE_DIRECTORY");
  console.log(JSON.stringify(verify(resolve(process.argv[2]))));
}
