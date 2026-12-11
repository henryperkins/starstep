import { Star } from "lucide-react";
import { requestCancelConfirm, requestConfirm, requestContinueFromCrest, requestReturnFromCrest } from "@/game/bridge";
import type { PendingConfirm } from "@/game/course-rules";
import { crestCard, runLossLines } from "@/game/hud-model";
import type { Hud } from "@/game/store";
import { MenuAction, SaveNotice } from "@/components/game/menu-action";

export function CrestCard({ hud }: { hud: Hud }) {
  const crest = crestCard(hud);
  return (
    <>
      <Star className="mx-auto size-10 text-keep-gold" aria-hidden />
      <p className="mt-2 text-xs font-semibold tracking-[0.22em] text-keep-gold uppercase">Crest</p>
      <h2 id="game-menu-heading" className="font-display text-4xl leading-none">{hud.crest}</h2>
      <p className="mt-3 text-sm font-semibold">
        {crest.countText} · {crest.saved ? "Saved" : "Not saved yet"}
      </p>
      {crest.opened.map((course) => <p key={course} className="mt-1 text-sm text-keep-gold">{course} is now open.</p>)}
      <div className="mt-4 grid gap-2">
        <MenuAction action="continue" tone="light" onClick={requestContinueFromCrest}>Continue exploring</MenuAction>
        <MenuAction action="return" tone="light" onClick={requestReturnFromCrest}>Return to Skykeep</MenuAction>
      </div>
      {hud.saveWarning && <SaveNotice message={hud.saveWarning} />}
    </>
  );
}

export function ConfirmCard({ hud, pending }: { hud: Hud; pending: PendingConfirm }) {
  const saving = pending.kind === "save-warning-return";
  const restarting = pending.kind === "restart";
  const title = saving ? "Progress not saved" : restarting ? "Restart course?" : "Return to Skykeep?";
  const accept = saving ? "Return with warning" : restarting ? "Restart course" : "Return to Skykeep";
  const losses = runLossLines({ ...hud, masteryPending: hud.courseId === "meadow" && !hud.found.includes("meadow-mastery") });
  return (
    <>
      <h2 id="game-menu-heading" className="font-display text-4xl leading-none">{title}</h2>
      {saving && <p className="mt-2 text-sm">
        {hud.saveWarning} Unsaved progress stays in this session, but may be lost on reload or close.
      </p>}
      {losses.map((line) => <p key={line} className="mt-2 text-sm">{line}</p>)}
      <p className="mt-2 text-sm">
        {saving || restarting ? "Saved crests are kept." : "Saved crests are kept; unsaved progress stays for this session."}
      </p>
      <div className="mt-4 grid gap-2">
        <MenuAction action="stay" tone="primary" onClick={requestCancelConfirm}>Stay</MenuAction>
        {saving && <MenuAction action="retry-save" onClick={() => requestConfirm(pending.token, "retry-save")}>Retry save</MenuAction>}
        <MenuAction action="confirm" onClick={() => requestConfirm(pending.token)}>{accept}</MenuAction>
      </div>
    </>
  );
}
