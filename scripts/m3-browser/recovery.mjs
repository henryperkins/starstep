import assert from "node:assert/strict";
import { sectionRoute } from "@/game/m3-routes";
import { drive, enter, exercise, interrupt, reopen, saved } from "./session.mjs";

export function pending(b, view, id, before) {
  const prior = JSON.parse(view.raw);
  assert.equal(prior.stars.length, before);
  assert.equal(prior.completed, false);
  assert.equal(prior.stars.includes(id), false);
  assert.deepEqual(view.s.durableFound, prior.stars.slice().sort());
  assert.deepEqual(view.s.found, [...prior.stars, id].sort());
  assert.ok(view.s.saveWarning && view.actions.includes("retry-save"));
  assert.ok(view.text.includes("Retry save"));
  assert.doesNotMatch(view.text, /Skykeep restored|Return to see the beacon/i);
  assert.ok(b.call("guard"));
  return prior;
}

export function retryAfterTab(b, id, count) {
  const card = b.call("read");
  assert.equal(card.s.mode, "crest");
  const before = pending(b, card, id, count - 1);
  assert.match(card.text, /Not saved yet/);
  b.screen("denied");
  b.click("return");
  const decision = b.call("read");
  assert.equal(decision.s.pendingConfirm.kind, "save-warning-return");
  assert.match(decision.text, /may be lost on reload or close/);
  b.screen("decision");
  b.click("stay");
  const away = interrupt(b);
  assert.equal(away.raw, card.raw);
  pending(b, away, id, count - 1);
  b.screen("after-tab-switch");
  const last = id === "clouds-far";
  let paused = away;
  if (last) {
    b.click("mute");
    paused = b.call("settle");
    const data = pending(b, paused, id, 3);
    assert.deepEqual(data, { ...before, revision: before.revision + 1, settings: { ...before.settings, muted: true } });
    b.screen("after-mute");
  }
  b.click("hub");
  const dialog = b.call("read");
  assert.ok(dialog.s.pendingConfirm.hasUnsavedProgress);
  assert.notEqual(dialog.s.pendingConfirm.token, decision.s.pendingConfirm.token);
  if (last) {
    b.call("deny", id);
    b.click("retry-save");
    const still = b.call("settle");
    assert.equal(still.raw, paused.raw);
    pending(b, still, id, 3);
    assert.deepEqual(still.s.pendingConfirm, dialog.s.pendingConfirm);
  }
  b.click("retry-save");
  const verified = b.call("settle");
  assert.equal(b.call("guard"), false);
  const data = saved(verified, count, id);
  assert.deepEqual(data.stars, [...before.stars, id]);
  assert.equal(data.settings.muted, last);
  assert.equal(data.completed, !last);
  assert.equal(verified.focus, "hub");
  assert.equal(verified.s.mode, "pause");
  const faults = b.page("window.study.report().faults");
  assert.equal(faults.length, last ? 2 : 1);
  assert.ok(faults.every(f => f.denied && f.id === id));
  assert.equal(faults[0].before, card.raw);
  assert.equal(faults.at(-1).submitted, verified.raw);
  b.screen("retry");
  b.evidence("recovery", { card, decision, away, paused, dialog, verified, faults });
  return verified;
}

export function loseGraphics(b) {
  assert.ok(b.page(`(() => {
    window.loss = document.querySelector("canvas[data-pip-model]").getContext("webgl2").getExtension("WEBGL_lose_context");
    window.loss.loseContext(); return true;
  })()`));
  b.wait("document.body.innerText.includes('Graphics interrupted')");
}

export function restoreGraphics(b) {
  b.page("window.loss.restoreContext(); true");
  b.wait("!document.body.innerText.includes('Graphics interrupted')");
  b.call("frame", 0);
  return b.call("settle");
}

export function lastIsle(options, graphics = false) {
  return exercise(options, b => {
    enter(b);
    b.call("deny", "clouds-far");
    const denied = drive(b, sectionRoute("integrated").tickInputs.slice(1, 2025));
    pending(b, denied, "clouds-far", 3);
    let verified;
    if (graphics) {
      loseGraphics(b);
      const lost = b.call("read");
      assert.match(lost.text, /discard 1 unsaved crest/);
      b.screen("graphics-lost");
      b.click("retry-save");
      const result = b.call("settle");
      saved(result, 4, "clouds-far");
      assert.match(result.text, /Graphics interrupted[\s\S]*Progress saved/);
      assert.doesNotMatch(result.text, /retry failed|unsaved crest/i);
      assert.equal(result.s.tick, lost.s.tick);
      b.screen("retry-while-lost");
      verified = restoreGraphics(b);
      assert.equal(verified.s.mode, "pause");
      assert.equal(verified.raw, result.raw);
      b.evidence("interruption", { lost, result, verified });
    } else verified = retryAfterTab(b, "clouds-far", 4);
    const play = reopen(b, "four", verified);
    saved(play, 4, "clouds-far");
    return { graphics, saved: play.s.durableFound };
  });
}

export function interruptedIsle(options) {
  return exercise(options, b => {
    enter(b);
    b.call("deny", "clouds-far");
    const denied = drive(b, sectionRoute("integrated").tickInputs.slice(1, 2025));
    pending(b, denied, "clouds-far", 3);
    b.evidence("before-interruption", denied);
    b.screen("before-interruption");
    // Deliberately terminate our disposable profile with the award pending.
    // The unconfirmed ID must never be presented as a durable seal on reopen.
    b.close();
    b.launch();
    const title = b.open();
    assert.equal(title.raw, denied.raw);
    assert.equal(b.call("guard"), false);
    enter(b);
    const play = b.call("run", [[25, []]]);
    saved(play, 3);
    assert.equal(play.s.course, "keep");
    assert.ok(!play.s.found.includes("clouds-far"));
    return { title, play };
  });
}

export function uncertainIsle(options, written, rollback = false) {
  return exercise(options, b => {
    enter(b);
    b.call("deny", "clouds-far", written ? "written" : "lost");
    const unknown = drive(b, sectionRoute("integrated").tickInputs.slice(1, 2025));
    const [fault] = b.page("window.study.report().faults");
    assert.ok(fault.failedRead);
    assert.equal(unknown.raw, fault.after);
    assert.equal(unknown.raw, written ? fault.submitted : fault.before);
    assert.equal(unknown.s.durableFound.length, 3);
    assert.equal(unknown.s.found.length, 4);
    assert.ok(unknown.s.saveWarning && unknown.actions.includes("retry-save"));
    assert.match(unknown.text, /Last Isle · Save unconfirmed/);
    assert.match(unknown.text, /4 earned · 3 saved · 1 pending/);
    assert.match(unknown.text, /Progress could not be verified\. Retry save before closing\./);
    assert.doesNotMatch(unknown.text, /Not saved yet/);
    assert.equal(b.call("guard"), true);
    b.screen("unknown");
    if (rollback) {
      // The original write completed, its readback threw and the independent
      // reread is waiting for delivery. Simulate another writer restoring the
      // exact three-crest record from this disposable profile in that gap.
      assert.ok(written && JSON.parse(fault.before).stars.length === 3);
      assert.equal(b.page(`(() => {
        const key = "starstep-save-v2", [fault] = window.study.report().faults;
        if (localStorage.getItem(key) !== fault.submitted || !fault.before) throw Error("Unexpected save");
        localStorage.setItem(key, fault.before);
        return localStorage.getItem(key);
      })()`), fault.before);
    }
    const reread = b.call("settle");
    let verified = reread;
    if (!written || rollback) {
      assert.equal(reread.raw, fault.before);
      pending(b, reread, "clouds-far", 3);
      assert.match(reread.text, /Last Isle · Save unconfirmed/);
      assert.doesNotMatch(reread.text, /Not saved yet/);
      b.screen("still-pending");
      b.click("retry-save");
      verified = b.call("settle");
    }
    assert.equal(b.call("guard"), false);
    assert.equal(verified.raw, fault.submitted);
    saved(verified, 4, "clouds-far");
    assert.match(verified.text, /· Saved/);
    assert.equal(verified.s.mode, "crest");
    b.evidence("readback", { fault, unknown, reread, verified });
    b.screen("resolved");
    saved(reopen(b, "four", verified), 4, "clouds-far");
    return { written, rollback, saved: verified.s.durableFound };
  });
}
