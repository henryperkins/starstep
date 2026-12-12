import { useCallback, useEffect, useState } from "react";
import { Home, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useDialogMenu } from "@/components/game/dialog-menu";
import { MenuAction, SaveNotice } from "@/components/game/menu-action";
import { ControlsPanel, JournalPanel, SettingsPanel } from "@/components/game/panels";
import { ConfirmCard, CrestCard } from "@/components/game/rewards";
import { requestCancelConfirm, requestHub, requestMute, requestPause, requestRestart, requestResume, requestStart, requestUiCapture } from "@/game/bridge";
import { titleAction } from "@/game/hud-model";
import { STAR_MAX } from "@/game/levels";
import { effectiveReducedMotion } from "@/game/prefs";
import type { Hud } from "@/game/store";

type Panel = "journal" | "settings" | "controls";
const panelTitles: Record<Panel, string> = { journal: "Course Journal", settings: "Settings", controls: "Controls" };

function TitleScreen({ hud, open }: { hud: Hud; open: (panel: Panel) => void }) {
  const primary = titleAction(hud);
  // One Start/Continue request per transition; GameMenu remounts when the mode changes.
  const [requested, setRequested] = useState(false);
  const start = () => {
    if (requested) return;
    setRequested(true);
    requestStart();
  };
  return (
    <>
      <p className="text-xs font-semibold tracking-[0.22em] text-keep-teal uppercase">A 3D jump-around</p>
      <h1 id="game-menu-heading" className="font-display text-5xl leading-none md:text-6xl">STARSTEP</h1>
      <p className="mt-2 text-base text-keep-muted">Guide Pip through Skykeep. Chain your jumps, then bring the crests home.</p>
      <MenuAction action="start" tone="primary" className="mt-5 min-h-14 w-full text-lg"
        aria-describedby={primary.detail ? "title-progress" : hud.saveWarning ? "title-save-warning" : undefined}
        disabled={primary.disabled || requested} onClick={start}>
        {primary.label}
      </MenuAction>
      {!hud.ready && <p role="status" className="mt-2 text-sm font-semibold">Opening Skykeep…</p>}
      {primary.detail && <p className="mt-2 text-center text-sm text-keep-muted" id="title-progress">{primary.detail}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <MenuAction action="controls" disabled={!hud.ready} onClick={() => open("controls")}>Controls</MenuAction>
        <MenuAction action="settings" disabled={!hud.ready} onClick={() => open("settings")}>Settings</MenuAction>
      </div>
      {hud.ready && hud.saveWarning && <SaveNotice message={hud.saveWarning} id="title-save-warning" />}
    </>
  );
}

function PauseMenu({ hud, open }: { hud: Hud; open: (panel: Panel) => void }) {
  return (
    <>
      <h2 id="game-menu-heading" className="font-display text-4xl leading-none">Paused</h2>
      <p className="mt-1 text-sm text-keep-muted">
        {hud.stars >= STAR_MAX ? "Every crest is home." : `${hud.stars} of ${STAR_MAX} crests in the keep.`}
      </p>
      <div className="mt-4 grid gap-2">
        <MenuAction action="resume" tone="primary" onClick={requestResume}>Resume</MenuAction>
        <MenuAction action="journal" onClick={() => open("journal")}>Course Journal</MenuAction>
        <MenuAction action="settings" onClick={() => open("settings")}>Settings</MenuAction>
        <MenuAction action="controls" onClick={() => open("controls")}>Controls</MenuAction>
        <MenuAction action="restart" onClick={requestRestart}><RotateCcw className="size-4" aria-hidden /> Restart course</MenuAction>
        {hud.courseId !== "keep" && <MenuAction action="hub" onClick={requestHub}><Home className="size-4" aria-hidden /> Return to Skykeep</MenuAction>}
        <MenuAction action="mute" onClick={requestMute}>
          {hud.muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
          {hud.muted ? "Sound off" : "Sound on"}
        </MenuAction>
      </div>
      {hud.saveWarning && <SaveNotice message={hud.saveWarning} />}
    </>
  );
}

export function GameMenu({ hud }: { hud: Hud }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const pending = hud.pendingConfirm;
  const title = !pending && hud.mode === "title" && panel === null;
  const crest = !pending && hud.mode === "crest";
  const reading = !pending && (panel === "journal" || panel === "controls");
  const close = useCallback(() => {
    if (hud.mode !== "title") requestUiCapture(false);
    setPanel(null);
  }, [hud.mode]);
  const open = (next: Panel) => {
    if (hud.mode === "pause") requestUiCapture(true);
    setPanel(next);
  };
  useEffect(() => {
    if (hud.mode === "pause") return () => requestUiCapture(false);
  }, [hud.mode]);
  const surface = pending ? `confirm-${pending.token}` : panel ? `${hud.mode}-${panel}` : hud.mode;
  const back = pending ? requestCancelConfirm : panel ? close : crest ? requestPause : hud.mode === "pause" ? requestResume : undefined;
  const menu = useDialogMenu(surface, hud.ready, back);
  const animation = crest && !effectiveReducedMotion(hud.prefs, hud.systemReducedMotion) ? "crest-pop" : "";
  return (
    <div className={`game-menu-position absolute inset-0 z-20 grid p-4 ${title
      ? "pointer-events-none items-end justify-items-center md:items-center md:justify-items-start md:px-10"
      : "place-items-center bg-keep-ink/45"}`}>
      <div
        {...menu}
        role={title ? undefined : "dialog"}
        aria-modal={title ? undefined : true}
        aria-labelledby="game-menu-heading"
        data-menu-theme={crest ? "dark" : "light"}
        className={`game-menu-card pointer-events-auto max-h-full w-full min-w-0 rounded-3xl p-4 shadow-lg md:p-6 ${animation} ${
          reading ? "flex flex-col overflow-hidden" : "overflow-y-auto"
        } ${
          crest ? "max-w-md bg-keep-ink text-center text-keep-paper" : "bg-keep-paper text-keep-ink"
        } ${panel === "journal" ? "max-w-2xl" : "max-w-md"}`}
      >
        {pending ? <ConfirmCard hud={hud} pending={pending} /> : panel ? (
          <>
            <div className="flex shrink-0 items-center justify-between gap-2">
              <h2 id="game-menu-heading" className="font-display text-3xl leading-none">{panelTitles[panel]}</h2>
              <MenuAction action="back" onClick={close}>Back</MenuAction>
            </div>
            {panel === "settings" ? <SettingsPanel hud={hud} /> : (
              <div className="min-h-0 overflow-y-auto overscroll-contain" data-menu-scroll>
                {panel === "controls" ? <ControlsPanel /> : <JournalPanel hud={hud} />}
              </div>
            )}
          </>
        ) : title ? <TitleScreen hud={hud} open={open} />
          : crest ? <CrestCard hud={hud} />
          : <PauseMenu hud={hud} open={open} />}
      </div>
    </div>
  );
}
