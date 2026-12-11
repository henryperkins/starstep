import { useEffect, useRef } from "react";
import { Game } from "@/game/game";
import { useHud } from "@/game/store";

export function GameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const bootAttempt = useHud((hud) => hud.bootAttempt);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    try {
      const game = new Game(canvas);
      return () => game.dispose();
    } catch (error) {
      useHud.setState({ ready: false, error: error instanceof Error ? error.message : "Could not start the game.", errorKind: "boot" });
      return;
    }
  }, [bootAttempt]);

  return <canvas key={bootAttempt} ref={ref} className="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" tabIndex={-1} />;
}
