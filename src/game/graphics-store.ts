import { create } from "zustand";
import { browserStorage, type StorageAccess } from "@/game/save";
import { readGraphics, saveGraphics, type GraphicsPlan, type Preference, type Preset } from "@/game/graphics";

/** Where the requested preset persists when not V1's graphics record: an M3 session's Save V2 settings. */
export type PresetStore = { read(): Preference; save(preset: Preset): Preference };
let presetStore: PresetStore | null = null;

type GraphicsState = {
  preference: ReturnType<typeof readGraphics>;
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

function defaultPreset(): Preset {
  try {
    return import.meta.env.VITE_STARSTEP_GRAPHICS_DEFAULT === "high" ? "high" : "balanced";
  } catch {
    return "balanced";
  }
}

// Only a new game reads the saved preference. Retrying a failed launch is
// intentionally temporary, even if the user's storage is unavailable.
export function launchGraphics(storage: StorageAccess = browserStorage, initial: Preset = defaultPreset(), store?: PresetStore): Preset {
  presetStore = store ?? null;
  const preference = store ? store.read() : readGraphics(storage, initial);
  const requested = useGraphics.getState().safeBoot ? "balanced" : preference.preset;
  useGraphics.setState({ preference, requested });
  return requested;
}

export function reportGraphics({ effective, limited }: Pick<GraphicsPlan, "effective" | "limited">) {
  const { active, limited: previous } = useGraphics.getState();
  if (active !== effective || previous !== limited) useGraphics.setState({ active: effective, limited });
}

export function selectGraphics(preset: Preset, storage: StorageAccess = browserStorage, initial: Preset = defaultPreset()) {
  useGraphics.setState({ preference: presetStore ? presetStore.save(preset) : saveGraphics(storage, preset, initial) });
}
