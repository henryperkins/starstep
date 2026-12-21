import { create } from "zustand";
import { reviewBuild } from "@/game/comparison";

// M3 art comparisons live only for this visit. No slot, graphics preference,
// camera setting, input map or campaign data is changed when a view flips.
// Compare interaction refinements against the complete illustrated campaign.
// Older single-treatment studies keep their original reference artwork.
export const refinements = {
  medalView: ["Sunwing medal", "Keep the winged crest visible while the completion medal loads."],
  courtyardView: ["Courtyard sightlines", "See the coin, Ring gate and restored crown separately on arrival."],
  gateView: ["Gate approach", "Keep the destination emblem in sight when Pip steps through the arch."],
  returnNotice: ["Clear return path", "Read the save warning beside the route and below the Crown gate."],
  ringView: ["Shuttle approach", "Keep the shuttle lip and its direction marks above the touch guidance."],
  steady: ["Landing camera", "Keep the same camera on repeated views of an impact."],
  thumb: ["Gesture feedback", "Watch the Dive rim fill and read Run first above your thumb."],
} as const;

export const treatments = {
  ...refinements,
  courier: ["Pip in motion", "Compare the study with the skinned courier and the 18 actions."],
  lighting: ["Light and shade", "Course lighting, Toon A bands and softer contact shadows."],
  rewards: ["Collectibles", "Stamped gold, cut red coins and the four-point crest."],
  markers: ["Checkpoints and home", "Follow the ranked plates and Skykeep return emblem."],
  critters: ["Moss critters", "Watch the sprigs move with each footfall in Meadow."],
  court: ["Skykeep stonework", "Tower enamel, the gatehouse cornice and practice steps."],
  banners: ["Destination banners", "Match the four embroidered hems to the gate symbols."],
  fountain: ["Courtyard spring", "Four low arcs leave the path and the coin in view."],
  restoration: ["Sunwing feathers", "Each saved crest lights one feather above its seal row."],
  terraces: ["Meadow terraces", "Compare the grass, soil, sand shelf and lips of each step."],
  timber: ["Timber decks", "See where the wood ends above the red trail and the catch."],
  orchard: ["Orchard foliage", "Compare the canopy, hedge and roots on the summit brink."],
  cloudstone: ["Ring cloudstone", "See the worn tile joints and cool slate beneath the route."],
  brass: ["Island brass", "Follow the brass lip and blue corner fans to each landing."],
  shuttle: ["Shuttle trim", "Paired chevrons distinguish the moving island."],
  wisps: ["Ring wisps", "Curved vapor trails below the crossing."],
  masonry: ["Forge masonry", "Basalt, clay, pale treads and fluted kiln fronts."],
  kilns: ["Wall-kick engraving", "Find the marked faces of all three pairs of walls."],
  lava: ["Lava flow", "Follow the hot currents and painted banks of the lava."],
  vault: ["The Vault", "Check the anvil, hearth and return to Skykeep."],
  royal: ["Crown terraces", "Count the gold cuts on the three stair fronts."],
  carriages: ["Crown shuttles", "Watch both decorated rails follow the moving decks."],
  sunwing: ["Sunwing clock", "The chapter ring lights after the finale is saved."],
  pennants: ["Belfry pennants", "Look for a breeze at the top of each spire."],
  distance: ["Distant scenery", "Cloud banks, peaks and the skyline beyond the route."],
  stride: ["Run and takeoff", "Twin strokes trail Pip’s heels on a fast step or jump."],
  landing: ["Landing", "Short rays mark the instant both feet meet a surface."],
  pickup: ["Coin pickup", "Cut glints fan out from each collected coin."],
  checkpoint: ["Checkpoint reached", "A ring of ticks opens as the new plate lights."],
  hit: ["Damage and stomps", "Look for sharp cuts at an impact or a clean stomp."],
  turn: ["Pip’s salute", "Pip turns to the camera for the raised paw, then faces the path again."],
  salute: ["Crest celebration", "Watch the shower of streamers as Pip raises both paws."],
  garden: ["Skykeep garden", "Watch Pip greet you above the clouds. Compare with the courtyard at the same angle."],
  front: ["Title artwork", "Compare the winged crest, title and starting controls."],
  panels: ["Pause and settings", "Check the menu, controls and focus indicators."],
  tally: ["In-play display", "Compare life segments, score, guidance and pause."],
  book: ["Course Journal", "Check your goals, course map and saved crest stamps."],
  prize: ["Crest card", "Keep Pip and the landing in view as you choose what to do next."],
  ending: ["Victory and collection", "Compare the restored court and all sixteen seals."],
  credits: ["Credits", "Compare both pages and the return to play."],
  greeting: ["Title greeting", "See Pip invite you to play. Both views use the new rig."],
} as const;

export type Treatment = keyof typeof treatments;
export type Production = {
  focus: Treatment | "all" | "clarity";
  after: boolean;
  quick: boolean;
  previous: boolean;
  warm: boolean;
};

export function isRefinement(focus: string) {
  return focus === "clarity" || Object.hasOwn(refinements, focus);
}

export function selected(choice: Production, key: Treatment) {
  if (choice.previous) return false;
  if (isRefinement(choice.focus)) {
    return !isRefinement(key) || (choice.after && (choice.focus === "clarity" || choice.focus === key));
  }
  // Hold the card aside to see the streamers on the same celebration.
  if ((choice.focus === "salute" || choice.focus === "turn") && key === "prize") return true;
  // Keep Pip on both sides of a focused environment, feedback or title study.
  if (choice.focus !== "all" && choice.focus !== "courier" && key === "courier") return true;
  return choice.after && (choice.focus === "all" || choice.focus === key);
}

export function productionDefaults(search: string): Production {
  const q = new URLSearchParams(search);
  const focus = q.get("p5");
  const previous = q.get("compare") === "interaction";
  const quick = q.get("compare") === "quick";
  return {
    focus: focus === "clarity" ? focus : focus && Object.hasOwn(treatments, focus) ? focus as Treatment : "all",
    after: focus !== "before" && q.get("view") !== "before",
    quick,
    previous,
    warm: quick,
  };
}

// React hydrates against the same initial snapshot as the server. Set the
// live selection separately so the renderer loads the requested actor once.
export const useProduction = create<Production>(() => productionDefaults(""));
if (reviewBuild && typeof location !== "undefined" && location.search) {
  useProduction.setState(productionDefaults(location.search));
}

export function produced(key: Treatment) {
  return reviewBuild && selected(useProduction.getState(), key);
}

export function useTreatment(key: Treatment) {
  return useProduction(s => reviewBuild && selected(s, key));
}

export function flipProduction() {
  useProduction.setState(s => ({ after: !s.after }));
}
