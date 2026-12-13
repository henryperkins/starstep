import { useEffect, useRef, useState, type PointerEvent } from "react";
import { TouchIcon } from "@/components/game/touch-icon";
import { bindingLabel, releaseTouch, setTouchButton, setTouchMove, type TouchName } from "@/game/input";
import { effectiveReducedMotion } from "@/game/prefs";
import type { Hud } from "@/game/store";

export function TouchLayer({ hud }: { hud: Hud }) {
  const [layout, setLayout] = useState(0);
  useEffect(() => {
    const reset = () => {
      releaseTouch();
      setLayout((value) => value + 1);
    };
    window.addEventListener("resize", reset);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("resize", reset);
      window.removeEventListener("blur", reset);
      releaseTouch();
    };
  }, []);
  return (
    <div key={layout} className="touch-controls pointer-events-none absolute inset-0"
      data-reduced-motion={effectiveReducedMotion(hud.prefs, hud.systemReducedMotion)}>
      <Stick />
      {hud.prompt && (
        <div className="cue-lane touch-prompt absolute flex justify-center">
          <HoldButton name="interact" prompt={hud.prompt} locked={hud.promptLocked} />
        </div>
      )}
      <div className="touch-actions absolute">
        <HoldButton name="camReset" />
        <HoldButton name="attack" />
        <HoldButton name="crouch" />
        <HoldButton name="jump" />
      </div>
    </div>
  );
}

type HoldButtonProps =
  | { name: "interact"; prompt: string; locked: boolean }
  | { name: Exclude<TouchName, "pause" | "interact">; prompt?: never; locked?: never };

function HoldButton({ name, prompt, locked }: HoldButtonProps) {
  const label = bindingLabel(name, "touch");
  const owner = useRef<number | null>(null);
  const [held, setHeld] = useState(false);
  const end = (id: number) => {
    if (owner.current !== id) return;
    owner.current = null;
    setHeld(false);
    setTouchButton(name, false);
  };
  useEffect(() => () => setTouchButton(name, false), [name]);
  return (
    <button
      type="button"
      data-hud-surface
      data-action={name}
      data-held={held}
      data-locked={locked}
      aria-label={label}
      aria-description={name === "camReset" ? "Reset camera" : prompt}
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
        setTouchButton(name, true);
        setTouchButton(name, false);
      }}
    >
      <span className="touch-face">
        <TouchIcon name={locked ? "locked" : name} />
        {prompt ? <span>{prompt}</span> : <span className="sr-only">{label}</span>}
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
