import { BufferAttribute, BufferGeometry, DoubleSide, type Group, Mesh, MeshBasicMaterial } from "three";
import type { DoorDef, Level } from "@/game/levels";
import { Inlay, type Point } from "@/game/art/inlay";
import { edges } from "@/game/art/terraces";
import { courseBlock, rivet, strap } from "@/game/art/relief";

const blue = 0x344552, dark = 0x522f28, oak = 0x9d5939, bronze = 0xd89845, light = 0xffde99;
const shadow = 0x8d5a41, stone = 0xcb9767, warm = 0xf5d495, chalk = 0xffe5b1;

// Return the quoins around the corner, with deeper blocks near the base.
// The existing enamel, central register and owner-selected roof all remain.
export function gatehouse(level: Level) {
  const b = new Inlay();
  for (const k of [1, 2]) {
    const tower = k === 2;
    edges(b, level.solids[k], (face, w, h, side) => {
      const depth = side === 0 && !tower ? 0.183 : 0.064;
      const foot = tower ? 0.61 : 0.81, n = tower ? 11 : 7, pitch = (h - foot - 0.86) / n;
      for (const s of [-1, 1]) {
        // Long and short stones alternate. Front piers already have carved
        // badges, so only dress the shoulder inside each column on K01.
        const pier = !tower && !side ? 0.89 : 0;
        const w0 = tower ? 0.58 : 0.74;
        for (let i = 0; i < n; ++i) {
          if (tower && (i === 5 || i === 6)) continue;
          const long = (i + side) % 2 === 0, len = (long ? 1.39 : 0.84) * w0;
          const x = s * (w / 2 - len / 2 - pier);
          const y = -h + foot + (i + 0.5) * pitch, z = pier ? 0.084 : 0.065;
          face.rect(x, y - 0.007, len + 0.019, pitch, z - 0.04, 0x885a49, 0xa07359);
          courseBlock(face, x, y, len, pitch - 0.026, z, i < 2 ? 0xac7755 : 0xe0b27c,
            shadow, i < 2 ? warm : (long ? 0xffe3ae : 0xf6cd91));
          if (i <= 2 || ((i + side) % 3 === 0)) {
            const l = x - s * len * 0.32, v = y - pitch * 0.39;
            face.tri([l, v, z + 0.006], [l + s * len * 0.26, v, z + 0.006],
              [l + s * 0.082, v + 0.083, z + 0.006], 0x9c6852, 0xc79166, 0xb78263);
          }
        }
      }
      const collar = tower ? -0.21 : -0.67;
      face.rect(0, collar, w, 0.212, depth, dark, oak);
      face.rect(0, collar + 0.066, w, 0.054, depth + 0.016, oak, warm);
      const count = tower ? 4 : Math.max(4, Math.round(w / 1.45));
      for (let i = 0; i < count; i++) {
        const x = w * ((i + 0.5) / count - 0.5), y = collar - 0.092, z = depth + 0.017;
        // Shallow stone brackets leave a clear field behind the diadem.
        const arm = tower ? 0.473 : side === 0 && Math.abs(x) < 3.9 ? 0.19 : 0.582;
        face.quad([x - 0.105, y - arm, 0.028], [x + 0.105, y - arm, 0.028],
          [x + 0.172, y, z], [x - 0.172, y, z], dark, oak);
        for (const s of [-1, 1]) {
          const u = x + s * 0.174;
          face.tri([u, y, 0.016], [x + s * 0.105, y - arm, 0.021], [u, y, z], dark, dark, oak);
        }
        courseBlock(face, x, y + 0.024, 0.417, 0.195, z + 0.032, 0x774633, dark, 0xd48648, 0.031);
        face.jewel(x, y + 0.016, 0.064, 0.06, z + 0.038, light, bronze, 0.016);
      }
      if (!side && tower) return; // K02 plinth and approach are occupied by the Crown relief.
      face.rect(0, 0.171 - h, w, 0.324, depth, 0x866348, 0xc99569);
      for (let i = 0; i < Math.ceil(w / 1.6); i++) {
        const x = (i + 0.32) * w / Math.ceil(w / 1.6) - w / 2;
        face.tri([x - 0.27, -h, depth + 0.006], [x + 0.49, -h, depth + 0.006],
          [x - 0.08, 0.14 + 0.106 * Math.cos(i * 3.6) - h, depth + 0.006], 0x745643, 0x966143, 0xac7c55);
      }
    });
  }
  return b.mesh("ashlar-and-corbels");
}

// Stiffen the three solid faces of the trellis. Leave the lattice and its
// catch edge entirely to the original bars. Paint runs inside the outline.
function trellisFrame(face: Inlay, w: number, h: number) {
  const edge = w * .5 - .147, core = edge - .177;
  const brass = 0xb48046, cedar = 0xa15630, red = 0x6b3428, iron = 0x33535b;
  const boot = .486, base = boot - h;
  courseBlock(face, 0, boot / 2 - h, w - .012, boot - .019, .033,
    0xbd8e64, 0x74483a, 0xfbd79a, .042);
  for (const sign of [-1, 1]) {
    const x = sign * edge;
    // Quarter-sawn upright with two dark checks beside the metal straps.
    face.rect(x, (base - .228) / 2, .287, -base - .228, .018, 0x493039, red);
    face.rect(x, (base - .236) / 2, .204, -base - .236, .022, red, 0xc77a3a);
    face.tri([x - .061, base + .832, .027], [x + .014, -2.76, .027],
      [x + .061, -.379, .027], 0x602d28, 0xaa5b33, 0xe8a454);
    for (const y of [-2.24, -4.36]) {
      if (sign === 1) {
        const a = (y > -3 ? 1 : -1) * (core - .04), q = -a, end = y + .05;
        strap(face, a, y - .074, q, y + 1.588, .218, .013, 0x41242b, red);
        strap(face, a, end, q, y + 1.638, .143, .018, red, 0xc58146);
        strap(face, a, end + .057, q, y + 1.677, .018, .022, cedar, 0xe5a466);
        face.rect(0, y - .02, 2 * edge - .27, .062, .026, dark, brass);
      }
      // A triangular iron knee joins the upper and lower diagonal timbers.
      face.tri([x, y - .186, .032], [x, y + .356, .032],
        [sign * (edge - .48), y + .037, .032], 0x244651, iron, 0x597470);
    }
    strap(face, x, base + .008, sign * .172, base + .866,
      .178, .022, dark, 0xcd894d);
    rivet(face, x, base - .204, .064, .042, brass, iron);
  }
  // A flat rosette of the courier's two wings binds the foot. No moving
  // parts or floating marker on the solid faces.
  const cy = base + .972;
  face.rim(0, cy, 0, .392, .029, red, 8, Math.PI / 8);
  face.rim(0, cy, .296, .35, .033, brass, 8, Math.PI / 8, Math.PI * 2, .036, 0xffd989);
  face.jewel(0, cy, .134, .218, .035, 0xffdd95, 0xb57e3f, .024);
  for (const side of [-1, 1]) {
    face.tri([side * .122, cy + .097, .038], [side * .174, cy - .048, .038],
      [side * .267, cy + .14, .038], 0xf7b05b, 0xe19d4b, 0xffdf96);
  }
}

// The little eave is the last step to the roof. Keep the undercut inside
// its face and never bridge the open space to the third crate.
function roofApron(face: Inlay, w: number, h: number) {
  face.rect(0, .139 - h, w - .012, .225, .023, dark, oak);
  face.rect(0, .225 - h, w - .012, .029, .027, 0xba7951, 0xffcf85);
  for (const u of [-.43, -.21, 0, .21, .43]) {
    const x = u * w;
    face.quad([x - .086, .054 - h, .017], [x + .086, .054 - h, .017],
      [x + .143, -.263, .048], [x - .143, -.263, .048], 0x633337, 0xb77041);
    face.rect(x, -.305, .309, .134, .051, 0x894524, 0xed9f52);
    face.jewel(x, -.317, .061, .046, .054, 0xf4c362, 0x532e29, .006);
  }
}

// Same pale limestone as the court. A chamfer and two uneven joints
// sit low on the pads, clear of the enameled rank and the catch line.
function trialFoot(face: Inlay, w: number, h: number, wood: boolean) {
  const span = w - .78;
  if (span < .43) return;
  const y = .172 - h;
  if (wood) {
    const f = span * .5;
    face.rect(0, y, span, .153, .015, 0x421f1b, oak);
    // Both ends of the diagonal brace seat inside a brass shoe.
    face.rect(0, -.252, .216, .176, .031, bronze, light);
    face.jewel(0, -.244, .044, .05, .033, chalk, bronze, .015);
    for (const sign of [-1, 1]) {
      const x = sign * (f - .021);
      strap(face, x, y, 0, -.245, .119, .022, 0x633323, 0xca7942);
      strap(face, x, y + .043, 0, -.202, .013, .026, 0xb26735, 0xffcd7b);
      face.rect(sign * (f - .09), y, .185, .199, .029, bronze, light);
      face.jewel(sign * (f - .09), y, .063, .063, .031, chalk, dark, .014);
    }
    return;
  }
  const stride = span / 3;
  for (let i = 0; i < 3; ++i) {
    const x = (i - 1) * stride;
    courseBlock(face, x, y, stride - .012, .284, .027, i === 1 ? 0xb18862 : 0xc2996d,
      0x66463c, i === 1 ? 0xe2b786 : 0xedc595, .03);
    const a = x + .18 * stride;
    face.tri([a, y + .078, .031], [a + .088, y + .121, .031],
      [a - .087, y + .121, .031], 0x966147, stone, 0xba8a60);
  }
}

export function practiceFittings(level: Level) {
  const b = new Inlay();
  for (const k of [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
    edges(b, level.solids[k], (face, w, h, side) => {
      if ((k === 13 && side === 1) || (k === 14 && side === 3) || (k === 16 && !side)) return;
      if (k <= 6) {
        // A stamped envelope with a split wing. Keep the sunned top clean.
        face.rect(0, -0.552, 0.531, 0.308, 0.033, 0x7f452a, 0xb87940);
        face.rect(0, -0.55, 0.428, 0.236, 0.036, 0xf8d595, 0xffebb2);
        for (const s of [-1, 1]) {
          strap(face, s * 0.208, -0.436, 0, -0.574, 0.034, 0.044, dark, oak);
          for (let j = 0; j < 3; ++j)
            face.rect(s * (0.329 - 0.018 * j), -0.457 - 0.056 * j, 0.138 - j * 0.028, 0.03, 0.038, warm);
          for (const y of [-0.136, -h + 0.136]) {
            const x = s * (w * 0.5 - 0.092);
            courseBlock(face, x, y, 0.176, 0.245, 0.027, blue, dark, 0x859293, 0.024);
            rivet(face, x, y, 0.057, 0.035);
          }
          for (const y of [-0.063, -h + 0.045])
            strap(face, s * 0.493, y, s * 0.146, y + 0.017, 0.023, 0.013, oak, warm);
        }
      } else if (k === 7) {
        if (side !== 2) roofApron(face, w, h);
      } else if (k === 16) {
        trellisFrame(face, w, h);
        for (const s of [-1, 1]) for (const y of [-0.52, -2.25, -4.32, -5.88]) {
          const x = s * (w / 2 - 0.143);
          courseBlock(face, x, y, 0.284, 0.35, 0.044, 0x28434a, dark, 0x639089);
          rivet(face, x, y, 0.088, 0.05);
        }
      } else {
        const wood = k === 11 || k === 12;
        trialFoot(face, w, h, wood);
        for (const s of [-1, 1]) {
          const x = s * (w * 0.5 - 0.209);
          courseBlock(face, x, 0.179 - h, 0.374, 0.299, 0.029, wood ? bronze : stone, shadow, wood ? light : chalk, 0.04);
          rivet(face, x, 0.169 - h, 0.071, 0.036, wood ? bronze : 0x948779, blue);
        }
      }
    });
  }
  return b.mesh("school-fittings");
}

const crests = {
  meadow: [0x185349, 0x359372, 0xbfd66b],
  clouds: [0x204673, 0x488ac3, 0xb4ebea],
  ember: [0x803334, 0xbd4b33, 0xffb44f],
  crown: [0x443164, 0x8b5c9e, 0xf2afbd],
};

// Relief profiles sit above the cover fade. No material unconditionally
// draws through the courier, a route sign or the back of the gate.
function pediment(b: Inlay, { x, z, course }: DoorDef) {
  const [ink, tile, glaze] = crests[course];
  const crown = course === "crown";
  b.at("front", x, 2.414, z);
  const point = (t: number, r: number, d: number): Point => [
    Math.cos(t) * (r + 0.429), Math.sin(t) * r, d,
  ];
  const inset = crown ? 0.157 : 0.183;
  for (let j = 0; j < 20; j++) {
    const a = Math.PI * j / 20, e = Math.PI * (j + 1) / 20;
    b.quad(point(a, 0.545, inset), point(e, 0.545, inset), point(e, 0.504, 0.136), point(a, 0.504, 0.136), bronze, dark);
    // The upper archivolt sits on an edge, not a projecting lintel.
    b.quad(point(a, 0.885, inset), point(e, 0.885, inset), point(e, 0.691, inset + 0.018), point(a, 0.691, inset + 0.018), ink, tile);
    b.quad(point(a, 0.914, inset - 0.02), point(e, 0.914, inset - 0.02), point(e, 0.87, inset), point(a, 0.87, inset), bronze, light);
    if (j % 4 === 1) {
      const [u, v] = point((a + e) / 2, 0.792, 0);
      b.jewel(u, v, 0.064, 0.072, 0.212, light, bronze, 0.03);
    }
  }
  for (const s of [-1, 1]) {
    const low = crown ? -1.586 : -1.894;
    b.quad([s * 0.955, low, 0.137], [s * 0.988, low, inset], [s * 0.988, 0, inset], [s * 0.955, 0, 0.137], dark, bronze);
    if (!crown) {
      const u = s * 1.113;
      b.rect(u, -1.01, 0.164, 1.674, 0.164, ink, tile);
      b.rect(u - s * 0.054, -1, 0.023, 1.623, 0.17, bronze, light);
      for (const y of [-0.198, -1.731]) b.jewel(u, y, 0.114, 0.153, 0.19, glaze, ink, 0.048);
    }
    if (course === "meadow") {
      for (const j of [0, 1, 2]) {
        const u = s * (0.087 + 0.312 * j), v = 0.812 - 0.091 * j * j;
        const tip: Point = [u + s * (0.228 + 0.143 * j), v + 0.611 - j * 0.122, 0.107];
        const end: Point = [u - s * 0.115, v - 0.034, 0.228];
        b.tri(end, [u - s * 0.193, v + 0.316, 0.145], tip, ink, tile, glaze);
        b.tri(end, tip, [u + s * 0.317, v + 0.189, 0.137], tile, glaze, ink);
        strap(b, u - s * 0.08, v, tip[0], tip[1] - 0.03, 0.024, 0.237, bronze, glaze);
      }
    } else if (course === "clouds") {
      b.rim(s * 0.625, 0.691, 0.23, 0.317, 0.221, tile, 20, 0, Math.PI, 0.14, glaze);
      b.jewel(s * 0.913, 0.795, 0.112, 0.21, 0.184, light, bronze, 0.051);
    } else if (course === "ember") {
      const u = s * 0.68;
      courseBlock(b, u, 0.907, 0.445, 0.58, 0.149, ink, dark, tile);
      b.rect(u, 1.166, 0.556, 0.105, 0.21, ink, bronze);
      for (let j = -1; j <= 1; j++) b.rect(u + j * 0.092, 0.96, 0.046, 0.207, 0.166, glaze, dark);
    } else {
      b.tri([s * 0.073, 0.845, 0.24], [s * 1.043, 1.238, 0.099], [s * 0.884, 0.484, 0.148], light, bronze, ink);
      b.tri([s * 0.253, 0.824, 0.242], [s * 0.948, 1.107, 0.14], [s * 0.811, 0.544, 0.162], ink, glaze, tile);
      b.jewel(s * 1.036, 1.202, 0.083, 0.123, 0.141, light, bronze, 0.04);
    }
  }
  if (course === "clouds") {
    // Set the tilted orbit around the glass of the keystone. A second
    // upright hoop here would cut across the two seals behind the arch.
    const orbit = (j: number, radius: number): Point => {
      const a = Math.PI * j / 10, x = Math.cos(a) * radius, y = Math.sin(a) * radius;
      return [x, 0.791 + 0.294 * x + 0.216 * y, 0.269 - y * 0.25];
    };
    for (let i = 0; i < 20; i++) {
      b.quad(orbit(i, 0.48), orbit(i + 1, 0.48), orbit(i + 1, 0.413), orbit(i, 0.413), tile, glaze);
    }
  } else if (course === "ember") {
    b.quad([-0.273, 0.757, 0.202], [0.273, 0.757, 0.202], [0.434, 1.062, 0.162], [-0.434, 1.062, 0.162], ink, tile);
    b.tri([-0.213, 1.032, 0.181], [0.207, 1.032, 0.181], [-0.077, 1.525, 0.141], bronze, tile, glaze);
    b.tri([0, 1.032, 0.203], [0.247, 1.032, 0.201], [0.176, 1.363, 0.189], light, glaze, tile);
  } else if (crown) {
    b.jewel(0, 1.014, 0.35, 0.526, 0.227, light, bronze, 0.119);
    b.jewel(0, 1.017, 0.21, 0.371, 0.354, 0x93eeda, ink, 0.052);
  }
}

// Ferns grow in short fans beside the masonry. The bent leaf surfaces share
// one wind field. Their roots stop at the base of the pillars.
export function planting() {
  const b = new Inlay();
  for (const [x, z, span] of [[-10.27, -11.38, 0.64], [-5.33, -11.36, 1.22], [-3.32, -11.4, 1.15],
    [3.63, -11.37, 1.56], [5.33, -11.48, 0.77], [10.87, -11.39, 1.14], [14.2, -5.04, 0.5], [18.14, -5, 0.44]]) {
    for (let j = 0; j < 6; j++) {
      const dx = x + span * (j / 3 - 0.78), depth = z + Math.cos(j * 4.83) * 0.31;
      const k = 0.41 + 0.19 * Math.sin(j * 4.89 + x);
      b.at("top", dx, 0.007, depth);
      b.rim(0, 0, 0, k * 0.62, 0.003, 0x32462b, 8, 0, Math.PI * 2, 0, 0x6b7535);
      b.at("front", dx, 0, depth);
      for (let l = 0; l < 8; l++) {
        const a = j + l * 2.4, co = Math.cos(a), si = Math.sin(a);
        const h = k * (0.69 + 0.28 * Math.sin(l * 1.7)), w = k * 0.215;
        const foot: Point = [0, 0.001, 0], tip: Point = [k * co * 0.8, h * 0.91, k * si * 0.8];
        const mid: Point = [0.322 * k * co, h * 0.79, 0.322 * k * si];
        for (const s of [-1, 1]) {
          const wing: Point = [mid[0] + w * si * s, h * 0.662, mid[2] - w * co * s];
          const tone = s < 0 ? 0x467543 : 0x7f9c39;
          const end = l % 3 === 0 ? 0xe7ce67 : 0xbbc956;
          b.tri(foot, wing, mid, 0x2c4735, tone, 0xa3b34b);
          b.tri(wing, tip, mid, tone, end, 0xa3b34b);
        }
      }
    }
  }
  return b.mesh("gate-ferns");
}

// The Keep layout is fixed for a campaign. Each visit owns its GPU buffers,
// cover variants and fern wind shader, sharing only the baked Inlay data.
function trimData({ name, geometry }: Mesh) {
  const attributes = Object.entries(geometry.attributes).map(([key, { array, itemSize, normalized }]) =>
    ({ key, array, itemSize, normalized }));
  return { name, attributes, index: geometry.index!.array };
}
const trim = new WeakMap<Level, ReturnType<typeof trimData>[]>();

function townTrim(level: Level) {
  const saved = trim.get(level);
  if (saved) return saved.map(({ name, attributes, index }) => {
    const geometry = new BufferGeometry();
    for (const { key, array, itemSize, normalized } of attributes) {
      geometry.setAttribute(key, new BufferAttribute(array, itemSize, normalized));
    }
    geometry.setIndex(new BufferAttribute(index, 1));
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
    mesh.name = name;
    return mesh;
  });

  const b = new Inlay();
  for (const door of level.doors) pediment(b, door);
  const meshes = [gatehouse(level), practiceFittings(level), b.mesh("carved-pediments"), planting()];
  trim.set(level, meshes.map(trimData));
  return meshes;
}

export function townWorks(root: Group, level: Level, cover: (...mesh: Mesh[]) => void) {
  // Share local occlusion instead of treating all four as one sign.
  const [keep, school, arches, ferns] = townTrim(level);
  root.add(keep, school, arches, ferns);
  cover(keep, school, arches);
  return (house: boolean, training: boolean, symbols: boolean, garden = false) => {
    ferns.visible = garden;
    keep.visible = house;
    school.visible = training;
    arches.visible = symbols;
  };
}
