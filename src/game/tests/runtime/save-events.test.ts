import assert from "node:assert/strict";
import { test } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { createSaveSession, type SessionEvent } from "@/game/save-events";
import {
  DEFAULT_SETTINGS_V2, SAVE_WARNINGS, type CampaignStorage, type M3Definition, type SaveChanges, type SaveResult, type SaveV2,
} from "@/game/save-v2";

const M3 = m3Campaign as M3Definition;
const storage = { read: () => undefined, exclusive: () => Promise.reject(new Error("unused")) } as unknown as CampaignStorage;
const save = (revision: number, stars: string[], patch: Partial<SaveV2> = {}): SaveV2 => ({
  v: 2, campaign: "m3-16", revision, stars, legacyAccess: [], migration: { confirmedV1Ids: [], watchV1: true },
  settings: { ...DEFAULT_SETTINGS_V2 }, completed: false, ...patch,
});
const ok = (durable: SaveV2): SaveResult => ({ status: "loaded", durable, pending: {}, verified: true, warnings: [] });
const failed = (durable: SaveV2 | null, changes: SaveChanges): SaveResult =>
  ({ status: "unavailable", durable, pending: changes, verified: false, warnings: [SAVE_WARNINGS.unavailable] });
const uncertain = (durable: SaveV2 | null, changes: SaveChanges): SaveResult =>
  ({ status: "unavailable", durable, pending: changes, verified: false, warnings: [SAVE_WARNINGS.uncertain] });

/** A session whose commits and reloads resolve only when the test says so. */
function harness(initial: SaveResult = ok(save(1, ["keep-roof"])), generation = 1) {
  const calls: { kind: "commit" | "load"; changes?: SaveChanges; resolve: (result: SaveResult) => void }[] = [];
  const session = createSaveSession({
    storage, campaign: M3, initial, generation,
    commit: (_s, _c, changes) => new Promise((resolve) => calls.push({ kind: "commit", changes, resolve })),
    load: () => new Promise((resolve) => calls.push({ kind: "load", resolve })),
  });
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  return { session, calls, flush };
}
const outcomes = (events: readonly SessionEvent[]) =>
  events.filter((e) => e.kind === "outcome").map((e) => e.kind === "outcome" && [e.requestId, e.outcome]);

test("one FIFO records ticks, commands, requests and outcomes with increasing seq, tick and generation", async () => {
  const { session, calls, flush } = harness();
  session.tick();
  session.tick();
  const a = session.save({ earned: ["keep-courtyard"] });
  session.command("pause");
  const b = session.save({ settings: { music: 0.2 } });
  assert.notEqual(a, b);
  calls[0].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  await flush();
  session.drain();
  const events = session.events();
  assert.deepEqual(events.map((e) => e.seq), events.map((_, i) => i + 1));
  assert.deepEqual(events.map((e) => e.kind), ["tick", "tick", "request", "command", "request", "outcome"]);
  assert.deepEqual(events.map((e) => e.tick), [1, 2, 2, 2, 2, 2]);
  assert.ok(events.every((e) => e.generation === 1));
  assert.deepEqual(outcomes(events), [[a, "confirmed"]]);
});

test("promise callbacks only enqueue: nothing changes until the next drain", async () => {
  const { session, calls, flush } = harness();
  session.save({ earned: ["keep-courtyard"] });
  calls[0].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  await flush();
  assert.equal(session.view().durable?.revision, 1);
  assert.deepEqual(session.view().pending, { earned: ["keep-courtyard"] });
  assert.equal(session.events().filter((e) => e.kind === "outcome").length, 0);
  session.drain();
  assert.equal(session.view().durable?.revision, 2);
  assert.deepEqual(session.view().pending, {});
});

test("commit A then B, deliver B before A: B's snapshot and both awards survive", async () => {
  const { session, calls, flush } = harness();
  const a = session.save({ earned: ["keep-courtyard"] });
  const b = session.save({ earned: ["keep-lookout"] });
  calls[1].resolve(ok(save(3, ["keep-roof", "keep-courtyard", "keep-lookout"])));
  calls[0].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  await flush();
  session.drain();
  assert.deepEqual(outcomes(session.events()), [[b, "confirmed"], [a, "confirmed"]]);
  assert.equal(session.view().durable?.revision, 3);
  assert.deepEqual(session.view().durable?.stars, ["keep-roof", "keep-courtyard", "keep-lookout"]);
  assert.deepEqual(session.view().pending, {});
});

test("two completions between ticks apply in arrival order, also while paused", async () => {
  const { session, calls, flush } = harness();
  session.tick();
  const a = session.save({ earned: ["keep-courtyard"] });
  const b = session.save({ earned: ["keep-lookout"] });
  session.command("pause");
  calls[0].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  calls[1].resolve(ok(save(3, ["keep-roof", "keep-courtyard", "keep-lookout"])));
  await flush();
  const applied = session.drain();
  assert.deepEqual(outcomes(applied), [[a, "confirmed"], [b, "confirmed"]]);
  assert.ok(applied.every((e) => e.tick === 1), "no physics advanced for a save result");
});

test("a failure keeps the change pending and a retry names its parent and settles both", async () => {
  const { session, calls, flush } = harness();
  const a = session.save({ earned: ["keep-courtyard"] });
  calls[0].resolve(failed(save(1, ["keep-roof"]), { earned: ["keep-courtyard"] }));
  await flush();
  session.drain();
  assert.deepEqual(session.view().pending, { earned: ["keep-courtyard"] });
  assert.ok(session.view().warnings.includes(SAVE_WARNINGS.unavailable));
  const retry = session.retry();
  assert.ok(retry);
  const request = session.events().find((e) => e.kind === "request" && e.requestId === retry);
  assert.equal(request?.kind === "request" && request.parent, a);
  assert.deepEqual(calls[1].changes, { earned: ["keep-courtyard"] });
  calls[1].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  await flush();
  session.drain();
  assert.deepEqual(outcomes(session.events()), [[a, "failed"], [retry, "confirmed"]]);
  assert.deepEqual(session.view().pending, {});
  assert.deepEqual(session.view().warnings, []);
});

test("an uncertain readback is its own outcome and only a confirmed reread settles it", async () => {
  const { session, calls, flush } = harness();
  const a = session.save({ earned: ["keep-courtyard"] });
  calls[0].resolve(uncertain(save(1, ["keep-roof"]), { earned: ["keep-courtyard"] }));
  await flush();
  session.drain();
  assert.equal(calls[1].kind, "load", "an uncertain write triggers a reread");
  assert.deepEqual(session.view().pending, { earned: ["keep-courtyard"] });
  calls[1].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  await flush();
  session.drain();
  const events = outcomes(session.events());
  assert.deepEqual(events[0], [a, "uncertain"]);
  assert.equal(events[1] && events[1][1], "reread-confirmed");
  assert.deepEqual(session.view().pending, {});

  const missing = harness();
  missing.session.save({ earned: ["keep-courtyard"] });
  missing.calls[0].resolve(uncertain(save(1, ["keep-roof"]), { earned: ["keep-courtyard"] }));
  await missing.flush();
  missing.session.drain();
  missing.calls[1].resolve(ok(save(1, ["keep-roof"])));
  await missing.flush();
  missing.session.drain();
  assert.deepEqual(missing.session.view().pending, { earned: ["keep-courtyard"] }, "the write did not persist");
});

test("different content at an equal revision is a conflict that rereads", async () => {
  const { session, calls, flush } = harness(ok(save(3, ["keep-roof", "keep-lookout"])));
  const a = session.save({ earned: ["keep-courtyard"] });
  calls[0].resolve(ok(save(3, ["keep-roof", "keep-courtyard"])));
  await flush();
  session.drain();
  assert.deepEqual(outcomes(session.events()), [[a, "conflict"]]);
  assert.deepEqual(session.view().durable?.stars, ["keep-roof", "keep-lookout"]);
  assert.equal(calls[1].kind, "load");
});

test("an older acknowledgement cannot undo newer seals, settings or grants", async () => {
  const newer = save(5, ["keep-roof", "meadow-summit", "clouds-far"], {
    legacyAccess: ["clouds", "ember"], migration: { confirmedV1Ids: ["keep-roof", "meadow-summit", "clouds-far"], watchV1: true },
    settings: { ...DEFAULT_SETTINGS_V2, music: 0.2 },
  });
  const { session, calls, flush } = harness(ok(newer));
  session.save({ earned: ["keep-roof"] });
  calls[0].resolve(ok(save(4, ["keep-roof"])));
  await flush();
  session.drain();
  assert.deepEqual(session.view().durable, newer);
  assert.deepEqual(session.view().pending, {}, "the older acknowledgement still settles its covered request");
});

test("a newer revision that drops a confirmed crest or grant is rejected", async () => {
  const { session, calls, flush } = harness(ok(save(3, ["keep-roof", "keep-lookout"])));
  const a = session.save({ earned: ["keep-courtyard"] });
  calls[0].resolve(ok(save(4, ["keep-roof", "keep-courtyard"])));
  await flush();
  session.drain();
  assert.deepEqual(outcomes(session.events()), [[a, "conflict"]]);
  assert.equal(session.view().durable?.revision, 3);
});

test("newer settings edits survive an older acknowledgement in either order", async () => {
  for (const order of [[0, 1], [1, 0]]) {
    const { session, calls, flush } = harness();
    session.save({ settings: { music: 0.5 } });
    session.save({ settings: { music: 0.1 } });
    const results = [ok(save(2, ["keep-roof"], { settings: { ...DEFAULT_SETTINGS_V2, music: 0.5 } })),
      ok(save(3, ["keep-roof"], { settings: { ...DEFAULT_SETTINGS_V2, music: 0.1 } }))];
    for (const index of order) calls[index].resolve(results[index]);
    await flush();
    session.drain();
    assert.equal(session.view().durable?.settings.music, 0.1, order.join());
    assert.deepEqual(session.view().pending, {}, order.join());
  }
});

test("pending changes still count before confirmation and only acknowledged ones clear", async () => {
  const { session, calls, flush } = harness();
  session.save({ earned: ["keep-courtyard"] });
  session.save({ earned: ["keep-lookout"], settings: { effects: 0.3 } });
  assert.deepEqual(session.view().pending, { earned: ["keep-courtyard", "keep-lookout"], settings: { effects: 0.3 } });
  calls[0].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  await flush();
  session.drain();
  assert.deepEqual(session.view().pending, { earned: ["keep-lookout"], settings: { effects: 0.3 } });
});

test("late callbacks after dispose change nothing", async () => {
  const { session, calls, flush } = harness();
  session.save({ earned: ["keep-courtyard"] });
  session.dispose();
  calls[0].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  await flush();
  assert.deepEqual(session.drain(), []);
  assert.equal(session.view().durable?.revision, 1);
  assert.throws(() => session.save({ earned: ["keep-lookout"] }), /disposed/);
});

test("a reload starts the next generation from the durable record", async () => {
  const first = harness(ok(save(1, ["keep-roof"])), 1);
  const a = first.session.save({ earned: ["keep-courtyard"] });
  first.calls[0].resolve(ok(save(2, ["keep-roof", "keep-courtyard"])));
  await first.flush();
  first.session.drain();
  first.session.dispose();
  const second = harness(ok(first.session.view().durable!), 2);
  const b = second.session.save({ earned: ["keep-lookout"] });
  assert.ok(a.startsWith("1.") && b.startsWith("2."));
  assert.ok(second.session.events().every((e) => e.generation === 2));
  assert.equal(second.session.view().durable?.revision, 2);
});
