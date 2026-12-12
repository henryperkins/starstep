// Recheck exported evidence after transport. No browser, game or private assets needed.
import { readFileSync, existsSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { GAME, ART, PIP, FREEZE, MAPS, PROFILES, CASES, check } from "./protocol.mjs";
import { verifyTrial } from "./debrief.mjs";
import {
  sha256,
  equal,
  verifyPose,
  readFigure,
  verifyPng,
  verifyProfile,
  verifyVisualCase,
  rootOf,
} from "./evidence.mjs";
import { analyzePixels } from "./pixels.mjs";

const profiles = Object.keys(PROFILES),
  keys = Object.keys(CASES);
export const scopes = ["signed", "fit"];
const selected = [...keys, ...keys.filter((k) => CASES[k].fit)];
const visualOrder = selected.map((id, i) => [id, i >= keys.length, i % 2 ? "B" : "A"]);
const trim = (s) => s.trim().split("\n").at(-1);
const assetName = (role) => "assets/" + (role === "pip" ? "Pip.glb" : role + ".png");
export function inspectEvidence(root, { pixels = true, timing = true } = {}) {
  const read = (...parts) => readFileSync(join(root, ...parts));
  const json = (...parts) => JSON.parse(read(...parts));
  const digest = (...parts) => sha256(read(...parts));
  const build = json("Device", "build.json"),
    journal = json("sources", "map-bake.json");
  const inventory = json("sources", "Sources.json");
  const provenance = (m) => equal([m.game, m.art, m.pip], [GAME, ART, PIP], "frozen revisions");
  provenance(build);
  provenance(journal);
  equal(
    [inventory.runtime, inventory.revision, inventory.counts.preproduction],
    [GAME, ART, 247],
    "art inventory",
  );
  equal(digest("sources", "freeze.json"), FREEZE, "signed freeze");
  const freeze = json("sources", "freeze.json");
  for (const [file, hash] of Object.entries(build.tools)) {
    check(/^[a-z0-9.-]+$/.test(file), "Tool name");
    equal(digest("tools", file), hash, "capture source " + file);
  }
  for (const [file, hash] of Object.entries(build.inputs)) {
    equal(
      inventory.files["docs/preproduction/specimens/" + file]?.sha256,
      hash,
      "inventory " + file,
    );
    equal(digest("sources", file), hash, "source " + file);
  }
  for (const f of ["index.html", "serve.mjs", "trial.css", "protocol.mjs", "debrief.mjs"])
    equal(digest("Device", f), digest("tools", f), "device " + f);
  const hashes = { pip: PIP, ...build.expected };
  for (const [role, hash] of Object.entries(hashes)) {
    equal(digest("Device", assetName(role)), hash, role + " bytes");
    if (role === "pip") continue;
    const [folder, name] = MAPS[role];
    equal(
      json("sources", folder, "report.json").outputs[name],
      hash,
      role + " original paint report",
    );
    equal(journal.attempts[role].at(-1), hash, role + " bake");
  }
  const pipReport = json("sources", "pip-craft", "report.json");
  const points = readFigure(read("Device", assetName("pip")), pipReport);
  equal(json("sources", "pip-craft", "gltf-validation.json").issues.numErrors, 0, "Pip validation");
  const kit = digest("Device", "lab.js");
  const header = (stage, area) => {
    const m = json(area, "manifest.json");
    provenance(m);
    equal(
      [m.kit, m.stage, m.smoke, m.hardware, m.ownerDecision],
      [kit, stage, false, false, "Open"],
      "identity " + area,
    );
    check(Date.parse(m.end) >= Date.parse(m.start), "Unfinished " + stage);
    check(
      m.runs.every((r) => !r.errors.length),
      "Browser errors " + stage,
    );
    equal(
      m.runs.map((r) => [r.profile, r.scope]),
      profiles.flatMap((p) => (stage === "timing" ? scopes.map((s) => [p, s]) : [[p, null]])),
      "coverage " + area,
    );
    return m;
  };
  const visual = header("visual", "visual"),
    network = header("network", "network");
  const output = {
    game: GAME,
    art: ART,
    pip: PIP,
    lab: kit,
    browser: visual.browser,
    checks: {},
    frames: [],
    transfer: [],
    timings: [],
  };
  const geom = json("gates", "geom", "summary.json"),
    hud = json("gates", "geom", "m2-camera-hud.json");
  equal(
    [
      geom.scenariosChecked,
      geom.uniqueSightlines,
      geom.violations,
      geom.wallLaneViolations,
      geom.mp04LandingOk,
      geom.mp00bLandingOk,
      geom.errors,
    ],
    [26, 13, 0, 0, true, true, []],
    "signed camera",
  );
  equal(
    [hud.passed, hud.scenarios, hud.captures, hud.errors, hud.issues],
    [true, 26, 64, [], []],
    "signed HUD",
  );
  equal(
    JSON.parse(trim(read("gates", "freeze.log").toString())),
    { freeze: "unchanged", courses: 4, legalReplays: 14 },
    "freeze report",
  );
  const tests = read("gates", "focused.log").toString();
  check(tests.includes("# pass 29\n") && tests.includes("# fail 0\n"), "Focused tests");
  output.checks.gates = {
    courses: 4,
    replays: 14,
    tests: 29,
    cameras: 26,
    sightlines: 13,
    hud: 64,
  };
  const files = {};
  const registered = new Map();
  for (const [stage, report] of [
    ["visual", visual],
    ["network", network],
  ]) {
    equal(report.browser, visual.browser, "browser " + stage);
    for (const r of report.runs) {
      const { profile: name, info } = r;
      verifyProfile(name, info.profile);
      equal(
        [r.after.disposed.geometries, r.after.disposed.textures],
        [0, 0],
        "visual resource release",
      );
      for (const [role, hash] of Object.entries(hashes)) {
        const path = assetName(role);
        equal(info.inputs[role].sha256, hash, "fetched " + role);
        equal(info.assets[role].hash, hash, "texture " + role);
        equal(info.inputs[role].raw, read("Device", path).length, "raw " + role);
        equal(info.assets[role].colorSpace, "srgb", "texture space " + role);
        equal(
          info.assets[role].size,
          role === "pip" ? [896, 896] : [512, 512],
          "texture dimensions " + role,
        );
      }
      if (stage === "network") {
        const paths = [
          "/",
          "/trial.css",
          "/lab.js",
          "/assets/baloo2.woff2",
          "/assets/outfit.woff2",
          ...Object.keys(hashes).map((k) => "/" + assetName(k)),
        ];
        equal(r.requests.map((q) => q.path).sort(), paths.sort(), "page requests");
        for (const q of r.requests) {
          const file = q.path === "/" ? "index.html" : q.path.slice(1);
          equal(q.raw, read("Device", file).length, "response length");
          check(
            q.transfer >= q.encoded && q.encoded > 0 && q.raw >= q.encoded,
            "Invalid encoded bytes",
          );
        }
        const sum = (rows) =>
          Object.fromEntries(
            ["raw", "encoded", "transfer"].map((k) => [k, rows.reduce((acc, r) => acc + r[k], 0)]),
          );
        const row = {
          profile: name,
          devicePage: sum(r.requests),
          art: sum(Object.values(info.inputs)),
          pip: sum([info.inputs.pip]),
        };
        if (output.transfer.length)
          for (const part of ["devicePage", "art", "pip"])
            equal(row[part], output.transfer[0][part], "network " + part);
        output.transfer.push(row);
        continue;
      }
      registered.set(name, info.profile);
      equal(
        r.cases.map((c) => [c.id, c.fit, c.first]),
        visualOrder,
        "poses " + name,
      );
      equal(
        r.after.loads.map((l) => [l.course, l.fit]),
        r.cases.map((c) => [CASES[c.id].course, c.fit]),
        "transitions " + name,
      );
      const env = {};
      for (const l of r.after.loads) {
        env[l.course] ??= l.env;
        equal(l.env, env[l.course], "environment reset");
      }
      check(env.keep.fog !== env.meadow.fog, "Environment profiles");
      for (const c of r.cases) {
        const path = rootOf(name, c),
          get = (k) => read("visual", path, k + ".png");
        const signed = r.cases.find((h) => h.id === c.id && !h.fit);
        const required = verifyVisualCase(c, name, info, signed);
        equal(
          c.support,
          freeze.courses.find((x) => x.id === c.source.pose.level).solids,
          "contact surfaces " + path,
        );
        const pose = verifyPose(c, points);
        for (const key of required) {
          const file = path + "/" + key + ".png";
          const hash = c.evidence[key];
          verifyPng(
            get(key),
            key.endsWith("-HUD") ? info.profile.viewport : info.profile.buffer,
            hash,
          );
          files[file] = hash;
        }
        const comparison = pixels ? analyzePixels(c, get) : null;
        if (comparison)
          check(
            comparison.outside === 0,
            "Unexpected background pixel " + path + " · " + comparison.outside,
          );
        output.frames.push({ path, pose, comparison });
      }
    }
  }
  equal(files, visual.outputs, "complete image manifest");
  output.checks.images = Object.keys(files).length;
  output.checks.pairs = {
    signed: profiles.length * keys.length,
    study: profiles.length * (selected.length - keys.length),
  };
  output.checks.pixels = pixels;
  if (timing) {
    const m = header("timing", "timings");
    equal(m.browser, visual.browser, "timing browser");
    const reports = {};
    for (const run of m.runs) {
      const name = run.profile + "-" + run.scope + ".json";
      equal(run.file, name, "timing filename");
      const record = json("timings", name);
      equal(record.profile, registered.get(run.profile), "timing quality");
      equal(record.fit, run.scope === "fit", "timing scope");
      reports[name] = digest("timings", name);
      const verdict = verifyTrial(record, build.expected);
      check(verdict.software, "Unexpected device class");
      output.timings.push({ file: name, ...verdict });
    }
    equal(m.outputs, reports, "timing digest");
    output.checks.intervals = output.timings.reduce((n, r) => n + r.frames, 0);
  }
  return output;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values: v } = parseArgs({
    options: {
      root: { type: "string" },
      quick: { type: "boolean" },
      "visual-only": { type: "boolean" },
    },
  });
  const root = resolve(v.root || join(dirname(fileURLToPath(import.meta.url)), ".."));
  const report = inspectEvidence(root, { pixels: !v.quick, timing: !v["visual-only"] });
  const saved = join(root, "reports", "verification.json");
  if (!v.quick && !v["visual-only"] && existsSync(saved))
    equal(report, JSON.parse(readFileSync(saved)), "verification report");
  console.log("Rechecked " + root + "\n" + JSON.stringify(report.checks, null, 2));
}
