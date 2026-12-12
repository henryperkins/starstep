import { useEffect } from "react";
import { GameMenu } from "@/components/game/game-menu";
import { Announcer, CueLane, ErrorScreen, HudBar } from "@/components/game/hud";
import { TouchLayer } from "@/components/game/touch-layer";
import { requestRetrySave } from "@/game/bridge";
import { useHud } from "@/game/store";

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
          <CueLane hud={hud} />
          <TouchLayer key={hud.courseId} hud={hud} />
        </>
      ) : <GameMenu key={hud.mode} hud={hud} />}
    </>
  );
}
