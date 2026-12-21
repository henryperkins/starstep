import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { setImmediate } from "node:timers/promises";
import { projectRestoreSeals } from "@/game/course-rules";
import { crestCard, postgame } from "@/game/hud-model";
import { Input } from "@/game/input";
import { memoryStorage } from "@/game/m2-test-fixture";
import { browserUpgradeHost, openCampaign } from "@/game/m3-persistence";
import { m3Campaign } from "@/game/content/campaign";
import { buildIntegratedContext } from "@/game/content/review-context";
import { stepSection } from "@/game/m3-route-runner";
import { crownTraversal, sectionRoute, type SectionTick } from "@/game/m3-routes";
import { bootIntegrated, bootReview } from "@/game/review-boot";
import { SAVE_WARNINGS, V2_KEY, type CampaignStorage, type LegacySignal, type M3Definition, type SaveV2 } from "@/game/save-v2";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";

const last = "clouds-far", summit = "crown-finale";
type Fault = "deny" | "lost" | "written" | "ok";

/** Isolate only the storage boundary. No preloaded save or synthetic contact. */
async function reach(t: TestContext, target: string, fault: Fault, partial = false) {
  const handlers = new Set<(event: LegacySignal) => void>();
  let raw: string | null = null, previous: string | null = null, failReadback = false;
  const port = {
    getItem(key: string) {
      if (key !== V2_KEY) return null;
      if (failReadback) {
        failReadback = false;
        throw new Error("readback interrupted");
      }
      return raw;
    },
    setItem(key: string, value: string) {
      assert.equal(key, V2_KEY);
      if (JSON.parse(value).stars.includes(target) && fault !== "ok") {
        previous = raw;
        const action = fault;
        fault = "ok";
        if (action === "deny") throw new Error("quota");
        failReadback = true;
        if (action === "lost") return;
      }
      raw = value;
    },
  };
  const storage: CampaignStorage = { read: () => port, exclusive: async (_, update) => update(port) };
  async function open() {
    const deps = {
      storage, log() {},
      host: { listen(fn: (event: LegacySignal) => void) { handlers.add(fn); return () => { handlers.delete(fn); }; } },
    };
    const boot = (partial
      ? await bootReview({ VITE_STARSTEP_REVIEW_STAGE: "ember", VITE_STARSTEP_REVIEW_ART: "illustrated" }, deps)
      : await bootIntegrated({}, deps))!;
    const { campaign, context } = boot;
    t.after(() => campaign.dispose());
    await campaign.watch.settled();
    const sim = new Sim(campaign.port, "smart", context);
    campaign.drain(sim);
    return { campaign, sim };
  }
  const { campaign, sim } = await open();
  const input = new Input();
  t.after(() => input.dispose());
  const drain = () => campaign.drain(sim).map(e => e.kind === "outcome" && e.outcome);
  const settle = async () => { await setImmediate(); return drain(); };
  function* frames(): Generator<SectionTick> {
    // Return from The Vault with 12 and leave all optional Ember rewards for later.
    for (const frame of sectionRoute("integrated").tickInputs) {
      yield frame;
      if (sim.found.size === 12 && sim.level.id === "keep") break;
    }
    yield* crownTraversal(sim);
  }
  let tick = 0;
  for (const frame of frames()) {
    const { mode } = stepSection(sim, input, frame, tick++);
    campaign.session.tick();
    if (sim.crestId === target) break;
    if (mode !== "crest" && sim.mode === "crest") assert.deepEqual(await settle(), ["confirmed"]);
  }
  assert.equal(sim.crestId, target);
  assert.equal(sim.found.size, target === last ? 4 : target === "clouds-secret" ? 5 : 13);
  assert.equal(sim.saveWarning, null, "in flight is distinct from denied");
  assert.equal(crestCard(useHud.getState()).saved, false);
  const stored = () => JSON.parse(raw!) as SaveV2;
  const reopen = async () => {
    campaign.dispose();
    assert.equal(handlers.size, 0);
    const bytes = raw;
    const next = await open();
    assert.equal(raw, bytes);
    assert.deepEqual([...next.sim.durableFound], stored().stars);
    assert.equal(next.sim.snapshot().muted, stored().settings.muted);
    assert.equal(next.sim.level.id, "keep");
    assert.equal(next.sim.saveWarning, null);
    assert.equal(next.sim.takeCelebration(), null);
    return next;
  };
  return {
    campaign, sim, tick, drain, settle, stored, reopen,
    raw: () => raw, previous: () => previous, denyAgain() { fault = "deny"; },
    signal(kind: "focus" | "pageshow") { for (const handler of handlers) handler({ kind }); },
  };
}

test("late denial on a run-loss dialog requires a fresh choice and preserves the separate run warning", async t => {
  const { sim, settle } = await reach(t, "clouds-secret", "deny");
  assert.ok(sim.returnFromCrest());
  const first = sim.pendingConfirm!;
  assert.equal(first.kind, "crest-return");
  assert.equal(first.hasRunProgress, true);
  assert.deepEqual(await settle(), ["failed"]);
  const warning = sim.pendingConfirm!;
  assert.equal(warning.kind, "save-warning-return");
  assert.ok(warning.hasUnsavedProgress && warning.hasRunProgress);
  assert.equal(sim.confirmPending(first.token), false);
  assert.equal(sim.confirmPending(warning.token, "retry-save"), true);
  assert.deepEqual(await settle(), ["confirmed"]);
  assert.equal(sim.saveWarning, null);
  assert.equal(sim.confirmPending(warning.token), false);
  assert.equal(sim.pendingConfirm?.kind, "crest-return");
  assert.ok(sim.pendingConfirm?.hasRunProgress);
  assert.ok(sim.cancelConfirm());
  assert.equal(sim.level.id, "clouds");
  assert.equal(sim.reds, 3);
});

test("a confirmed crest retires its own dialog even with an unrelated setting still in flight", async t => {
  const { sim, campaign, settle } = await reach(t, last, "deny");
  assert.deepEqual(await settle(), ["failed"]);
  assert.ok(sim.returnFromCrest());
  const token = sim.pendingConfirm!.token;
  assert.ok(sim.confirmPending(token, "retry-save"));
  await setImmediate();
  sim.updatePrefs({ volume: .4 });
  campaign.drain(sim);
  assert.ok(sim.durableFound.has(last));
  assert.deepEqual(campaign.session.view().pending, { settings: { volume: .4 } });
  assert.equal(sim.saveWarning, null);
  assert.equal(sim.pendingConfirm, null);
  assert.deepEqual(await settle(), ["confirmed"]);
});

test("a browser departure asks for confirmation only while a crest is unconfirmed", async t => {
  const read = memoryStorage();
  let denied = false;
  const session = await openCampaign({
    read, exclusive: async (_, update) => {
      if (denied) throw new Error("denied");
      return update(read()!);
    },
  }, m3Campaign as M3Definition, browserUpgradeHost());
  t.after(() => session.dispose());
  const sim = new Sim(session.port, "smart", buildIntegratedContext());
  await session.watch.settled();
  const leave = () => window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
  assert.ok(leave());
  denied = true;
  session.port.save({ earned: [last] });
  assert.equal(leave(), false);
  await setImmediate();
  session.drain(sim);
  assert.equal(leave(), false);
  denied = false;
  session.port.retry();
  await setImmediate();
  session.drain(sim);
  assert.ok(leave());
  session.port.save({ earned: ["keep-roof"] });
  assert.equal(leave(), false);
  session.dispose();
  assert.ok(leave());
});

for (const target of [last, summit]) {
  const before = target === last ? 3 : 12;
  for (const signal of ["focus", "pageshow", "mute"] as const) for (const together of [true, false]) {
    test(`${target} · ${signal} success ${together ? "batched with" : "after"} denial preserves Retry and the prior save`, async t => {
      const r = await reach(t, target, "deny", target === last && signal !== "pageshow");
      const { campaign, sim } = r;
      assert.equal(r.raw(), r.previous());
      const prior = r.stored();
      assert.equal(prior.stars.length, before);
      assert.equal(prior.completed, false);
      if (!together) assert.deepEqual(await r.settle(), ["failed"]);
      if (signal === "mute") sim.toggleMute();
      else r.signal(signal);
      await campaign.watch.settled();
      assert.deepEqual(await r.settle(), together ? ["failed", "confirmed"] : ["confirmed"]);
      assert.deepEqual(r.stored(), signal === "mute" ? {
        ...prior, revision: prior.revision + 1, settings: { ...prior.settings, muted: true },
      } : prior);
      const { pending, durable, warnings } = campaign.session.view();
      assert.deepEqual(pending, { earned: [target] });
      assert.deepEqual(durable, r.stored());
      assert.deepEqual([...sim.durableFound], prior.stars);
      assert.equal(sim.found.has(target), true);
      const { objectives, facade } = sim.context.campaign;
      const seals = projectRestoreSeals(objectives.map(o => o.id), sim.found, sim.durableFound, facade).seals;
      assert.deepEqual(seals.filter(s => s.state === "pending").map(s => s.id), [target]);
      assert.equal(postgame(useHud.getState()), null);
      assert.equal(crestCard(useHud.getState()).saved, false);
      assert.deepEqual(warnings, [SAVE_WARNINGS.unavailable]);
      assert.equal(useHud.getState().saveWarning, SAVE_WARNINGS.unavailable);
      assert.ok(sim.returnFromCrest());
      const warning = sim.pendingConfirm!;
      assert.equal(warning.kind, "save-warning-return");
      assert.ok(sim.cancelConfirm());
      assert.ok(sim.returnFromCrest());
      assert.equal(sim.confirmPending(warning.token), false);
      const current = sim.pendingConfirm!;
      r.denyAgain();
      assert.ok(sim.confirmPending(current.token, "retry-save"));
      assert.deepEqual(await r.settle(), ["failed"]);
      assert.equal(sim.pendingConfirm, current);
      assert.equal(r.raw(), r.previous());
      assert.ok(sim.confirmPending(current.token, "retry-save"));
      assert.equal(sim.pendingConfirm, current);
      assert.deepEqual(await r.settle(), ["confirmed"]);
      assert.equal(sim.pendingConfirm, null);
      assert.equal(useHud.getState().saveWarning, null);
      assert.equal(sim.mode, "crest");
      assert.ok(crestCard(useHud.getState()).saved);
      assert.equal(sim.confirmPending(current.token), false);
      assert.deepEqual(campaign.session.view().pending, {});
      assert.deepEqual(r.stored().stars, [...prior.stars, target]);
      assert.equal(r.stored().completed, target === summit);
      assert.equal(r.stored().settings.muted, signal === "mute");
      assert.equal((await r.reopen()).sim.found.size, before + 1);
    });
  }

  for (const fault of ["deny", "ok", "lost", "written"] as const) {
    test(`${target} · interrupt and reopen after ${fault} uses actual bytes`, async t => {
      const r = await reach(t, target, fault);
      const { sim, campaign } = r;
      const unknown = fault === "lost" || fault === "written";
      const saved = fault === "written" || fault === "ok";
      assert.deepEqual(await r.settle(), [unknown ? "uncertain" : saved ? "confirmed" : "failed"]);
      if (unknown) {
        assert.equal(sim.durableFound.size, before);
        assert.equal(sim.saveWarning, SAVE_WARNINGS.uncertain);
        assert.deepEqual(campaign.session.view().pending, { earned: [target] });
        assert.ok(sim.returnFromCrest());
        assert.equal(sim.pendingConfirm?.kind, "save-warning-return");
        assert.deepEqual(await r.settle(), ["reread-confirmed"]);
        assert.equal(!!sim.pendingConfirm, !saved);
        if (!saved) sim.cancelConfirm();
      }
      assert.equal(!!sim.saveWarning, !saved);
      assert.equal(crestCard(useHud.getState()).saved, saved);
      assert.equal(r.stored().completed, target === summit && saved);
      if (!saved) {
        assert.ok(sim.returnFromCrest());
        assert.equal(sim.pendingConfirm?.kind, "save-warning-return");
        assert.ok(sim.confirmPending(sim.pendingConfirm!.token));
        assert.equal(sim.level.id, "keep");
        assert.equal(sim.found.size, before + 1);
        assert.equal(r.raw(), r.previous());
      }
      assert.equal((await r.reopen()).sim.found.size, before + Number(saved));
    });
  }
}
