import { useEffect, useRef } from "react";
import { Game } from "@/game/game";

export function GameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const game = new Game(canvas);
    return () => game.dispose();
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" />;
}
