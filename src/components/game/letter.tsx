import { useCallback, useEffect, useState } from "react";
import { requestUiCapture } from "@/game/bridge";
import type { Letter } from "@/game/content/story-words";
import { letterTaps } from "@/game/story/letter";
import { useDialogMenu } from "./dialog-menu";
import { MenuAction } from "./menu-action";
import { CompareEnding } from "./victory";
import "./story-cards.css";

/** A parcel's letter, on a page of its own after the crest card. */
export function LetterPage({ letter, paused, close }: { letter: Letter; paused: boolean; close: () => void }) {
  const [counts] = useState(() => letterTaps(performance.now()));
  const done = useCallback(() => { if (counts(performance.now())) close(); }, [counts, close]);
  const menu = useDialogMenu("letter", true, done, true);
  useEffect(() => {
    if (!paused) return;
    // Otherwise the pause button would start the game again behind the letter.
    requestUiCapture(true);
    return () => requestUiCapture(false);
  }, [paused]);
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
