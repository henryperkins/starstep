import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useChange } from "@/game/comparison";
import { useTreatment } from "@/game/production";
import { TouchIcon } from "@/components/game/touch-icon";
import { bindingLabel, releaseTouch, setTouchButton, setTouchMove, tapTouchButton } from "@/game/input";
import { moveGlyph, TOUCH_HOLD_MS, TouchMoves, type MoveButton, type MoveFeedback } from "@/game/touch-moves";
import { effectiveReducedMotion } from "@/game/prefs";
import type { Hud } from "@/game/store";

/** `talk` says the prompt is somebody to talk to, and not a gate. */
export function TouchLayer({ hud, talk = false }: { hud: Hud; talk?: boolean }) {
  const [layout, setLayout] = useState(0);
  const preparing = hud.mode === "title";
  useEffect(() => {
    if (preparing) return;
    const reset = () => {
      releaseTouch();
      setLayout((value) => value + 1);
    };
    window.addEventListener("resize", reset);
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("resize", reset);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
      releaseTouch();
    };
  }, [preparing]);
  return (
    <div key={layout} className="touch-controls pointer-events-none absolute inset-0"
      inert={preparing || undefined} aria-hidden={preparing || undefined}
      data-reduced-motion={effectiveReducedMotion(hud.prefs, hud.systemReducedMotion)}>
      <Stick />
      {hud.prompt && (
        <div className="cue-lane touch-prompt absolute flex justify-center">
          <InteractButton prompt={hud.prompt} detail={hud.gateDetail} locked={hud.promptLocked} talk={talk} />
        </div>
      )}
      <MoveButtons action={hud.action} />
    </div>
  );
}

const descriptions = {
  jump: "Tap to hop. Hold to jump higher.",
  attack: "Tap to dive. Hold to crouch or pound in the air. Slide to Jump for a long jump or backflip.",
};

function MoveButtons({ action }: Pick<Hud, "action">) {
  const rim = useChange("press");
  const thumb = useTreatment("thumb");
  const clarifyDive = useChange("dive");
  const jump = useRef<HTMLButtonElement>(null);
  const [feedback, setFeedback] = useState<Record<MoveButton, MoveFeedback>>({ jump: "idle", attack: "idle" });
  const [moves] = useState(() => new TouchMoves((name, state) => {
    setFeedback((last) => ({ ...last, [name]: state }));
  }));
  useLayoutEffect(() => () => moves.reset(), [moves]);

  // A tap at rest registers an input but cannot start a dive. Keep the
  // hint on its button briefly, and dismiss it on movement or a new press.
  const [runFirst, setRunFirst] = useState(false);
  const atRest = clarifyDive && action === "idle";
  useEffect(() => {
    if (!atRest || feedback.attack === "press") setRunFirst(false);
    else if (feedback.attack === "tap") setRunFirst(true);
  }, [atRest, feedback.attack]);
  useEffect(() => {
    if (!runFirst) return;
    const id = window.setTimeout(() => setRunFirst(false), 1100);
    return () => window.clearTimeout(id);
  }, [runFirst, feedback.attack]);

  // Pointer capture keeps events on Dive even while crossing the gap.
  function slide(event: PointerEvent<HTMLButtonElement>) {
    const rect = jump.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    if (Math.hypot(x, y) <= rect.width / 2 + 5) moves.slideToJump(event.pointerId);
  }

  function button(name: MoveButton) {
    const state = feedback[name];
    const held = state === "press" || state === "hold" || state === "combo";
    const glyph = moveGlyph(name, state, action);
    const progress = (held || state === "slide") && (
      <svg className="touch-progress" aria-hidden="true" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={thumb ? 46 : 44} pathLength="100" />
      </svg>
    );
    const description = glyph === "pullUp" ? "Tap to pull up. Push away and tap to kick." :
      glyph === "kick" ? "Tap to kick away from the wall." :
      glyph === "letGo" ? "Tap or hold to let go." :
      clarifyDive && name === "attack"
        ? "Run, then tap Dive. Hold to crouch or pound in the air. Slide to Jump for a long jump or backflip."
        : descriptions[name];
    const cancel = (event: PointerEvent<HTMLButtonElement>) => moves.end(event.pointerId, event.timeStamp, true);
    return (
      <button
        type="button"
        ref={name === "jump" ? jump : undefined}
        data-hud-surface
        data-action={name}
        data-held={held}
        data-gesture={state}
        data-at-rest={name === "attack" && atRest || undefined}
        aria-label={bindingLabel(name, "touch")}
        aria-description={description}
        className="touch-button pointer-events-auto touch-none"
        onPointerDown={(event) => {
          event.preventDefault();
          if (moves.press(name, event.pointerId, event.timeStamp)) event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={name === "attack" ? slide : undefined}
        onPointerUp={(event) => {
          if (name === "attack") slide(event);
          moves.end(event.pointerId, event.timeStamp);
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => { if (event.detail === 0) moves.activate(name); }}
      >
        <span className="touch-face">
          <TouchIcon name={glyph} />
          {!thumb && progress}
        </span>
        {thumb && progress}
        {name === "attack" && atRest && (runFirst || state === "tap") && state !== "press" &&
          <span className="touch-run-hint" role="status">Run first</span>}
      </button>
    );
  }

  return (
    <div className="touch-actions absolute" data-outer-rim={rim || undefined}
      data-thumb={thumb || undefined} style={{ "--hold-time": TOUCH_HOLD_MS + "ms" } as CSSProperties}>
      {button("attack")}
      {button("jump")}
    </div>
  );
}

function InteractButton({ prompt, locked, detail, talk }: { prompt: string; locked: boolean; detail: string | null; talk: boolean }) {
  const name = "interact";
  const label = bindingLabel(name, "touch");
  const owner = useRef<number | null>(null);
  const [held, setHeld] = useState(false);
  const end = (id: number) => {
    if (owner.current !== id) return;
    owner.current = null;
    setHeld(false);
    setTouchButton(name, false);
  };
  useEffect(() => () => setTouchButton(name, false), []);
  return (
    <button
      type="button"
      data-hud-surface
      data-action={name}
      data-held={held}
      data-locked={locked}
      data-talk={talk || undefined}
      aria-label={talk ? prompt : label}
      aria-description={talk ? undefined : detail ? `${prompt}. ${detail}` : prompt}
      className="touch-button pointer-events-auto touch-none"
      onPointerDown={(event) => {
        event.preventDefault();
        if (owner.current !== null) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        owner.current = event.pointerId;
        setHeld(true);
        setTouchButton(name, true);
      }}
      onPointerUp={(event) => end(event.pointerId)}
      onPointerCancel={(event) => end(event.pointerId)}
      onLostPointerCapture={(event) => end(event.pointerId)}
      onClick={(event) => {
        // Keyboard and assistive technology may activate a button without
        // sending pointer events. A pointer click has already been handled.
        if (event.detail !== 0 || owner.current !== null) return;
        tapTouchButton(name);
      }}
    >
      <span className="touch-face">
        <TouchIcon name={talk ? "talk" : locked ? "locked" : name} />
        <span className="leading-tight">
          <span>{prompt}</span>
          {detail && <span data-gate-detail className="block text-xs text-keep-gold">{detail}</span>}
        </span>
      </span>
    </button>
  );
}

function Stick() {
  const [knob, setKnob] = useState<{ x: number; y: number } | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  useEffect(() => () => setTouchMove(0, 0), []);

  function aim(event: PointerEvent<HTMLDivElement>) {
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    const max = 32;
    const m = Math.hypot(dx, dy) || 1;
    const k = Math.min(max, m);
    const x = (dx / m) * k;
    const y = (dy / m) * k;
    setKnob({ x, y });
    setTouchMove(x / max, -y / max);
  }

  function end(pointerId: number) {
    if (id.current !== pointerId) return;
    id.current = null;
    setKnob(null);
    setTouchMove(0, 0);
  }

  return (
    <div
      className="touch-stick pointer-events-auto absolute grid touch-none place-items-center rounded-full"
      data-held={knob !== null}
      aria-label="Move joystick"
      role="group"
      data-hud-surface
      onPointerDown={(event) => {
        if (id.current !== null) return;
        id.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        const rect = event.currentTarget.getBoundingClientRect();
        origin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        aim(event);
      }}
      onPointerMove={(event) => { if (id.current === event.pointerId) aim(event); }}
      onPointerUp={(event) => end(event.pointerId)}
      onPointerCancel={(event) => end(event.pointerId)}
      onLostPointerCapture={(event) => end(event.pointerId)}
    >
      <svg className="touch-compass" aria-hidden="true" viewBox="0 0 120 120">
        {[0, 90, 180, 270].map((angle) => (
          <path key={angle} transform={`rotate(${angle} 60 60)`} d="M51 12 60 2l9 10-9-3Z" />
        ))}
        {knob && Math.hypot(knob.x, knob.y) > 3 && (
          <g className="touch-bearing"
            transform={`rotate(${Math.atan2(knob.x, -knob.y) * 180 / Math.PI} 60 60)`}>
            <path d="M31 8a60 60 0 0 1 58 0" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="m51 1 9-10 9 10-9-2Z" />
          </g>
        )}
      </svg>
      <div className="touch-knob"
        style={{ transform: knob ? `translate(${knob.x}px, ${knob.y}px)` : undefined }} />
    </div>
  );
}
