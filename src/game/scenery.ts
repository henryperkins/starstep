import { create } from "zustand";

// Session-only comparisons. No changes to device preferences or crest saves.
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

export function toggleScenery(key: keyof Scenery) {
  useScenery.setState(state => ({ [key]: !state[key] }));
}
