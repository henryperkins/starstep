import { COURIER_KEY } from "@/game/courier-record";
import type { MixStore } from "@/game/audio";
import type { PresetStore } from "@/game/graphics-store";
import type { CampaignContext } from "@/game/progression";
import { createSaveSession, type Delivery, type SessionEvent } from "@/game/save-events";
import {
  createUpgradeWatch, migrationNotice, DEFAULT_SETTINGS_V2, initialSettingsV2, loadCampaignSave,
  type CampaignStorage, type LegacySignal, type M3Definition, type SaveChanges, type SaveResult, type SaveV2, type SettingsV2, type UpgradeHost,
} from "@/game/save-v2";

/** What an M3 `Sim` persists through instead of V1: the loaded snapshot and the session's save queue. */
export type CampaignPersistence = {
  readonly kind: "save-v2";
  /** The loaded record: stored V2, V1's in-memory projection, or null on a fresh origin. */
  readonly initial: SaveV2 | null;
  /** Set when the load found data that blocks writes until recovered. */
  readonly notice?: string | null;
  readonly blocked: string | null;
  save(changes: SaveChanges): void;
  retry(): void;
};
export type SaveView = { durable: SaveV2 | null; pending: SaveChanges; warnings: readonly string[] };
type Applies = { applySave(view: SaveView): void };
type CampaignHost = UpgradeHost & { guardDeparture?(): () => void };

const BLOCKING: readonly SaveResult["status"][] = ["corrupt", "unsupported", "unavailable"];

/**
 * Open an M3 campaign. The upgrade watch subscribes before anything reads storage;
 * then the record loads, a save session starts from it, and the watch reconciles
 * V1 once through that session (reopen). Settings and progress for the session go
 * only through this object.
 */
export async function openCampaign(
  storage: CampaignStorage, campaign: M3Definition, host: CampaignHost, generation = 1, delivery?: Delivery,
) {
  let session: ReturnType<typeof createSaveSession> | null = null;
  const early: LegacySignal[] = [];
  let ready!: (value: ReturnType<typeof createSaveSession>) => void;
  const started = new Promise<ReturnType<typeof createSaveSession>>((resolve) => { ready = resolve; });
  const watch = createUpgradeWatch(storage, campaign, {
    listen: (handler) => host.listen((signal) => {
      // Other tabs can earn stamps even while this page is opening. Exclude
      // that optional record before the campaign journals any observations.
      if (signal.kind === "storage" && signal.key === COURIER_KEY) return;
      if (session) session.observe(signal);
      else early.push(signal);
      handler(signal);
    }),
    announce: host.announce ? () => host.announce?.() : undefined,
  // Only signals received during initial load must wait. Once mounted,
  // record each request at the boundary where its signal was observed.
  }, () => undefined, async () => (session ?? await started).reconcile());

  const loaded = await loadCampaignSave(storage, campaign);
  // Only a recording delivers its own results, and only a recording reads the ticks back.
  session = createSaveSession({ storage, campaign, initial: loaded, generation, delivery, logTicks: !!delivery });
  for (const signal of early.splice(0)) session.observe(signal);
  ready(session);
  void watch.start();
  const live = session;
  let releaseGuard: (() => void) | undefined;
  const fallback = loaded.status === "empty" ? initialSettingsV2() : DEFAULT_SETTINGS_V2;
  const settings = (): SettingsV2 => live.view().durable?.settings ?? loaded.durable?.settings ?? fallback;

  const port: CampaignPersistence = {
    kind: "save-v2",
    initial: loaded.durable,
    notice: migrationNotice(loaded.warnings),
    blocked: BLOCKING.includes(loaded.status) ? loaded.warnings[0] ?? null : null,
    save(changes) {
      live.save(changes);
      if (changes.earned?.length) releaseGuard ??= host.guardDeparture?.();
    },
    retry: () => { live.retry(); },
  };
  const mix: MixStore = {
    load: () => ({ mix: { music: settings().music, effects: settings().effects }, warning: null }),
    save: (channel, level) => { live.save({ settings: { [channel]: level } }); return null; },
  };
  const preset: PresetStore = {
    read: () => ({ preset: settings().preset, issue: null }),
    save: (next) => { live.save({ settings: { preset: next } }); return { preset: next, issue: null }; },
  };
  return {
    port, mix, preset, session: live, watch,
    /** Apply queued outcomes at an event boundary. Returns the outcome events applied. */
    drain(sim: Applies): SessionEvent[] {
      const events = live.drain();
      if (events.length) {
        const view = live.view();
        if (!view.pending.earned?.length) {
          releaseGuard?.();
          releaseGuard = undefined;
        }
        sim.applySave(view);
      }
      return events;
    },
    dispose() {
      releaseGuard?.();
      releaseGuard = undefined;
      watch.dispose();
      live.dispose();
    },
  };
}

export type OpenCampaign = Awaited<ReturnType<typeof openCampaign>>;
/** What an M3 entry hands `Game`: the selected context and its already-open campaign. */
export type CampaignBoot = {
  context: CampaignContext; campaign: OpenCampaign;
  summary: ReturnType<typeof import("@/game/campaign-identity").campaignSummary>;
  artKits: typeof import("@/game/content/integrated").courseArtKits;
};

/** Storage, focus and page-restore signals from this page; asks older pages to reload over BroadcastChannel when available. */
export function browserUpgradeHost(): CampaignHost {
  return {
    guardDeparture() {
      // Browsers decide whether to show a native dialog. Never save from
      // unload or leave this listener installed on a confirmed game.
      const warn = (event: BeforeUnloadEvent) => event.preventDefault();
      window.addEventListener("beforeunload", warn);
      return () => window.removeEventListener("beforeunload", warn);
    },
    listen(handler) {
      const onStorage = (event: StorageEvent) => handler({ kind: "storage", key: event.key, newValue: event.newValue });
      const onFocus = () => handler({ kind: "focus" });
      const onShow = () => handler({ kind: "pageshow" });
      window.addEventListener("storage", onStorage);
      window.addEventListener("focus", onFocus);
      window.addEventListener("pageshow", onShow);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("focus", onFocus);
        window.removeEventListener("pageshow", onShow);
      };
    },
    announce() {
      if (typeof BroadcastChannel === "undefined") return;
      const channel = new BroadcastChannel("starstep");
      channel.postMessage({ type: "save-v2-active" });
      channel.close();
    },
  };
}
