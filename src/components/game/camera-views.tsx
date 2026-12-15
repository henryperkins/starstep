import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Aperture, Camera, Eye, EyeOff, Minus, Move, Plus, RotateCcw, X } from "lucide-react";
import { useDialogMenu } from "./dialog-menu";
import { MenuAction } from "./menu-action";
import { useViewing } from "@/game/viewing";
import type { Hud } from "@/game/store";
import "./camera-views.css";

export function Introduction({ hud }: { hud: Hud }) {
  const controls = useViewing(state => state.controls);
  const menu = useDialogMenu("intro", !!controls, controls?.exit);
  return (
    <div {...menu} className="scene-intro game-safe-inline safe-bottom absolute inset-0 z-20 flex items-end justify-between gap-3"
      onKeyDown={event => {
        if (event.key !== " " && event.key !== "Enter") return menu.onKeyDown(event);
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) controls?.exit();
      }}
      role="dialog" aria-modal="true" aria-labelledby="intro-course" data-menu-theme="dark">
      <div className="min-w-0 text-keep-paper">
        <p className="text-sm font-bold">{hud.subtitle}</p>
        <h2 id="intro-course" className="font-display text-4xl">{hud.course}</h2>
      </div>
      <MenuAction action="skip-intro" tone="light" onClick={controls?.exit}>Skip</MenuAction>
    </div>
  );
}

export function PhotoMode() {
  const controls = useViewing(state => state.controls);
  const menu = useDialogMenu("photo", !!controls, controls?.exit);
  const [pan, setPan] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const old = drag.current;
    if (!old || old.id !== event.pointerId || !controls) return;
    const x = event.clientX - old.x, y = event.clientY - old.y;
    const scale = 1 / Math.max(270, Math.min(innerWidth, innerHeight));
    if (pan || event.shiftKey) controls.adjust("pan", -4.8 * x * scale, 4.8 * y * scale);
    else controls.adjust("orbit", -4 * x * scale, 2.3 * y * scale);
    drag.current = { id: old.id, x: event.clientX, y: event.clientY };
  };
  useEffect(() => {
    if (!controls) return;
    const key = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const { code } = event;
      const arrows = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"];
      if (arrows.includes(code)) {
        const speed = 0.065;
        const x = (Number(code === "ArrowRight") - Number(code === "ArrowLeft")) * speed;
        const y = (Number(code === "ArrowUp") - Number(code === "ArrowDown")) * speed;
        controls.adjust(event.shiftKey || pan ? "pan" : "orbit", x, y);
      } else if (code === "Equal" || code === "Minus") {
        controls.adjust("zoom", code === "Equal" ? 0.1 : -0.1);
      } else if (code === "KeyR") controls.adjust("reset");
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    let raf: number, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const pad = [...(navigator.getGamepads?.() ?? [])].find(item => item !== null);
      if (pad && !document.hidden) {
        const axis = (v = 0) => Math.abs(v) > 0.2 ? v : 0;
        const x = axis(pad.axes[2]), y = axis(pad.axes[3]);
        if (x || y) controls.adjust(pan ? "pan" : "orbit", 2.1 * dt * x, -1.55 * dt * y);
        const zoom = axis(pad.buttons[7]?.value) - axis(pad.buttons[6]?.value);
        if (zoom) controls.adjust("zoom", dt * zoom);
      }
      raf = requestAnimationFrame(tick);
    };
    const cancel = () => { drag.current = null; };
    raf = requestAnimationFrame(tick);
    window.addEventListener("keydown", key, true);
    window.addEventListener("blur", cancel);
    window.addEventListener("resize", cancel);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("resize", cancel);
    };
  }, [controls, pan]);
  const capture = async () => {
    if (!controls || saving) return;
    setSaving(true);
    setNotice(await controls.save() ? "Photo ready" : "Couldn’t capture this view. Try again.");
    setSaving(false);
  };
  return (
    <div {...menu} role="dialog" aria-modal="true" aria-label="Photo mode" aria-describedby="photo-help"
      className="photo-view game-safe-inline safe-top safe-bottom pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between"
      data-menu-theme="dark" onWheel={e => controls?.adjust("zoom", -Math.sign(e.deltaY) * 0.08)}>
      <div className="absolute inset-0 cursor-grab active:cursor-grabbing" data-photo-drag=""
        onPointerDown={e => {
          if (drag.current || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={move} onLostPointerCapture={e => { if (e.pointerId === drag.current?.id) drag.current = null; }} />
      <div className="relative flex justify-between gap-2" data-menu-row>
        <MenuAction action="photo-exit" data-menu-default tone="light" onClick={controls?.exit}>
          <X aria-hidden /> Exit photo mode
        </MenuAction>
        <MenuAction action="photo-hide" tone="light" aria-label={quiet ? "Show controls" : "Hide controls"}
          onClick={() => setQuiet(v => !v)}>
          {quiet ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
        </MenuAction>
      </div>
      <div className="relative mx-auto flex max-w-full flex-col items-center gap-2" hidden={quiet}>
        <p id="photo-help" className="photo-help" role="status">{notice ||
          (pan ? "Drag, use arrows or move the right stick to pan." : "Drag, use arrows or move the right stick to orbit.")}</p>
        <div className="photo-bar" data-menu-row>
          <MenuAction action="photo-motion" tone="light" aria-label={pan ? "Switch to orbit" : "Switch to pan"}
            onClick={() => { setPan(v => !v); setNotice(""); }}>
            {pan ? <Aperture aria-hidden /> : <Move aria-hidden />}<span>{pan ? "Orbit" : "Pan"}</span>
          </MenuAction>
          <MenuAction action="photo-out" tone="light" aria-label="Zoom out" onClick={() => controls?.adjust("zoom", -0.14)}>
            <Minus aria-hidden />
          </MenuAction>
          <MenuAction action="photo-in" tone="light" aria-label="Zoom in" onClick={() => controls?.adjust("zoom", 0.14)}>
            <Plus aria-hidden />
          </MenuAction>
          <MenuAction action="photo-reset" aria-label="Reset view" tone="light"
            onClick={() => { controls?.adjust("reset"); setNotice(""); setPan(false); }}>
            <RotateCcw aria-hidden /><span>Reset</span>
          </MenuAction>
          <MenuAction action="photo-save" aria-label="Save photo" tone="primary" onClick={capture} disabled={saving}>
            <Camera aria-hidden /><span>Save photo</span>
          </MenuAction>
        </div>
      </div>
    </div>
  );
}
