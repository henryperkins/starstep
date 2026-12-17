// Compare all paired events, including negative controls. Report the observed
// visibility windows rather than treating any historical crop as a target.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { digest } from "./review.mjs";

function spans(rows, predicate) {
  const runs = [];
  for (const r of rows.filter(predicate)) {
    const prev = runs.at(-1);
    if (prev && prev[1] + 1 === r.tick) prev[1]++;
    else runs.push([r.tick, r.tick]);
  }
  return runs;
}
function longest(rows, predicate) {
  return Math.max(0, ...spans(rows, predicate).map(([a, b]) => b - a + 1));
}
function clear(r) {
  return [r.name, r.mark].every((p) => p.contained && p.area > 0 && p.area === p.outsideHud);
}
function describe({ rows, frames, width, height, test }) {
  const view = rows.filter((r) => r.tablet);
  const cue = view.find((r) => r.detail);
  // The west detour observes the Ring tablet but interacts with Meadow.
  // Do not report a recognition window against another gate's prompt.
  const prompt = cue?.near === test.gate ? cue : null;
  const windows = spans(view, clear);
  const sustained = windows.find(([first, last]) => first <= prompt?.tick && last >= prompt?.tick);
  const onScreen = ([x, y]) => x >= 0 && x < width && y >= 0 && y < height;
  const covered = (r, [x, y]) =>
    r.hud.some(([l, t, right, b]) => l <= x && x < right && t <= y && y < b);
  const lead = (start) => (prompt && start != null ? prompt.tick - start : null);
  return {
    frames: frames.length,
    ticks: rows.length,
    prompt: cue?.tick ?? null,
    cue: cue?.cue,
    firstNear: view.find((r) => r.near)?.tick,
    end: rows.at(-1).course,
    firstInteraction: rows.find((r) => r.interact)?.tick,
    widthAtPrompt: prompt?.tablet.width,
    outside: spans(view, (r) => !r.tablet.width),
    missing: spans(view, (r) => !r.tablet.outsideHud),
    longestMissing: longest(view, (r) => !r.tablet.outsideHud),
    longestOffscreen: longest(view, (r) => !r.tablet.width),
    clearNameAndMark: windows,
    firstLead: lead(windows[0]?.[0]),
    continuousLead: prompt ? (lead(sustained?.[0]) ?? 0) : null,
    occludedCostAtPrompt: prompt && prompt.cost.area - prompt.cost.outsideHud,
    smallestBodyPx: Math.min(...view.map((r) => r.body[0][1] - r.body[2][1])),
    heroIssue: spans(view, (r) => !r.hero || !r.body.every((p) => onScreen(p) && !covered(r, p))),
    discIssue: spans(view, (r) => !r.landing || !r.disc || !onScreen(r.disc) || covered(r, r.disc)),
    clippedNearPlane: spans(view, (r) => r.nearClipped),
    airborne: spans(view, (r) => !r.grounded),
    manual: spans(view, (r) => r.manual > 0),
  };
}

const keys = [
  "tick",
  "digest",
  "course",
  "mode",
  "crests",
  "pos",
  "vel",
  "grounded",
  "support",
  "near",
  "interact",
  "announcement",
  "cue",
  "detail",
  "camera",
  "reduced",
  "manual",
  "yaw",
  "moveYaw",
  "pitch",
  "label",
  "need",
  "open",
  "hero",
  "landing",
  "baseEye",
  "hud",
  "shake",
  "eye",
  "look",
  "view",
];
const root = process.argv[2],
  results = {};
for (const folder of readdirSync(root, { withFileTypes: true }).filter((f) => f.isDirectory())) {
  const dir = join(root, folder.name);
  const [base, option] = ["baseline", "option"].map((v) =>
    JSON.parse(readFileSync(join(dir, v + ".json"))),
  );
  const { test, rows } = base;
  assert.equal(test.id, folder.name);
  assert.equal(base.variant, "baseline");
  assert.equal(option.variant, "option");
  assert.equal(base.config.preset, "balanced");
  assert.equal(base.config.art, "illustrated");
  assert.equal(base.config.pip, "craft");
  assert.equal(base.input, digest(readFileSync(join(dir, "input.json"))));
  for (const k of ["input", "served", "test", "config", "browser", "frames", "width", "height"])
    assert.deepEqual(option[k], base[k], test.id + " changed " + k);
  assert.equal(rows.length, test.last - test.first + 1);
  assert.equal(rows.length, option.rows.length);
  assert.deepEqual([...base.errors, ...option.errors], []);
  assert.deepEqual(
    base.frames,
    rows.filter((r) => r.tablet && (r.tick - test.first) % 2 === 0).map((r) => r.tick),
  );
  const changed = [];
  for (const [i, a] of rows.entries()) {
    assert.equal(a.tick, test.first + i);
    const b = option.rows[i];
    for (const key of keys) assert.deepEqual(b[key], a[key], test.id + " " + a.tick + " " + key);
    if (!a.tablet) continue;
    assert.equal(a.open, !test.locked);
    assert.equal(a.reduced, test.control === "reduced");
    assert.equal(a.camera, a.reduced || test.control === "free" ? "free" : "smart");
    if (a.near) assert.equal(a.near, test.control === "west" ? "meadow" : test.gate);
    if (JSON.stringify(a.projection) !== JSON.stringify(b.projection)) {
      assert(a.camera === "smart" && !a.reduced && test.layout === "portrait");
      changed.push(a);
    }
  }
  const last = rows.at(-1);
  if (test.control === "manual") assert(rows.some((r) => r.manual > 0) && !last.manual);
  else if (test.control === "west") {
    assert(rows.some((r) => r.near === "meadow" && r.cue.includes("Meadow Rise")));
    assert(last.interact && last.course === "meadow");
  } else if (test.control === "reverse")
    assert(rows.some((r) => !r.grounded && r.vel.z > 0) && last.grounded);
  else {
    assert(rows.some((r) => r.near === test.gate && r.detail && r.cue.includes(r.label)));
    if (!test.early) {
      assert(last.interact);
      assert.equal(last.course, test.locked ? "keep" : test.gate);
      if (test.locked) assert(last.announcement.includes(last.label));
    }
  }
  const result = (results[test.id] = {
    test,
    input: base.input,
    changedProjection: spans(changed, () => true),
    baseline: describe(base),
    option: describe(option),
  });
  for (const field of ["heroIssue", "discIssue", "clippedNearPlane"]) {
    assert.deepEqual(result.option[field], [], test.id + " " + field);
  }
  console.log(
    test.id,
    result.changedProjection,
    result.baseline.longestMissing,
    result.option.longestMissing,
    result.option.heroIssue,
    result.option.discIssue,
    result.option.clippedNearPlane,
  );
}
writeFileSync(join(root, "summary.json"), JSON.stringify(results, null, 2) + "\n");
