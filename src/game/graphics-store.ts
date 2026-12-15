import { create } from "zustand";
import { browserStorage, type StorageAccess } from "@/game/save";
import { readGraphics, saveGraphics, type GraphicsPlan, type Preset } from "@/game/graphics";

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
  // Match the device token, not "CPU iPhone OS" in an iPod user agent.
  if (typeof navigator !== "undefined" &&
      (navigator.platform === "iPhone" || /\(iPhone\b/i.test(navigator.userAgent))) {
    return "high";
  }
  try {
    return import.meta.env.VITE_STARSTEP_GRAPHICS_DEFAULT === "high" ? "high" : "balanced";
  } catch {
    return "balanced";
  }
}

// Only a new game reads the saved preference. Retrying a failed launch is
// intentionally temporary, even if the user's storage is unavailable.
export function launchGraphics(storage: StorageAccess = browserStorage, initial: Preset = defaultPreset()): Preset {
  const preference = readGraphics(storage, initial);
  const requested = useGraphics.getState().safeBoot ? "balanced" : preference.preset;
  useGraphics.setState({ preference, requested });
  return requested;
}

export function reportGraphics({ effective, limited }: Pick<GraphicsPlan, "effective" | "limited">) {
  const { active, limited: previous } = useGraphics.getState();
  if (active !== effective || previous !== limited) useGraphics.setState({ active: effective, limited });
}

export function selectGraphics(preset: Preset, storage: StorageAccess = browserStorage, initial: Preset = defaultPreset()) {
  useGraphics.setState({ preference: saveGraphics(storage, preset, initial) });
}
