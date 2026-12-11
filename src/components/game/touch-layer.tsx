import { useEffect, useRef, useState, type PointerEvent } from "react";
import { bindingLabel, releaseTouch, setTouchButton, setTouchMove, type TouchName } from "@/game/input";
import type { Hud } from "@/game/store";

export function TouchLayer({ hud }: { hud: Hud }) {
  const [layout, setLayout] = useState(0);
  useEffect(() => {
    const onResize = () => {
      releaseTouch();
      setLayout((value) => value + 1);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      releaseTouch();
    };
  }, []);
  return (
    <div key={layout} className="touch-controls pointer-events-none absolute inset-0"
      data-touch-active={hud.promptDevice === "touch"}>
      <Stick />
      <div className="touch-dock touch-actions pointer-events-none absolute grid grid-cols-2 gap-2">
        {hud.prompt && !hud.promptLocked && <HoldButton name="interact" className="col-start-1 row-start-1" />}
        <HoldButton name="camReset" className="col-start-2 row-start-1" />
        <HoldButton name="attack" className="row-start-2" />
        <HoldButton name="crouch" className="row-start-2" />
        <HoldButton name="jump" className="col-span-2 row-start-3 min-h-14 text-base" />
      </div>
    </div>
  );
}

function HoldButton({ name, className }: { name: TouchName; className: string }) {
  const owner = useRef<number | null>(null);
  const end = (id: number) => {
    if (owner.current !== id) return;
    owner.current = null;
    setTouchButton(name, false);
  };
  useEffect(() => () => setTouchButton(name, false), [name]);
  return (
    <button
      type="button"
      data-hud-surface
      className={`pointer-events-auto h-11 min-w-16 touch-none rounded-full border-2 border-keep-ink bg-keep-paper px-2 text-xs font-semibold text-keep-ink shadow-md ${className}`}
      onPointerDown={(event) => {
        event.preventDefault();
        if (owner.current !== null) return;
        owner.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        setTouchButton(name, true);
      }}
      onPointerUp={(event) => end(event.pointerId)}
      onPointerCancel={(event) => end(event.pointerId)}
      onLostPointerCapture={(event) => end(event.pointerId)}
    >
      {bindingLabel(name, "touch")}
    </button>
  );
}

function Stick() {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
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
    setKnob({ x: 0, y: 0 });
    setTouchMove(0, 0);
  }

  return (
    <div
      className="touch-dock touch-stick pointer-events-auto absolute grid size-28 touch-none place-items-center rounded-full border-2 border-keep-ink bg-keep-paper/65"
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
      <div className="size-12 rounded-full border-2 border-keep-ink bg-keep-paper shadow-md"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
