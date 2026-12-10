import { useEffect, useRef } from "react";
import { Game } from "@/game/game";

export function GameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    try {
      const game = new Game(canvas);
      return () => game.dispose();
    } catch {
      // Game reports its startup error through the HUD; keep the retry UI mounted.
      return;
    }
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" tabIndex={-1} />;
}
