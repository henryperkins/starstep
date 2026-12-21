import assert from "node:assert/strict";
import test from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { recordJourney, journeys, replayM3, recorder, type M3Recording } from "@/game/m3-replay";
import { sectionRoute } from "@/game/m3-routes";
import { SAVE_KEY } from "@/game/save";
import { V2_KEY } from "@/game/save-v2";

const first = sectionRoute("integrated").tickInputs.slice(0, 643);
const summit = "meadow-summit";
const v1 = (stars: string[]) => JSON.stringify({ v: 1, stars, muted: true });

test("Recording V3 · an older delayed reread cannot resolve a later unknown write", async () => {
  const r = await recorder();
  try {
    await r.act({ type: "fault", fault: "written" });
    await r.play(first, false);
    await r.deliver(r.ids()[0]);
    const stale = r.ids()[0];
    await r.act({ type: "fault", fault: "lost" });
    await r.act({ type: "menu", command: "toggleMute" });
    const edit = r.ids().at(-1)!;
    assert.notEqual(stale, edit);
    await r.deliver(stale);
    assert.equal(r.finish().result, "inconclusive");
    await r.deliver(edit);
    assert.equal(r.finish().result, "inconclusive");
    await r.flush();
    assert.equal(r.finish().result, "pending");
    await r.act({ type: "menu", command: "retrySave" });
    await r.flush();
    const trace = r.finish();
    assert.equal(trace.result, "resolved");
    assert.equal(trace.end.save?.settings.muted, true);
    await replayM3(trace);
  } finally { r.dispose(); }
});

test("Recording V3 · rereading an absent V2 with a valid V1 resolves a lost write as still pending", async () => {
  const r = await recorder({ [SAVE_KEY]: v1(["keep-roof"]) });
  try {
    await r.act({ type: "fault", fault: "lost" });
    await r.play(first);
    const trace = r.finish();
    assert.equal(trace.end.raw, null);
    assert.deepEqual(trace.end.save?.stars, ["keep-roof"]);
    assert.equal(trace.result, "pending");
    assert.deepEqual(r.state().pending.earned, [summit]);
    await replayM3(trace);
  } finally { r.dispose(); }
});

test("Recording V3 · readback ambiguity, actual reopen and interruption", async () => {
  const ends = [];
  for (const fault of ["written", "lost"] as const) {
    const r = await recorder();
    try {
      await r.act({ type: "fault", fault });
      await r.play(first, false);
      const id = r.ids()[0];
      assert.ok(id);
      await r.deliver(id);
      const warning = r.state();
      assert.deepEqual(warning.durable?.stars ?? [], []);
      assert.deepEqual(warning.pending, { earned: [summit] });
      assert.match(warning.warnings[0], /could not be verified/);
      assert.equal(r.finish().result, "inconclusive");
      const reread = r.ids()[0];
      assert.notEqual(reread, id);
      await r.reload();
      const trace = r.finish();
      assert.deepEqual(trace.interruptions[0].outstanding, [reread]);
      assert.equal(trace.result, "resolved");
      assert.equal(trace.end.save?.stars.length ?? 0, fault === "written" ? 1 : 0);
      assert.equal(trace.end.raw, fault === "written" ? trace.events.flatMap(e => e.effects ?? []).find(e => e.id === id)!.post : null);
      ends.push(trace.end.hash);
      await replayM3(trace);
    } finally { r.dispose(); }
  }
  assert.notEqual(ends[0], ends[1]);
});

test("Recording V3 · commit and delivery order are distinct, delayed and reversed delivery converge", async () => {
  const hashes = [];
  for (const timing of ["normal", "late", "reversed"]) {
    const r = await recorder();
    try {
      await r.play(first, false);
      const firstId = r.ids()[0];
      if (timing === "normal") await r.deliver(firstId);
      await r.act({ type: "menu", command: "toggleMute" });
      const secondId = r.ids().at(-1)!;
      if (timing === "late") await r.deliver(firstId);
      await r.deliver(secondId);
      assert.ok(r.state().durable?.settings.muted);
      if (timing === "reversed") await r.deliver(firstId);
      assert.equal(r.state().durable?.revision, 2);
      assert.deepEqual(r.state().durable?.stars, [summit]);
      const trace = r.finish();
      const effects = trace.events.flatMap(e => e.effects ?? []).filter(e => e.writes.length);
      assert.deepEqual(effects.map(e => e.id), [firstId, secondId]);
      assert.equal(effects[0].post, effects[1].pre);
      assert.equal(trace.result, "resolved");
      hashes.push(trace.end.hash);
      await replayM3(trace);
    } finally { r.dispose(); }
  }
  assert.equal(new Set(hashes).size, 1);
});

test("Recording V3 · observed V1, transient V1 event, denied write and verified retry retain exact provenance", async () => {
  const raw = v1(["keep-roof"]);
  const r = await recorder({ [SAVE_KEY]: raw });
  try {
    const updated = v1(["keep-roof", "keep-lookout"]);
    await r.act({ type: "legacy", value: updated });
    await r.act({ type: "observe", signal: { kind: "storage", key: SAVE_KEY, newValue: v1(["keep-courtyard"]) } });
    await r.flush();
    assert.deepEqual(r.state().durable?.migration.confirmedV1Ids, ["keep-roof", "keep-lookout"]);
    await r.act({ type: "fault", fault: "denied" });
    await r.play(first);
    assert.deepEqual(r.state().pending.earned, [summit]);
    await r.act({ type: "observe", signal: { kind: "focus" } });
    await r.flush();
    assert.ok(r.state().warnings.length);
    for (const fault of ["unavailable", "coordination"] as const) {
      await r.act({ type: "fault", fault });
      await r.act({ type: "menu", command: "retrySave" });
      await r.flush();
      assert.ok(r.state().warnings.length);
    }
    await r.act({ type: "menu", command: "retrySave" });
    await r.flush();
    await r.reload();
    const trace = r.finish();
    assert.equal(trace.result, "resolved");
    assert.deepEqual(trace.end.save?.stars, ["keep-roof", "keep-lookout", summit]);
    assert.deepEqual(trace.end.save?.legacyAccess, ["clouds"]);
    assert.ok(trace.end.save?.settings.muted);
    assert.equal(trace.start.raw[SAVE_KEY], raw);
    assert.equal(trace.start.raw[V2_KEY], null);
    assert.equal(trace.events.flatMap(e => e.session ?? []).filter(e => e.kind === "request" && e.parent).length, 3);
    await replayM3(trace);
  } finally { r.dispose(); }
});

test("Recording V3 · a stored revision conflict cannot be overwritten by retry", async () => {
  const r = await recorder();
  try {
    await r.play(first);
    const original = r.finish().end.raw!;
    const conflict = JSON.stringify({ ...JSON.parse(original), stars: ["keep-courtyard"] });
    await r.act({ type: "replace", value: conflict });
    await r.act({ type: "menu", command: "toggleMute" });
    await r.flush();
    const blocked = r.finish();
    assert.equal(blocked.result, "pending");
    assert.equal(blocked.events.at(-1)?.receipt?.conflict, true);
    assert.equal(blocked.end.raw, conflict);
    assert.deepEqual(blocked.end.save?.stars, [summit]);
    await r.act({ type: "replace", value: original });
    await r.act({ type: "menu", command: "retrySave" });
    await r.flush();
    await r.reload();
    const trace = r.finish();
    assert.equal(trace.result, "resolved");
    assert.deepEqual(trace.end.save?.stars, [summit]);
    assert.equal(trace.end.save?.settings.muted, true);
    await replayM3(trace);
  } finally { r.dispose(); }
});

test("Recording V3 · an uncertain award is settled by a delivered reread only if it persisted", async () => {
  for (const fault of ["written", "lost"] as const) {
    const r = await recorder();
    try {
      await r.act({ type: "fault", fault });
      await r.play(first);
      const result = r.finish();
      assert.equal(result.result, fault === "written" ? "resolved" : "pending");
      const reread = result.events.flatMap(e => e.effects ?? []).find(e => e.kind === "reread")!;
      const receipt = result.events.find(e => e.receipt?.id === reread.id)!.receipt!;
      assert.equal(receipt.verified, fault === "written");
      if (fault === "lost") {
        await r.act({ type: "menu", command: "retrySave" });
        await r.flush();
      }
      await r.reload();
      const trace = r.finish();
      assert.equal(trace.result, "resolved");
      assert.deepEqual(trace.end.save?.stars, [summit]);
      await replayM3(trace);
    } finally { r.dispose(); }
  }
});

test("Recording V3 · reject changed input, fingerprints, reward, commit, callback, snapshot and truncated streams", async () => {
  const r = await recorder();
  let trace: M3Recording;
  try {
    await r.play(first);
    await r.reload();
    trace = JSON.parse(JSON.stringify(r.finish()));
  } finally { r.dispose(); }
  await replayM3(trace!);
  const tamper = [
    (d: M3Recording) => { d.fingerprint = "stale"; },
    (d: M3Recording) => { d.start.raw[SAVE_KEY] = v1(["keep-roof"]); },
    (d: M3Recording) => { d.events.find(e => e.action.type === "tick")!.action = { type: "tick", frame: { keys: ["KeyA"] } }; },
    (d: M3Recording) => { d.events.find(e => e.award)!.award = "crown-finale"; },
    (d: M3Recording) => { d.events.flatMap(e => e.effects ?? []).find(e => e.writes.length)!.post = null; },
    (d: M3Recording) => { d.events.splice(d.events.map(e => e.action.type).lastIndexOf("deliver"), 1); },
    (d: M3Recording) => { d.events.splice(1, 0, d.events[1]); },
    (d: M3Recording) => { [d.events[0], d.events[1]] = [d.events[1], d.events[0]]; },
    (d: M3Recording) => { d.events.at(-1)!.after = "wrong"; },
    (d: M3Recording) => { d.events.pop(); },
    (d: M3Recording) => { d.end.save!.completed = true; },
  ];
  for (const mutate of tamper) {
    const copy = structuredClone(trace!);
    mutate(copy);
    await assert.rejects(replayM3(copy));
  }
});

for (const name of journeys) test("Recording V3 · " + name + " via legal inputs, postgame and actual reload", async () => {
  const trace = await recordJourney(name);
  const firstWin = trace.events.find(e => e.display === "victory")!;
  assert.equal(trace.start.raw[V2_KEY], null);
  assert.equal(trace.result, "resolved");
  assert.equal(firstWin.saved, name === "completionist" ? 16 : 13);
  const before = trace.events.slice(0, firstWin.seq).flatMap(e => e.award ?? []);
  assert.equal(before.at(-1), "crown-finale");
  for (const objective of m3Campaign.objectives) {
    if (name === "no-reds" && objective.kind === "reds" || name === "no-mastery" && objective.kind === "mastery")
      assert.ok(!before.includes(objective.id));
  }
  assert.deepEqual(trace.events.flatMap(e => e.display ?? []), ["reveal", "victory", "credits", "complete"]);
  assert.equal(trace.events.filter(e => e.award).length, 16);
  assert.equal(trace.end.save?.completed, true);
  assert.deepEqual(trace.end.save?.stars.slice().sort(), m3Campaign.objectives.map(o => o.id).sort());
  assert.equal(trace.end.snapshot.mode, "title");
  assert.equal(trace.end.snapshot.course, "keep");
  assert.equal(trace.end.outstanding.length, 0);
  assert.equal(trace.end.save?.revision, 16);
  assert.ok(trace.events.some(e => e.transition === "crown>keep" && e.portal));
  if (name === "completionist") {
    assert.deepEqual(new Set(trace.events.filter(e => e.portal).map(e => e.transition)),
      new Set(["meadow>keep", "clouds>keep", "ember>keep", "crown>keep"]));
  }
  await replayM3(trace);
});

for (const order of ["retry-first", "reread-first"] as const) {
  test(`Recording V3 · a superseded Last Isle reread cannot clear a denied retry (${order})`, async () => {
    const r = await recorder();
    try {
      const inputs = sectionRoute("integrated").tickInputs;
      await r.play(inputs.slice(0, 2024));
      const before = r.finish().end.raw!;
      assert.equal(JSON.parse(before).stars.length, 3);
      await r.act({ type: "fault", fault: "written" });
      await r.play(inputs.slice(2024, 2025), false);
      await r.deliver(r.ids()[0]);
      assert.ok(JSON.parse(r.finish().end.raw!).stars.includes("clouds-far"));
      const read = r.ids()[0];
      await r.act({ type: "replace", value: before });
      await r.act({ type: "fault", fault: "denied" });
      await r.act({ type: "menu", command: "retrySave" });
      const retry = r.ids()[1];
      for (const id of order === "retry-first" ? [retry, read] : [read, retry]) await r.deliver(id);
      const pending = r.finish();
      assert.equal(pending.result, "pending");
      assert.equal(pending.end.raw, before);
      assert.deepEqual(pending.end.save, JSON.parse(before));
      assert.deepEqual(r.state().pending.earned, ["clouds-far"]);
      assert.ok(r.state().warnings.length && r.sim.saveWarning);
      assert.ok(r.sim.found.has("clouds-far") && !r.sim.durableFound.has("clouds-far"));
      await r.act({ type: "menu", command: "retrySave" });
      await r.flush();
      assert.equal(r.sim.saveWarning, null);
      await r.reload();
      const trace = r.finish();
      assert.equal(trace.result, "resolved");
      assert.ok(r.sim.durableFound.has("clouds-far"));
      assert.equal(JSON.parse(trace.end.raw!).stars.length, 4);
      await replayM3(trace);
    } finally { r.dispose(); }
  });
}

test("Recording V3 · an independent reread still covers a failed lock while the bytes are intact", async () => {
  const r = await recorder();
  try {
    await r.act({ type: "fault", fault: "written" });
    await r.play(first, false);
    await r.deliver(r.ids()[0]);
    await r.act({ type: "fault", fault: "coordination" });
    await r.act({ type: "menu", command: "retrySave" });
    await r.deliver(r.ids()[1]);
    await r.flush();
    assert.equal(r.sim.saveWarning, null);
    assert.ok(r.sim.durableFound.has(summit));
    const trace = r.finish();
    assert.equal(trace.result, "resolved");
    await replayM3(trace);
  } finally { r.dispose(); }
});

test("Recording V3 · deleting bytes before callback delivery cannot create a saved crest", async () => {
  for (const mode of ["written", "verified"] as const) {
    const r = await recorder();
    try {
      if (mode === "written") await r.act({ type: "fault", fault: mode });
      await r.play(first, false);
      if (mode === "written") await r.deliver(r.ids()[0]);
      const bytes = r.finish().end.raw!;
      await r.act({ type: "replace", value: null });
      await r.flush();
      const pending = r.finish();
      assert.equal(pending.result, "pending");
      assert.equal(pending.end.raw, null);
      assert.equal(pending.end.save, null);
      assert.deepEqual(r.state().pending.earned, [summit]);
      assert.ok(r.sim.saveWarning && !r.sim.durableFound.has(summit));
      await r.act({ type: "replace", value: bytes });
      await r.act({ type: "menu", command: "retrySave" });
      await r.flush();
      assert.equal(r.sim.saveWarning, null);
      assert.ok(r.sim.durableFound.has(summit));
      await replayM3(r.finish());
    } finally { r.dispose(); }
  }
});

test("Recording V3 · a terminal storage replacement cannot be certified by an earlier successful callback", async () => {
  const r = await recorder();
  try {
    await r.play(first);
    const bytes = r.finish().end.raw!;
    for (const value of [null, "damaged", JSON.stringify({ ...JSON.parse(bytes), stars: [] })]) {
      await r.act({ type: "replace", value });
      assert.equal(r.finish().result, "inconclusive");
    }
    await r.act({ type: "replace", value: bytes });
    const trace = r.finish();
    assert.equal(trace.result, "resolved");
    await replayM3(trace);
  } finally { r.dispose(); }
});

test("Recording V3 · focus before immediate reload keeps the interrupted request and effect in their generation", async () => {
  const r = await recorder();
  try {
    await r.act({ type: "observe", signal: { kind: "focus" } });
    const id = r.ids()[0];
    assert.ok(id);
    await r.reload();
    const trace = r.finish();
    assert.deepEqual(trace.interruptions, [{ generation: 1, outstanding: [id], bytes: null }]);
    const observe = trace.events.find(e => e.action.type === "observe")!;
    assert.deepEqual(observe.session?.map(e => e.kind), ["observation", "request"]);
    assert.deepEqual(observe.effects?.map(e => e.id), [id]);
    for (const e of trace.events) {
      const requests = (e.session ?? []).flatMap(s => s.kind === "request" ? [s.requestId] : []);
      const submitted = (e.effects ?? []).filter(op => op.kind !== "load").map(op => op.id);
      assert.deepEqual(submitted, requests);
      assert.ok(requests.every(key => key.startsWith(e.generation + ".")));
    }
    await replayM3(trace);
  } finally { r.dispose(); }
});
