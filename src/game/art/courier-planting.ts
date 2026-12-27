import * as T from "three";
import { seedStream } from "../presentation";
import { POST } from "./courier-post";
import { mountGeometry } from "./geometry-buffers";
import { courierMap } from "./skykeep-opening";

// UV limits follow the silhouettes rather than an even half of the page.
// One sheet, cut at the perimeter of each clump, curved across the middle.
// The hanging plants bend from the coping, the others from the ground.
const specimens = {
  bells: [5, 81, 613, 536],
  daisy: [630, 6, 1249, 577],
  trail: [5, 581, 612, 1248],
  hedge: [605, 607, 1249, 1212],
} as const;

const { sin, cos, PI } = Math;
const east = -PI / 2;
function plantGarden() {
  const xyz: number[] = [], uv: number[] = [], shade: number[] = [], sway: number[] = [], faces: number[] = [];
  const random = seedStream(1851);

  function frond(kind: keyof typeof specimens, x: number, y: number, z: number,
    w: number, h: number, angle: number, light: number, mirror: boolean) {
    const [u0, v0, u1, v1] = specimens[kind], hanging = kind === "trail", woody = kind === "hedge";
    const first = sway.length, dx = cos(angle), dz = sin(angle);
    const bow = hanging ? .072 : woody ? .21 : .156;
    const lean = (random() - .5) * (hanging ? .24 : .15);
    for (let k = 0; k <= 2; k++) {
      const t = k / 2, lift = hanging ? 1 - t : t;
      for (let i = 0; i <= 3; i++) {
        const s = i / 3, along = (s - .5 + lean * lift) * w;
        const reach = (4 * s * (1 - s) - (hanging ? 0 : .55)) * w * bow +
          (hanging ? .058 * sin(PI * t) : h * (.12 * lift + .12 * sin(PI * t)));
        xyz.push(x + along * dx + reach * dz, y + h * (hanging ? t - 1 : t), z - along * dz + reach * dx);
        const u = mirror ? 1 - s : s;
        // The lowest tip of the ivy and the left edge of the bush overlap
        // the gutter. Taper the two empty corners away from their neighbours.
        const left = woody && t > .5 ? 659 : u0;
        const right = hanging && t < .5 ? 567 : u1;
        uv.push((left + (right - left) * u) / 1254, 1 - (v1 - t * (v1 - v0)) / 1254);
        const l = light * (.85 + .15 * sin(PI * s)) * (hanging ? .69 + .31 * t : .44 + .56 * Math.sqrt(t));
        shade.push(l, l * (hanging ? .98 : 1), l * (hanging ? 1.08 : 1.02));
        sway.push(lift * (woody ? .13 : hanging ? .44 : .34) * Math.min(1, h));
        if (i < 3 && k < 2) {
          const a = first + k * 4 + i;
          faces.push(a, a + 1, a + 5, a, a + 5, a + 4);
        }
      }
    }
  }

  // Cross each clump at an angle so there are flowers from both sides of
  // the sign, and a smaller, lower cluster between the dressed feet.
  for (const side of [-1, 1]) {
    const { x, z } = POST;
    frond("bells", x + side * 1.102, -.025, z - .18, .775, side === -1 ? 1.055 : .965, side * .22, 1.19, side < 0);
    frond("bells", x + side * 1.166, -.027, z - .21, .737, .702, side * 1.52, .96, side > 0);
    frond("daisy", x + side * 1.169, -.026, z + .024, .494, .418, side * .52, 1.16, side < 0);
    frond("daisy", x + side * .501, -.019, z - .017, .412, .311, -side * .42, .96, side > 0);
    frond("bells", x + side * .542, -.025, z - .288, .38, .452, side * 1.08, .91, side > 0);
  }

  function trail(x: number, top: number, z: number, a: number, w: number, h: number, mirror: boolean) {
    frond("trail", x, top, z, w, h, a, .83 + random() * .23, mirror);
    if (w < 1.54) return;
    const d = w * (mirror ? -.33 : .33);
    frond("trail", x + d * cos(a) + .059 * sin(a), top - .137, z - d * sin(a) + .059 * cos(a),
      w * .66, h * .612, a, .91 + random() * .14, !mirror);
  }

  function border(x: number, z: number, a: number, size: number) {
    const add = (kind: keyof typeof specimens, offset: number, away: number, w: number, h: number, spin: number) => {
      const u = size * offset, v = size * away;
      frond(kind, x + u * cos(a) + v * sin(a), -.06 * size, z - u * sin(a) + v * cos(a),
        size * w, size * h, a + spin, .89 + random() * .24, random() < .5);
    };
    add("hedge", -.28, .08, 1.34, .914, .15);
    add("hedge", -.31, .1, .92, .795, 1.28);
    add("bells", .44, .27, .74, .861, -.28);
    add("daisy", -.188, .429, .755, .563, .188);
    add("daisy", .81, .341, .49, .381, -1.094);
    add("bells", -.809, .335, .55, .419, .791);
  }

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

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  g.setAttribute("ivyFlex", new T.Float32BufferAttribute(sway, 1));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  return g;
}

// Keep the undisturbed vertex source between visits. Wind owns a fresh
// material each visit, while the decoded map belongs to the World.
let pattern: T.BufferGeometry | undefined;
export function plantSchool(root: T.Group, cache: Map<string, T.Material>, ramp: T.Texture) {
  const key = "courtyard/planting";
  let paper = cache.get(key) as T.MeshBasicMaterial | undefined;
  if (!paper) {
    paper = new T.MeshBasicMaterial({
      name: "garden-cutouts", map: courierMap(ramp, "planting"), side: T.DoubleSide,
      vertexColors: true, alphaTest: .37, alphaToCoverage: true,
    });
    cache.set(key, paper);
  }
  pattern ??= plantGarden();
  const garden = new T.Mesh(mountGeometry(pattern.attributes, pattern.index), paper.clone());
  garden.name = "courtyard-bluebells";
  root.add(garden);
  const map = paper.map as ReturnType<typeof courierMap>;
  return () => {
    garden.visible = map.image.width > 1;
    return garden.visible;
  };
}
