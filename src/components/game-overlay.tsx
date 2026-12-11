import { Coins, Home, Pause, RotateCcw, Star, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  requestCancelConfirm, requestConfirm, requestContinueFromCrest, requestHub, requestMute, requestPause,
  requestRestart, requestResume, requestRetrySave, requestReturnFromCrest, requestStart,
} from "@/game/bridge";
import type { PendingConfirm } from "@/game/course-rules";
import { setTouchButton, setTouchMove, releaseTouch, type InputDevice, type TouchName } from "@/game/input";
import { stepMenu, menuEdges, type PadMenuState } from "@/game/menu";
import { ALL_STARS, STAR_MAX } from "@/game/levels";
import { useHud } from "@/game/store";

export function GameOverlay() {
  const hud = useHud();
  const hurt = hud.mode === "play" && hud.health <= 2;

  if (hud.error) {
    return (
      <div role="alert" className="absolute inset-0 z-50 grid place-items-center bg-keep-ink p-6 text-center text-keep-paper">
        <div>
          <p className="max-w-sm text-lg">{hud.error}</p>
          <button type="button" className="mt-4 min-h-12 rounded-xl bg-keep-paper px-4 font-semibold text-keep-ink" onClick={() => window.location.reload()}>
            Reload game
          </button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className={`pointer-events-none absolute inset-0 ${hurt ? "hurt-vignette" : ""}`} />
      {hud.mode !== "title" ? <Hud /> : null}
      {hud.mode === "title" ? <Title /> : null}
      {hud.pendingConfirm ? <ConfirmCard pending={hud.pendingConfirm} saveWarning={hud.saveWarning} /> : null}
      {!hud.pendingConfirm && hud.mode === "pause" ? <PauseCard /> : null}
      {!hud.pendingConfirm && hud.mode === "crest" ? <CrestCard /> : null}
      {!hud.pendingConfirm && hud.mode === "play" && hud.prompt ? (
        <DoorPrompt text={hud.prompt} locked={hud.promptLocked} device={hud.promptDevice} />
      ) : null}
      {!hud.pendingConfirm && hud.mode === "play" ? <TouchLayer key={hud.courseId} /> : null}
    </>
  );
}

function Title() {
  const hud = useHud();
  return (
    <div className="pointer-events-none absolute inset-0 flex items-end justify-center p-4 md:items-center md:justify-start md:p-10">
      <div className="pointer-events-auto max-h-[78dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-keep-paper/95 p-5 text-keep-ink shadow-lg md:p-7">
        <p className="text-xs font-semibold tracking-[0.22em] text-keep-leaf uppercase">A 3D jump-around</p>
        <h1 className="font-display text-5xl leading-none text-keep-ink md:text-6xl">STARSTEP</h1>
        <p className="mt-2 text-base text-keep-muted">
          Guide Pip through Skykeep. Chain your jumps, then bring the crests home.
        </p>
        <button
          type="button"
          className="mt-5 h-14 w-full rounded-2xl bg-keep-coral text-lg font-semibold text-keep-paper"
          onClick={() => requestStart()}
        >
          Start
        </button>
        {hud.saveWarning ? <SaveNotice message={hud.saveWarning} /> : null}
        <ul className="mt-4 space-y-1 text-sm text-keep-muted">
          <li>Move with the stick or WASD. Drag to look.</li>
          <li>Stand at an arch and use the button it names.</li>
        </ul>
      </div>
    </div>
  );
}

function Hud() {
  const hud = useHud();
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 safe-top flex items-start justify-between gap-3 px-3 md:px-5">
      <div className="rounded-2xl bg-keep-paper/90 px-3 py-2 text-keep-ink shadow-sm">
        <p className="font-display text-xl leading-none">{hud.course}</p>
        <p className="text-xs text-keep-muted">{hud.subtitle}</p>
        <div className="mt-2 flex gap-1" aria-label={`Health ${hud.health} of 8`}>
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className={`h-2.5 w-3.5 rounded-sm ${i < hud.health ? "bg-keep-coral" : "bg-keep-ink/15"}`} />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-3 rounded-2xl bg-keep-paper/90 px-3 py-2 text-keep-ink shadow-sm">
          <span className="flex items-center gap-1 font-semibold">
            <Star className="size-4 text-keep-gold" aria-hidden />
            {hud.stars}/{STAR_MAX}
          </span>
          <span className="flex items-center gap-1 font-semibold">
            <Coins className="size-4 text-keep-gold" aria-hidden />
            {hud.coins}
          </span>
          {hud.reds > 0 ? (
            <span className="text-sm font-semibold text-keep-coral">
              {hud.reds}/{hud.redNeed}
            </span>
          ) : null}
        </div>
        {hud.mode === "play" && !hud.pendingConfirm ? (
          <button
            type="button"
            aria-label="Pause"
            className="pointer-events-auto grid size-11 place-items-center rounded-2xl bg-keep-paper/90 text-keep-ink shadow-sm"
            onClick={() => requestPause()}
          >
            <Pause className="size-5" />
          </button>
        ) : null}
      </div>
      {hud.banner ? (
        <div className="absolute top-24 left-1/2 w-max -translate-x-1/2 rounded-full bg-keep-ink px-4 py-1.5 text-sm font-semibold text-keep-paper">
          {hud.banner}
        </div>
      ) : null}
      {hud.saveWarning && hud.mode === "play" && !hud.pendingConfirm ? (
        <p role="status" className="pointer-events-none absolute top-48 right-3 left-3 text-center text-sm font-semibold text-keep-ink md:top-40">
          <span className="rounded-full bg-keep-paper px-3 py-1">{hud.saveWarning}</span>
        </p>
      ) : null}
      {hud.mode === "play" && (hud.practiceCue || hud.tip) ? (
        <p role="status" className="absolute top-36 right-3 left-3 text-center text-sm font-medium text-keep-ink md:top-28">
          <span className="rounded-full bg-keep-paper/90 px-3 py-1">{hud.practiceCue || hud.tip}</span>
        </p>
      ) : null}
    </div>
  );
}

function SaveNotice({ message, pause = false }: { message: string; pause?: boolean }) {
  return (
    <div className="mt-3 rounded-xl border border-keep-ink/20 p-3 text-sm">
      <p role="status">{message}</p>
      <button type="button" data-pause-action={pause ? "retry-save" : undefined} onClick={requestRetrySave}
        className="mt-2 min-h-11 rounded-lg bg-keep-ink/10 px-3 font-semibold focus-visible:outline">
        Retry save
      </button>
    </div>
  );
}

function DoorPrompt({ text, locked, device }: { text: string; locked: boolean; device: InputDevice }) {
  const glyph = locked ? null : device === "key" ? "G" : device === "pad" ? "Y" : null;
  const label = glyph ? `${glyph} · ${text}` : text;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[max(9.5rem,env(safe-area-inset-bottom))] z-10 flex justify-center px-4 md:bottom-8">
      <p className="rounded-full bg-keep-ink px-4 py-2 text-sm font-semibold text-keep-paper">{label}</p>
    </div>
  );
}

function useDialogMenu(onEscape?: () => void) {
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = cardRef.current;
    if (!root) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const actions = () => [...root.querySelectorAll<HTMLButtonElement>("[data-pause-action]")];
    actions()[0]?.focus();
    let previousPad: PadMenuState | null = null;
    let activePad = -1;
    let raf = 0;
    const move = (dir: -1 | 1) => {
      const list = actions();
      const index = Math.max(0, list.indexOf(document.activeElement as HTMLButtonElement));
      list[stepMenu(index, list.length, dir)]?.focus();
    };
    const tick = () => {
      const pads = typeof navigator === "undefined" ? undefined : navigator.getGamepads?.();
      const gp = pads ? [...pads].find((pad) => pad) : undefined;
      if (gp) {
        const up = Boolean(gp.buttons[12]?.pressed) || (gp.axes[1] ?? 0) < -0.55;
        const down = Boolean(gp.buttons[13]?.pressed) || (gp.axes[1] ?? 0) > 0.55;
        const use = Boolean(gp.buttons[0]?.pressed);
        if (gp.index !== activePad) {
          activePad = gp.index;
          previousPad = null;
        }
        const current = { up, down, use };
        const edges = menuEdges(previousPad, current);
        previousPad = current;
        if (edges.up) move(-1);
        if (edges.down) move(1);
        if (edges.use) {
          const list = actions();
          (list.find((button) => button === document.activeElement) ?? list[0])?.click();
        }
      } else {
        activePad = -1;
        previousPad = null;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (previous?.isConnected) previous.focus();
      else document.querySelector<HTMLCanvasElement>('canvas[aria-label="Starstep playfield"]')?.focus();
    };
  }, []);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && onEscape) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) onEscape();
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && e.repeat) {
      e.preventDefault();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Tab") return;
    const list = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-pause-action]")];
    const current = list.indexOf(document.activeElement as HTMLButtonElement);
    const dir = e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey) ? -1 : 1;
    const next = current < 0 ? (dir === 1 ? 0 : list.length - 1) : stepMenu(current, list.length, dir);
    e.preventDefault();
    list[next]?.focus();
  };
  return { ref: cardRef, onKeyDown };
}

function PauseCard() {
  const hud = useHud();
  const menu = useDialogMenu();
  const groups = ["keep", "meadow", "clouds", "ember"] as const;
  return (
    <div className="absolute inset-0 grid place-items-center bg-keep-ink/45 p-4">
      <div
        {...menu}
        role="dialog"
        aria-modal="true"
        aria-label="Paused"
        className="safe-bottom max-h-[85dvh] w-full max-w-md overflow-auto rounded-3xl bg-keep-paper p-5 text-keep-ink shadow-lg"
      >
        <h2 className="font-display text-4xl leading-none">Paused</h2>
        <p className="mt-1 text-sm text-keep-muted">
          {hud.stars >= STAR_MAX ? "Every crest is home." : `${hud.stars} of ${STAR_MAX} crests in the keep.`}
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            data-pause-action="resume"
            className="h-12 rounded-2xl bg-keep-coral font-semibold text-keep-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-keep-ink"
            onClick={() => requestResume()}
          >
            Resume
          </button>
          <button
            type="button"
            data-pause-action="restart"
            className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-keep-ink/10 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-keep-ink"
            onClick={() => requestRestart()}
          >
            <RotateCcw className="size-4" /> Restart course
          </button>
          {hud.courseId !== "keep" ? (
            <button
              type="button"
              data-pause-action="hub"
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-keep-ink/10 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-keep-ink"
              onClick={() => requestHub()}
            >
              <Home className="size-4" /> Skykeep
            </button>
          ) : null}
          <button
            type="button"
            data-pause-action="mute"
            className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-keep-ink/10 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-keep-ink"
            onClick={() => requestMute()}
          >
            {hud.muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            {hud.muted ? "Sound off" : "Sound on"}
          </button>
        </div>
        {hud.saveWarning ? <SaveNotice message={hud.saveWarning} pause /> : null}
        {hud.prefsWarning ? <p role="status" className="mt-3 text-sm">{hud.prefsWarning}</p> : null}
        <ul className="mt-5 space-y-3">
          {groups.map((id) => {
            const stars = ALL_STARS.filter((s) => s.courseId === id);
            if (!stars.length) return null;
            return (
              <li key={id}>
                <p className="text-xs font-semibold tracking-wide text-keep-muted uppercase">{stars[0].course}</p>
                <ul className="mt-1 space-y-1">
                  {stars.map((s) => {
                    const got = hud.found.includes(s.id);
                    return (
                      <li key={s.id} className="flex items-center gap-2 text-sm">
                        <Star className={`size-4 ${got ? "text-keep-gold" : "text-keep-ink/25"}`} />
                        <span className={got ? "font-semibold" : "text-keep-muted"}>{s.name}</span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function CrestCard() {
  const hud = useHud();
  const menu = useDialogMenu(requestPause);
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-keep-ink/30 p-4">
      <div {...menu} role="dialog" aria-modal="true" aria-labelledby="crest-title"
        className={`${hud.prefs.reducedMotion ? "" : "crest-pop"} max-h-[85dvh] w-full max-w-md overflow-auto rounded-3xl bg-keep-ink/95 px-6 py-6 text-center text-keep-paper shadow-lg`}>
        <Star className="mx-auto size-10 text-keep-gold" aria-hidden />
        <p className="mt-2 text-xs font-semibold tracking-[0.22em] text-keep-gold uppercase">Crest</p>
        <h2 id="crest-title" className="font-display text-5xl leading-none">{hud.crest}</h2>
        {hud.stars >= STAR_MAX ? <p className="mt-3 text-sm text-keep-paper/80">Every crest is home.</p> : null}
        {hud.saveWarning ? <p role="status" className="mt-3 text-sm">{hud.saveWarning}</p> : null}
        <div className="mt-5 flex flex-col gap-2">
          <button type="button" data-pause-action="continue" onClick={requestContinueFromCrest}
            className="min-h-12 rounded-2xl bg-keep-paper px-4 font-semibold text-keep-ink focus-visible:outline focus-visible:outline-offset-2">
            Continue
          </button>
          <button type="button" data-pause-action="return" onClick={requestReturnFromCrest}
            className="min-h-12 rounded-2xl bg-keep-paper/15 px-4 font-semibold focus-visible:outline focus-visible:outline-offset-2">
            Return to Skykeep
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmCard({ pending, saveWarning }: { pending: PendingConfirm; saveWarning: string | null }) {
  const menu = useDialogMenu(requestCancelConfirm);
  const saving = pending.kind === "save-warning-return";
  const title = saving ? "Progress not saved" : pending.kind === "restart" ? "Restart course?" : "Return to Skykeep?";
  const accept = saving ? "Return with warning" : pending.kind === "restart" ? "Restart course" : "Return to Skykeep";
  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-keep-ink/55 p-4">
      <div {...menu} role="dialog" aria-modal="true" aria-labelledby="confirm-title"
        className="max-h-[85dvh] w-full max-w-md overflow-auto rounded-3xl bg-keep-paper p-5 text-keep-ink shadow-lg">
        <h2 id="confirm-title" className="font-display text-4xl leading-none">{title}</h2>
        {saving ? (
          <p role="status" className="mt-2 text-sm">
            {saveWarning} Unsaved progress stays in this session, but may be lost on reload or close.
          </p>
        ) : null}
        {pending.hasRunProgress ? <p className="mt-2 text-sm">You’ll lose your unfinished red-coin or Timber Trail progress for this run.</p> : null}
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" data-pause-action="stay" onClick={requestCancelConfirm}
            className="min-h-12 rounded-2xl bg-keep-ink px-4 font-semibold text-keep-paper focus-visible:outline focus-visible:outline-offset-2">
            Stay
          </button>
          {saving ? (
            <button type="button" data-pause-action="retry-save" onClick={() => requestConfirm(pending.token, "retry-save")}
              className="min-h-12 rounded-2xl bg-keep-ink/10 px-4 font-semibold focus-visible:outline">
              Retry save
            </button>
          ) : null}
          <button type="button" data-pause-action="confirm" onClick={() => requestConfirm(pending.token)}
            className="min-h-12 rounded-2xl bg-keep-ink/10 px-4 font-semibold focus-visible:outline">
            {accept}
          </button>
        </div>
      </div>
    </div>
  );
}

function TouchLayer() {
  const hud = useHud();
  useEffect(() => {
    return () => releaseTouch();
  }, []);
  return (
    <div className="touch-controls pointer-events-none absolute inset-0 safe-bottom">
      <Stick />
      <div className="touch-dock pointer-events-auto absolute right-3 flex flex-col items-end gap-2">
        {hud.prompt && !hud.promptLocked ? <HoldButton label="Enter" name="interact" /> : null}
        <HoldButton label="Cam" name="camReset" />
        <HoldButton label="Dive" name="attack" />
        <HoldButton label="Crouch" name="crouch" />
        <HoldButton label="Jump" name="jump" big />
      </div>
    </div>
  );
}

function HoldButton({ label, name, big }: { label: string; name: TouchName; big?: boolean }) {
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
      className={`rounded-full bg-keep-paper font-semibold text-keep-ink shadow-md ${big ? "h-16 min-w-16 px-4 text-base" : "h-12 min-w-12 px-3 text-xs"}`}
      onPointerDown={(e) => {
        e.preventDefault();
        if (owner.current !== null) return;
        owner.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setTouchButton(name, true);
      }}
      onPointerUp={(e) => end(e.pointerId)}
      onPointerCancel={(e) => end(e.pointerId)}
      onLostPointerCapture={(e) => end(e.pointerId)}
    >
      {label}
    </button>
  );
}

function Stick() {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const id = useRef<number | null>(null);

  useEffect(() => {
    return () => setTouchMove(0, 0);
  }, []);

  return (
    <div
      className="touch-dock pointer-events-auto absolute left-4 grid size-32 place-items-center rounded-full bg-keep-ink/25"
      aria-label="Move joystick"
      role="group"
      onPointerDown={(e) => {
        if (id.current !== null) return;
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        const r = e.currentTarget.getBoundingClientRect();
        origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        aim(e);
      }}
      onPointerMove={(e) => {
        if (id.current !== e.pointerId) return;
        aim(e);
      }}
      onPointerUp={(e) => end(e.pointerId)}
      onPointerCancel={(e) => end(e.pointerId)}
      onLostPointerCapture={(e) => end(e.pointerId)}
    >
      <div className="size-14 rounded-full bg-keep-paper shadow-md" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );

  function aim(e: React.PointerEvent<HTMLDivElement>) {
    const dx = e.clientX - origin.current.x;
    const dy = e.clientY - origin.current.y;
    const max = 40;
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
}
