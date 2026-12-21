import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { browser } from "./driver.mjs";

const digest = path => createHash("sha256").update(readFileSync(new URL("../../" + path, import.meta.url))).digest("hex");
const heroes = {
  production: digest("public/assets/hero/pip.glb"),
  craft: digest("docs/preproduction/specimens/pip-craft/pip-craft.glb"),
};
const courses = ["keep", "meadow", "clouds", "ember", "crown"];

export function assertTitle(view, bytes = null, expected = process.env.STARSTEP_D18_STUDY === "1" ? "craft" : "production") {
  const { assets, s, text, raw } = view;
  const summary = JSON.parse(assets.campaign);
  assert.equal(summary.campaign, "m3-16");
  assert.equal(summary.stage, "integrated");
  assert.equal(summary.treatment, "illustrated");
  assert.deepEqual(summary.courses, courses);
  assert.equal(new Set(summary.includedIds).size, 16);
  assert.ok(Object.hasOwn(heroes, expected));
  assert.equal(assets.pipModel, expected);
  assert.equal(assets.pipDigest, heroes[expected]);
  assert.equal(s.course, "keep");
  assert.equal(s.mode, "title");
  assert.equal(raw, bytes);
  assert.equal(view.overflow, 0);
  assert.match(text, bytes && JSON.parse(bytes).stars.length ? /Continue/ : /Start/);
  const saved = bytes ? JSON.parse(bytes).stars : [];
  assert.deepEqual(s.found, [...saved].sort());
  assert.deepEqual(s.durableFound, s.found);
  assert.equal(s.saveWarning, null);
}

export function checkDiagnostics(report) {
  const { observed, errors } = report;
  assert.deepEqual(observed.errors, []);
  assert.deepEqual(errors.errors, []);
  assert.deepEqual(report.console.messages.filter(m => m.type === "error"), []);
  assert.deepEqual(observed.resources.filter(([, status]) => status >= 400), []);
  assert.match(observed.renderer, /.+/);
  assert.equal(observed.last.overflow, 0);
}

/** RLE of held keys, preserving single-frame menu edges. */
export function group(frames) {
  const runs = [];
  for (const { keys, command } of frames) {
    const last = runs.at(-1);
    if (last && !command && !last[2] && last[1].join() === keys.join()) last[0]++;
    else runs.push(command ? [1, keys, command] : [1, keys]);
  }
  return runs;
}

export function drive(b, frames) {
  for (let start = 0; start < frames.length; start += 1800) {
    const state = b.call("run", group(frames.slice(start, start + 1800)));
    if (start + 1800 >= frames.length) return state;
  }
  return b.call("read");
}

export function enter(b) {
  b.call("frame", 0);
  b.call("frame", 1);
  b.call("art");
  b.click("start");
  assert.equal(b.snapshot().mode, "play");
}

export function pause(b) {
  b.run("click", 'button[aria-label="Pause"]');
  assert.equal(b.snapshot().mode, "pause");
}

export function interrupt(b) {
  b.run("tab", "new", "about:blank");
  b.run("tab", "t1");
  b.call("frame", 0);
  const paused = b.call("settle");
  const events = b.page("window.study.report().events");
  const hide = events.findLastIndex(e => e.name === "visibilitychange" && e.visible === "hidden");
  assert.ok(hide >= 0 && events.slice(hide + 1).some(e => e.visible === "visible" && e.name === "focus"));
  assert.equal(paused.s.mode, "pause");
  return paused;
}

export function saved(view, count, id) {
  const data = JSON.parse(view.raw);
  assert.equal(data.stars.length, count);
  assert.equal(new Set(data.stars).size, count);
  if (id) assert.ok(data.stars.includes(id));
  assert.equal(data.completed, data.stars.includes("crown-finale"));
  assert.deepEqual(view.s.durableFound, [...data.stars].sort());
  assert.deepEqual(view.s.found, view.s.durableFound);
  assert.equal(view.s.pendingConfirm, null);
  assert.equal(view.s.saveWarning, null);
  assert.ok(!view.actions.includes("retry-save"));
  return data;
}

export function reopen(b, name, previous) {
  const report = b.diagnostics();
  b.evidence(name, report);
  checkDiagnostics(report);
  assert.equal(b.call("guard"), false);
  b.close();
  b.launch();
  const title = b.open();
  assertTitle(title, previous.raw);
  b.evidence(name + "-reopen", title);
  b.call("frame", 0);
  b.call("frame", 1);
  b.call("art");
  b.screen(name + "-reopen");
  enter(b);
  const play = b.call("run", [[25, []]]);
  assert.equal(play.s.course, "keep");
  assert.equal(play.s.mode, "play");
  assert.equal(play.dialog, undefined);
  assert.equal(play.focus, "CANVAS");
  assert.equal(play.raw, previous.raw);
  return play;
}

/** Always retain failure evidence, including in a partially loaded page. */
export async function exercise(options, scenario) {
  const b = browser(options);
  try {
    b.launch();
    const title = b.open();
    b.evidence("title", title);
    assertTitle(title);
    const result = await scenario(b);
    const report = b.diagnostics();
    b.evidence("final", report);
    checkDiagnostics(report);
    b.evidence("result", { ...result, profile: b.profile, renderer: report.observed.renderer, ua: report.observed.ua });
    return result;
  } catch (error) {
    try { b.screen("failure"); b.evidence("failure", b.diagnostics()); } catch { /* Preserve the first failure. */ }
    throw error;
  } finally {
    b.close();
  }
}
