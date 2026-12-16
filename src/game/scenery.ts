import { create } from "zustand";
import type { Preset } from "./graphics";

// The original treatment remains a one-press comparison in the same run.
export const originalScenery = {
  horizon: false,
  shadows: false,
  haze: false,
  palette: false,
  shafts: false,
  halos: false,
  wind: false,
  wildlife: false,
  spring: false,
  reflections: false,
  terrain: false,
  heat: false,
  glints: false,
  soundscape: false,
  introductions: false,
};

export type Scenery = typeof originalScenery;
export const useScenery = create<Scenery>(() => ({ ...originalScenery }));

/** Start from the quality the renderer actually granted, including safe boot.
 * Individual overrides last for this play session. Never write a campaign flag. */
export function sceneryDefaults(preset: Preset): Scenery {
  const light = preset === "performance";
  const high = preset === "high";
  return {
    horizon: !light,
    shadows: !light,
    haze: !light,
    palette: !light,
    shafts: high,
    halos: true,
    wind: !light,
    wildlife: !light,
    spring: true,
    reflections: !light,
    terrain: !light,
    heat: high,
    glints: true,
    soundscape: true,
    introductions: false,
  };
}

export function toggleScenery(key: keyof Scenery) {
  useScenery.setState(state => ({ [key]: !state[key] }));
}
