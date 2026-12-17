import { m2Campaign } from "@/game/content/campaign";
import { COURSE_ORDER, LEVELS } from "@/game/levels";
import type { CampaignContext } from "@/game/progression";

/**
 * The signed M2 game. It binds the executable `LEVELS` objects themselves, not
 * copies, in `COURSE_ORDER` under the signed definition and V1 persistence.
 * Simulations default to it; it is frozen so it can never act as a selector.
 */
export const m2Context: CampaignContext = Object.freeze({
  campaign: m2Campaign,
  stage: "m2",
  boundOrder: COURSE_ORDER,
  levels: LEVELS,
  assets: Object.freeze({}),
  attempts: Object.freeze({}),
});
