import { useEffect, useRef } from "react";
import { Game } from "@/game/game";
import { useHud } from "@/game/store";

export function GameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    try {
      const game = new Game(canvas);
      return () => game.dispose();
    } catch (error) {
      useHud.setState({ error: error instanceof Error ? error.message : "Could not start the game." });
      return;
    }
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" tabIndex={-1} />;
}
