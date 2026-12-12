// One-based 60 Hz replay ticks. Only keys and the game's Continue command.
// The hedge prefix runs the actual legacy route, including the summit and a return to Skykeep.
export const sizes = { desktop: [1920, 1080], portrait: [390, 844], landscape: [844, 390] };
export const shots = {
  hedge: {
    1215: "Approach from M04",
    1254: "Hedge approach",
    1305: "Passing the hedge",
    1333: "First step on M05",
    1380: "Sand shelf ahead",
    1428: "First step on M06",
    1458: "Behind the Hedge",
    1570: "Look west on the return",
    1583: "Turn back on M06",
    1616: "Back on M05",
    1656: "Return sightline",
    1683: "Approach the hedge from behind",
    1718: "Back through M04",
    1798: "Return to M00",
  },
  west: { 1298: "Look west from the hedge" },
  summit: { 651: "Turn toward the west edge", 672: "Summit trunk", 709: "Root at the lip" },
  timber: {
    420: "Below the first step",
    466: "Line up on MP01",
    508: "First step on MP02",
    566: "First step on MP03",
    585: "Last grounded step",
    586: "Long jump",
    596: "Crossing the gap",
    604: "First contact on MP04",
    606: "Timber Trail earned",
    614: "Braking after Continue",
    629: "Stopped on MP04",
  },
  miss: {
    586: "Normal jump tap",
    596: "Short of the deck",
    604: "Still falling",
    609: "Below the lip",
    612: "Final approach to the apron",
    613: "One tick before contact",
    614: "First contact on MP00",
    629: "Safe stop on the apron",
  },
  coins: {
    275: "Touchdown",
    285: "Camera follows",
    295: "Approach to rest",
    305: "Settled view",
    311: "Running forward",
    318: "Before the first pickup",
    319: "First coin collected",
    324: "Second coin ahead",
    341: "Before the second pickup",
    347: "Second coin collected",
  },
};
export const variants = {
  hedge: ["held", "trees"],
  west: ["held", "trees"],
  summit: ["held"],
  timber: ["held"],
  miss: ["held"],
  coins: ["original", "short", "rim"],
};
export const group = (route, profile) =>
  ["timber", "miss"].includes(route)
    ? "ART-MR-V08"
    : route === "coins"
      ? profile === "desktop"
        ? "ART-MR-V01"
        : "ART-MR-V07"
      : "ART-MR-V04";
export const motion = {
  hedge: [
    ["out", 1215, 1461, 3],
    ["back", 1554, 1800, 3],
  ],
  timber: [["jump", 465, 630, 3]],
  miss: [["tap", 585, 630, 3]],
  coins: [["pickup", 275, 353, 2]],
};
export function filmFrame(route, profile, tick) {
  if (profile !== (route === "coins" ? "portrait" : "landscape")) return null;
  for (const [scene, first, last, step] of motion[route] ?? []) {
    if (tick >= first && tick <= last && (tick - first) % step === 0)
      return { scene, index: (tick - first) / step };
  }
  return null;
}
export function paths({ m2Entry, m2LegacyCampaign, m2TimberTrail }) {
  const keys = (n, ...keys) => Array.from({ length: n }, () => ({ keys }));
  const resume = { command: "continue", keys: [] };
  const legacy = m2LegacyCampaign.tickInputs,
    timber = m2TimberTrail.tickInputs;
  const arrays = {
    hedge: [
      ...legacy.slice(0, 1463),
      resume,
      ...keys(119, "KeyQ"),
      ...keys(227, "KeyW"),
      ...keys(25),
    ],
    west: [...legacy.slice(0, 1254), ...keys(19, "KeyQ"), ...keys(25)],
    summit: [
      ...legacy.slice(0, 583),
      resume,
      ...keys(24, "KeyS"),
      ...keys(53, "KeyQ"),
      ...keys(23, "KeyW"),
      ...keys(25),
    ],
    timber: [...timber, resume, ...keys(50)],
    miss: [...timber.slice(0, 585), ...keys(1, "KeyW", "Space"), ...keys(68)],
    coins: [...m2Entry.tickInputs, ...keys(46), ...keys(55, "KeyW"), ...keys(22)],
  };
  return Object.fromEntries(
    Object.entries(arrays).map(([route, tickInputs]) => [
      route,
      {
        manifestVersion: 2,
        startSave: null,
        tickInputs,
        expected: {
          course: "meadow",
          mode: "play",
          health: 8,
          support: { hedge: 0, west: 4, summit: 3, timber: 20, miss: 15, coins: 0 }[route],
        },
      },
    ]),
  );
}
