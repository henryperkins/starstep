import type { Level, Mat, Solid } from "@/game/geometry";

/** A piece's number in docs/superpowers/specs/2026-12-24-skykeep-castle-design.md, or a door that
 * stays shut until the third build. */
export type CastlePiece = number | "great-door" | "roof-door";
type Row = readonly [piece: CastlePiece, mat: Mat, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

const rows: readonly Row[] = [
  [17, "grass", -30, -24, -4, 0, -18, -12.8], // west tower ground
  [18, "grass", -28, -24, -4, 0, -12.8, -10], // west ground
  [19, "grass", -28, -24, -4, 0, -10, 30.4], // west strip
  [20, "grass", -24, 49.4, -4, 0, 23, 30.4], // south strip
  [21, "sand", 24, 49.4, -4, 0, -13.2, 23], // yard floor
  [22, "stone", -14, 14, -4, 0, -38, -19], // castle floor
  [23, "stone", -24.8, -14, -4, 0, -27, -19], // porch floor
  [24, "wood", -2, 2, -0.6, 0, 30.4, 36.4], // jetty
  [25, "stone", -28, -25, 0, 3.2, 5, 26.4], // west wall, low
  [26, "stone", -28, -21.8, 0, 6.4, -13, -10.4], // corner landing
  [27, "stone", -28, -25, 0, 6.4, -10.4, 5], // west wall, high
  [28, "wood", -25, -22.5, 5.9, 6.4, 2.9, 4.7], // lattice bridge
  [29, "stone", -25, -5.4, 0, 3.2, 27.4, 30.4], // south wall, west
  [30, "stone", 5.4, 46, 0, 3.2, 27.4, 40.4], // south wall, east — slide out from the first training pad
  [31, "stone", 46.4, 49.4, 0, 3.2, -8.4, 26.4], // east wall
  [32, "stone", 18.8, 19.6, 0, 6.4, -11.4, -8.4], // postern, left
  [33, "stone", 19.6, 22.6, 4, 6.4, -11.4, -8.4], // postern arch
  [34, "stone", 22.6, 41.6, 0, 6.4, -11.4, -8.4], // yard north wall
  [35, "stone", -29, -25, 0, 5.8, 26.4, 30.4], // south-west turret
  [36, "stone", 46, 50, 0, 5.8, 26.4, 30.4], // south-east turret
  [37, "stone", -5.4, -2, 0, 7.4, 26.8, 30.4], // gatehouse west
  [38, "stone", 2, 5.4, 0, 7.4, 26.8, 30.4], // gatehouse east
  [39, "stone", -2, 2, 4.4, 7.4, 27.2, 30], // gatehouse arch
  [40, "stone", -30, -24.8, 0, 11, -18, -12.8], // west tower
  [41, "stone", -24.8, -21.4, 0, 6.4, -14, -13], // porch front, left
  [42, "stone", -17.8, -13, 0, 6.4, -14, -13], // porch front, right
  [43, "stone", -21.4, -17.8, 4.6, 6.4, -14, -13], // over the door
  [44, "stone", -24.8, -23.8, 0, 6.4, -27, -18], // porch west
  [45, "stone", -23.8, -14, 0, 6.4, -27, -26], // porch north
  [46, "stone", -24.8, -14, 5.8, 6.4, -26, -14], // porch roof
  [47, "stone", -14, -13, 5.8, 6.4, -20, -14], // porch roof, step
  [48, "stone", -14, -13, 0, 10.4, -38, -25.4], // hall west, back
  [49, "stone", -14, -13, 0, 10.4, -21, -20], // hall west, front
  [50, "stone", -14, -13, 4.6, 10.4, -25.4, -21], // hall west, over the arch
  [51, "stone", -13, 13, 0, 10.4, -38, -37], // hall north
  [52, "stone", 13, 14, 0, 10.4, -38, -20], // hall east
  [53, "stone", -13, 7, 8, 10.4, -20.8, -20], // hall front, left
  [54, "stone", 10, 13, 8, 10.4, -20.8, -20], // hall front, right
  [55, "stone", -14, 14, 10.4, 11, -38, -20], // hall roof
  [56, "stone", -4.5, 4.5, 0, 16.5, -39, -33], // great tower
  [57, "stone", -16, -12, 0, 14, -39.5, -35.5], // hall turret, left
  [58, "stone", 12, 16, 0, 14, -39.5, -35.5], // hall turret, right
  [66, "stone", -11.8, -10.2, 8, 8.5, -12.8, -12], // battlement -11
  [67, "stone", -7.4, -5.8, 8, 8.5, -12.8, -12], // battlement -6.6
  [68, "stone", -3, -1.4, 8, 8.5, -12.8, -12], // battlement -2.2
  [69, "stone", 1.4, 3, 8, 8.5, -12.8, -12], // battlement 2.2
  [70, "stone", 5.8, 7.4, 8, 8.5, -12.8, -12], // battlement 6.6
  [71, "stone", 10.2, 11.8, 8, 8.5, -12.8, -12], // battlement 11
  [72, "stone", 24.6, 27, 0, 3.2, -8.4, -6], // ledge grab
  [73, "wood", 28, 31, 0, 6.4, -8.4, -7.2], // school lattice
  [74, "stone", 32, 35.2, 0, 3.9, -8.4, -5.6], // backflip balcony
  [75, "stone", 32.2, 35, 0, 0.25, -5.2, -2.4], // wax seal
  [76, "stone", 36.8, 40.4, 0, 5, -8.4, -4.8], // triple-jump landing
  [77, "stone", 41.6, 42.4, 0, 8.5, -8.4, -4.4], // kick shaft, west
  [78, "stone", 45.6, 46.4, 0, 8.5, -8.4, -4.4], // kick shaft, east
  [79, "stone", 41.6, 46.4, 0, 8, -13.2, -8.4], // belfry
  [80, "stone", 41.6, 46.4, 8, 11.4, -13.2, -12.6], // belfry back
  [81, "stone", 45.8, 46.4, 8, 11.4, -12.6, -8.4], // belfry side
  [82, "stone", 41.2, 46.8, 11.4, 11.9, -13.6, -8], // belfry roof
  [83, "wood", 27, 30.2, 0, 0.75, 21.8, 25], // long jump
  [84, "wood", 27, 30.2, 0, 0.75, 13, 18], // jump then dive
  [85, "wood", 27, 30.2, 0, 0.75, 3.2, 6.6], // dive landing
  [86, "wood", 17, 19.8, 6.7, 7.2, -15.3, -12.5], // mail ferry at mid-crossing
  [87, "stone", 24, 76, -0.6, 0, -42.8, -13.2], // north return walk
  [88, "stone", 49.4, 76, -0.6, 0, -13.2, 30.4], // east return walk
  [89, "stone", 14, 24, -0.6, 0, -42.8, -19], // ferry landing ground
  [90, "stone", 49.1, 49.4, 3.2, 3.95, -8.4, 26.4], // east parapet
  [91, "stone", 23.4, 41.6, 6.4, 7.15, -11.4, -11.1], // north parapet
  [92, "stone", 14, 76, 0, 1, -42.8, -42.5], // north outer wall
  [93, "stone", 75.7, 76, 0, 1, -42.5, 30.4], // east outer wall
  [94, "stone", 50, 75.7, 0, 1, 30.1, 30.4], // south end of return walk
  ["great-door", "wood", -21.4, -17.8, 0, 4.6, -14, -13], // temporary great door
  ["roof-door", "wood", 7, 10, 8, 10.4, -20.8, -20], // temporary roof door
];

/** Fresh solids on every call, so no two levels share geometry. */
export function castlePieces(): Solid[] {
  return rows.map(([piece, mat, x0, x1, y0, y1, z0, z1]) => {
    const solid: Solid = { min: [x0, y0, z0], max: [x1, y1, z1], mat };
    if (piece === 73) solid.climb = ["+z"];
    if (piece === 86) solid.move = { axis: "x", amp: 3.2, period: 9 };
    return solid;
  });
}

/** Where a piece sits in the integrated Skykeep's solids. They follow the original 17. */
export function castleSupport(piece: CastlePiece) {
  const at = rows.findIndex(([id]) => id === piece);
  if (at < 0) throw new Error(`The castle has no piece ${piece} in this build`);
  return 17 + at;
}

export function withCastle(keep: Level): Level {
  return { ...keep, solids: [...keep.solids, ...castlePieces()], castle: true };
}
