// Check an extracted R2 capture against the archived controls and the owner's exact file.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkedInput,
  runtime,
  study,
  toolsBase,
  freezeHash,
  checkGateLogs,
  checkCameraEvidence,
  checkReplay,
  checkView,
} from "../stage7-arrival/checks.mjs";
import { archive, here } from "./sources.mjs";

export function checkChoice(m, decision) {
  const { d8 } = decision;
  assert.deepEqual(
    [m.schema, m.runtime, m.study, m.toolsBase, m.freezeHash],
    ["starstep/meadow-reference/2", runtime, study, toolsBase, freezeHash],
  );
  assert.deepEqual([decision.runtime, decision.art], [runtime, study]);
  assert.deepEqual(m.choices, decision.choices);
  const rest = m.runs[0].frames[0];
  assert.deepEqual(
    [m.reference, rest.variants.A.file, m.outputs[m.reference]],
    [d8.filename, d8.filename, d8.sha256],
  );
  assert.deepEqual([rest.tick, m.runs[0].profile.viewport, d8.hud], [d8.tick, d8.viewport, false]);
}

export function verify(root, base, decision) {
  const m = JSON.parse(readFileSync(join(root, "manifest.json")));
  const key = "Arrival/manifest.json";
  const prior = JSON.parse(checkedInput(base, key, archive[key]));
  checkChoice(m, decision);
  assert.deepEqual(m.archive, archive);
  for (const prop of ["inputHashes", "sourceHashes"]) assert.deepEqual(m[prop], prior[prop]);
  const { coin, ...tiles } = m.paintHashes;
  assert.deepEqual(tiles, prior.paintHashes);
  assert.equal(coin, "2270446778d9604416a0f32024a547c0b375b1f1f772022feda21bc11fd23e46");
  const expected = [
    "sources.mjs",
    "reference.mjs",
    "selection.mjs",
    "../stage7-arrival/look.mjs",
    "../stage7-arrival/scene.mjs",
    "../stage7-materials/digest.mjs",
    "../stage7-meadow/variants.mjs",
  ];
  assert.deepEqual(Object.keys(m.toolHashes).sort(), expected.sort());
  for (const n of expected) checkedInput(here, n, m.toolHashes[n]);
  const seen = new Set();
  const read = (n) => {
    assert.ok(!seen.has(n), "Repeated file " + n);
    seen.add(n);
    return checkedInput(root, n, m.outputs[n]);
  };
  const log = (n) => read("checks/" + n + ".log").toString();
  assert.match(log("freeze"), /"freeze":"unchanged","courses":4,"legalReplays":14/);
  checkGateLogs(log("course"), log("asset"), log("focused"));
  assert.ok(log("camera").includes(runtime));
  checkCameraEvidence(
    ...["summary", "m2-camera-hud", "crest-browser-summary"].map((n) =>
      JSON.parse(read("checks/geometry/" + n + ".json")),
    ),
  );
  const replay = "ART-MR-V01-entry-inputs.json";
  assert.equal(m.outputs[replay], prior.outputs[replay]);
  assert.equal(JSON.parse(read(replay)).tickInputs.length, 649);
  assert.deepEqual(
    m.runs.map((r) => r.label),
    ["desktop", "portrait", "landscape"],
  );
  let pairs = 0;
  for (const [i, r] of m.runs.entries()) {
    const original = prior.runs[i];
    for (const name of [
      "profile",
      "replay",
      "solids",
      "terrainHash",
      "anchors",
      "pipBounds",
      "pristineCounts",
    ])
      assert.deepEqual(r[name], original[name]);
    checkReplay(r.replay);
    assert.deepEqual(r.disposed, { geometries: 0, textures: 0 });
    assert.deepEqual(
      r.frames.map((f) => f.tick),
      [0, 275, 305, 351, 365, 449, 547],
    );
    for (const [j, f] of r.frames.entries()) {
      const prev = original.frames[j];
      assert.deepEqual(
        [f.state, f.input, f.shared, f.variants.graybox],
        [prev.state, prev.input, prev.shared, prev.variants.graybox],
      );
      checkView(f, r.profile);
      if (f.tick === 0 || f.tick === 305) assert.equal(f.variants.A.coinSightline.post, 0);
      for (const v of ["graybox", "A"])
        for (const k of ["file", "hudFile"]) {
          const n = f.variants[v][k],
            old = prev.variants[v][k];
          assert.equal(n, v === "A" ? old.replace("-A", "-A-r2") : old);
          if (v === "graybox") assert.equal(m.outputs[n], prior.outputs[old]);
          else assert.notEqual(m.outputs[n], prior.outputs[old]);
          const data = read(n);
          assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
          assert.deepEqual(
            [data.readUInt32BE(16), data.readUInt32BE(20)],
            k === "file" ? r.profile.buffer : r.profile.viewport,
          );
        }
      pairs++;
    }
  }
  assert.deepEqual([...seen].sort(), Object.keys(m.outputs).sort());
  return {
    pairs,
    images: 4 * pairs,
    matchedControls: 2 * pairs,
    checkedStates: m.runs.reduce((n, r) => n + r.replay.checkedStates, 0),
    reference: m.reference,
    sha256: m.outputs[m.reference],
    status: decision.d8.status,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [
    root,
    base,
    decision = join(here, "../../docs/preproduction/stage7/meadow-reference.json"),
  ] = process.argv.slice(2);
  assert.ok(root && base, "Supply REFERENCE_DIR STAGE7_DIR [DECISION_JSON]");
  console.log(JSON.stringify(verify(root, base, JSON.parse(readFileSync(decision))), null, 2));
}
