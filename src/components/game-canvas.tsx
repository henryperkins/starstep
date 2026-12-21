import { useEffect, useRef } from "react";
import { Game } from "@/game/game";
import type { CampaignBoot } from "@/game/m3-persistence";
import { useHud } from "@/game/store";

const loadBoot = () => import("@/game/review-boot");
// Fetch the integrated campaign bindings during hydration. Storage still
// opens through the existing mount and cancellation checks.
if (import.meta.env.VITE_STARSTEP_ENTRY === "integrated" && typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("p4-load") !== "before") {
  void loadBoot().catch(() => { /* The mounted loader owns failure and retry. */ });
}

function bootFailed(error: unknown) {
  useHud.setState({ ready: false, error: error instanceof Error ? error.message : "Could not start the game.", errorKind: "boot" });
}

export function GameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const bootAttempt = useHud((hud) => hud.bootAttempt);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    // Both forms of M3 open V2 before Game, Sim or World exist. A failed
    // mount is retryable and must never fall through to the legacy writer.
    const entry = import.meta.env.VITE_STARSTEP_ENTRY;
    const stage = import.meta.env.VITE_STARSTEP_REVIEW_STAGE;
    const art = import.meta.env.VITE_STARSTEP_REVIEW_ART;
    if (entry === "integrated" || entry === "review") {
      const stale = new AbortController();
      let boot: CampaignBoot | null = null;
      let game: Game | null = null;
      loadBoot()
        .then(({ bootIntegrated, bootReview, browserReviewDeps }) => (entry === "integrated" ? bootIntegrated : bootReview)(
          { VITE_STARSTEP_REVIEW_STAGE: stage, VITE_STARSTEP_REVIEW_ART: art },
          { ...browserReviewDeps(), signal: stale.signal },
        ))
        .then((opened) => {
          if (!opened) return;
          if (stale.signal.aborted) {
            opened.campaign.dispose();
            return;
          }
          try {
            game = new Game(canvas, opened);
            boot = opened;
          } catch (error) {
            opened.campaign.dispose();
            throw error;
          }
        })
        .catch((error: unknown) => {
          if (!stale.signal.aborted) bootFailed(error);
        });
      return () => {
        stale.abort();
        game?.dispose();
        boot?.campaign.dispose();
      };
    }
    try {
      if (entry !== "m2" || stage || art) throw new Error("Unknown campaign entry.");
      const game = new Game(canvas);
      return () => game.dispose();
    } catch (error) {
      bootFailed(error);
      return;
    }
  }, [bootAttempt]);

  return <canvas key={bootAttempt} ref={ref} className="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" tabIndex={-1} />;
}
