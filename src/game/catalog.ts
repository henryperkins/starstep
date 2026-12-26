/** The restoration facade's layout. D16 implements its campaign projection. */
export type FacadeLayout = {
  facadeZ: number;
  beacon: readonly [number, number, number];
  rowY: readonly [number, number];
  spacingX: number;
  tileSize: readonly [number, number];
};

export const M3_FACADE = {
  facadeZ: -11.88,
  beacon: [0, 6.3, -11.88],
  rowY: [5, 3.9],
  spacingX: 1.15,
  tileSize: [0.78, 0.78],
} as const satisfies FacadeLayout;
