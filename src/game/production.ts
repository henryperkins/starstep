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

// Each panel compares exactly one revision of the merged illustrated M3.
// The seven earlier repairs (including camera stability) stay on both sides.
export const worldArt = {
  grounding: ["Light and footing", "Compare the shadow beneath the boots and the rim on the next landing."],
  minting: ["Cut coins and crests", "Read a milled gold edge, a ruby cut and the cradle of a crest."],
  wayposts: ["Road to Skykeep", "Follow the ranked waystones, eight red sockets and the home emblem."],
  keepHall: ["Keep and tower", "Look up at the stepped corner stones and the brackets below the tiles."],
  porticos: ["Four destinations", "Follow the reliefs and the high nameplate through the arch."],
  training: ["Courier school", "Follow the stamped crates to the last roof step. Look for timber knees on the trellis and stone feet around the practice yard."],
  village: ["The hill town", "Turn west or climb above the gate to see the blue roofs across the valley."],
  westWalk: ["The leaf walk", "Follow the worn strip past the spring and under the garden banners."],
  springWater: ["The four springs", "Watch unequal streams break into beads and ripple against the stone."],
  seals: ["Seal impressions", "Distinguish empty stone, a half impression awaiting save and a complete stamp."],
  sward: ["Meadow brushwork", "Check the quiet turf under the gold trail and bright lips at takeoff."],
  banks: ["Under the turf", "Look for root fans, worn pale stone and fine seams under the rim."],
  joinery: ["Pegged decks", "Look beneath the takeoff marks for mortises, beams and inset braces."],
  orchardRows: ["Orchard country", "Follow the rows of trees out to the mill on the hill."],
  fruit: ["The five fruit trees", "Look for gold and russet clusters, forked branches and leaves under the crowns."],
  hedge: ["Behind the hedge", "Take the wildflower path and glimpse the sandy shelf beyond the branches."],
  moss: ["Moss runners", "Watch the eyes lead the turn and the sprig follow the feet. Land squarely for a squash."],
  vaults: ["Hanging vaults", "Look below the brass for the plaza rose, a telescope, changing moons and the comet trail."],
  gondola: ["Cloud carriage", "Follow the turquoise runners and opposed arrows through both reversals."],
  dial: ["Compass and sundials", "Find the rank in the wind rose, a bearing home from Nimbus and the two small dials."],
  vapor: ["Cloud currents", "Look through the crossing for uneven cloud banks and thin wind strokes moving at different depths."],
  observatory: ["Broken orreries", "Look through the instruments on the distant floating crags."],
  kilnwork: ["Furnace doors", "Follow the copper collars, barred fireboxes and twin flues below the pale caps."],
  magma: ["Molten rock", "See a hot current slide between crusts and light the base of the brickwork."],
  hearth: ["The anvil", "Compare the worn stamp in the Vault and the violet reflected shadow inside Cinder Alcove."],
  badlands: ["Broken basalt", "Look past the lava for columns of split rock and thin streams from the far vents."],
  mill: ["Forge machinery", "Watch the chain roll over the shaft and the gears work the bellows beyond the walls."],
  arcade: ["The high arcade", "Follow shadow into the cut blue vaults beneath the three rising steps."],
  bogies: ["Timber carriages", "Follow the pegged braces below the twin arrow rails at each reversal."],
  glass: ["Glass of the five lands", "Look up the shaft for the winged sun, five emblems and their light on stone."],
  meridian: ["Leaves of Skykeep", "Look between the points of the compass for a cut sprig from the courtyard."],
  bells: ["Twelve belfries", "Look for bronze bells, gilt roof courses and forked pennants under the Crown."],
  spireBanks: ["The far steeples", "Look for the high arches, cupolas and pennons between banks of peach and violet cloud."],
  beacon: ["Sunwing wakes", "Save the finale to see the sun and a band of light crossing the feather cuts."],
  returnSky: ["Wings above home", "Watch eight stars on each side of the diadem take shape over the courtyard."],
  homeLight: ["The last laurel", "See the garden flower as crests are saved. All sixteen finish the frame."],
  footwork: ["Sparks at the boots", "Watch leaf tips, wood dust and stone chips. A short cut marks each wall kick."],
  signals: ["Marks on the road", "See cut rubies, checkpoint rings and the different reactions to a stomp, a hit and a safe return."],
  confetti: ["Paper streamers", "Watch the folds lift beside Pip’s paws and flutter down before the next jump."],
  courierDetail: ["Pip’s hand stitching", "Look at the folds of the scarf, the cap ribs, the boots and the light on Pip’s shoulders."],
  courierMotion: ["Scarf and tail", "Watch Pip lean into a turn, settle onto a step and lift both paws at a crest."],
  palmRest: ["A firm grip", "Watch the paws hook over a ledge and roll flat as Pip pulls up."],
  opening: ["A wave from Pip", "See Pip look toward Start just before the invitation, then turn back to you."],
  fieldGuide: ["Course miniatures", "Open the journal. Find the five landmarks, follow the compass and compare the stamps for earned and saved crests."],
  routeCard: ["Hearts and wayfinding", "Compare the life meter, checkpoint pennant and crest count. Try the route with touch and grayscale."],
  prizes: ["Crest ribbons", "Earn a crest. Watch the seal change when the save is confirmed. Check the way home beside the award."],
  epilogue: ["The restored court", "Compare the gates behind the victory message and the separate celebration for sixteen saved crests."],
  journeyPages: ["Illustrated credits", "Look for the five places Pip visited across the two pages of credits."],
  quality: ["Air and distance", "Switch the distant brushwork with the same graphics preset and camera. Enable Distant scenery on Performance."],
  breeze: ["One breeze", "Watch a gust cross the lawn, the banners and the tower flag, then settle. Turn the wind off and everything stays where it is."],
  living: ["Living scenery", "Look for flames, embers, ice flecks and petals, rolling cloud seas, and a courtyard that stays alive behind the ending."],
  story: ["The story opens", "Meet Pell, Quince and Handsel in Skykeep, then Gran Russet and Burr in Meadow Rise. Talk with the button that opens gates, and walk away whenever you like. Each parcel brings a note, and one brings a letter."],
} as const;

export const treatments = {
  ...worldArt,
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
  turn: ["Pip’s salute", "Pip turns to the camera for the raised paw. Holding a crest, Pip stays turned until the crest card closes."],
  salute: ["Crest celebration", "Pip catches the crest in one paw and holds it up as the streamers burst."],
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
  focus: Treatment | "all" | "clarity" | "kingdom";
  after: boolean;
  quick: boolean;
  previous: boolean;
  warm: boolean;
};

export function isRefinement(focus: string) {
  return focus === "clarity" || Object.hasOwn(refinements, focus);
}

export function isWorldArt(focus: string) {
  return focus === "kingdom" || Object.hasOwn(worldArt, focus);
}

export function selected(choice: Production, key: Treatment) {
  if (choice.previous) return false;
  if (isWorldArt(key)) {
    // The air passes through every other artwork, and people stand in it. Keep the rest on both sides.
    if ((choice.focus === "breeze" || choice.focus === "living" || choice.focus === "story") && key !== choice.focus) return true;
    return choice.after && (choice.focus === "all" || choice.focus === "kingdom" || choice.focus === key);
  }
  if (isWorldArt(choice.focus)) return true;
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
    focus: focus === "clarity" || focus === "kingdom" ? focus : focus && Object.hasOwn(treatments, focus) ? focus as Treatment : "all",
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
