import { useCallback, useState, type ReactNode } from "react";
import { CoinGlyph, CrestGlyph, EnamelHeart, RankFlag, RedFacet } from "./insignia";
import { Coins, Flag, Pause, Star } from "lucide-react";
import { dies } from "@/game/art/courier-marks";
import { effectiveReducedMotion } from "@/game/prefs";
import { requestConfirm, requestPause, requestRetryBoot, requestRetrySave } from "@/game/bridge";
import { useTreatment } from "@/game/production";
import { useChange } from "@/game/comparison";
import { UNCONFIRMED_SAVE, pendingCrests, saveUnconfirmed, contextCue, crestTally, crestTotal, cueVisible, graphicsReloadRisk, redTracker } from "@/game/hud-model";
import { CHECKPOINT_REACHED, directionName, gateDirection, gateHint, roofApproach } from "@/game/lessons";
import { HEALTH_MAX } from "@/game/sim";
import { useGraphics } from "@/game/graphics-store";
import type { Hud } from "@/game/store";
import { useDialogMenu } from "./dialog-menu";
import { MenuAction } from "./menu-action";
import "./skykeep-hud.css";

function keepPlay(hud: Hud) {
  return hud.courseId === "keep" && hud.mode === "play" && !hud.pendingConfirm;
}

function MeadowGuide({ angle }: { angle: number }) {
  return (
    <div data-meadow-guide={angle} className="flex items-center justify-center gap-1 text-xs font-bold">
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="11" fill="#123d3b" stroke="#e6af49" strokeWidth="1.5" />
        <g transform={`rotate(${angle} 12 12)`}>
          <path d="M12 3 20 18 12 15 4 18Z" fill="#fff6d7" />
          <path d="M12 3 20 18 12 15Z" fill="#ffbd45" />
        </g>
      </svg>
      <span>Meadow<span className="meadow-full-name"> Rise</span></span>
      <span className="sr-only">Route {directionName(angle)}</span>
    </div>
  );
}

export function HudBar({ hud, onRetrySave }: { hud: Hud; onRetrySave: () => void }) {
  const tally = useTreatment("tally");
  const route = useTreatment("routeCard");
  const ribbons = useTreatment("prizes");
  const clearReturn = useTreatment("returnNotice");
  const sightlines = useTreatment("courtyardView");
  const crest = crestTally(hud.found, hud.durableFound, crestTotal(hud));
  const pending = useChange("save") && crest.unsaved ? pendingCrests(hud) : null;
  const reds = redTracker(hud);
  const playing = hud.mode === "play" && !hud.pendingConfirm;
  return (
    <div inert={hud.mode === "title" || undefined} aria-hidden={hud.mode === "title" || undefined}
      data-route-card={route || undefined} data-p5-tally={tally || undefined} data-return-notice={clearReturn || undefined}
      data-sightlines={sightlines || undefined} data-keep-hud={keepPlay(hud) || undefined}
      className="game-hud pointer-events-none absolute inset-x-0 top-0 safe-top game-safe-inline">
      <div className="flex items-start justify-between gap-2">
        <div data-keep-part="location" data-hud-surface className="min-w-0 rounded-2xl bg-keep-paper px-3 py-2 text-keep-ink shadow-sm">
          <p className="font-display text-xl leading-none">{hud.course}</p>
          {hud.checkpointRank > 0 ? (
            <p className="flex items-center gap-1 text-xs font-semibold text-keep-teal">
              {route ? <RankFlag active={hud.practiceCue === CHECKPOINT_REACHED} /> :
                <Flag aria-hidden className="size-3" fill={hud.practiceCue === CHECKPOINT_REACHED ? "currentColor" : "none"} />}
              {hud.courseId === "crown" ? (
                <span><span className="sr-only">Checkpoint </span>{hud.checkpointRank} · {hud.subtitle}</span>
              ) : <>Checkpoint {hud.checkpointRank}</>}
            </p>
          ) : <p className="text-xs text-keep-muted">{hud.subtitle}</p>}
          <div role="meter" aria-label="Health" aria-valuemin={0} aria-valuemax={HEALTH_MAX} aria-valuenow={hud.health}
            className="mt-2 flex gap-0.5 sm:gap-1">
            {Array.from({ length: HEALTH_MAX }, (_, i) => (
              <span aria-hidden key={i} data-life={tally ? i < hud.health ? "full" : "spent" : undefined} className={`h-2.5 w-2.5 rounded-sm sm:w-3.5 ${i < hud.health ? "bg-keep-coral-deep" : "border border-keep-muted"}`}>
                {route && <EnamelHeart full={i < hud.health} />}
              </span>
            ))}
          </div>
          {hud.meadowBearing !== null && <MeadowGuide angle={hud.meadowBearing} />}
        </div>
        <div className="flex shrink-0 items-start gap-2">
          <div data-keep-part="score" data-hud-surface className="rounded-2xl bg-keep-paper px-2.5 py-2 text-sm font-semibold text-keep-ink shadow-sm">
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="flex items-center gap-1">{tally ? <CrestGlyph size={16} /> : <Star className="size-3.5 text-keep-bronze" aria-hidden />} <span className="sr-only">Crests</span>{crest.text}</span>
              <span className="flex items-center gap-1">{tally ? <CoinGlyph /> : <Coins className="size-3.5 text-keep-bronze" aria-hidden />} <span className="sr-only">Coins</span>{hud.coins}</span>
              {reds && <span data-red-count className="flex items-center gap-1 font-bold text-keep-coral-deep">
                {route ? <RedFacet /> : <svg aria-hidden width="16" height="16" viewBox="0 0 20 20">
                  <path fill="currentColor" fillRule="evenodd" d="M10 0 17 3 20 10 17 17 10 20 3 17 0 10 3 3Z M10 4 5 10 10 16 15 10Z" />
                </svg>}
                <span className="sr-only sm:not-sr-only">Red coins </span>{reds}
              </span>}
            </div>
            {crest.unsaved && <p className="mt-0.5 text-xs text-keep-coral-deep">
              {pending ? `${pending.saved} saved · ${pending.count} pending` :
                hud.review?.context.stage === "integrated"
                ? `${hud.durableFound.length} saved · ${hud.stars - hud.durableFound.length} pending`
                : crest.unsaved}
            </p>}
          </div>
          {playing && <button data-keep-part="pause" data-hud-surface type="button" aria-label="Pause"
            className="pointer-events-auto grid size-11 place-items-center rounded-2xl border border-keep-ink bg-keep-paper text-keep-ink shadow-sm" onClick={requestPause}>
            <Pause className="size-5" aria-hidden fill={tally ? "currentColor" : "none"} />
          </button>}
        </div>
      </div>
      {playing && hud.artFallback && (
        <div data-art-fallback={hud.artFallback.course} data-hud-surface role="status"
          className="mt-2 flex w-fit max-w-full items-center gap-2 rounded-2xl border border-keep-coral-deep bg-keep-paper px-3 py-1.5 text-xs font-semibold text-keep-ink shadow-sm">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-keep-coral-deep" />
          <span>{hud.artFallback.text}</span>
        </div>
      )}
      {playing && hud.saveWarning && (
        <div data-keep-part="warning" data-hud-surface data-retry-ribbon={ribbons || undefined} className="pointer-events-auto mt-2 ml-auto flex w-fit max-w-full items-center gap-2 rounded-2xl border border-keep-ink bg-keep-paper p-2 text-xs text-keep-ink shadow-sm">
          <p id="save-warning-detail" className="max-w-48 px-1">
            {pending ? <>
              <strong className="block">{pending.short}</strong>
              {pending.label}
              {pending.label === UNCONFIRMED_SAVE && <span className="block">{hud.saveWarning}</span>}
              <span className="sr-only">. {pending.label !== UNCONFIRMED_SAVE && hud.saveWarning} Pending crests include {pending.names}.</span>
            </> : hud.saveWarning}
          </p>
          <button type="button" aria-describedby={pending ? "save-warning-detail" : undefined} className="min-h-11 min-w-11 shrink-0 rounded-xl bg-keep-coral-deep px-3 font-semibold text-keep-paper" onClick={onRetrySave}>
            Retry save
          </button>
        </div>
      )}
    </div>
  );
}

export function CourierStamp({ hud }: { hud: Hud }) {
  const { stamp } = hud;
  if (!stamp || !keepPlay(hud)) return null;
  const { shape, line, head } = dies[stamp.id];
  return (
    <div key={stamp.id} className="courier-stamp" aria-hidden="true" data-stamp={stamp.id}
      data-still={effectiveReducedMotion(hud.prefs, hud.systemReducedMotion) || undefined}
      data-graduated={stamp.graduated || undefined}>
      <svg viewBox="0 0 64 64" fill="currentColor" focusable="false">
        {head && <circle cx={head[0]} cy={head[1]} r="6.1" />}
        <path d={shape} />
        {line && <path d={line} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5.9" fill="none" />}
      </svg>
      <span>{stamp.text}{stamp.graduated && <small>All nine stamps earned!</small>}</span>
    </div>
  );
}

export function CueLane({ hud, needsGesture }: { hud: Hud; needsGesture: boolean }) {
  const directions = useChange("gate");
  const next = useChange("next");
  const banners = useTreatment("banners");
  // Ordinary jumps keep the landing disc clear. Attached movement teaches
  // its controls while Pip is on the face.
  if (!cueVisible(hud)) return null;
  const cue = contextCue(hud);
  if (!cue && !needsGesture) return null;
  let text = cue?.text;
  if (directions && text === gateHint && hud.meadowBearing !== null) text = gateDirection(hud.meadowBearing, banners);
  if (next && text && keepPlay(hud) && text === hud.tip) text = roofApproach(text);
  return (
    <div className="cue-lane pointer-events-none absolute z-10 flex justify-center px-2 text-center"
      data-keep-hint={keepPlay(hud) || undefined} data-touch-active={hud.promptDevice === "touch"}>
      <p data-hud-surface role={cue ? undefined : "status"}
        className="w-fit max-w-md rounded-2xl bg-keep-ink px-3 py-2 text-sm font-semibold text-keep-paper">
        {cue?.glyph && <span className="text-keep-gold">{cue.glyph} · </span>}
        <span>{text ?? "Tap or press a key for sound"}</span>
        {hud.gateDetail && <span data-gate-detail className="block text-xs text-keep-gold">{hud.gateDetail}</span>}
      </p>
    </div>
  );
}

export function Announcer({ announcement }: Pick<Hud, "announcement">) {
  return <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-game-announcement>
    {announcement && <span key={announcement.id}>{announcement.text}</span>}
  </div>;
}

function RecoveryActions({ children, back }: { children: ReactNode; back?: () => void }) {
  const menu = useDialogMenu("recovery", true, back);
  return <div {...menu} data-menu-row className="mt-4 grid auto-cols-fr grid-flow-col gap-3">{children}</div>;
}

export function ErrorScreen({ hud }: { hud: Hud }) {
  const boot = hud.errorKind === "boot";
  const uncertain = useChange("save") && saveUnconfirmed(hud);
  const retryBalanced = useGraphics((s) => boot && s.requested === "high");
  const [confirmReload, setConfirmReload] = useState(false);
  const [retried, setRetried] = useState(false);
  const cancelReload = useCallback(() => setConfirmReload(false), []);
  const { warning, unsaved, losses, needsConfirmation } = graphicsReloadRisk(hud);
  const runAtRisk = losses.length > 0;
  const confirmTitle = runAtRisk ? "Discard this run?" : uncertain ? "Reload before verification?" : "Reload without saving?";
  const retryBoot = () => {
    if (retryBalanced) useGraphics.setState({ safeBoot: true });
    requestRetryBoot();
  };
  const retrySave = () => {
    const pending = hud.pendingConfirm;
    if (pending?.hasUnsavedProgress) requestConfirm(pending.token, "retry-save");
    else requestRetrySave();
    setRetried(true);
  };
  const reload = () => window.location.reload();
  return (
    <div className="game-menu-position game-safe-inline absolute inset-0 z-50 grid place-items-center bg-keep-ink text-center text-keep-paper">
      <div role="dialog" aria-modal="true" aria-labelledby="recovery-title" aria-describedby="recovery-message"
        data-menu-theme="dark" className="game-menu-card max-h-full w-full max-w-md overflow-y-auto p-4">
        <h2 id="recovery-title" className="font-display text-3xl">
          {boot ? "Could not open Skykeep" : confirmReload ? confirmTitle : "Graphics interrupted"}
        </h2>
        <div id="recovery-message" role="alert" className={runAtRisk ? "mt-2 text-sm" : "mt-2"}>
          <p>{hud.error}</p>
          {warning && <p className="mt-3 font-semibold text-keep-gold">
            {warning} {unsaved && !uncertain
              ? `Reloading will discard ${unsaved} unsaved ${unsaved === 1 ? "crest" : "crests"}.`
              : "Reloading may discard unsaved progress."}
          </p>}
          {retried && <p className="mt-2">{warning
            ? (hud.review ? "Save not yet confirmed." : "Save retry failed.")
            : runAtRisk ? "Save succeeded." : "Progress saved."}</p>}
          {runAtRisk && <p className="mt-2 font-semibold">
            Reloading ends your run. {losses.join(" ")} {(warning || retried) && "Unfinished objectives cannot be saved."}
          </p>}
        </div>
        {boot ? (
          <RecoveryActions>
            <MenuAction action="retry-boot" tone="light" onClick={retryBoot}>
              {retryBalanced ? "Try again with Balanced" : "Try again"}
            </MenuAction>
          </RecoveryActions>
        ) : confirmReload ? (
          <RecoveryActions key="confirm" back={cancelReload}>
            {/* Keep the safe default first for controller fallback and under the original reload tap. */}
            <MenuAction action="wait" data-menu-default tone="light" className="order-last" onClick={cancelReload}>Keep waiting</MenuAction>
            <MenuAction action="discard" tone="primary" onClick={reload}>Discard and reload</MenuAction>
          </RecoveryActions>
        ) : (
          <RecoveryActions key="interrupted">
            {warning && <MenuAction action="retry-save" tone="light" onClick={retrySave}>Retry save</MenuAction>}
            {/* Reserve the left column so a repeated tap on Reload can only reach Keep waiting. */}
            {!warning && runAtRisk && <p className="self-center text-sm">Wait here to keep your run.</p>}
            <MenuAction action="reload" tone="light" onClick={needsConfirmation ? () => setConfirmReload(true) : reload}>
              Reload game
            </MenuAction>
          </RecoveryActions>
        )}
      </div>
    </div>
  );
}
