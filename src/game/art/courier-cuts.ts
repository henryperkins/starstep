/** Pixel rectangles in the shared 1024-square print. The exporter overpaints
 * the gutters so the trilinear sampler cannot pick up a white edge. */
export const cuts = {
  sign: [8, 233, 650, 132],
  wings: [672, 233, 336, 136],
  vine: [8, 382, 620, 74],
  feather: [640, 382, 368, 74],
  plank: [8, 468, 390, 230],
  launch: [412, 468, 238, 230],
  foot: [664, 468, 154, 230],
  inset: [830, 468, 180, 230],
  wax: [8, 710, 300, 300],
  slab: [320, 710, 300, 300],
  tile: [634, 710, 238, 154],
  kick: [884, 710, 126, 300],
  post: [634, 876, 238, 134],
} as const;

export type PiecePrint = readonly [number, number, number, number];
