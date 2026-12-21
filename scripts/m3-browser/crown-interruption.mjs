import assert from "node:assert/strict";
import { recordJourney } from "@/game/m3-replay";
import { revisitCrown } from "@/game/m3-routes";
import { loseGraphics, restoreGraphics } from "./recovery.mjs";
import { drive, enter, exercise, pause, saved } from "./session.mjs";

// Delay fulfillment of two actual GLB body reads past departure. Keep
// their original bytes and AbortSignal. Never synthesize a successful load.
function holdSkyline() {
  const fetch = window.fetch.bind(window);
  const log = window.skylineVisits = [];
  window.fetch = async (...args) => {
    const response = await fetch(...args);
    const path = new URL(response.url, location.href).pathname;
    if (!/\/crown-sunwing(?:-[\w-]+)?\.glb$/.test(path)) return response;
    const signal = args[1]?.signal;
    const visit = { path, status: response.status, aborted: false, delivered: false, hold: log.length < 2 };
    log.push(visit);
    signal.addEventListener("abort", () => { visit.aborted = true; }, { once: true });
    const read = response.arrayBuffer.bind(response);
    response.arrayBuffer = async () => {
      const bytes = await read();
      visit.bytes = bytes.byteLength;
      if (visit.hold) await new Promise(resolve => { window.releaseSkyline = resolve; });
      visit.delivered = true;
      return bytes;
    };
    return response;
  };
}

export async function crownInterruptions(options) {
  const route = await recordJourney("mixed");
  const ticks = route.events.filter(e => e.action.type === "tick");
  const first = ticks.findIndex(e => e.transition === "keep>crown");
  let edge = ticks.findIndex(e => e.recovery === 1);
  assert.ok(first > 1 && edge > first);
  while (ticks[edge - 1].action.frame.keys.includes("KeyD")) edge--;
  const frames = ticks.map(e => e.action.frame);
  assert.deepEqual(frames[first].keys, ["KeyG"]);
  const again = revisitCrown.findIndex(f => f.keys.includes("KeyG"));
  assert.ok(again > 0);
  return exercise({ ...options, extra: "(" + holdSkyline + ")();" }, b => {
    enter(b);
    const approach = drive(b, frames.slice(1, first));
    saved(approach, 12, "ember-vault");
    const raw = approach.raw;
    for (let i = 0; i < 2; i++) {
      if (i) drive(b, revisitCrown.slice(0, again));
      b.call("keys", ["KeyG"]);
      b.call("frame", 1);
      b.call("keys", []);
      b.wait("typeof window.releaseSkyline === 'function'");
      const pending = b.call("read");
      assert.equal(pending.s.course, "crown");
      assert.equal(pending.assets.crownArt, "loading");
      assert.equal(pending.raw, raw);
      pause(b);
      b.click("hub");
      const back = b.call("read");
      assert.equal(back.s.course, "keep");
      assert.equal(back.s.mode, "play");
      const release = b.page("window.releaseSkyline(); delete window.releaseSkyline; true");
      assert.equal(release, true);
      b.call("art");
      const after = b.call("settle");
      const visit = b.page("window.skylineVisits.at(-1)");
      assert.equal(visit.status, 200);
      assert.ok(visit.bytes > 0 && visit.aborted && visit.delivered);
      assert.equal(after.s.course, "keep");
      assert.equal(after.assets.skykeep, "illustrated");
      assert.equal(after.assets.crownArt, undefined);
      assert.equal(after.raw, raw);
      b.evidence("leave-" + (i + 1), { pending, back, after, visit });
    }
    const arrived = drive(b, revisitCrown);
    assert.equal(arrived.assets.crownArt, "illustrated");
    const checkpoint = drive(b, frames.slice(first + 1, edge));
    assert.equal(checkpoint.s.support, 3);
    assert.equal(checkpoint.s.checkpointRank, 1);
    assert.equal(checkpoint.s.health, 8);
    for (const jump of [false, true]) {
      const before = jump ? b.call("run", [[5, ["Space"]]]) : checkpoint;
      assert.equal(before.s.grounded, !jump);
      loseGraphics(b);
      const lost = b.call("read");
      const restored = restoreGraphics(b);
      assert.equal(restored.s.mode, "pause");
      assert.equal(restored.s.tick, lost.s.tick);
      for (const k of ["x", "y", "z", "health", "checkpointRank", "course"]) assert.equal(restored.s[k], before.s[k], k);
      assert.equal(restored.raw, raw);
      b.click("resume");
      const play = b.call("run", [[70, []]]);
      assert.ok(play.s.tick > restored.s.tick);
      assert.equal(play.s.mode, "play");
      assert.equal(play.s.support, 3);
      assert.equal(play.s.checkpointRank, 1);
      assert.equal(play.s.health, 8);
      assert.equal(play.raw, raw);
      assert.equal(play.focus, "CANVAS");
      b.evidence(jump ? "jump" : "checkpoint", { before, lost, restored, play });
    }
    const visits = b.page("window.skylineVisits");
    assert.equal(visits.length, 3);
    assert.ok(!visits[2].aborted && visits[2].delivered && visits[2].status === 200);
    assert.equal(visits[2].bytes, visits[0].bytes);
    assert.equal(visits[2].bytes, visits[1].bytes);
    b.screen("checkpoint");
    return { visits, approach, arrived, checkpoint };
  });
}
