// Join trusted local kit exports by contents, never by their filenames.
// A complete measurement grid is still subject to operator and owner review.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { checkedInput, hash } from "../stage7-arrival/checks.mjs";
import { verifyTrial, aggregate } from "../stage7-materials/debrief.mjs";
import { GAME, ART, ROLES, summary } from "../stage7-materials/protocol.mjs";
import { readObservation, touchSchema } from "./touch/observation.mjs";

const kitHashes = {
  device: "4640b7c2e97dbf12475e55cd10cd2ad74919b66295f4ddcb20bc63bb85973754",
  touch: "fdac6766fe0887da275126cb90a17339befb1abb2035837aa910817bbfa226c9",
};
export function checkKits(device, touch) {
  const sums = checkedInput(device, "SHA256SUMS", kitHashes.device);
  for (const line of sums.toString().trim().split("\n")) {
    const [h, f] = line.split("  ");
    checkedInput(device, f, h);
  }
  const { expected } = JSON.parse(readFileSync(join(device, "build.json")));
  const raws = Object.fromEntries(
    Object.keys(ROLES).map((key) => {
      const name = key === "pip" ? "Pip.glb" : key + ".png";
      return [key, statSync(join(device, "assets", name)).size];
    }),
  );
  const build = JSON.parse(checkedInput(touch, "build.json", kitHashes.touch));
  for (const [f, h] of Object.entries(build.outputs)) checkedInput(touch, f, h);
  return { expected, raws, build };
}

const phoneViews = ["portrait", "landscape"];
const slots = ["desktop", ...phoneViews].flatMap((v) => [v + "-signed", v + "-fit"]);
const automated =
  /swiftshader|llvmpipe|softpipe|lavapipe|software raster|microsoft basic render|headless|emulat(?:ed|or|ion)|simulator|automated qa/i;
export function classify(p, model, isObservation = false) {
  const {
    viewport: [w, h],
    dpr,
    browser,
    gpu,
  } = p;
  const flag = isObservation ? p.coarse : p.touch;
  assert.ok(
    [w, h].every((n) => Number.isSafeInteger(n) && n > 0) && Number.isFinite(dpr) && dpr > 0,
    "Missing screen measurements",
  );
  assert.ok(
    typeof flag === "boolean" &&
      typeof browser === "string" &&
      browser &&
      typeof gpu === "string" &&
      gpu,
    "Invalid device identity",
  );
  if (flag) assert.ok(w !== h, "Ambiguous phone orientation");
  else if (!isObservation)
    assert.ok(w >= 820, "Desktop window uses the mobile profile. Repeat at full width.");
  if (isObservation) {
    assert.equal(typeof p.automation, "boolean", "Missing automation flag");
    assert.ok(flag && p.maxTouchPoints > 0, "Expected a touch screen");
    assert.equal(p.ratio, Math.min(dpr, 1.35));
    assert.deepEqual(p.buffer, [Math.floor(w * p.ratio), Math.floor(h * p.ratio)]);
    assert.deepEqual(p.shadowMap, [1024, 1024]);
  }
  const view = flag ? (w > h ? "landscape" : "portrait") : "desktop";
  const software = !!p.automation || automated.test([browser, gpu, p.vendor, model].join(" "));
  return { view, software };
}

function network(roles) {
  const list = Object.values(roles);
  const sum = (key) =>
    list.every((r) => Number.isSafeInteger(r[key]) && r[key] >= 0)
      ? list.reduce((n, r) => n + r[key], 0)
      : null;
  return { transferBytes: sum("transfer"), encodedBytes: sum("encoded"), rawBytes: sum("raw") };
}

export function measurements(record, view) {
  const limit = view === "desktop" ? 20 : 40;
  return aggregate(record).map((row) => {
    const trials = record.trials.filter((t) => t.mode === row.mode);
    const segments = trials.flatMap((t) => t.passes.find((p) => p.name === row.pass).windows);
    const counts = segments.flatMap((w) => w.raw.counts);
    const after = segments.map((w) => w.after);
    const repeats = trials.map((t) => ({
      ...network(t[row.pass]),
      fetchAndVerifyMs: row.pass === "cold" ? t.fetchAndVerifyMs : t.warmFetchAndVerifyMs,
      ...(row.pass === "cold"
        ? {
            contextDecodeAndUploadMs: t.contextDecodeAndUploadMs,
            decodeMs: Object.values(t.assetTiming).reduce((n, a) => n + a.decodeMs, 0),
            uploadAndSyncMs: Object.values(t.assetTiming).reduce(
              (n, a) => n + a.uploadAndSyncMs,
              0,
            ),
          }
        : {}),
    }));
    return {
      ...row,
      repeats,
      peakEndCounts: {
        textures: Math.max(...after.map((a) => a.textures)),
        geometries: Math.max(...after.map((a) => a.geometries)),
      },
      calls: summary(counts.map((pair) => pair[0])),
      triangles: summary(counts.map((pair) => pair[1])),
      timerStatuses: [...new Set(segments.map((w) => w.gpu.status))],
      targetMs: limit,
      pooledP95WithinTarget: row.frame.p95 <= limit,
      repeatP95WithinTarget: row.repeatP95.map((v) => v <= limit),
      phoneWindowsAtLeast30fps: view === "desktop" ? null : row.slowestWindowFPS >= 30,
    };
  });
}

const signature = (p) => [p.browser, p.gpu, p.dpr, p.ratio, p.shadowMap];
function trace(t) {
  const [width, height] = t.profile.viewport;
  return t.trials[0].passes[0].windows.map((w) => {
    for (const frame of [w.first, w.last]) {
      assert.deepEqual(
        [
          frame?.camera?.fov,
          frame?.camera?.near,
          frame?.camera?.aspect,
          frame?.lights?.lighting?.length,
          frame?.pose?.level,
        ],
        [52, 0.12, width / height, 2, w.window.course],
        "Signed replay, light rig or lens mismatch",
      );
      const { x, z } = frame.pose.player;
      const [fill, key] = frame.lights.lighting;
      assert.deepEqual(
        [fill.type, fill.intensity, key.type, key.intensity, key.position, key.target],
        ["HemisphereLight", 1.15, "DirectionalLight", 2.35, [x + 16, 26, z + 10], [x, 0, z]],
        "Signed lighting mismatch",
      );
    }
    return [w.stateDigest, w.transformDigest, w.first, w.last];
  });
}

export function reviewSet(entries, kits) {
  const timed = new Map(),
    touch = [],
    seen = new Set(),
    warnings = new Set();
  const phone = [],
    controls = new Set();
  for (const { name, sha256, r } of entries) {
    assert.ok(!seen.has(sha256), "Duplicate file " + name);
    seen.add(sha256);
    const p = r.profile;
    if (r.schema === touchSchema) {
      const obs = readObservation(r, kits.build);
      const id = classify(p, obs.observation.model, true);
      touch.push({ name, sha256, ...id, profile: p, ...obs });
      if (!id.software) phone.push({ model: obs.observation.model, profile: p });
      controls.add(obs.controls);
      continue;
    }
    const checked = verifyTrial(r, kits.expected);
    assert.deepEqual(checked.raws, kits.raws, "Transfer payload does not match kit");
    const id = classify(p, r.device);
    for (const t of r.trials)
      for (const pass of t.passes) {
        assert.ok(Number.isFinite(pass.fps) && pass.fps > 0, "Invalid measurement interval");
        for (const w of pass.windows) {
          assert.ok(
            w.intervals.mean > 0 && w.fps === 1000 / w.intervals.mean,
            "Frame rate mismatch",
          );
          assert.ok(
            [w.after.geometries, w.after.textures].every(Number.isSafeInteger),
            "Resource counts",
          );
        }
      }
    const slot = id.view + (r.fit ? "-fit" : "-signed");
    assert.ok(
      !timed.has(slot),
      "Two trials for " + slot + ". Review separate sets without dropping failures.",
    );
    if (p.touch && !id.software) phone.push({ model: r.device, profile: p });
    const row = {
      name,
      sha256,
      slot,
      ...id,
      device: r.device,
      profile: p,
      recorded: r.recorded,
      completed: r.completed,
      notes: checked.notes,
      intervals: checked.frames,
      rows: measurements(r, id.view),
    };
    timed.set(slot, {
      row,
      trace: trace(r),
      draws: r.trials[0].passes[0].windows.map((w) => w.countsDigest),
    });
  }
  assert.ok(seen.size, "No device exports found");
  assert.ok(controls.size <= 1, "Touch replay controls disagree");
  for (const v of ["desktop", ...phoneViews]) {
    const a = timed.get(v + "-signed"),
      b = timed.get(v + "-fit");
    if (!a || !b) continue;
    assert.deepEqual(
      a.row.profile,
      b.row.profile,
      v + " renderer, browser or viewport changed between geometry runs",
    );
    assert.deepEqual(
      a.trace,
      b.trace,
      v + " simulation, camera or light changed between geometry runs",
    );
    assert.notDeepEqual(
      a.draws,
      b.draws,
      v + " signed and fitted studies have identical draw traces. Check scope.",
    );
    if (a.row.device !== b.row.device)
      warnings.add(v + " model labels differ. Confirm hardware and conditions.");
  }
  for (const f of phone.slice(1)) {
    assert.deepEqual(
      signature(f.profile),
      signature(phone[0].profile),
      "Use one phone and browser for both orientations",
    );
    if (f.model !== phone[0].model)
      warnings.add("Confirm all phone files refer to the same device. Labels differ.");
  }
  const trials = slots.filter((k) => timed.has(k)).map((k) => timed.get(k).row);
  const excluded = [...trials, ...touch].filter((v) => v.software).map((v) => v.name);
  const missing = slots.filter((k) => !timed.has(k) || timed.get(k).row.software);
  const needsTouch = phoneViews.filter(
    (v) =>
      !touch.some(
        (t) =>
          t.view === v &&
          t.mode === "A" &&
          t.trustedTouchEvent &&
          !t.software &&
          t.contacts.some((c) => c.support === 15),
      ),
  );
  return {
    schema: "starstep/device-review/1",
    runtime: GAME,
    art: ART,
    kitHashes,
    decision:
      "No automatic hardware certification, material selection, D8 activation or batch release.",
    excludedSoftware: excluded,
    missingPhysicalTimings: missing,
    missingLiveObservations: needsTouch,
    notes: [...warnings],
    intervals: trials.reduce((n, r) => n + r.intervals, 0),
    trials,
    touch,
  };
}

function files(paths) {
  return paths
    .flatMap((file) =>
      statSync(file).isDirectory()
        ? readdirSync(file)
            .filter((f) => /\.json$/i.test(f))
            .map((f) => join(file, f))
        : [file],
    )
    .map((file) => {
      const bytes = readFileSync(file);
      return {
        name: basename(file),
        sha256: hash(bytes),
        r: JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/, "")),
      };
    });
}
const fixed = (n) => n.toFixed(2);
export function main(device, touch, args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { out: { type: "string" } },
  });
  assert.ok(positionals.length, "Supply an exports folder or a list of JSON files");
  const result = reviewSet(files(positionals), checkKits(device, touch));
  for (const t of result.trials) {
    console.log(
      "\n" +
        t.slot +
        " · " +
        (t.software ? "Software only" : "Confirm hardware with operator") +
        " · " +
        t.profile.viewport.join(" × "),
    );
    console.table(
      t.rows.map((r) => ({
        pass: r.pass,
        mode: r.mode,
        "p95 ms": fixed(r.frame.p95),
        "two runs": r.repeatP95.map(fixed).join(" / "),
        "p99 ms": fixed(r.frame.p99),
        fps: fixed(r.fps),
        "min segment fps": fixed(r.slowestWindowFPS),
        "CPU p95": fixed(r.cpu.p95),
        "GPU p95": r.gpu ? fixed(r.gpu.p95) : "—",
      })),
    );
    for (const n of t.notes) console.log(n);
  }
  for (const t of result.touch)
    console.log(
      t.view,
      t.mode,
      t.source,
      t.software ? "Software only" : "Confirm device",
      t.observation.ring,
      t.observation.feet,
    );
  console.log("\n" + result.intervals + " timed intervals checked.");
  if (result.excludedSoftware.length)
    console.log(
      result.excludedSoftware.length +
        " software or automated files excluded from physical coverage.",
    );
  console.log(
    "Outstanding physical timings · " +
      (result.missingPhysicalTimings.join(", ") || "Confirm hardware, conditions and exceptions"),
  );
  console.log(
    "Outstanding live touch review · " +
      (result.missingLiveObservations.join(", ") || "Review operator notes and contacts"),
  );
  for (const warning of result.notes) console.log(warning);
  console.log(result.decision);
  if (values.out) writeFileSync(values.out, JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [device, touch, ...args] = process.argv.slice(2);
  assert.ok(device && touch, "Supply DEVICE TOUCH EXPORTS [--out NEW_FILE]");
  main(device, touch, args);
}
