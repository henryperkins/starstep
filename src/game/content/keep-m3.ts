import type { FacadeLayout } from "@/game/catalog";
import { plat, type Level } from "@/game/levels";
import type { CampaignDef } from "@/game/progression";

/**
 * The M3 restoration facade. It starts from the signed M2 values but shares no
 * object with `RESTORE_FACADE`, so D16 can refine the 16-seal layout without
 * touching the signed game.
 */
export const M3_FACADE: FacadeLayout = {
  facadeZ: -11.88,
  beacon: [0, 6.3, -11.88],
  rowY: [5, 3.9],
  spacingX: 1.15,
  tileSize: [0.78, 0.78],
};

export const PRACTICE = { catch: 15, trellis: 16 } as const;

/**
 * M3's Skykeep: an independent copy of `base` whose existing gates keep their
 * positions and take the campaign's thresholds. `gateState` owns eligibility; each
 * door's `need` mirrors its gate's count for the count-only text D17 replaces.
 * The Crown gate (G4) joins in D15.
 */
export function buildM3Keep(base: Level, campaign: CampaignDef): Level {
  const keep = structuredClone(base);
  for (const door of keep.doors) {
    const gate = campaign.gates.find(({ destination }) => destination === door.course);
    if (!gate) throw new Error(`Campaign ${campaign.id} has no gate for the ${door.course} door`);
    door.need = gate.count;
  }
  keep.solids.push(
    plat(-20.2, 3.2, 19.6, 2.4, 2.4, 3.2, "stone"),
    { ...plat(-21, 6.4, 3.8, 3, 2.4, 6.4, "wood"), climb: ["+z"] },
  );
  return keep;
}
