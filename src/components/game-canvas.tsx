import { useEffect, useRef } from "react";
import { Game } from "@/game/game";
import type { CampaignBoot } from "@/game/m3-persistence";
import { useHud } from "@/game/store";

function bootFailed(error: unknown) {
  useHud.setState({ ready: false, error: error instanceof Error ? error.message : "Could not start the game.", errorKind: "boot" });
}

export function GameCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const bootAttempt = useHud((hud) => hud.bootAttempt);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    // Build flags alone choose the campaign; stored records never do. An M3 review
    // build opens Save V2 before Game, Sim or World exist. Ordinary builds compile
    // both flags to "" and drop this branch with the review entry.
    const stage = import.meta.env.VITE_STARSTEP_REVIEW_STAGE;
    const art = import.meta.env.VITE_STARSTEP_REVIEW_ART;
    if (stage || art) {
      const stale = new AbortController();
      let boot: CampaignBoot | null = null;
      let game: Game | null = null;
      import("@/game/review-boot")
        .then(({ bootReview, browserReviewDeps }) => bootReview(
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
      const game = new Game(canvas);
      return () => game.dispose();
    } catch (error) {
      bootFailed(error);
      return;
    }
  }, [bootAttempt]);

  return <canvas key={bootAttempt} ref={ref} className="absolute inset-0 h-full w-full touch-none" aria-label="Starstep playfield" tabIndex={-1} />;
}
