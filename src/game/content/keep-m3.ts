import type { FacadeLayout } from "@/game/catalog";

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
