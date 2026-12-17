import {
  commitCampaignSave, loadCampaignSave, SAVE_WARNINGS,
  type CampaignStorage, type M3Definition, type SaveChanges, type SaveResult, type SaveV2, type SettingsV2,
} from "@/game/save-v2";

export type Outcome = "confirmed" | "failed" | "uncertain" | "reread-confirmed" | "conflict";
type EventBody =
  | { kind: "tick" }
  | { kind: "observation"; signal: "storage" | "focus" | "pageshow"; key: string | null; value: string | null }
  | { kind: "command"; command: string }
  | { kind: "request"; requestId: string; parent: string | null; changes: SaveChanges }
  | { kind: "outcome"; requestId: string; outcome: Outcome; revision: number | null };
export type SessionEvent = { seq: number; tick: number; generation: number } & EventBody;
type Commit = typeof commitCampaignSave;
type Load = typeof loadCampaignSave;
type Request = {
  id: string; parent: string | null; kind: "commit" | "reread"; changes: SaveChanges;
  order: number; answered: boolean; settled: boolean;
};

const copy = ({ earned, settings }: SaveChanges): SaveChanges => ({
  ...(earned ? { earned: [...earned] } : {}),
  ...(settings ? { settings: { ...settings } } : {}),
});
const sameRecord = (a: SaveV2, b: SaveV2) => JSON.stringify(a) === JSON.stringify(b);
/** A newer record must keep every confirmed crest, confirmed V1 crest and grant of the older one. */
const preserves = (next: SaveV2, before: SaveV2) =>
  before.stars.every((id) => next.stars.includes(id)) &&
  before.migration.confirmedV1Ids.every((id) => next.migration.confirmedV1Ids.includes(id)) &&
  before.legacyAccess.every((gate) => next.legacyAccess.includes(gate));

/**
 * One M3 session's save traffic as an ordered log. The game records ticks and menu
 * commands; save requests go to the adapter, whose promise callbacks only enqueue
 * results. `drain()` applies them in arrival order at an event boundary (between
 * ticks, including while paused), so a result never lands mid-tick or advances
 * physics. Each request gets exactly one outcome.
 */
export function createSaveSession({
  storage, campaign, initial, generation, commit = commitCampaignSave, load = loadCampaignSave,
}: {
  storage: CampaignStorage; campaign: M3Definition; initial: SaveResult; generation: number; commit?: Commit; load?: Load;
}) {
  let seq = 0;
  let tickCount = 0;
  let counter = 0;
  let disposed = false;
  let durable: SaveV2 | null = initial.durable;
  let verified = initial.verified;
  let warnings: readonly string[] = [...initial.warnings];
  const log: SessionEvent[] = [];
  const requests = new Map<string, Request>();
  const inbox: { requestId: string; result: SaveResult }[] = [];

  function append(event: EventBody) {
    const entry: SessionEvent = { ...event, seq: ++seq, tick: tickCount, generation };
    log.push(entry);
    return entry;
  }

  function send(kind: Request["kind"], changes: SaveChanges, parent: string | null) {
    return dispatch(kind, changes, parent).id;
  }

  function dispatch(kind: Request["kind"], changes: SaveChanges, parent: string | null) {
    if (disposed) throw new Error("This save session was disposed");
    const id = `${generation}.${++counter}`;
    requests.set(id, { id, parent, kind, changes: copy(changes), order: counter, answered: false, settled: kind === "reread" });
    append({ kind: "request", requestId: id, parent, changes: copy(changes) });
    const run = kind === "commit" ? commit(storage, campaign, copy(changes)) : load(storage, campaign);
    const settled = run.then(
      (result) => { if (!disposed) inbox.push({ requestId: id, result }); return result; },
      () => {
        const result: SaveResult = { status: "unavailable", durable: null, pending: copy(changes), verified: false, warnings: [SAVE_WARNINGS.unavailable] };
        if (!disposed) inbox.push({ requestId: id, result });
        return result;
      },
    );
    return { id, result: settled };
  }

  /** Whether the durable record holds a request's changes, counting a later request's newer setting as covering an older one. */
  function covered(request: Request) {
    if (!durable) return false;
    const record = durable;
    if (!(request.changes.earned ?? []).every((id) => record.stars.includes(id))) return false;
    return Object.entries(request.changes.settings ?? {}).every(([field, value]) =>
      record.settings[field as keyof SettingsV2] === value ||
      [...requests.values()].some((later) => later.kind === "commit" && later.order > request.order &&
        later.changes.settings !== undefined && Object.hasOwn(later.changes.settings, field)));
  }

  function settleCovered() {
    for (const request of requests.values()) if (!request.settled && request.kind === "commit" && covered(request)) request.settled = true;
  }

  /** Advance only to a newer verified record that keeps everything confirmed; an older one never undoes newer state. */
  function accept(record: SaveV2): "advanced" | "older" | "same" | "conflict" {
    if (!durable || durable.revision === 0) {
      if (durable && !preserves(record, durable)) return "conflict";
      durable = record;
      return "advanced";
    }
    if (record.revision < durable.revision) return "older";
    if (record.revision === durable.revision) return sameRecord(record, durable) ? "same" : "conflict";
    if (!preserves(record, durable)) return "conflict";
    durable = record;
    return "advanced";
  }

  function apply(request: Request, result: SaveResult): Outcome {
    if (!result.verified || !result.durable) {
      if (request.kind === "reread") return "failed";
      return result.warnings.includes(SAVE_WARNINGS.uncertain) ? "uncertain" : "failed";
    }
    const verdict = accept(result.durable);
    if (verdict === "conflict") return "conflict";
    verified = true;
    settleCovered();
    return request.kind === "reread" ? "reread-confirmed" : "confirmed";
  }

  return {
    /** Record one completed simulation tick. */
    tick() {
      tickCount++;
      append({ kind: "tick" });
    },
    /** Record a menu command at the current boundary. */
    command(command: string) {
      append({ kind: "command", command });
    },
    /** Submit actual awards or explicit setting changes. */
    save: (changes: SaveChanges) => send("commit", changes, null),
    /** A V1 reconciliation pass: an empty commit whose result is also returned to the caller. */
    reconcile: () => dispatch("commit", {}, null).result,
    /** Record what another page did, as this page learned it. */
    observe(signal: { kind: "storage"; key: string | null; newValue: string | null } | { kind: "focus" } | { kind: "pageshow" }) {
      append(signal.kind === "storage"
        ? { kind: "observation", signal: "storage", key: signal.key, value: signal.newValue }
        : { kind: "observation", signal: signal.kind, key: null, value: null });
    },
    /** Resubmit everything still pending, naming the latest unsettled request as parent. */
    retry() {
      const outstanding = [...requests.values()].filter((r) => r.kind === "commit" && !r.settled);
      if (!outstanding.length) return null;
      return send("commit", this.view().pending, outstanding[outstanding.length - 1].id);
    },
    /** Apply queued results in arrival order. Returns the outcome events recorded. */
    drain(): SessionEvent[] {
      const recorded: SessionEvent[] = [];
      while (inbox.length && !disposed) {
        const { requestId, result } = inbox.shift()!;
        const request = requests.get(requestId);
        if (!request || request.answered) continue;
        request.answered = true;
        const outcome = apply(request, result);
        warnings = outcome === "confirmed" || outcome === "reread-confirmed" ? result.warnings : result.warnings.length ? result.warnings : warnings;
        recorded.push(append({ kind: "outcome", requestId, outcome, revision: result.durable?.revision ?? null }));
        if (outcome === "uncertain" || outcome === "conflict") send("reread", {}, requestId);
      }
      return recorded;
    },
    /** Durable record, whether it was verified, unacknowledged changes and current warnings. */
    view() {
      const earned: string[] = [];
      const settings: Partial<SettingsV2> = {};
      for (const request of [...requests.values()].sort((a, b) => a.order - b.order)) {
        if (request.settled || request.kind !== "commit") continue;
        for (const id of request.changes.earned ?? []) if (!earned.includes(id)) earned.push(id);
        Object.assign(settings, request.changes.settings);
      }
      const pending: SaveChanges = {
        ...(earned.length ? { earned } : {}),
        ...(Object.keys(settings).length ? { settings } : {}),
      };
      return { durable, verified, pending, warnings };
    },
    events: (): readonly SessionEvent[] => log,
    /** End this generation. Results that arrive later are ignored. */
    dispose() {
      disposed = true;
      inbox.length = 0;
    },
  };
}
