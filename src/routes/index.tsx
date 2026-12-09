import { createFileRoute } from "@tanstack/react-router";
import { GameCanvas } from "@/components/game-canvas";
import { GameOverlay } from "@/components/game-overlay";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="game-root relative h-dvh w-full overflow-hidden bg-keep-sky text-keep-ink">
      <GameCanvas />
      <GameOverlay />
    </main>
  );
}
