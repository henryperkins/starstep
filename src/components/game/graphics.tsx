import { Check, ChevronRight } from "lucide-react";
import { graphicsDisplay, presetNames, presets, type Preset } from "@/game/graphics";
import { selectGraphics, useGraphics } from "@/game/graphics-store";
import { MenuAction } from "./menu-action";
import { originalScenery, sceneryDefaults, toggleScenery, useScenery, type Scenery } from "@/game/scenery";
import "./graphics.css";

const descriptions: Record<Preset, string> = {
  performance: "Lighter shadows and fewer pixels for smoother play.",
  balanced: "A balance of detail and smooth motion.",
  high: "Sharper details, steadier shadows and richer light.",
};

export function GraphicsPanel({ scenery }: { scenery: () => void }) {
  const state = useGraphics();
  const { active, preference } = state;
  const display = graphicsDisplay(state);
  return (
    <div className="graphics-panel mt-3 min-h-0 overflow-y-auto">
      <div role="status" className="mb-3 text-sm">
        <p className="font-semibold">
          Active · {presetNames[active]}
          {display.next && <span className="ml-4">Next launch · {presetNames[display.next]}</span>}
        </p>
        {display.warning && <p>{display.warning}</p>}
        <p>{display.note ?? "Changes take effect the next time you open the game."}</p>
      </div>
      <div data-menu-row className="grid gap-2">
        {presets.map((preset) => {
          const chosen = (preference.issue === "invalid" ? active : preference.preset) === preset;
          return (
            <MenuAction key={preset} action={"graphics-" + preset} aria-pressed={chosen}
              aria-label={presetNames[preset]} aria-describedby={"detail-" + preset}
              className="graphics-choice text-left" disabled={display.locked}
              onClick={() => selectGraphics(preset)}>
              <span className="flex-1">
                {presetNames[preset]}
                <span className="block text-sm leading-snug font-normal" id={"detail-" + preset}>{descriptions[preset]}</span>
              </span>
              {chosen && <Check className="size-5 shrink-0" aria-hidden />}
            </MenuAction>
          );
        })}
        <MenuAction action="scenery" className="graphics-choice text-left" onClick={scenery}>
          <span className="flex-1">Scenery
            <span className="block text-sm leading-snug font-normal">
              Adjust the sky, wind, water and nature sounds.
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0" aria-hidden />
        </MenuAction>
      </div>
    </div>
  );
}

type Choice = [keyof Scenery, string, ("high" | "motion")?];
const groups: [string, Choice[]][] = [
  ["Sky and light", [
    ["horizon", "Distant scenery"], ["shadows", "Cloud shadows"],
    ["haze", "Distant haze"], ["palette", "Course colors"],
    ["shafts", "Sunbeams", "high"], ["halos", "Crest glow"],
  ]],
  ["Around Pip", [
    ["wind", "Wind and leaves", "motion"], ["wildlife", "Wildlife", "motion"],
    ["spring", "Spring ripples"], ["reflections", "Reflections"],
    ["terrain", "Footprints and dust", "motion"], ["heat", "Heat shimmer", "high"],
  ]],
  ["On the journey", [
    ["glints", "Pickup glints"], ["soundscape", "Nature sounds"], ["introductions", "Course introductions"],
  ]],
];

export function SceneryPanel({ reduced }: { reduced: boolean }) {
  const settings = useScenery();
  const preset = useGraphics(state => state.active);
  const high = preset === "high";
  return (
    <div className="graphics-panel mt-3 min-h-0 overflow-y-auto overscroll-contain">
      <p className="text-sm">{presetNames[preset]} sets the scenery each time you open the game. Changes here last for this session.</p>
      {reduced && <p className="mt-1 text-sm font-semibold">Reduced motion keeps the scenery still.</p>}
      {groups.map(([title, choices]) => (
        <section key={title} className="mt-3">
          <h3 className="mb-1 text-sm font-bold">{title}</h3>
          <div className="grid grid-cols-2 gap-2" data-menu-row>
            {choices.map(([key, label, kind]) => {
              const off = kind === "high" && !high ? "High only" :
                reduced && (kind === "motion" || kind === "high") ? "Motion off" : "";
              const active = !off && settings[key];
              return (
                <MenuAction key={key} action={"scene-" + key} onClick={() => toggleScenery(key)}
                  aria-pressed={active} disabled={!!off} className="graphics-choice scene-choice text-left">
                  <span className="flex-1">{reduced && key === "spring" ? "Spring sheen" : label}
                    {off && <span className="block text-xs">{off}</span>}
                  </span>
                  <span className="scene-check" aria-hidden>{active && <Check className="size-4" />}</span>
                </MenuAction>
              );
            })}
          </div>
        </section>
      ))}
      <div className="mt-3 grid grid-cols-2 gap-2" data-menu-row>
        <MenuAction action="scenery-original" className="scene-choice" onClick={() => useScenery.setState(originalScenery)}>
          All effects off
        </MenuAction>
        <MenuAction action="scenery-reset" className="scene-choice" onClick={() => useScenery.setState(sceneryDefaults(preset))}>
          Reset scenery
        </MenuAction>
      </div>
    </div>
  );
}
