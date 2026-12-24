import { useState } from "react";
import { ArrowRight, ChevronsRight, Compass } from "lucide-react";
import medal from "@/game/art/assets/sunwing-medal.webp?url";
import { campaignCredits } from "@/game/content/credits";
import { postgame } from "@/game/hud-model";
import { effectiveReducedMotion } from "@/game/prefs";
import type { Hud } from "@/game/store";
import { useViewing, type EndingView } from "@/game/viewing";
import { useDialogMenu } from "./dialog-menu";
import { Wordmark } from "./game-menu";
import { PlaySwitch } from "./compare-panel";
import { useProduction, useTreatment } from "@/game/production";
import { reviewBuild } from "@/game/comparison";
import { MenuAction } from "./menu-action";
import { GildedCrest } from "./insignia";
import { KingdomToken } from "./kingdom-token";
import "./victory.css";

// The WebP first enters the page on an ending card. Keep the existing
// winged crest in its exact slot until the image has pixels to present.
function MedalImage({ alt }: { alt: string }) {
  const [ready, setReady] = useState(false);
  return (
    <span className="medal-window" data-ready={ready || undefined}>
      <img src={medal} alt={alt} width="1280" height="420"
        onLoad={event => {
          const image = event.currentTarget;
          void image.decode().then(() => {
            if (image.isConnected) setReady(true);
          }, () => { /* Keep the crest if this image cannot decode. */ });
        }}
      />
      {!ready && <GildedCrest className="medal-placeholder" />}
    </span>
  );
}

function Medal({ before = false }: { before?: boolean }) {
  const visible = useTreatment("medalView");
  const alt = before ? "The compass is now a golden winged crown." : "";
  return (
    <div className="ending-medal" data-before={before || undefined}>
      {before && <><Compass aria-hidden /><ArrowRight aria-hidden /></>}
      {visible ? <MedalImage alt={alt} /> : <img src={medal} alt={alt} width="1280" height="420" />}
    </div>
  );
}

export function CompareEnding() {
  const quick = useProduction(p => reviewBuild && !p.previous && p.quick);
  if (!quick) return null;
  return <div className="compare-ending"><PlaySwitch inline /></div>;
}

function Credits({ paused, exit }: { paused: boolean; exit: () => void }) {
  const [page, setPage] = useState(0);
  const printed = useTreatment("credits");
  const places = useTreatment("journeyPages");
  const last = page === campaignCredits.length - 1;
  const menu = useDialogMenu("credits-" + page, true, exit, printed);
  return (
    <div {...menu} data-printed={printed || undefined} className="ending-view ending-credits game-safe-inline safe-top safe-bottom"
      role="dialog" aria-modal="true" aria-labelledby="credits-heading" data-menu-theme="dark">
      <div className="ending-panel">
        <div className="ending-wordmark"><Wordmark gilt={printed} /></div>
        <div className="ending-sheet" key={page} data-menu-scroll={printed ? "then-move" : undefined}>
          {places && <div className="ending-landmarks" aria-hidden>
            {(last ? ["ember", "crown", "keep"] as const : ["keep", "meadow", "clouds"] as const).map(course =>
              <KingdomToken course={course} className="ending-token" key={course} />)}
          </div>}
          <h2 id="credits-heading" className="ending-ribbon">{last ? "Thank you for playing" : "Credits"}</h2>
          <dl>
            {campaignCredits[page].map(([role, name]) => (
              <div key={role}><dt>{role}</dt><dd>{name}</dd></div>
            ))}
          </dl>
        </div>
        <div className="ending-actions" data-menu-row>
          {last ? <MenuAction action="credits-finish" tone="light" onClick={exit}>
            {paused ? "Back to Pause" : "Continue exploring"}
          </MenuAction> : <>
            <MenuAction action="credits-next" tone="light" onClick={() => setPage(page + 1)}>Next <ArrowRight size={17} aria-hidden /></MenuAction>
            <MenuAction action="credits-skip" onClick={exit}>Skip credits</MenuAction>
          </>}
        </div>
      </div>
      <CompareEnding />
    </div>
  );
}

function Completion({ total, exit }: { total: number; exit: () => void }) {
  const printed = useTreatment("ending");
  const epilogue = useTreatment("epilogue");
  const menu = useDialogMenu("collection", true, exit);
  return (
    <div {...menu} data-printed={printed || undefined} role="dialog" aria-modal="true" aria-labelledby="collection-title" data-menu-theme="dark"
      data-homecoming={epilogue || undefined} data-menu-scroll={printed ? "then-move" : undefined}
      className="ending-view ending-complete game-safe-inline safe-top safe-bottom">
      <div className="ending-panel">
        <Medal />
        <p className="ending-ribbon">100% complete</p>
        <h2 id="collection-title">Every crest is home</h2>
        <div className="ending-seals" aria-hidden>
          {Array.from({ length: total }, (_, i) => <i key={i} />)}
        </div>
        <p>All {total} seals shine above the gates of Skykeep.</p>
        <div className="ending-actions">
          <MenuAction action="collection-continue" tone="light" onClick={exit}>Continue exploring</MenuAction>
        </div>
      </div>
      <CompareEnding />
    </div>
  );
}

export function Victory({ hud, view }: { hud: Hud; view: EndingView }) {
  const controls = useViewing(state => state.controls);
  const epilogue = useTreatment("epilogue");
  const printed = useTreatment("ending");
  const summary = postgame(hud);
  const reveal = view === "reveal";
  const still = effectiveReducedMotion(hud.prefs, hud.systemReducedMotion);
  const menu = useDialogMenu(view, !!controls && (reveal || view === "victory"), controls?.exit, printed && view === "victory");
  if (!controls || !summary) return null;
  if (view === "credits") return <Credits paused={hud.mode === "pause"} exit={controls.exit} />;
  if (view === "complete") return <Completion total={summary.total} exit={controls.exit} />;
  const left = summary.remaining.length;
  return (
    <div {...menu} role="dialog" aria-modal="true" aria-labelledby="victory-title" data-menu-theme="dark"
      data-printed={printed || undefined} data-ending={view} data-still={still || undefined} data-menu-scroll={printed ? "then-move" : undefined}
      data-homecoming={epilogue && !reveal || undefined} className="ending-view ending-court game-safe-inline safe-top safe-bottom">
      {reveal ? <>
        <h2 className="sr-only" id="victory-title">The beacon lights up over Skykeep.</h2>
        <MenuAction action="skip-reveal" tone="light" onClick={controls.exit}>
          Skip <ChevronsRight aria-hidden size={19} />
        </MenuAction>
      </> : (
        <div className="ending-result">
          {still && <Medal before />}
          <p className="ending-ribbon">{summary.saved} of {summary.total} crests saved</p>
          <h2 id="victory-title">Skykeep restored</h2>
          <p className="ending-message">{left
            ? `${left} ${left === 1 ? "crest remains" : "crests remain"}. Find hints in the Course Journal.`
            : "Pip brought the last light home."}</p>
          <div className="ending-actions" data-menu-row>
            <MenuAction action="victory-continue" tone="light" onClick={controls.exit}>Continue exploring</MenuAction>
            <MenuAction action="victory-credits" onClick={controls.credits}>Credits</MenuAction>
          </div>
        </div>
      )}
      <CompareEnding />
    </div>
  );
}
