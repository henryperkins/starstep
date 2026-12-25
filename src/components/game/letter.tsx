import { useCallback, useEffect, useState } from "react";
import { requestUiCapture } from "@/game/bridge";
import type { Letter } from "@/game/content/story-words";
import { effectiveReducedMotion } from "@/game/prefs";
import { sceneFor } from "@/game/story/book";
import { letterTaps } from "@/game/story/letter";
import { useHud } from "@/game/store";
import { useDialogMenu } from "./dialog-menu";
import { MenuAction } from "./menu-action";
import { Storybook } from "./storybook";
import { CompareEnding } from "./victory";
import "./story-cards.css";
import "./storybook.css";

/** A parcel's letter, on a page of its own after the crest card. */
export function LetterPage({ letter, crest, paused, close, again = false }: {
  letter: Letter; crest: string | null; paused: boolean; close: () => void; again?: boolean;
}) {
  const hud = useHud();
  const scene = sceneFor(crest);
  const still = effectiveReducedMotion(hud.prefs, hud.systemReducedMotion);
  const [page, setPage] = useState(0);
  const [large, setLarge] = useState(false);
  const [motion, setMotion] = useState(!still);
  const [counts] = useState(() => again ? () => true : letterTaps(performance.now()));
  const done = useCallback(() => { if (counts(performance.now())) close(); }, [counts, close]);
  const menu = useDialogMenu(scene ? `letter-${page}` : "letter", true, done, true);
  useEffect(() => {
    setMotion(!still);
  }, [still]);
  useEffect(() => {
    if (!paused) return;
    // Otherwise the pause button would start the game again behind the letter.
    requestUiCapture(true);
    return () => requestUiCapture(false);
  }, [paused]);
  if (scene) return (
    <div {...menu} className="ending-view storybook game-safe-inline safe-top safe-bottom" data-story="letter"
      data-large={large || undefined} data-still={still || !motion || undefined}
      role="dialog" aria-modal="true" aria-labelledby="letter-title" aria-describedby="letter-words" data-menu-theme="dark">
      <h2 className="sr-only" id="letter-title">{scene.title}</h2>
      <Storybook scene={scene} page={page} still={still} large={large} motion={motion} counts={counts}
        turn={setPage} close={close} setLarge={setLarge} setMotion={setMotion} />
      <CompareEnding />
    </div>
  );
  return (
    <div {...menu} className="ending-view story-letter game-safe-inline safe-top safe-bottom" data-story="letter"
      role="dialog" aria-modal="true" aria-labelledby="letter-title" aria-describedby="letter-words" data-menu-theme="dark">
      <h2 className="sr-only" id="letter-title">A letter from {letter.signed}</h2>
      <div className="ending-panel story-paper">
        <div className="story-words" id="letter-words" data-menu-scroll="then-move">
          <p>{letter.note}</p>
          <p className="story-pencil">{letter.pencil} <b>{letter.signed}</b></p>
        </div>
        <div className="ending-actions"><MenuAction action="letter-done" tone="light" onClick={done}>Continue</MenuAction></div>
      </div>
      <CompareEnding />
    </div>
  );
}
