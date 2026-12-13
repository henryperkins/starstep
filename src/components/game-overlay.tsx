import { useEffect, useSyncExternalStore } from "react";
import { GameMenu } from "@/components/game/game-menu";
import { Announcer, CueLane, ErrorScreen, HudBar } from "@/components/game/hud";
import { TouchLayer } from "@/components/game/touch-layer";
import { requestRetrySave } from "@/game/bridge";
import { useSound } from "@/game/audio";
import { silenceReason } from "@/game/sound-mix";
import { useHud } from "@/game/store";

const coarsePointer = globalThis.matchMedia?.("(pointer: coarse)");

function subscribePointer(onChange: () => void) {
  coarsePointer?.addEventListener("change", onChange);
  return () => coarsePointer?.removeEventListener("change", onChange);
}

function focusPlayfield() {
  document.querySelector<HTMLCanvasElement>('canvas[aria-label="Starstep playfield"]')?.focus({ preventScroll: true });
}

function retryDuringPlay() {
  requestRetrySave();
  // Native button activation has consumed Enter or Space by the time it clicks.
  focusPlayfield();
}

export function GameOverlay() {
  const hud = useHud();
  const playing = hud.mode === "play" && !hud.pendingConfirm && !hud.error;
  const needsGesture = useSound(({ status, mix }) =>
    status === "blocked" && !silenceReason(hud.muted, hud.prefs.volume, mix));
  const coarse = useSyncExternalStore(subscribePointer, () => coarsePointer?.matches ?? false, () => false);
  const touch = coarse || hud.promptDevice === "touch";
  useEffect(() => {
    if (playing) focusPlayfield();
  }, [playing]);

  if (hud.error) return <ErrorScreen error={hud.error} boot={hud.errorKind === "boot"} />;

  return (
    <>
      <Announcer announcement={hud.announcement} />
      {playing && hud.health <= 2 && <div className="hurt-vignette pointer-events-none absolute inset-0" />}
      {hud.mode !== "title" && <HudBar hud={hud} onRetrySave={retryDuringPlay} />}
      {playing ? (
        <>
          {(!touch || !hud.prompt) && <CueLane hud={hud} />}
          {needsGesture && <p role="status"
            className="pointer-events-none absolute inset-x-0 top-[23%] z-10 mx-auto w-fit rounded-full bg-keep-ink px-4 py-2 text-sm font-semibold text-keep-paper shadow-sm">
            Tap or press a key for sound
          </p>}
          {touch && <TouchLayer key={hud.courseId} hud={hud} />}
        </>
      ) : <GameMenu key={hud.mode} hud={hud} />}
    </>
  );
}
