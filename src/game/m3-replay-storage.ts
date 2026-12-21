/** Isolated Recording V3 storage. No browser storage or clocks. Effect order
 * comes from entering the lock, delivery order from explicit replay actions. */
import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import type { Delivery } from "@/game/save-events";
import { RAW_RECORD_KEYS, SAVE_WARNINGS, V2_KEY, type CampaignStorage, type SaveResult } from "@/game/save-v2";

export type Fault = "denied" | "unavailable" | "coordination" | "written" | "lost";
export type Raw = Record<string, string | null>;
type Write = { op: "write"; key: string; value: string; applied: boolean; revision: number; error?: string };
type Read = { op: "read"; key: string; value: string | null; error?: string };
export type Effect = {
  id: string; kind: "load" | "commit" | "reread"; pre: string | null; post: string | null;
  ops: (Read | Write)[]; writes: Write[]; fault?: Fault;
};

export function replayOrigin(seed: Raw) {
  const raw: Raw = Object.fromEntries(RAW_RECORD_KEYS.map(k => [k, seed[k] ?? null]));
  assert.ok(Object.keys(seed).every(k => Object.hasOwn(raw, k)));
  assert.ok(Object.values(raw).every(v => v === null || typeof v === "string"));
  const pending = new Map<string, { result: Promise<SaveResult>; release: (r: SaveResult) => void; effect: Effect }>();
  let effects: Effect[] = [];
  let current: Effect;
  let fault: Fault | undefined;
  const uncertain = new Set<string>();
  const observes = new WeakMap<Effect, string[]>();
  let readback = false;
  // The synchronous, read-only confirmation at drain belongs to delivery.
  // Never append it to the last submitted effect, which could be unrelated.
  let confirmation: Read[] | undefined;
  function begin(id: string, kind: Effect["kind"]) {
    confirmation = undefined;
    current = { id, kind, ops: [], writes: [], pre: raw[V2_KEY], post: raw[V2_KEY], ...(fault ? { fault } : {}) };
    // Read effects happen on submission. A callback delivered out of
    // order cannot attest to any later transaction.
    observes.set(current, [...uncertain]);
    effects.push(current);
    fault = undefined;
    readback = false;
  }
  const port = {
    getItem(key: string) {
      assert.ok(Object.hasOwn(raw, key));
      if (confirmation) {
        assert.equal(key, V2_KEY);
        confirmation.push({ op: "read", key, value: raw[key] });
        return raw[key];
      }
      if (current.fault === "unavailable" || (key === V2_KEY && readback)) {
        current.ops.push({ op: "read", key, value: null, error: "unavailable" });
        readback = false;
        throw Error("Unavailable read");
      }
      const value = raw[key];
      current.ops.push({ op: "read", key, value });
      return value;
    },
    setItem(key: string, value: string) {
      assert.equal(key, V2_KEY);
      const applied = current.fault !== "denied" && current.fault !== "lost";
      const op: Write = { op: "write", key, value, applied, revision: JSON.parse(value).revision };
      current.ops.push(op);
      current.writes.push(op);
      if (current.fault === "denied") {
        op.error = "quota";
        throw Error("Quota");
      }
      if (applied) raw[key] = value;
      current.post = raw[key];
      if (current.fault === "written" || current.fault === "lost") {
        readback = true;
        uncertain.add(current.id);
      }
    },
  };
  const storage: CampaignStorage = {
    read: () => port,
    exclusive: async (key, update) => {
      assert.equal(key, V2_KEY);
      if (current.fault === "coordination") throw Error("Cannot acquire lock");
      // Execute in submission order. Only the notification is deferred.
      return update(port);
    },
  };
  const delivery: Delivery = (id, kind, run) => {
    assert.ok(!pending.has(id));
    begin(id, kind);
    const effect = current, result = run();
    return new Promise(resolve => { pending.set(id, { result, release: resolve, effect }); });
  };
  return {
    storage, delivery, raw,
    effects() { confirmation = undefined; const slice = effects; effects = []; return slice; },
    beginLoad(generation: number) { begin(generation + ".0", "load"); },
    loaded(valid: boolean) { if (valid) uncertain.clear(); },
    fault(next: Fault) {
      assert.ok(["denied", "unavailable", "coordination", "written", "lost"].includes(next));
      assert.ok(!fault);
      fault = next;
    },
    faultState: () => fault ?? null,
    ambiguous: () => uncertain.size > 0,
    ids: () => [...pending.keys()],
    async deliver(id: string) {
      const callback = pending.get(id);
      assert.ok(callback, "Missing or duplicate delivery " + id);
      const result = await callback.result;
      const first = callback.effect.ops[0];
      if (first?.op === "read" && first.key === V2_KEY && !first.error &&
          (result.verified || result.status === "empty" || result.durable?.revision === 0)) {
        for (const prior of observes.get(callback.effect) ?? []) uncertain.delete(prior);
      }
      pending.delete(id);
      callback.release(result);
      // Let the real queue and V1 watcher publish dependent requests. No
      // timeout determines outcomes or advances the simulated clock.
      await setImmediate();
      confirmation = [];
      return {
        id, confirmation, status: result.status, verified: result.verified, revision: result.durable?.revision ?? null,
        warnings: result.warnings, conflict: result.warnings.includes(SAVE_WARNINGS.conflict),
      };
    },
    async discard() {
      // A stale callback may still resolve. The disposed session must ignore it.
      for (const c of pending.values()) c.release(await c.result);
      pending.clear();
      await setImmediate();
    },
  };
}
