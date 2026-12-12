// Standalone delivery verification, no runtime packages or browser required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  hash,
  checkedInput,
  runtime,
  checkCameraEvidence,
  checkGateLogs,
} from "../stage7-arrival/checks.mjs";
import {
  controls,
  header,
  checkCoins,
  checkProfile,
  markerSeries,
  checkFrames,
  endpoint,
} from "./checks.mjs";

export function verify(root) {
  const here = dirname(fileURLToPath(import.meta.url));
  const m = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
  header(m);
  for (const [key, digest] of Object.entries({
    paintHashes: "c51b618beb7a896db9fef5e9c90d56606062d615ba13a4d1f017bebd886f2db0",
    inputHashes: "bfcae1f655c235e70c28383164c3ac3982020eba51c5394ba869adf349697aa4",
    sourceHashes: "fa03622c897c62b38eb7d045f1b510a9a86a24af8d880036ed87a93df9b3373b",
    fontHashes: "3e9b35e2fa1f40557a89830eb317b27357370dd189b1a8485f9a21bbfaece55f",
  }))
    assert.equal(hash(JSON.stringify(m[key])), digest, key);
  assert.deepEqual(
    Object.keys(m.toolHashes).sort(),
    [
      "capture.mjs",
      "gates.mjs",
      "reference.mjs",
      "compare.mjs",
      "routes.mjs",
      "scene.mjs",
      "sightlines.mjs",
      "variants.mjs",
      "../stage7-arrival/checks.mjs",
      "../stage7-arrival/look.mjs",
    ].sort(),
  );
  for (const [file, digest] of Object.entries(m.toolHashes)) checkedInput(here, file, digest);
  const verified = new Set();
  const get = (n) => {
    assert.match(n, /^[a-zA-Z0-9][a-zA-Z0-9._/-]+$/);
    assert.ok(!n.includes("..") && Object.hasOwn(m.outputs, n), "Missing output " + n);
    verified.add(n);
    return checkedInput(root, n, m.outputs[n]);
  };
  const json = (n) => JSON.parse(get(n));
  const log = (name) => get("checks/" + name + ".log").toString();
  assert.match(log("freeze"), /"freeze":"unchanged","courses":4,"legalReplays":14/);
  checkGateLogs(log("course"), log("asset"), log("focused"));
  assert.ok(log("camera").includes(runtime));
  checkCameraEvidence(
    ...["summary", "m2-camera-hud", "crest-browser-summary"].map((s) =>
      json("checks/geometry/" + s + ".json"),
    ),
  );
  const replays = {},
    traces = {};
  for (const [route, [ticks, , digest, control]] of Object.entries(controls)) {
    const filename = "replays/" + route + ".json";
    assert.equal(m.outputs[filename], digest, "Unexpected input " + route);
    const replay = (replays[route] = json(filename));
    assert.deepEqual(
      [replay.manifestVersion, replay.startSave, replay.tickInputs.length],
      [2, null, ticks],
    );
    assert.equal(m.browserReference[route], control);
    endpoint(route, m.reference[route]);
    traces[route] = json("traces/" + route + ".json").trace;
  }
  assert.deepEqual(replays.miss.tickInputs.slice(0, 585), replays.timber.tickInputs.slice(0, 585));
  const contact = (route, tick) => traces[route].find((row) => row.tick === tick);
  assert.equal(contact("hedge", 1463).mode, "crest");
  for (const [tick, index] of [
    [1210, 4],
    [1333, 5],
    [1428, 6],
    [1616, 5],
    [1691, 4],
    [1795, 0],
  ])
    assert.equal(contact("hedge", tick).support, index);
  assert.equal(traces.coins.find((t) => t.coins === 1).tick, 319);
  assert.equal(traces.coins.find((t) => t.coins === 2).tick, 347);
  assert.equal(traces.timber.find((t) => t.mastery).tick, 604);
  assert.equal(traces.timber.find((t) => t.mode === "crest").tick, 606);
  assert.equal(traces.miss.find((t) => t.tick > 585 && t.grounded).tick, 614);
  const images = new Set(),
    runs = {};
  function checkImage(file, size) {
    assert.ok(!images.has(file), "Repeated frame path " + file);
    images.add(file);
    const bytes = get(file);
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], size);
    assert.equal(bytes.subarray(-8, -4).toString("ascii"), "IEND");
  }
  let posed = 0,
    art = 0,
    native = 0,
    motion = 0,
    states = 0,
    nearPlanes = 0;
  for (const filename of m.runs) {
    const run = json(filename);
    const { route, label } = run;
    assert.equal(filename, "runs/" + label + "-" + route + ".json");
    checkProfile(run);
    assert.equal(run.controlHash, m.browserReference[route]);
    for (const [k, attempts] of Object.entries(run.attempts))
      assert.equal(attempts.at(-1), m.paintHashes[k]);
    const { end, save, reloaded } = run.summary;
    assert.deepEqual(
      { end, save, reloaded },
      ((r) => ({ end: r.end, save: r.save, reloaded: r.reloaded }))(m.reference[route]),
    );
    if (route === "coins") checkCoins(run);
    checkFrames(run, replays[route], traces[route], m, checkImage);
    markerSeries(run);
    states += run.summary.ticks;
    nearPlanes += run.nearChecks;
    for (const row of run.frames) {
      if (row.key) {
        posed++;
        art += Object.keys(row.views).length;
      }
      if (row.native) native++;
      if (row.film) motion += Object.keys(row.views).length;
    }
    (runs[label] ??= {})[route] = run;
  }
  assert.deepEqual([posed, art, native, images.size, motion], [141, 246, 57, 606, 524]);
  assert.deepEqual([...verified].sort(), Object.keys(m.outputs).sort());
  return {
    m,
    runs,
    traces,
    result: {
      runtime,
      profiles: Object.keys(runs).length,
      replays: Object.keys(controls).length,
      states,
      nearPlanes,
      poses: posed,
      art,
      graybox: native,
      pngs: images.size,
      motion,
      outputs: verified.size,
      geometrySightlines: 13,
      geometryCases: 26,
      provisional: "A",
      hardware: "pending",
      D8: "open",
    },
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.ok(process.argv[2], "verify.mjs EXTRACTED_FOLDER");
  console.log(JSON.stringify(verify(resolve(process.argv[2])).result, null, 2));
}
