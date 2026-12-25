import { useEffect, useLayoutEffect, useRef } from "react";
import { GildedCrest } from "./insignia";
import { Check, Clock3, Star, TriangleAlert } from "lucide-react";
import { useTreatment } from "@/game/production";
import { requestCancelConfirm, requestConfirm, requestContinueFromCrest, requestReturnFromCrest } from "@/game/bridge";
import type { PendingConfirm } from "@/game/course-rules";
import { useChange } from "@/game/comparison";
import { UNCONFIRMED_SAVE, pendingCrests, crestCard, runLossSummary } from "@/game/hud-model";
import type { Hud } from "@/game/store";
import { parcel } from "@/game/story/letter";
import { paintings, sceneFor } from "@/game/story/book";
import { paintingUrl } from "@/game/story/shelf";
import { MenuAction, SaveNotice } from "@/components/game/menu-action";
import "./story-cards.css";

/** `leave` does what a button says, after the crest's letter if it has one. */
export function CrestCard({ hud, engraved, leave }: { hud: Hud; engraved?: boolean; leave: (go: () => void) => void }) {
  const story = useTreatment("story");
  const { note } = parcel(story, hud.crestId);
  // The letter's paintings can arrive while the crest card is still open.
  useEffect(() => {
    const scene = story ? sceneFor(hud.crestId) : undefined;
    if (!scene) return;
    for (const page of scene.pages) void paintingUrl(paintings[page.art].file).then(url => {
      const image = new Image();
      image.src = url;
    }, () => {});
  }, [story, hud.crestId]);
  const words = useRef<HTMLDivElement>(null), noted = !!note && !hud.saveWarning;
  // After a retry that works the note takes the warning's place, so the card is read from the top again.
  useLayoutEffect(() => { if (noted && words.current) words.current.scrollTop = 0; }, [noted]);
  const ribbon = useTreatment("prizes");
  const named = useChange("save") && hud.saveWarning ? pendingCrests(hud) : null;
  const crest = crestCard(hud);
  const finale = !!hud.crestId && hud.crestId === hud.review?.context.campaign.finale;
  const saved = crest.saved ? "Saved" : (finale || hud.review?.context.stage === "integrated") && !hud.saveWarning ? "Saving…" : "Not saved yet";
  const tally = ribbon && !crest.saved
    ? `${hud.stars} earned · ${hud.durableFound.length} saved · ${saved}`
    : `${crest.countText} · ${saved}`;
  const summary = (
    <>
      {engraved ? <GildedCrest className="reward-wings" pending={!crest.saved} /> :
        <Star className="mx-auto size-10 text-keep-gold" aria-hidden />}
      <p className="mt-2 text-xs font-semibold tracking-[0.22em] text-keep-gold uppercase">{finale ? "Final crest" : "Crest"}</p>
      <h2 id="game-menu-heading" className="font-display text-4xl leading-none">{finale ? "Crown of Skykeep" : hud.crest}</h2>
      <p className="mt-3 text-sm font-semibold" data-p5-receipt={engraved ? (crest.saved && !named ? "saved" : "pending") : undefined}>
        {engraved && (crest.saved && !named ? <Check size={17} strokeWidth={3} aria-hidden />
          : ribbon && hud.saveWarning ? <TriangleAlert size={17} strokeWidth={2.6} aria-hidden /> : <Clock3 size={17} aria-hidden />)}
        {named ? `${hud.stars} earned · ${named.saved} saved · ${named.count} pending` : tally}
      </p>
      {noted && <p className="parcel-slip">{note}</p>}
      {finale && crest.saved && <p className="mt-2 text-keep-paper">Return to see the beacon shine.</p>}
      {finale && hud.saveWarning && !crest.saved && <p className="mt-2">Save the crest to restore the beacon.</p>}
      {crest.opened.map((course) => <p key={course} className="mt-1 text-sm text-keep-gold">{course} {named ? "is open this session." : "is now open."}</p>)}
    </>
  );
  const notice = hud.saveWarning && <SaveNotice message={hud.saveWarning} pending={named ?? undefined} />;
  // The engraved card keeps every word in one place, so the words can scroll when
  // the player's text outgrows the card. Its first choice still takes the focus.
  const lead = !!notice && (!!named || engraved);
  return (
    <>
      {engraved ? (
        <div ref={words} className="card-words" data-menu-scroll="then-move" data-below={(!!notice && !named) || undefined}>
          <header className="reward-plate">{summary}</header>
          {notice}
        </div>
      ) : summary}
      {!engraved && named && notice}
      <div className="mt-4 grid gap-2" data-menu-row={!!named || engraved || undefined}>
        {finale && <MenuAction action="return" tone="light" data-menu-default={lead && finale || undefined} onClick={() => leave(requestReturnFromCrest)}>Return to Skykeep</MenuAction>}
        <MenuAction action="continue" data-menu-default={lead && !finale || undefined} tone="light" onClick={() => leave(requestContinueFromCrest)}>Continue exploring</MenuAction>
        {!finale && <MenuAction action="return" tone="light" onClick={() => leave(requestReturnFromCrest)}>Return to Skykeep</MenuAction>}
      </div>
      {!engraved && !named && notice}
    </>
  );
}

export function ConfirmCard({ hud, pending }: { hud: Hud; pending: PendingConfirm }) {
  const waiting = useChange("save") && hud.saveWarning ? pendingCrests(hud) : null;
  const saving = pending.kind === "save-warning-return";
  const restarting = pending.kind === "restart";
  const saveTitle = waiting?.label === UNCONFIRMED_SAVE ? UNCONFIRMED_SAVE : "Progress not saved";
  const title = saving ? saveTitle : restarting ? "Restart course?" : "Return to Skykeep?";
  const accept = saving ? "Return with warning" : restarting ? "Restart course" : "Return to Skykeep";
  const { losses } = runLossSummary(hud);
  const fitted = useTreatment("panels");
  const words = (
    <>
      <h2 id="game-menu-heading" className="font-display text-4xl leading-none">{title}</h2>
      {hud.saveWarning && <p className="mt-2 text-sm">
        {waiting && <strong className="block">{waiting.short} · {waiting.label}</strong>}
        {hud.saveWarning} Unsaved progress stays in this session but may be lost on reload or close.
      </p>}
      {losses.map((line) => <p key={line} className="mt-2 text-sm">{line}</p>)}
      <p className="mt-2 text-sm">You keep your saved crests.</p>
    </>
  );
  return (
    <>
      {fitted ? <div className="card-words" data-menu-scroll="then-move">{words}</div> : words}
      <div className="mt-4 grid gap-2" data-menu-row={fitted || undefined}>
        <MenuAction action="stay" tone="primary" onClick={requestCancelConfirm}>Stay</MenuAction>
        {saving && <MenuAction action="retry-save" onClick={() => requestConfirm(pending.token, "retry-save")}>Retry save</MenuAction>}
        <MenuAction action="confirm" onClick={() => requestConfirm(pending.token)}>{accept}</MenuAction>
      </div>
    </>
  );
}
