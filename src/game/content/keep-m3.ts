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

/** G4 is a relief on K02. Its approach and flush inlay are on K00. */
export const CROWN_GATE = {
  door: "keep-crown-door", arch: "keep-crown-arch", marker: "keep-crown-marker",
  x: 16.2, z: -5.4, support: 0, face: "+z",
} as const;

/**
 * M3's Skykeep: an independent copy of `base` whose existing gates keep their
 * positions and take the campaign's thresholds. `gateState` owns eligibility; each
 * door's `need` mirrors its gate's count for the tablet.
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
  const gate = campaign.gates.find(g => g.destination === "crown");
  if (gate) {
    const { x, z } = CROWN_GATE;
    keep.doors.push({ course: "crown", x, y: 1, z, need: gate.count, label: "Crown of Skykeep" });
    keep.props.push(
      { k: "arch", x, y: 0, z, tint: "#564189", label: "Crown" },
      { k: "marker", kind: "crown", x, y: 0.015, z: -4.2 },
    );
  }
  return keep;
}
