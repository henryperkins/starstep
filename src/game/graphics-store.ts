import { create } from "zustand";
import { type GraphicsPlan, type Preference, type Preset } from "@/game/graphics";

export type PresetStore = { read(): Preference; save(preset: Preset): Preference };
let presetStore: PresetStore | null = null;

type GraphicsState = {
  preference: Preference;
  requested: Preset;
  active: Preset;
  limited: boolean;
  safeBoot: boolean;
};

export const useGraphics = create<GraphicsState>(() => ({
  preference: { preset: "balanced", issue: null },
  requested: "balanced",
  active: "balanced",
  limited: false,
  safeBoot: false,
}));

// Only a new game reads the saved preference. Retrying a failed launch is
// intentionally temporary, even if the user's storage is unavailable.
export function launchGraphics(store: PresetStore): Preset {
  presetStore = store;
  const preference = store.read();
  const requested = useGraphics.getState().safeBoot ? "balanced" : preference.preset;
  useGraphics.setState({ preference, requested });
  return requested;
}

export function reportGraphics({ effective, limited }: Pick<GraphicsPlan, "effective" | "limited">) {
  const { active, limited: previous } = useGraphics.getState();
  if (active !== effective || previous !== limited) useGraphics.setState({ active: effective, limited });
}

export function selectGraphics(preset: Preset) {
  useGraphics.setState({ preference: presetStore ? presetStore.save(preset) : { preset, issue: "unavailable" } });
}
