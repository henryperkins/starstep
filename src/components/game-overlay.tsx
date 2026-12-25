import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { GameMenu } from "@/components/game/game-menu";
import { Announcer, CueLane, ErrorScreen, HudBar } from "@/components/game/hud";
import { createRecoveryTapGuard } from "@/components/game/recovery-tap";
import { SpeechAnnouncer, SpeechBubble } from "@/components/game/speech-bubble";
import { TouchLayer } from "@/components/game/touch-layer";
import { requestRetrySave } from "@/game/bridge";
import { useSound } from "@/game/audio";
import { effectiveReducedMotion } from "@/game/prefs";
import { silenceReason } from "@/game/sound-mix";
import { useStory } from "@/game/story/layer";
import { fromLastVisit, nextPost, noPost, openLetter } from "@/game/story/letter";
import { keepLetter, unreadLetters } from "@/game/story/record";
import { letters } from "@/game/content/story-words";
import { useHud, type Hud } from "@/game/store";
import { useViewing } from "@/game/viewing";
import { Introduction } from "@/components/game/camera-views";
import { PlaySwitch } from "@/components/game/compare-panel";
import { reviewBuild } from "@/game/comparison";
import { useTreatment } from "@/game/production";
import { Victory } from "@/components/game/victory";
import { LetterPage } from "@/components/game/letter";

const coarsePointer = globalThis.matchMedia?.("(pointer: coarse)");

function subscribePointer(onChange: () => void) {
  coarsePointer?.addEventListener("change", onChange);
  return () => coarsePointer?.removeEventListener("change", onChange);
}

function focusPlayfield() {
  document.querySelector<HTMLCanvasElement>('canvas[aria-label="Starstep playfield"]')?.focus({ preventScroll: true });
}

function menuAction(target: EventTarget) {
  return target instanceof Element ? target.closest<HTMLElement>("[data-pause-action]")?.dataset.pauseAction : undefined;
}

function retryDuringPlay() {
  requestRetrySave();
  // Native button activation has consumed Enter or Space by the time it clicks.
  focusPlayfield();
}

/** Keeps hold of a crest's letter while its card, a question or Pause comes and goes, and for the next visit until it's read. */
function useLetter(hud: Hud) {
  const on = useTreatment("story");
  const [kept, setKept] = useState(noPost);
  const [pressed, setPressed] = useState<(() => void) | null>(null);
  const post = nextPost(kept, hud);
  if (post !== kept) setKept(post);
  const { crest } = post, unread = !!openLetter(on, post, hud.mode, true);
  useEffect(() => {
    if (crest && unread) keepLetter(crest, true);
  }, [crest, unread]);
  return {
    crest: post.crest,
    letter: openLetter(on, post, hud.mode, !!pressed),
    leave: (go: () => void) => {
      // Start brings back what the last visit left unread.
      const here = hud.mode === "title" ? fromLastVisit(unreadLetters(), hud.durableFound) : post;
      setKept(here);
      const first = openLetter(on, here, hud.mode, true);
      setPressed(first ? () => go : null);
      if (!first) go();
    },
    close: useCallback(() => {
      if (crest) keepLetter(crest, false);
      setKept(now => ({ ...now, read: true }));
      setPressed(null);
      // The game ignores this if the card has gone since.
      pressed?.();
    }, [crest, pressed]),
  };
}

export function GameOverlay() {
  const hud = useHud();
  const [taps] = useState(createRecoveryTapGuard);
  const token = hud.pendingConfirm?.token;
  useLayoutEffect(() => {
    if (hud.errorKind !== "graphics") return;
    taps.open();
    // A successful retry can change the token while recovery is on screen.
    return () => taps.restore(useHud.getState().pendingConfirm?.token, performance.now(), ready => {
      // The first rAF is before the restored overlay's paint. Wait for
      // the next frame to give that choice a chance to reach the screen.
      requestAnimationFrame(() => requestAnimationFrame(() => ready(performance.now())));
    });
  }, [hud.errorKind, taps]);
  const { letter, leave, close, crest } = useLetter(hud);
  const story = useTreatment("story");
  const [again, setAgain] = useState<string | null>(null);
  const reread = again && story ? letters[again] : undefined;
  const returnToLetter = useRef(false);
  const viewing = useViewing(state => state.mode);
  const pausedCredits = useRef(false);
  useLayoutEffect(() => {
    if (pausedCredits.current && !viewing && !hud.error && hud.mode === "pause") {
      document.querySelector<HTMLButtonElement>('[data-pause-action="credits"]')?.focus();
    }
    pausedCredits.current = viewing === "credits" && hud.mode === "pause";
  }, [viewing, hud.mode, hud.error]);
  const playing = hud.mode === "play" && !hud.pendingConfirm && !hud.error && !viewing;
  const needsGesture = useSound(({ status, mix }) =>
    status === "blocked" && !silenceReason(hud.muted, hud.prefs.volume, mix));
  const coarse = useSyncExternalStore(subscribePointer, () => coarsePointer?.matches ?? false, () => false);
  const touch = coarse || hud.promptDevice === "touch";
  useEffect(() => {
    if (playing) focusPlayfield();
  }, [playing]);
  useLayoutEffect(() => {
    if (!returnToLetter.current || again || hud.mode !== "pause") return;
    returnToLetter.current = false;
    document.querySelector<HTMLButtonElement>('[data-pause-action="letter-again"]')?.focus();
  }, [again, hud.mode]);

  const menu = playing ? null : (
    <div className="contents"
      onPointerDownCapture={(event) => {
        const action = menuAction(event.target);
        if (hud.errorKind === "graphics") {
          if (action) taps.remember(event);
        } else {
          // Use the time the press began, even if restoring WebGL delayed delivery.
          const now = performance.now();
          const pressedAt = event.timeStamp > 0 ? Math.min(event.timeStamp, now) : now;
          if (taps.press(token, action, event, pressedAt)) event.preventDefault();
        }
      }}
      onClickCapture={(event) => {
        if (!taps.blockClick(token, menuAction(event.target), event.nativeEvent)) return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.querySelector<HTMLElement>('[data-pause-action="stay"]')?.focus();
      }}>
      {hud.error ? <ErrorScreen hud={hud} /> :
        letter ? <LetterPage letter={letter} crest={crest} paused={hud.mode === "pause"} close={close} /> :
        reread ? <LetterPage letter={reread} crest={again} paused close={() => { returnToLetter.current = true; setAgain(null); }} again /> :
        <GameMenu key={hud.mode} hud={hud} leave={leave} reread={crest => setAgain(crest)} />}
    </div>
  );
  const { button, line } = useStory();
  // Somebody to talk to borrows the button and its place in the strip. A gate comes first.
  const talk = !hud.prompt && !!button;
  const shown = talk ? { ...hud, prompt: button, promptLocked: false, gateDetail: null } : hud;
  if (hud.error) return menu;
  if (viewing === "intro") return <Introduction hud={hud} />;
  if (viewing && viewing !== "photo") return <Victory hud={hud} view={viewing} />;

  return (
    <>
      <Announcer announcement={hud.announcement} />
      {reviewBuild && <SpeechAnnouncer line={line} />}
      {playing && hud.health <= 2 && <div className="hurt-vignette pointer-events-none absolute inset-0" />}
      {hud.mode !== "title" && !viewing && <HudBar hud={hud} onRetrySave={retryDuringPlay} />}
      {playing ? (
        <>
          {reviewBuild && line ? <SpeechBubble line={line} button={button} device={hud.promptDevice} touch={touch}
            still={effectiveReducedMotion(hud.prefs, hud.systemReducedMotion)} />
            : (!touch || !shown.prompt) && <CueLane hud={shown} needsGesture={needsGesture} />}
          {touch && <TouchLayer key={hud.courseId} hud={shown} talk={talk} />}
          {reviewBuild && <PlaySwitch />}
        </>
      ) : menu}
    </>
  );
}
