import {
  campaignWriter, loadCampaignSave, preservesProgress, saveFailure, SAVE_WARNINGS,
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
type Commit = ReturnType<typeof campaignWriter>["commit"];
type Load = typeof loadCampaignSave;
/** A recording can observe a real transaction now and deliver its result
 * later. Ordinary sessions always hand the promise straight to the inbox. */
export type Delivery = (id: string, kind: "commit" | "reread", run: () => Promise<SaveResult>) => Promise<SaveResult>;
type Request = {
  id: string; parent: string | null; kind: "commit" | "reread"; changes: SaveChanges;
  order: number; answered: boolean; settled: boolean;
  failure?: string;
};

const copy = ({ earned, settings }: SaveChanges): SaveChanges => ({
  ...(earned ? { earned: [...earned] } : {}),
  ...(settings ? { settings: { ...settings } } : {}),
});
const sameRecord = (a: SaveV2, b: SaveV2) => JSON.stringify(a) === JSON.stringify(b);

/**
 * One M3 session's save traffic as an ordered log. The game counts ticks and records menu
 * commands; save requests go to the adapter, whose promise callbacks only enqueue
 * results. `drain()` applies them in arrival order at an event boundary (between
 * ticks, including while paused), so a result never lands mid-tick or advances
 * physics. Each request gets exactly one outcome.
 */
export function createSaveSession({
  storage, campaign, initial, generation, commit, load = loadCampaignSave, confirm, delivery, logTicks = false,
}: {
  storage: CampaignStorage; campaign: M3Definition; initial: SaveResult; generation: number; commit?: Commit; load?: Load;
  confirm?: ReturnType<typeof campaignWriter>["confirm"];
  delivery?: Delivery;
  /** Give each tick its own entry, for a recording to read back. A game left open would add 60 a second. */
  logTicks?: boolean;
}) {
  const writer = campaignWriter(initial);
  const write = commit ?? writer.commit;
  const corroborate = confirm ?? writer.confirm;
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
    const perform = () => kind === "commit" ? write(storage, campaign, copy(changes)) : load(storage, campaign);
    const run = delivery ? delivery(id, kind, perform) : perform();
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

  // A request may contain several crests and edits. Retire individual fields,
  // so retrying a denied crest cannot roll a newer slider or mute choice back.
  // The log retains the original submission independently of this pending copy.
  function settleCovered(observer: Request) {
    if (!durable) return;
    const record = durable;
    // A read made before an edit can coincidentally match it. Only a
    // transaction at or after that edit can confirm it. Unlocked rereads
    // verify their parent, not subsequent writes still waiting on the lock.
    const through = observer.kind === "reread" ? requests.get(observer.parent!)!.order : observer.order;
    const newer = new Set<string>();
    for (const request of [...requests.values()].reverse()) {
      if (request.settled || request.kind !== "commit") continue;
      const changes = request.changes;
      // Earned IDs are monotone. A verified reread can cover a retry
      // submitted after that read, even when the retry itself fails.
      if (request.order > through && !changes.earned?.length && !changes.settings) continue;
      const earned = changes.earned?.filter(id => !record.stars.includes(id));
      const settings: Partial<SettingsV2> = {};
      for (const [key, value] of Object.entries(changes.settings ?? {})) {
        if (!newer.has(key) && (request.order > through || record.settings[key as keyof SettingsV2] !== value)) {
          Object.assign(settings, { [key]: value });
        }
        newer.add(key);
      }
      request.changes = {
        ...(earned?.length ? { earned } : {}),
        ...(Object.keys(settings).length ? { settings } : {}),
      };
      request.settled = !Object.keys(request.changes).length;
    }
  }

  /** Advance only to a newer verified record that keeps everything confirmed; an older one never undoes newer state. */
  function accept(record: SaveV2): "advanced" | "older" | "same" | "conflict" {
    if (!durable || durable.revision === 0) {
      if (durable && !preservesProgress(record, durable)) return "conflict";
      durable = record;
      return "advanced";
    }
    if (record.revision < durable.revision) return "older";
    if (record.revision === durable.revision) return sameRecord(record, durable) ? "same" : "conflict";
    if (!preservesProgress(record, durable)) return "conflict";
    durable = record;
    return "advanced";
  }

  function apply(request: Request, result: SaveResult): Outcome {
    if (!result.verified || !result.durable) {
      if (request.kind === "reread") return "failed";
      return result.warnings.includes(SAVE_WARNINGS.uncertain) ? "uncertain" : "failed";
    }
    const current = corroborate(storage, campaign, result.durable);
    if (!current || accept(current) === "conflict") return "conflict";
    writer.observed(current);
    verified = true;
    settleCovered(request);
    return request.kind === "reread" ? "reread-confirmed" : "confirmed";
  }

  return {
    /** Count one completed simulation tick. Every later event carries the count. */
    tick() {
      tickCount++;
      if (logTicks) append({ kind: "tick" });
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
        // Failure belongs to the still-unconfirmed changes, not to the last
        // callback in this frame. An older denial may already be covered.
        const failure = saveFailure(result.warnings);
        if (outcome === "confirmed" || outcome === "reread-confirmed") warnings = result.warnings;
        if (!request.settled) {
          if (failure) request.failure = failure;
          else if (outcome === "conflict" || outcome === "confirmed") request.failure = SAVE_WARNINGS.uncertain;
          else if (!Object.keys(request.changes).length) request.settled = true; // Empty origin or V1 projection.
        }
        recorded.push(append({ kind: "outcome", requestId, outcome, revision: result.durable?.revision ?? null }));
        if (!request.settled && (outcome === "uncertain" || outcome === "conflict")) send("reread", {}, requestId);
      }
      return recorded;
    },
    /** Durable record, whether it was verified, unacknowledged changes and current warnings. */
    view() {
      const earned: string[] = [];
      const settings: Partial<SettingsV2> = {};
      const issues = new Set(warnings);
      for (const request of requests.values()) {
        if (request.settled || request.kind !== "commit") continue;
        if (request.failure) issues.add(request.failure);
        for (const id of request.changes.earned ?? []) if (!earned.includes(id)) earned.push(id);
        Object.assign(settings, request.changes.settings);
      }
      const pending: SaveChanges = {
        ...(earned.length ? { earned } : {}),
        ...(Object.keys(settings).length ? { settings } : {}),
      };
      return { durable, verified, pending, warnings: [...issues] };
    },
    events: (): readonly SessionEvent[] => log,
    /** End this generation. Results that arrive later are ignored. */
    dispose() {
      disposed = true;
      inbox.length = 0;
    },
  };
}
