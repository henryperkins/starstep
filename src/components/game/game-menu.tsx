import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Camera, Gamepad2, Home, RotateCcw, Settings, Volume2, VolumeX } from "lucide-react";
import { useViewing } from "@/game/viewing";
import { PhotoMode } from "./camera-views";
import { useDialogMenu } from "@/components/game/dialog-menu";
import { MenuAction, SaveNotice } from "@/components/game/menu-action";
import { ControlsPanel, JournalPanel, SettingsPanel } from "@/components/game/panels";
import { CampaignJournal } from "./campaign-journal";
import { ConfirmCard, CrestCard } from "@/components/game/rewards";
import { GraphicsPanel, SceneryPanel } from "@/components/game/graphics";
import { unlock, useSound } from "@/game/audio";
import { requestCancelConfirm, requestHub, requestMute, requestPause, requestRestart, requestResume, requestStart, requestUiCapture } from "@/game/bridge";
import { reviewBuild, useChange } from "@/game/comparison";
import { pendingCrests, crestTotal, postgame, titleAction } from "@/game/hud-model";
import { effectiveReducedMotion } from "@/game/prefs";
import { silenceReason } from "@/game/sound-mix";
import type { Hud } from "@/game/store";
import { ComparePanel, PlaySwitch } from "./compare-panel";
import { useProduction, useTreatment } from "@/game/production";
import { GildedCrest, PlayGem } from "./insignia";
import { storyTitle } from "@/game/content/story-words";
import { sceneFor } from "@/game/story/book";
import { readLetters } from "@/game/story/record";
import "./production.css";

type Panel = "compare" | "journal" | "settings" | "graphics" | "scenery" | "controls";
const panelTitles: Record<Panel, string> = { compare: "Compare changes", journal: "Course Journal", settings: "Settings", graphics: "Graphics", scenery: "Scenery", controls: "Controls" };

export function Wordmark({ gilt = false }: { gilt?: boolean } = {}) {
  return (
    <h1 id="game-menu-heading" className="font-display leading-none">
      <span className="sr-only">STARSTEP</span>
      <svg aria-hidden="true" className="w-full" viewBox="0 0 407 84" strokeLinejoin="round">
        <defs>
          <linearGradient id="sunlit" x2="0" y2="1">
            <stop stopColor="#fff2a5" />
            <stop offset=".55" stopColor="#ffd459" />
            <stop offset="1" stopColor="#f7a739" />
          </linearGradient>
          <g id="letters" fillRule="evenodd">
            <path id="letter-s" d="M42 15Q5 4 5 29C5 46 30 43 30 50Q30 57 7 49L5 63Q44 76 44 49C44 31 20 35 20 28Q20 22 40 28Z" />
            <path id="letter-t" d="M48 12H90V26H77V64H61V26H48Z" />
            <path d="M86 64L102 10H123L139 64H122L119 53H105L102 64ZM112 23L109 34L102 38L109 41L112 49L115 41L122 38L115 34Z" />
            <path d="M144 64V12H167Q188 12 188 30Q188 41 179 45L191 64H172L162 48H160V64ZM160 24V36H165Q172 36 172 30Q172 24 165 24Z" />
            <use href="#letter-s" x="194" />
            <use href="#letter-t" x="194" />
            <path d="M290 12H328V25H305V31H325V43H305V51H328V64H290Z" />
            <path d="M335 12H358Q381 12 381 31Q381 51 360 51H351V64H335ZM351 24V38H357Q365 38 365 31Q365 24 357 24Z" />
          </g>
        </defs>
        <g transform="translate(11 0) skewX(-5)">
          {gilt && <g stroke="#fff4b5" strokeWidth="13.5" fill="#fff4b5"><use href="#letters" y="5" /><use href="#letters" /></g>}
          <use href="#letters" y="5" stroke="#173a44" strokeWidth="10" fill="#173a44" />
          <use href="#letters" stroke="#173a44" strokeWidth="9" fill="#173a44" />
          <use href="#letters" stroke="#fff6ca" strokeWidth="1.5" fill="url(#sunlit)" />
          <path d="M383 44L388 56L401 61L388 66L383 79L378 66L366 61L378 56Z" fill="#70d6b6" stroke="#173a44" strokeWidth="4" />
        </g>
      </svg>
    </h1>
  );
}

type Leave = (go: () => void) => void;

function TitleScreen({ hud, open, leave }: { hud: Hud; open: (panel: Panel) => void; leave: Leave }) {
  const primary = titleAction(hud);
  const gilt = useTreatment("front");
  const story = useTreatment("story");
  // One Start/Continue request per transition; GameMenu remounts when the mode changes.
  const [requested, setRequested] = useState(false);
  const start = () => {
    if (requested) return;
    setRequested(true);
    leave(requestStart);
  };
  return (
    <>
      {gilt && <GildedCrest className="title-flight" />}
      <Wordmark gilt={gilt} />
      <p className="mt-2 text-base text-keep-muted">{story ? storyTitle : hud.review?.context.stage === "integrated"
        ? "Guide Pip across five sky islands. Bring the crests home and light the Sunwing beacon."
        : "Guide Pip through Skykeep. Chain your jumps, then bring the crests home."}</p>
      <MenuAction action="start" tone="primary" className="mt-5 min-h-14 w-full text-lg"
        aria-describedby={primary.detail ? "title-progress" : hud.saveWarning ? "title-save-warning" : undefined}
        disabled={primary.disabled || requested} onClick={start}>
        {gilt && <PlayGem />}{primary.label}
      </MenuAction>
      {!hud.ready && <p role="status" className="mt-2 text-sm font-semibold">Opening Skykeep…</p>}
      {primary.detail && <p className="mt-2 text-center text-sm text-keep-muted" id="title-progress">{primary.detail}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <MenuAction action="controls" disabled={!hud.ready} onClick={() => open("controls")}>{gilt && <Gamepad2 size={20} aria-hidden />}Controls</MenuAction>
        <MenuAction action="settings" disabled={!hud.ready} onClick={() => open("settings")}>{gilt && <Settings size={18} aria-hidden />}Settings</MenuAction>
      </div>
      {hud.ready && hud.saveWarning && <SaveNotice message={hud.saveWarning} id="title-save-warning" />}
    </>
  );
}

function PauseMenu({ hud, open, reread }: { hud: Hud; open: (panel: Panel) => void; reread?: (crest: string) => void }) {
  const gilt = useTreatment("panels");
  const waiting = useChange("save") ? pendingCrests(hud) : null;
  const ending = postgame(hud);
  const { mix, status } = useSound();
  const reason = silenceReason(hud.muted, hud.prefs.volume, mix);
  const fix = reason === "master" ? "Volume 0% · Settings"
    : reason === "channels" ? "Music & effects 0% · Settings"
    : !reason && status === "unavailable" ? "Audio unavailable · Settings" : null;
  const blocked = !reason && status === "blocked";
  return (
    <>
      <h2 id="game-menu-heading" className="font-display text-4xl leading-none">Paused</h2>
      <p className="mt-1 text-sm text-keep-muted">
        {waiting ? `${hud.stars} earned · ${waiting.saved} saved · ${waiting.count} pending` :
          hud.review?.context.stage === "integrated" && hud.stars > hud.durableFound.length
          ? `${hud.durableFound.length} of ${crestTotal(hud)} saved · ${hud.stars - hud.durableFound.length} pending` :
          ending ? `Skykeep restored · ${ending.saved} of ${ending.total} crests saved` :
          !hud.review && hud.stars >= crestTotal(hud) ? "Every crest is home." : `${hud.stars} of ${crestTotal(hud)} crests in the keep.`}
      </p>
      {hud.saveWarning && waiting && <SaveNotice message={hud.saveWarning} pending={waiting} />}
      <div className="pause-actions mt-4 grid gap-2">
        <MenuAction action="resume" tone="primary" data-menu-default={!!waiting || undefined} onClick={requestResume}>Resume</MenuAction>
        <MenuAction action="journal" onClick={() => open("journal")}>Course Journal</MenuAction>
        {reread && readLetters().filter(crest => sceneFor(crest)).map(crest =>
          <MenuAction key={crest} action="letter-again" onClick={() => reread(crest)}>The letter</MenuAction>)}
        {ending && <MenuAction action="credits" onClick={() => useViewing.getState().controls?.credits()}>Credits</MenuAction>}
        <MenuAction action="settings" onClick={() => open("settings")}>{gilt && <Settings size={18} aria-hidden />}Settings</MenuAction>
        <MenuAction action="controls" onClick={() => open("controls")}>{gilt && <Gamepad2 size={20} aria-hidden />}Controls</MenuAction>
        <MenuAction action="restart" onClick={requestRestart}><RotateCcw className="size-4" aria-hidden /> Restart course</MenuAction>
        {hud.courseId !== "keep" && <MenuAction action="hub" onClick={requestHub}><Home className="size-4" aria-hidden /> Return to Skykeep</MenuAction>}
        <MenuAction action="mute" onClick={fix ? () => open("settings") : blocked ? () => unlock() : requestMute}>
          {reason || fix || blocked ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
          {fix ?? (blocked ? "Enable sound" : hud.muted ? "Sound off" : "Sound on")}
        </MenuAction>
        <MenuAction action="photo" onClick={() => useViewing.getState().controls?.open()}>
          <Camera className="size-4" aria-hidden /> Photo mode
        </MenuAction>
      </div>
      {hud.saveWarning && !waiting && <SaveNotice message={hud.saveWarning} />}
    </>
  );
}

/** `leave` does what a button says, after a letter if there is one to read first. */
export function GameMenu({ hud, leave, reread }: { hud: Hud; leave: Leave; reread?: (crest: string) => void }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const pending = hud.pendingConfirm;
  const compareHere = useProduction(p => reviewBuild && !p.previous && p.quick);
  const front = useTreatment("front");
  const prize = useTreatment("prize");
  const receipt = useTreatment("prizes");
  const book = useTreatment("book");
  const panels = useTreatment("panels");
  const story = useTreatment("story");
  const title = !pending && hud.mode === "title" && panel === null;
  const crest = !pending && hud.mode === "crest";
  const panelOpen = !pending && panel !== null;
  const timber = reviewBuild && crest && hud.crestId === "meadow-mastery";
  const clearLanding = useChange("touchdown") && timber;
  const unconfirmed = hud.saveWarning && reviewBuild ? pendingCrests(hud) : null;
  const showPending = useChange("save") && unconfirmed;
  const pendingJournal = panelOpen && panel === "journal" ? showPending : null;
  const campaignJournal = panelOpen && panel === "journal" && hud.review?.context.stage === "integrated";
  const close = useCallback(() => {
    if (panel === "scenery") {
      setPanel("graphics");
      return;
    }
    if (panel === "graphics" || panel === "compare") {
      setPanel("settings");
      return;
    }
    if (hud.mode !== "title") requestUiCapture(false);
    setPanel(null);
  }, [hud.mode, panel]);
  const open = (next: Panel) => {
    if (hud.mode === "pause") requestUiCapture(true);
    setPanel(next);
  };
  useEffect(() => {
    if (hud.mode === "pause") return () => requestUiCapture(false);
  }, [hud.mode]);
  const surface = pending ? `confirm-${pending.token}` : panel ? `${hud.mode}-${panel}` : hud.mode;
  const back = pending ? requestCancelConfirm : panel ? close : crest ? requestPause : hud.mode === "pause" ? requestResume : undefined;
  const photo = useViewing(state => state.mode === "photo");
  const fitted = !photo && (crest ? prize : pending ? panels : campaignJournal && book);
  const menu = useDialogMenu(surface, hud.ready && !photo, back, fitted);
  const wasTakingPhoto = useRef(false);
  useLayoutEffect(() => {
    // A graphics interruption unmounts the menu, including its focus map.
    if (wasTakingPhoto.current && !photo && surface === "pause") {
      menu.ref.current?.querySelector<HTMLElement>('[data-pause-action="photo"]')?.focus();
    }
    wasTakingPhoto.current = photo;
  }, [menu.ref, photo, surface]);
  if (photo) return <PhotoMode />;
  const animation = crest && !effectiveReducedMotion(hud.prefs, hud.systemReducedMotion) ? "crest-pop" : "";
  return (
    <div data-p5-surface={title ? front && "title" || undefined : crest ? prize && "reward" || undefined :
      campaignJournal ? book && "book" || undefined : panels && "panels" || undefined}
      className={`game-menu-position absolute inset-0 z-20 grid p-4 ${title
      ? "pointer-events-none items-end justify-items-center landscape:items-center landscape:justify-items-start lg:items-center lg:justify-items-start md:px-10"
      : "place-items-center bg-keep-ink/45"}`}>
      {!panelOpen && title && reviewBuild && <PlaySwitch title />}
      <div
        {...menu}
        role={title ? undefined : "dialog"}
        aria-modal={title ? undefined : true}
        aria-labelledby="game-menu-heading"
        data-menu-theme={crest ? "dark" : "light"}
        data-award={receipt && prize && crest ? hud.crestId ?? undefined : undefined}
        data-p5-left={prize && crest && (hud.crestId === "meadow-summit" ||
          (receipt && hud.crestId === "crown-finale")) || undefined}
        data-p4-touchdown={clearLanding || undefined}
        data-p4-pause={showPending && surface === "pause" || undefined}
        data-p4-reward={showPending && crest || undefined}
        data-p4-decision={showPending && pending?.kind === "save-warning-return" || undefined}
        data-menu-row={campaignJournal || !!pendingJournal || undefined}
        className={`game-menu-card pointer-events-auto max-h-full w-full min-w-0 rounded-3xl p-4 shadow-lg md:p-6 ${animation} ${
          panelOpen ? "flex flex-col overflow-hidden" : "overflow-y-auto"
        } ${
          crest ? "max-w-md bg-keep-ink text-center text-keep-paper" : "bg-keep-paper text-keep-ink"
        } ${panel === "journal" || panel === "settings" || panel === "compare" || panel === "scenery" ? "max-w-2xl" : "max-w-md"} ${title ? "max-lg:landscape:max-w-[52vw]" : ""}
          ${panel === "settings" ? "@container" : ""} ${campaignJournal ? "journal-book" : ""}`}
      >
        {pending ? <ConfirmCard hud={hud} pending={pending} /> : panel ? (
          <>
            <div className="flex shrink-0 items-center justify-between gap-2" data-menu-row={campaignJournal ? undefined : true}>
              <h2 id="game-menu-heading" className="mr-auto font-display text-2xl leading-none sm:text-3xl">{panelTitles[panel]}</h2>
              {panel === "settings" && <MenuAction action="graphics" onClick={() => open("graphics")}>Graphics</MenuAction>}
              <MenuAction action="back" data-menu-default onClick={close}>Back</MenuAction>
              {(unconfirmed && campaignJournal || compareHere && panel !== "compare") && <PlaySwitch inline />}
            </div>
            {campaignJournal ? (
              <div className="journal-body" data-menu-scroll>
                {pendingJournal && hud.saveWarning && <SaveNotice message={hud.saveWarning} pending={pendingJournal} />}
                <CampaignJournal hud={hud} />
              </div>
            ) : panel === "compare" && reviewBuild ? <ComparePanel /> :
              panel === "settings" ? <SettingsPanel hud={hud} compare={reviewBuild ? () => open("compare") : undefined} /> :
              panel === "graphics" ? <GraphicsPanel scenery={() => open("scenery")} /> :
              panel === "scenery" ? <SceneryPanel reduced={effectiveReducedMotion(hud.prefs, hud.systemReducedMotion)} /> : (
              <div className="min-h-0 overflow-y-auto overscroll-contain" data-menu-scroll>
                {panel === "controls" ? <ControlsPanel /> : <JournalPanel hud={hud} />}
              </div>
            )}
          </>
        ) : title ? <TitleScreen hud={hud} open={open} leave={leave} />
          : crest ? <CrestCard hud={hud} engraved={prize} leave={leave} />
          : <PauseMenu hud={hud} open={open} reread={story ? reread : undefined} />}
        {!panelOpen && !title && !pending && (timber || unconfirmed || compareHere) && (
          <PlaySwitch inline={!!unconfirmed || compareHere} landing={timber} />
        )}
      </div>
    </div>
  );
}
