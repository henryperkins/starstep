import { useEffect } from "react";
import { ArrowLeftRight, Check } from "lucide-react";
import { changes, flipComparison, useComparison, type Change } from "@/game/comparison";
import { treatments, isRefinement, isWorldArt, flipProduction, useProduction, type Production, type Treatment } from "@/game/production";
import { MenuAction } from "./menu-action";
import "./comparison.css";

function groups(previous: boolean) {
  return previous ? changes : treatments;
}
function nameFor(previous: boolean, key: string) {
  if (!previous && key === "kingdom") return "Illustrated kingdom";
  if (!previous && key === "clarity") return "Visibility, camera and gestures";
  if (key === "all") return previous ? "All interaction changes" : "All production changes";
  return previous ? changes[key as Change][0] : treatments[key as Treatment][0];
}

export function ComparePanel() {
  const current = useProduction();
  const previous = current.previous;
  const older = useComparison();
  const { focus, after, quick } = previous ? older : current;
  const chosen = nameFor(previous, focus);
  useEffect(() => { useProduction.setState({ warm: true }); }, []);
  const options = groups(previous);
  const prefix = previous ? "p4-" : "p5-";
  function switchGroup(toOlder: boolean) {
    if (toOlder === previous) return;
    if (!toOlder) useComparison.setState({ focus: "all", after: true });
    useProduction.setState({ previous: toOlder });
  }
  function setChoice(value: { after?: boolean; quick?: boolean }) {
    if (previous) useComparison.setState(value);
    else useProduction.setState(value);
  }
  return (
    <>
      <div className="mt-3 grid grid-cols-2 gap-2" data-menu-row>
        {([false, true] as const).map((value) => (
          <MenuAction
            key={String(value)}
            action={prefix + (value ? "after" : "before")}
            aria-pressed={after === value}
            tone={after === value ? "primary" : "secondary"}
            onClick={() => setChoice({ after: value })}
          >
            {after === value && <Check aria-hidden className="size-4" />}
            {value ? "After" : "Before"}
          </MenuAction>
        ))}
      </div>
      <div className="mt-2 min-h-0 overflow-y-auto overscroll-contain px-1 pb-1">
        <div className="mt-2 grid grid-cols-2 gap-2" data-menu-row>
          <MenuAction action="p5-production" aria-pressed={!previous} tone={!previous ? "primary" : "secondary"}
            onClick={() => switchGroup(false)}>Production</MenuAction>
          <MenuAction action="p4-interaction" aria-pressed={previous} tone={previous ? "primary" : "secondary"}
            onClick={() => switchGroup(true)}>Interaction</MenuAction>
        </div>
        <p className="my-2 text-sm" aria-live="polite">
          M3 · {chosen} · {after ? "After" : "Before"} · This session only
        </p>
        <MenuAction
          className="w-full justify-between"
          action={prefix + "quick"}
          role="switch"
          aria-checked={quick}
          onClick={() => setChoice({ quick: !quick })}
        >
          Switch during play <span aria-hidden>{quick ? "On" : "Off"}</span>
        </MenuAction>
        <p className="mt-2 text-sm text-keep-muted">
          {previous ? "Compare directions, camera, controls and save feedback on the earlier M3 artwork." :
            isWorldArt(focus) ? "Both views keep the same 16-crest campaign, Pip and camera. Before shows the merged world." :
            isRefinement(focus) ? "Both views use the illustrated M3 campaign. Before keeps the earlier framing and feedback." :
            "Before keeps the full M3 campaign and earlier interaction changes. After adds the production treatment."} Press B or tap the switch.
        </p>
        <h3 className="mt-4 font-display text-xl">What changes in After</h3>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {[...(previous ? ["all"] : ["kingdom", "all", "clarity"]), ...Object.keys(options)].map((key) => {
            const [title, detail] =
              key === "all"
                ? ["All changes", "Try every change across the 16-crest campaign."]
                : key === "kingdom" ? [nameFor(false, key), "Switch all new artwork together on the current illustrated route."]
                : key === "clarity" ? [nameFor(false, key), "Compare the seven visibility and interaction repairs."]
                : previous ? changes[key as Change] : treatments[key as Treatment];
            return (
              <MenuAction
                key={key}
                action={prefix + key}
                aria-pressed={focus === key}
                className="items-start justify-start text-left"
                tone={focus === key ? "primary" : "secondary"}
                onClick={() => previous ? useComparison.setState({ focus: key as Change | "all" })
                  : useProduction.setState({ focus: key as Production["focus"] })}
              >
                <span className="grid gap-1">
                  <span>
                    {title}
                    {focus === key && <Check aria-hidden className="ml-1 inline size-4" />}
                  </span>
                  <span className="text-sm font-normal">{detail}</span>
                </span>
              </MenuAction>
            );
          })}
        </div>
      </div>
    </>
  );
}

// Opt in after the uncoached opening. Never occupy a control or the seal row.
export function PlaySwitch({ inline, landing, title }: { inline?: boolean; landing?: boolean; title?: boolean }) {
  const production = useProduction(), older = useComparison();
  const previous = production.previous;
  const { quick, after, focus } = previous ? older : production;
  const toggle = previous ? flipComparison : flipProduction;
  const inMenu = inline || landing;
  const visible = quick && (!title || !previous) && (!previous || !inMenu || focus === "all" || (inline && focus === "save") || (landing && focus === "touchdown"));
  useEffect(() => {
    if (!visible) return;
    function flip(event: KeyboardEvent) {
      if (
        event.code !== "KeyB" ||
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing
      )
        return;
      toggle();
    }
    window.addEventListener("keydown", flip);
    return () => window.removeEventListener("keydown", flip);
  }, [visible, toggle]);
  if (!visible) return null;
  return (
    <button
      type="button"
      className={inMenu ? "compare-inline" : title ? "play-switch title-switch" : "play-switch"}
      data-pause-action={inMenu ? (previous ? "p4-flip" : "p5-flip") : undefined}
      data-hud-surface
      aria-pressed={after}
      aria-label={`${nameFor(previous, focus)} · Showing ${after ? "After" : "Before"}. Switch to ${after ? "Before" : "After"}`}
      aria-keyshortcuts="B"
      onPointerDown={inMenu ? undefined : (event) => event.preventDefault()}
      onClick={toggle}
    >
      <ArrowLeftRight aria-hidden className="size-4" />
      {after ? "After" : "Before"}
    </button>
  );
}
