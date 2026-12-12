import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { profiles, states, checkProgress, signed } from "../checks.mjs";
import { hash, first, read, previous } from "./common.mjs";
import { validate, measure } from "./layout.mjs";

export function evidence(finish, hud, touch) {
  const finishLog = read(join(finish, "finish.json"));
  const hudLog = read(join(hud, "hud.json"));
  const old = read(join(previous, "gray-comparison.json"));
  const results = { signed, browser: hudLog.version, gray: {}, views: {}, files: {} };
  assert.equal(finishLog.signed, signed);
  assert.equal(hudLog.signed, signed);
  assert.equal(finishLog.browser, hudLog.version);
  assert.deepEqual(hudLog.errors, []);
  assert.equal(hudLog.jump, true);
  assert.deepEqual(
    hudLog.writes.map((v) => v.denied),
    [true, true, false, true, true, true],
  );
  const cases = [
    ...Object.keys(states),
    "reload",
    "320x568",
    "360x800",
    "375x667",
    "393x852",
    "430x932",
    "844x390",
    "390x844",
  ];
  assert.deepEqual(Object.keys(hudLog.cases).sort(), [...cases].sort());
  for (const name of cases) {
    const pair = hudLog.cases[name],
      key = name === "reload" ? "saved" : states[name] ? name : "denied";
    validate(pair);
    checkProgress(key, pair.view);
    for (const r of [pair.baseline, pair.proposal])
      assert.deepEqual(measure(r.layout, pair.view.boxes), r.metrics);
    if (pair.applied) {
      assert.deepEqual(pair.applied.ids, states[key].durable);
      assert.ok(Math.abs(pair.applied.sole) < 1e-5);
      assert.deepEqual(hudLog.journals[name], first.profiles.portrait.ui.outcomes[name].journal);
    }
    const b = pair.baseline.metrics,
      p = pair.proposal.metrics;
    const { width, height, safeTop, controls } = pair.proposal.layout;
    const size = controls.find((a) => a.label === "Retry save");
    results.views[name] = {
      width,
      height,
      safeTop,
      centers: [b.centers.length, p.centers.length],
      intersections: [b.tiles.length, p.tiles.length],
      clearance: p.clearance,
      footBlocked: [!!b.overFeet.length, !!p.overFeet.length],
      area: [b.coverage, p.coverage],
      retry: size ? [size.width, size.height] : null,
      beaconY: pair.view.boxes.find((b) => b.id === "beacon").cy,
    };
  }
  for (const name of Object.keys(profiles)) {
    const frames = finishLog.profiles[name];
    for (const [key, state] of Object.entries(states)) {
      const w = frames[key];
      assert.equal(w.outside, 0);
      assert.equal(w.changed > 0, state.durable.length > 0);
      assert.deepEqual(w.replaced, state.durable);
      assert.ok(w.restored && w.originalsMatched);
      const original = hash(readFileSync(join(finish, name, key + "-first.png")));
      assert.equal(original, first.files[name + "/ART-SK-V05-" + key + "-study.png"]);
      if (state.durable.length === 0)
        assert.equal(original, hash(readFileSync(join(finish, name, key + "-brass.png"))));
    }
    assert.equal(frames.saved.delta.prior, old[name].study.pendingToSaved);
    assert.ok(frames.saved.delta.revised > frames.saved.delta.prior);
    assert.equal(frames.pending.delta.revised, old[name].study.stoneToPending);
    assert.deepEqual(frames.denied.delta, { prior: 0, revised: 0 });
    results.gray[name] = {
      sample: frames.saved.sample,
      prior: frames.saved.delta.prior,
      revised: frames.saved.delta.revised,
      signed: old[name].signed.pendingToSaved,
    };
  }
  const interaction = read(join(touch, "touch.json"));
  results.touch = {};
  for (const w of [320, 390]) {
    const { locked, meadow, airborne } = interaction[w];
    assert.equal(airborne.grounded, false);
    assert.ok(airborne.z < 15.75);
    for (const g of [locked, meadow]) {
      const m = measure(g.layout, []);
      assert.ok(g.layout.controls.some((c) => c.label === "Enter"));
      for (const k of ["overFeet", "overlap", "controlOverlap", "clipped", "undersized"])
        assert.deepEqual(m[k], []);
    }
    assert.equal(locked.course, "keep");
    assert.equal(meadow.course, "meadow");
    results.touch[w] = {
      airborneZ: airborne.z,
      locked: locked.layout.cue,
      open: meadow.layout.cue,
    };
  }
  for (const [label, folder] of [
    ["finish", finish],
    ["hud", hud],
    ["touch", touch],
  ])
    for (const f of readdirSync(folder, { recursive: true }).sort())
      if (/\.(png|json)$/.test(f))
        results.files[label + "/" + f] = hash(readFileSync(join(folder, f)));
  return results;
}
