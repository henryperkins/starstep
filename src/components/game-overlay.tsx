import { useEffect } from "react";
import { GameMenu } from "@/components/game/game-menu";
import { Announcer, CueLane, ErrorScreen, HudBar } from "@/components/game/hud";
import { TouchLayer } from "@/components/game/touch-layer";
import { useHud } from "@/game/store";

export function GameOverlay() {
  const hud = useHud();
  const playing = hud.mode === "play" && !hud.pendingConfirm && !hud.error;
  useEffect(() => {
    if (playing) document.querySelector<HTMLCanvasElement>('canvas[aria-label="Starstep playfield"]')?.focus();
  }, [playing]);

  if (hud.error) return <ErrorScreen error={hud.error} boot={hud.errorKind === "boot"} />;

  return (
    <>
      <Announcer announcement={hud.announcement} />
      {playing && hud.health <= 2 && <div className="hurt-vignette pointer-events-none absolute inset-0" />}
      {hud.mode !== "title" && <HudBar hud={hud} />}
      {playing ? (
        <>
          <CueLane hud={hud} />
          <TouchLayer key={hud.courseId} hud={hud} />
        </>
      ) : <GameMenu key={hud.mode} hud={hud} />}
    </>
  );
}
