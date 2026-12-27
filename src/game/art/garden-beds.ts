export const POST = { x: 22.8, z: 19.44 };

// Shared by the cutouts and their contact shadows. All distances are in
// world units and are independent of screen resolution or camera angle.
export function gardenBeds(
  border: (x: number, z: number, a: number, size: number) => void,
  trail: (x: number, top: number, z: number, a: number, w: number, h: number, mirror: boolean) => void,
) {
  const PI = Math.PI, east = -PI / 2;
  // The trim stops at the two faces of the kick shaft. Clear the brass
  // uprights and the top of the lattice where Pip can mantle.
  for (const [x, w, h] of [[18.83, 1.57, 2.93], [23.48, 1.48, 2.01], [27.21, 1.07, 1.36],
    [31.72, 1.2, 1.96], [35.8, 1.99, 2.18], [40.83, 1.31, 1.72]]) {
    trail(x, 5.94, -8.287, 0, w, h, x < 29);
  }
  for (const [z, w, h] of [[.14, 1.71, 2.46], [8.36, 2.45, 2.59], [17.14, 1.37, 1.77], [22.92, 2.29, 2.37]])
    trail(46.268, 2.744, z, east, w, h, z < 4 || z > 12 && z < 18);
  border(46.074, .07, east, 1.27);
  border(46.081, 1.63, east, .74);
  border(46.046, 8.61, east, 1.35);
  border(46.062, 7.16, east, .58);
  border(46.095, 16.81, east, .81);
  border(46.063, 22.39, east, 1.29);
  border(46.148, 23.97, east, .84);
  trail(46.271, 2.73, 6.96, east, 1.39, 1.25, false);
  trail(46.234, 2.74, 24.71, east, 1.83, 1.42, true);
  trail(46.275, 2.77, 1.69, east, 1.35, 1.73, true);
  border(18.58, -8.058, 0, .853);
  for (const [x, w, h] of [[9.21, 1.28, 1.81], [15.71, 1.93, 2.42], [23.78, 1.4, 1.84],
    [36.61, 1.85, 2.28], [44.2, 1.64, 1.64]]) trail(x, 2.71, 27.25, PI, w, h, x > 20);
  border(15.8, 27.01, PI, 1.08);
  border(36.61, 27.008, PI, 1.03);

  // One flank is seen from the recovery walk, another from the ferry.
  for (const [z, w, h] of [[24.59, 2.22, 2.33], [16.03, 1.61, 1.84], [2.31, 2.33, 2.48], [-5.31, 1.72, 1.74]])
    trail(49.581, 2.91, z, -east, w, h, z > 6);
  for (const [x, top, z, w, h] of [[23.93, 5.79, -11.4, 1.99, 2.96],
    [37.66, 5.81, -11.4, 2.41, 3.12], [45.34, 7.6, -13.2, 1.92, 2.86]])
    trail(x, top, z - .202, PI, w, h, x < 34);
  trail(14.147, 10.35, -26.55, -east, 2.41, 3.42, true);
  trail(14.169, 10.4, -31.2, -east, 1.9, 2.94, false);
  trail(12.51, 10.25, -19.838, 0, 1.93, 2.14, false);
  trail(-12.61, 10.25, -19.838, 0, 1.77, 2.36, true);
  trail(-15.96, 5.74, -12.817, 0, 2.16, 3.21, true);
  border(-16.06, -12.604, 0, 1.14);
  border(-23.64, -10.054, 0, 1.25);
  border(-24.652, 9.74, -east, 1.02);
  // Thread these under the rear lip, between the two uprights. Runners
  // centred inside the kick walls emerge as isolated, floating leaves.
  trail(42.871, 7.612, -8.283, 0, .78, 1.89, false);
  trail(45.135, 7.619, -8.281, 0, .72, 1.16, true);
  // Bluebells take root in the outside joints. Keep clear of the route
  // under the arch, the ladder, the chalk lane and the lawn entrance.
  border(23.43, -8.149, 0, .94);
  border(35.93, -8.13, 0, .52);
  border(41.06, -8.115, 0, .456);
  border(46.057, 10.36, east, .72);
  border(46.158, 18.017, east, .654);
  border(42.314, 26.979, PI, 1.174);
  border(23.61, 26.975, PI, .756);
  trail(22.986, 5.94, -8.18, 0, .85, 2.14, true);
  trail(40.34, 5.91, -8.205, 0, .89, 1.06, true);
  trail(12.9, 10.4, -19.554, 0, 1.776, 2.33, true);
  trail(-12.79, 10.4, -19.575, 0, 1.87, 2.06, false);
  trail(14.16, 10.39, -22.715, -east, 2.028, 2.44, false);
}
