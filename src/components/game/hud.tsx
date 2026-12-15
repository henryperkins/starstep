import { Coins, Flag, Pause, Star } from "lucide-react";
import { requestPause, requestRetryBoot } from "@/game/bridge";
import { contextCue, crestTally, redTracker } from "@/game/hud-model";
import { CHECKPOINT_REACHED, directionName } from "@/game/lessons";
import { HEALTH_MAX } from "@/game/sim";
import { useGraphics } from "@/game/graphics-store";
import type { Hud } from "@/game/store";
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
  const crest = crestTally(hud.found, hud.durableFound);
  const reds = redTracker(hud);
  const playing = hud.mode === "play" && !hud.pendingConfirm;
  return (
    <div data-keep-hud={keepPlay(hud) || undefined} className="pointer-events-none absolute inset-x-0 top-0 safe-top game-safe-inline">
      <div className="flex items-start justify-between gap-2">
        <div data-keep-part="location" data-hud-surface className="min-w-0 rounded-2xl bg-keep-paper px-3 py-2 text-keep-ink shadow-sm">
          <p className="font-display text-xl leading-none">{hud.course}</p>
          {hud.checkpointRank > 0 ? (
            <p className="flex items-center gap-1 text-xs font-semibold text-keep-teal">
              <Flag aria-hidden className="size-3" fill={hud.practiceCue === CHECKPOINT_REACHED ? "currentColor" : "none"} />
              Checkpoint {hud.checkpointRank}
            </p>
          ) : <p className="text-xs text-keep-muted">{hud.subtitle}</p>}
          <div role="meter" aria-label="Health" aria-valuemin={0} aria-valuemax={HEALTH_MAX} aria-valuenow={hud.health}
            className="mt-2 flex gap-0.5 sm:gap-1">
            {Array.from({ length: HEALTH_MAX }, (_, i) => (
              <span aria-hidden key={i} className={`h-2.5 w-2.5 rounded-sm sm:w-3.5 ${i < hud.health ? "bg-keep-coral-deep" : "border border-keep-muted"}`} />
            ))}
          </div>
          {hud.meadowBearing !== null && <MeadowGuide angle={hud.meadowBearing} />}
        </div>
        <div className="flex shrink-0 items-start gap-2">
          <div data-keep-part="score" data-hud-surface className="rounded-2xl bg-keep-paper px-2.5 py-2 text-sm font-semibold text-keep-ink shadow-sm">
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="flex items-center gap-1"><Star className="size-3.5 text-keep-bronze" aria-hidden /> <span className="sr-only">Crests</span>{crest.text}</span>
              <span className="flex items-center gap-1"><Coins className="size-3.5 text-keep-bronze" aria-hidden /> <span className="sr-only">Coins</span>{hud.coins}</span>
              {reds && <span data-red-count className="flex items-center gap-1 font-bold text-keep-coral-deep">
                <svg aria-hidden width="16" height="16" viewBox="0 0 20 20">
                  <path fill="currentColor" fillRule="evenodd" d="M10 0 17 3 20 10 17 17 10 20 3 17 0 10 3 3Z M10 4 5 10 10 16 15 10Z" />
                </svg>
                <span className="sr-only sm:not-sr-only">Red coins </span>{reds}
              </span>}
            </div>
            {crest.unsaved && <p className="mt-0.5 text-xs text-keep-coral-deep">{crest.unsaved}</p>}
          </div>
          {playing && <button data-keep-part="pause" data-hud-surface type="button" aria-label="Pause"
            className="pointer-events-auto grid size-11 place-items-center rounded-2xl border border-keep-ink bg-keep-paper text-keep-ink shadow-sm" onClick={requestPause}>
            <Pause className="size-5" aria-hidden />
          </button>}
        </div>
      </div>
      {playing && hud.saveWarning && (
        <div data-keep-part="warning" data-hud-surface className="pointer-events-auto mt-2 ml-auto flex w-fit max-w-full items-center gap-2 rounded-2xl border border-keep-ink bg-keep-paper p-2 text-xs text-keep-ink shadow-sm">
          <p className="max-w-48 px-1">{hud.saveWarning}</p>
          <button type="button" className="min-h-11 min-w-11 shrink-0 rounded-xl bg-keep-coral-deep px-3 font-semibold text-keep-paper" onClick={onRetrySave}>
            Retry save
          </button>
        </div>
      )}
    </div>
  );
}

export function CueLane({ hud, needsGesture }: { hud: Hud; needsGesture: boolean }) {
  // The landing disc can pass through the hint strip in either orientation.
  // Preserve interaction prompts and resume the current lesson on touchdown.
  if (!hud.grounded && !hud.prompt) return null;
  const cue = contextCue(hud);
  if (!cue && !needsGesture) return null;
  return (
    <div className="cue-lane pointer-events-none absolute z-10 flex justify-center px-2 text-center"
      data-keep-hint={keepPlay(hud) || undefined} data-touch-active={hud.promptDevice === "touch"}>
      <p data-hud-surface role={cue ? undefined : "status"}
        className="w-fit max-w-md rounded-2xl bg-keep-ink px-3 py-2 text-sm font-semibold text-keep-paper">
        {cue?.glyph && <span className="text-keep-gold">{cue.glyph} · </span>}{cue?.text ?? "Tap or press a key for sound"}
      </p>
    </div>
  );
}

export function Announcer({ announcement }: Pick<Hud, "announcement">) {
  return <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-game-announcement>
    {announcement && <span key={announcement.id}>{announcement.text}</span>}
  </div>;
}

export function ErrorScreen({ error, boot }: { error: string; boot: boolean }) {
  const retryBalanced = useGraphics((s) => boot && s.requested === "high");
  const retry = () => {
    if (retryBalanced) useGraphics.setState({ safeBoot: true });
    requestRetryBoot();
  };
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-keep-ink p-6 text-center text-keep-paper">
      <div>
        <h2 className="font-display text-3xl">{boot ? "Could not open Skykeep" : "Graphics interrupted"}</h2>
        <p role="alert" className="mt-2 max-w-sm text-base">{error}</p>
        <button type="button"
          className="mt-4 min-h-12 rounded-xl bg-keep-paper px-4 font-semibold text-keep-ink focus-visible:outline-keep-gold"
          onClick={boot ? retry : () => window.location.reload()}>
          {retryBalanced ? "Try again with Balanced" : boot ? "Try again" : "Reload game"}
        </button>
      </div>
    </div>
  );
}
