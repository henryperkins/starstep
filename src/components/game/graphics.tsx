import { Check } from "lucide-react";
import { graphicsDisplay, presetNames, presets, type Preset } from "@/game/graphics";
import { selectGraphics, useGraphics } from "@/game/graphics-store";
import { MenuAction } from "./menu-action";
import "./graphics.css";

const descriptions: Record<Preset, string> = {
  performance: "Lighter shadows and fewer pixels for smoother play.",
  balanced: "A balance of detail and smooth motion.",
  high: "Sharper details, steadier shadows and richer light.",
};

export function GraphicsPanel() {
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
      </div>
    </div>
  );
}
