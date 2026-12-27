import { castleSupport } from "../content/castle";
import type { Level, Solid } from "../geometry";
import { cuts } from "./courier-cuts";
import { bark, brass, bronze, deep, honey, ink, SchoolBrush, shine, walnut } from "./courier-kit";

const chalk = 0xffedca, sand = 0xedbb86, umber = 0x9d6241, ochreEdge = 0xbd8650;
const at = (level: Level, piece: number) => level.solids[castleSupport(piece)];

function bounds({ min, max }: Solid) {
  return { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1],
    x: (min[0] + max[0]) / 2, z: (min[2] + max[2]) / 2, top: max[1] };
}

// Centred on the real ledge. These are face profiles, never extra steps.
// The small return at either end mitres the corners without a dark gap.
function fillet(b: SchoolBrush, len: number, y: number, depth: number, outer: number,
  h: number, base: number, face: number) {
  const a = len * .5 + depth, d = len * .5 + outer;
  b.quad([-a, y, depth], [a, y, depth], [d, y + h, outer], [-d, y + h, outer], base, face);
}

function footing(b: SchoolBrush, solid: Solid, feather: boolean) {
  const { x, top, z, w, d } = bounds(solid);
  b.around(x, 0, z, w, d, (len, side) => {
    if (side === "back") return;
    // Larger, cooler blocks where the stone meets the earth.
    const n = Math.max(2, Math.round(len / 1.52));
    const step = len / n;
    b.rect(0, .229, len, .458, .016, 0x6e4132, umber);
    for (let k = 0; k < n; k++) {
      const u = step * (k + .5 - n / 2);
      b.print([326, k % 2 ? 715 : 867, 136, 61], u, .202, step - .016, .352, .027, 0x7c5a4d, k % 2 ? 0xdabe9f : 0xf3ceaa);
      b.rect(u, .37, step - .022, .012, .031, ochreEdge, sand);
    }
    fillet(b, len, .39, .016, .049, .038, umber, sand);
    fillet(b, len, .428, .049, .049, .083, 0xb56b40, 0xf1bf86);
    fillet(b, len, .511, .049, .003, .05, 0xedbe85, chalk);
    if (side !== "front" || !feather) return;
    const y = top * .47;
    // The feather is carved into the ashlar below the landing. Keep the
    // teal action bands and chevrons reserved for the playable surfaces.
    b.rect(0, y, 2.624, 1.26, .012, 0xebaa61, 0x8d5433);
    b.rect(0, y, 2.567, 1.187, .021, umber, chalk);
    b.print(cuts.feather, 0, y, 2.465, 1.088, .027, 0xf5d8bb, 0xffedd1);
    for (const s of [-1, 1]) {
      b.jewel(s * 1.246, y, .052, .112, .03, shine, bronze, .028);
    }
  });
}

export function lane(level: Level) {
  const b = new SchoolBrush();
  for (const id of [83, 84, 85]) {
    const { x, top, z, w, d, h } = bounds(at(level, id));
    b.at("top", x, top, z);
    b.rect(0, 0, w, d, 0.006, bronze, brass);
    b.rect(0, 0, w - 0.064, d - 0.064, 0.01, brass, shine);
    b.print(cuts.post, 0, 0, w - 0.146, d - 0.146, 0.014);
    b.rect(0, 0, w - 0.29, d - 0.29, 0.018, brass, shine);
    b.print(cuts.launch, 0, 0, w - 0.36, d - 0.36, 0.022);
    // The darker timber of the support below is part of terrainGeometry.
    b.around(x, top, z, w, d, len => {
      b.print(cuts.post, 0, -h / 2, len, h, 0.009, 0xb69890, 0xfff0db);
      fillet(b, len, -.136, .01, .04, .032, 0x471e18, 0x854121);
      fillet(b, len, -.104, .04, .04, .061, 0x89401e, honey);
      fillet(b, len, -.043, .04, .027, .033, bronze, shine);
      fillet(b, len, -.01, .027, -.004, .024, brass, 0xfff2bc);
      b.rect(0, -.635, len - .217, .057, .018, 0x622b14, 0xc6783d);
      b.rect(0, -.568, len - .213, .017, .023, bronze, brass);
      b.rect(0, -0.373, len - 0.16, 0.497, 0.019, bark, walnut);
      b.print(cuts.vine, 0, -0.366, len - 0.232, 0.399, 0.026);
      for (const s of [-1, 1]) {
        const u = s * (len / 2 - 0.095);
        b.rect(u, -h / 2, 0.203, h, 0.028, bronze, shine);
        b.rect(u, -h / 2, 0.156, h - 0.04, 0.036, bronze, brass);
        b.rect(u - .053, -h / 2, .019, h - .098, .041, brass, shine);
        b.rect(u + .072, -h / 2, .016, h - .021, .041, 0x843517, bronze);
        b.rect(u, -.251, .143, .032, .041, brass, shine);
        b.rect(u, -.47, .143, .033, .041, bronze, brass);
        for (const y of [-0.139, -0.584]) b.stud(u, y, 0.037, 0.043);
        b.jewel(u, -0.361, 0.057, 0.083, 0.039, shine, bronze, 0.026);
      }
    });
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      b.at("top", x + a * (w / 2 - 0.1), top, z + c * (d / 2 - 0.1));
      b.rect(0, 0, 0.208, 0.208, 0.021, brass, shine);
      b.stud(0, 0, 0.024, 0.049);
    }
  }
  return b.geometry();
}

// This is the whole boat, not a skin over a moving box. The origin is the
// centre of the deck. Even the corner shoes finish inside its swept bounds.
export function mailFerry(level: Level) {
  const b = new SchoolBrush();
  const { w, d, h } = bounds(at(level, 86));
  b.at("top", 0, 0, 0);
  b.print(cuts.post, 0, 0, w, d, -0.008, 0xecaf73, 0xfff4e3);
  for (const s of [-1, 1]) b.print(cuts.post, s * (w / 2 - 0.051), 0, 0.101, d, -0.006, 0xecaf73, 0xfff4e3, true);
  b.rect(0, 0, w - 0.19, d - 0.19, -0.005, bark);
  b.print(cuts.plank, 0, 0, w - 0.25, d - 0.25, 0, 0xe6ae86, 0xecc193, true);
  b.at("bottom", 0, -h, 0).print(cuts.plank, 0, 0, w, d, 0, 0x9a735b, 0xd6b597);
  b.around(0, 0, 0, w, d, (len) => {
    // Carry the glaze beside the wings out to the brass shoes. Three
    // touching panels use the same vertical samples, with no badge seam.
    const [x, y, w, height] = cuts.wings;
    const mark = 0.82, side = (len - mark) / 2;
    b.print([x + 5, y, w - 10, height], 0, -h / 2 - 0.004, mark, 0.318, -0.014);
    for (const s of [-1, 1]) {
      b.print([s < 0 ? x + 2 : x + w - 5, y, 3, height], s * (side + mark) / 2, -h / 2 - 0.004, side, 0.318, -0.014);
      const u = s * (len / 2 - 0.084);
      b.print(cuts.post, 0, s > 0 ? -0.052 : -h + 0.045, len, s > 0 ? 0.104 : 0.09, -0.01, 0xc79478, 0xffe6c5);
      b.rect(u, -h / 2, 0.168, h, -0.008, bark, honey);
      b.rect(u, -0.094, 0.168, 0.188, 0, bronze, shine);
      b.rect(u, -h + 0.041, 0.168, 0.082, 0, bronze, brass);
      b.jewel(u, -0.086, 0.048, 0.049, 0, shine, bronze);
    }
  });
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    b.at("top", i * (w / 2 - 0.092), 0, j * (d / 2 - 0.092));
    b.rect(0, 0, 0.184, 0.184, -0.003, brass, shine);
    b.rim(0, 0, 0, 0.047, 0, shine, 8, 0, Math.PI * 2, -0.002, bronze);
  }
  return b.geometry();
}

function cap(b: SchoolBrush, solid: Solid, tower = false) {
  const { x, z, top, w, d } = bounds(solid);
  b.at("top", x, top, z);
  b.rect(0, 0, w, d, 0.006, umber, sand);
  b.rect(0, 0, w - 0.07, d - 0.07, 0.011, sand, chalk);
  b.rect(0, 0, w - 0.196, d - 0.196, 0.016, bronze, brass);
  b.print(cuts.slab, 0, 0, w - 0.24, d - 0.24, 0.022);
  if (tower) return; // The flat belfry already has its own frieze.
  b.around(x, top, z, w, d, (len, side) => {
    if (side === "back") return;
    fillet(b, len, -.708, .003, .033, .086, 0x8f543c, 0xbc7546);
    fillet(b, len, -.622, .033, .044, .061, ochreEdge, chalk);
    fillet(b, len, -.561, .044, .022, .056, sand, 0xd89a65);
    b.rect(0, -0.319, len, 0.397, 0.02, umber, sand);
    b.rect(0, -0.318, len, 0.37, 0.03, deep, ink);
    b.rect(0, -0.468, len, 0.056, 0.036, bronze, brass);
    b.rect(0, -0.167, len, 0.05, 0.036, brass, shine);
    b.rect(0, -.194, len, .021, .036, 0x7d3914, 0xfebf47);
    b.rect(0, -.43, len, .019, .036, 0xda8229, 0xffda75);
    const n = Math.max(2, Math.round(len / 0.92));
    for (let i = 0; i < n; i++) b.stud((len - 0.517) * (i / (n - 1) - 0.5), -0.318, 0.039, 0.072);
    b.quad([-len / 2, -0.116, 0.03], [len / 2, -0.116, 0.03], [len / 2, 0, 0], [-len / 2, 0, 0], sand, chalk);
    for (const s of [-1, 1]) {
      b.rect(s * (len / 2 - 0.052), -0.315, 0.099, 0.384, 0.035, bronze, shine);
    }
  });
}

export function yard(level: Level) {
  const b = new SchoolBrush();
  for (const p of [72, 74, 76, 77, 78, 82]) cap(b, at(level, p), p === 82);
  for (const piece of [72, 74, 76]) footing(b, at(level, piece), piece === 76);
  const seal = bounds(at(level, 75));
  b.at("top", seal.x, seal.top, seal.z);
  b.rect(0, 0, seal.w, seal.d, 0.007, bronze, shine);
  // The larger toes point south, away from the balcony behind the heels.
  b.print(cuts.wax, 0, 0, seal.w - 0.1, seal.d - 0.1, 0.012);
  b.around(seal.x, seal.top, seal.z, seal.w, seal.d, (len) => {
    b.print(cuts.post, 0, -seal.h / 2, len, seal.h, 0.01);
    fillet(b, len, -.079, .02, .027, .061, bronze, brass);
    fillet(b, len, -.018, .027, -.003, .024, brass, shine);
    for (const s of [-1, 1]) {
      const u = s * (len * .5 - .069);
      b.rect(u, -.125, .139, .221, .032, bronze, brass);
      b.stud(u, -.119, .036, .043);
    }
  });

  const lattice = bounds(at(level, 73));
  b.at("front", lattice.x, 0, lattice.z + lattice.d / 2);
  b.print(cuts.plank, 0, lattice.h * 0.5, lattice.w - 0.11, lattice.h - 0.14, 0.004, 0x663b25, 0x94654b, true);
  // Deep grooves behind the existing collision-aligned lattice bars.
  for (let y = 0.4; y < lattice.h - 0.2; y += 0.6) {
    b.rect(0, y - 0.029, lattice.w - 0.28, 0.176, 0.028, 0x411e17, walnut);
    b.quad([-1.36, y + .046, .059], [1.36, y + .046, .059],
      [1.36, y + .078, .008], [-1.36, y + .078, .008], honey, 0xffd998);
    b.rect(0, y, lattice.w - 0.28, 0.109, 0.057, walnut, 0xe19155);
  }
  for (let x = -lattice.w / 2 + 0.2; x < lattice.w / 2 - 0.2; x += 0.75) {
    b.rect(x, lattice.h / 2, 0.14, lattice.h - 0.27, 0.051, bark, walnut);
    b.print(cuts.post, x, lattice.h / 2, .102, lattice.h - .27, .063, 0xffe5b1, 0xffffff, true);
    b.rect(x - .054, lattice.h / 2, .018, lattice.h - .27, .067, honey, 0xffc076);
    for (let y = .4; y < lattice.h - .2; y += 1.2) b.stud(x, y, .067, .028);
  }
  for (const s of [-1, 1]) {
    const u = s * (lattice.w / 2 - 0.09);
    b.print(cuts.post, u, lattice.h / 2, 0.18, lattice.h, 0.079, 0xcf9276, 0xffdfb9, true);
    for (const y of [0.17, lattice.h - 0.17]) {
      b.rect(u, y, 0.196, 0.297, 0.089, bronze, shine);
      b.stud(u, y, 0.092, 0.052);
    }
  }
  b.print(cuts.post, 0, lattice.h - 0.102, lattice.w - 0.295, 0.21, 0.077);
  b.rect(0, lattice.h - 0.021, lattice.w, 0.042, 0.102, brass, shine);

  for (const i of [77, 78]) {
    const { x, top, z, w, d } = bounds(at(level, i));
    b.around(x, top, z, w, d, (_, side) => {
      if (side !== "front" && side !== (i === 77 ? "right" : "left")) return;
      const width = side === "front" ? w - 0.094 : 0.94;
      b.rect(0, -4.495, width + 0.044, 7.97, 0.014, bronze, shine);
      for (let k = 0; k < 3; k++) b.print(cuts.kick, 0, -1.86 - k * 2.64, width, 2.64, 0.021);
    });
  }
  // Ground-level timing marks with ochre contact edges. No new supports.
  for (const z of [7.7, 3.4, -2]) {
    b.at("top", 38.6, 0, z);
    for (const side of [-1, 1]) {
      const e = 0.818 * side;
      b.quad([0, 0.082, 0.012], [e, -0.383, 0.012], [e, -0.102, 0.012], [0, 0.37, 0.012], ochreEdge);
      b.quad([0, 0.12, 0.018], [e, -0.34, 0.018], [e, -0.126, 0.018], [0, 0.348, 0.018], 0xffecba, 0xfffdf1);
    }
  }
  return b.geometry();
}
