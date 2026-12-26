import assert from "node:assert/strict";
import { campaignTrips, crownTraversal, revisitCrown, sectionTicks } from "@/game/m3-routes";
import { recordJourney, recorder } from "@/game/m3-replay";
import { V2_KEY } from "@/game/save-v2";
import { drive, enter, exercise, interrupt, pause, reopen, saved } from "./session.mjs";
import { retryAfterTab } from "./recovery.mjs";

const finale = "crown-finale";
const between = events => events.flatMap(e => e.action.type === "tick" ? [e.action.frame] : []);
const idle = (b, n = 25) => b.call("run", [[n, []]]);
const inFocus = (b, id) => {
  b.wait(`document.activeElement?.dataset.pauseAction === ${JSON.stringify(id)}`);
  return b.call("read");
};

function journal(b, count, missing) {
  pause(b);
  b.click("journal");
  const before = b.call("read");
  const rows = b.page(`[...document.querySelectorAll("[data-crest-id]")].map(row =>
    ({ id: row.dataset.crestId, status: row.dataset.status, hint: row.querySelector("p")?.textContent }))`);
  assert.match(before.text, new RegExp(count + "/16 saved"));
  if (missing.length) {
    assert.deepEqual(rows.map(row => row.id).sort(), [...missing].sort());
    assert.ok(rows.every(row => row.status === "not-earned" && row.hint?.length));
  } else assert.match(before.text, /Collection complete/);
  if (missing.includes("ember-secret")) assert.match(before.text, /Cinder Alcove[\s\S]+behind the brick wall/i);
  b.evidence("journal-" + count, { before, rows });
  b.screen("journal-" + count);
  b.click("back");
  inFocus(b, "journal");
  b.click("resume");
  assert.equal(b.call("read").focus, "CANVAS");
}

function collection(b) {
  const view = inFocus(b, "collection-continue");
  assert.match(view.text, /Every crest is home/i);
  assert.match(view.text, /100% complete/i);
  assert.equal(b.page("document.querySelectorAll('.ending-seals i').length"), 16);
  b.screen("collection");
  b.click("collection-continue");
  assert.equal(b.call("read").focus, "CANVAS");
}

function victory(b, mode, count) {
  const result = b.call("ending", mode);
  b.evidence("ending", result);
  if (mode === "reduced") {
    assert.equal(result.arrived.focus, "victory-continue");
    assert.equal(result.result.still, "true");
    assert.ok(b.page('!!document.querySelector(".ending-medal[data-before] img")'));
  } else {
    assert.equal(result.arrived.focus, "skip-reveal");
    if (mode === "watch") {
      assert.ok(result.times.length > 1);
      assert.ok(result.duration >= 2650 && result.duration <= 3000, "Reveal duration " + result.duration);
    } else assert.equal(result.result.frameCount, result.arrived.frameCount, "First-frame skip required");
  }
  const victory = inFocus(b, "victory-continue");
  assert.equal(victory.s.course, "keep");
  assert.equal(victory.s.support, 0);
  assert.match(victory.text, /Skykeep restored/i);
  assert.ok(victory.text.toLowerCase().includes(count + " of 16 crests saved"));
  assert.equal(victory.overflow, 0);
  if (count === 13) assert.match(victory.text, /3 crests remain/i);
  b.screen("victory");
  b.click("victory-credits");
  const first = inFocus(b, "credits-next");
  assert.match(first.text, /Pip/);
  b.screen("credits");
  if (mode === "watch") {
    b.click("credits-next");
    const last = inFocus(b, "credits-finish");
    assert.match(last.text, /Thank you for playing/i);
    b.screen("thanks");
    b.click("credits-finish");
  } else b.click("credits-skip");
  if (count === 16) collection(b);
  const after = b.call("read");
  assert.equal(after.focus, "CANVAS");
  assert.equal(after.raw, victory.raw);
  const play = b.call("run", [[10, ["KeyA"]], [18, []]]);
  assert.ok(play.s.x < -.4 && play.s.mode === "play");
  b.screen("restored");
  return { play, duration: result.duration };
}

async function replayCrown(b, savedBytes) {
  // The same **observed** V2 bytes are read in an independent sim to plan
  // mover waits. The browser only ever receives keyboard and button input.
  const r = await recorder({ [V2_KEY]: savedBytes });
  const inputs = [];
  try {
    await r.play(sectionTicks([1, "Enter"], [25]));
    await r.play(revisitCrown);
    for (const f of crownTraversal(r.sim, true)) {
      await r.play([f]);
      inputs.push(f);
    }
  } finally { r.dispose(); }
  const gate = drive(b, revisitCrown);
  assert.equal(gate.s.course, "crown");
  assert.equal(gate.assets.crownArt, "illustrated");
  const end = drive(b, inputs);
  assert.equal(end.s.course, "keep");
  assert.equal(end.raw, savedBytes);
  assert.equal(end.focus, "CANVAS");
  const history = b.page("window.study.report().history");
  assert.equal(history.filter(e => e.award).length, 0);
  assert.deepEqual(history.filter(e => e.s.mode === "crest"), []);
  b.evidence("revisit", { inputs, gate, end });
  return end;
}

export async function journey(options, name, mode, recover = false, trace = null) {
  trace ??= await recordJourney(name);
  const { before, after } = campaignTrips(name);
  const goal = before.length + 1;
  const summit = trace.events.findIndex(e => e.award === finale);
  const route = between(trace.events.slice(0, summit + 1));
  assert.deepEqual(route[0].keys, ["Enter"]);
  return exercise(options, async b => {
    enter(b);
    if (recover) b.call("deny", finale);
    const card = drive(b, route.slice(1));
    b.call("keys", []);
    assert.equal(card.s.mode, "crest");
    assert.equal(card.s.course, "crown");
    assert.equal(card.s.checkpointRank, 3);
    assert.equal(card.focus, "return");
    const history = b.page("window.study.report().history");
    const observed = history.flatMap(e => e.entry ? [e.entry.from + ">" + e.entry.to] : []);
    const expected = trace.events.slice(0, summit + 1).flatMap(e => e.transition ?? []);
    assert.deepEqual(observed, expected, "Browser course transitions differ from the legal replay");
    const awards = history.filter(e => e.award);
    assert.equal(awards.length, goal);
    const ids = [];
    for (const [i, row] of awards.entries()) {
      ids.push(before[i]?.id ?? finale);
      assert.deepEqual(row.s.found, [...ids].sort());
      if (!recover || i + 1 !== goal) {
        assert.match(row.text, /· Saved/);
        saved(row, i + 1, ids[i]);
      }
    }
    assert.match(awards[2].text, /Ring Isles is now open/);
    assert.match(awards[5].text, /Ember Stair is now open/);
    const opensAt = before.findIndex(step => step.id === "ember-vault");
    assert.match(awards[Math.max(11, opensAt)].text, /Crown of Skykeep is now open/);
    for (const [course, marker] of Object.entries({ clouds: "ringArt", ember: "emberArt", crown: "crownArt" })) {
      assert.ok(awards.some(a => a.s.course === course && a.assets[marker] === "illustrated"));
    }
    const crown = history.filter(e => e.s.course === "crown");
    assert.deepEqual([...new Set(crown.map(e => e.s.checkpointRank))], [0, 1, 2, 3]);
    if (name === "mixed") {
      const fall = crown.find(e => e.s.health === 6 && e.s.checkpointRank === 1)?.s;
      assert.ok(fall && Math.abs(fall.z - fall.checkpoint.z) < .2);
      assert.equal(card.s.health, 8);
    }
    b.screen("summit");
    if (recover) {
      retryAfterTab(b, finale, goal);
      b.click("hub");
    } else if (mode === "reduced") {
      interrupt(b);
      b.click("settings");
      b.click("reduce-motion");
      assert.equal(JSON.parse(b.call("settle").raw).settings.reducedMotion, true);
      b.click("back");
      b.click("hub");
    } else if (name === "completionist") {
      const toRing = between(trace.events.slice(summit + 1, trace.events.findIndex(e => e.transition === "crown>keep")));
      const atRing = drive(b, toRing);
      assert.match(atRing.text, /Return to Skykeep/);
      b.screen("summit-ring");
      drive(b, sectionTicks([1, "KeyG"]));
    } else b.click("return");
    const { play, duration } = victory(b, mode, goal);
    const first = saved(play, goal, finale);
    assert.equal(b.page("window.study.report().faults.length"), recover ? 1 : 0);
    assert.deepEqual(first.stars, ids);
    if (mode === "reduced") {
      pause(b);
      b.click("settings");
      b.click("reduce-motion");
      b.call("settle");
      b.click("back");
      b.click("resume");
    }
    let latest = reopen(b, "win-" + goal, b.call("read"));
    if (after.length) {
      assert.equal(goal, 13);
      journal(b, 13, after.map(t => t.id));
      for (const [i, leg] of after.entries()) {
        // The recorded return may have no discard dialog after a red-set win.
        const frames = leg.frames;
        for (let start = 0; start < frames.length;) {
          const next = frames.findIndex((f, index) => index >= start && f.command === "confirm");
          latest = drive(b, frames.slice(start, next < 0 ? frames.length : next));
          if (next < 0) break;
          if (latest.s.pendingConfirm) latest = drive(b, [frames[next]]);
          start = next + 1;
        }
        assert.equal(latest.s.course, "keep");
        const next = saved(latest, 14 + i, leg.id);
        assert.deepEqual(next.stars, [...ids, ...after.slice(0, i + 1).map(t => t.id)]);
        if (i === 0 && name === "mixed") {
          latest = reopen(b, "cinder-14", latest);
          saved(latest, 14, "ember-secret");
          journal(b, 14, after.slice(1).map(t => t.id));
        }
      }
      idle(b);
      collection(b);
      latest = reopen(b, "full", b.call("read"));
    }
    saved(latest, 16, finale);
    const end = await replayCrown(b, latest.raw);
    const quiet = reopen(b, "postgame", end);
    saved(quiet, 16, finale);
    journal(b, 16, []);
    b.screen("quiet");
    return { name, mode, recover, duration, first, final: JSON.parse(quiet.raw), route: trace.digest };
  });
}
