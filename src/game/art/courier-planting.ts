import * as T from "three";
import { seedStream } from "../presentation";
import { gardenBeds, POST } from "./garden-beds";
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
function plantGarden() {
  const xyz: number[] = [], uv: number[] = [], shade: number[] = [], sway: number[] = [], faces: number[] = [];
  const random = seedStream(1851);

  function frond(kind: keyof typeof specimens, x: number, y: number, z: number,
    w: number, h: number, angle: number, light: number, mirror: boolean, columns = 3) {
    const [u0, v0, u1, v1] = specimens[kind], hanging = kind === "trail", woody = kind === "hedge";
    const first = sway.length, stride = columns + 1, dx = cos(angle), dz = sin(angle);
    const bow = hanging ? .072 : woody ? .21 : .156;
    const lean = (random() - .5) * (hanging ? .24 : .15);
    for (let k = 0; k <= 2; k++) {
      const t = k / 2, lift = hanging ? 1 - t : t;
      for (let i = 0; i <= columns; i++) {
        const s = i / columns, along = (s - .5 + lean * lift) * w;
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
        if (i < columns && k < 2) {
          const a = first + k * stride + i, b = a + stride;
          faces.push(a, a + 1, b + 1, a, b + 1, b);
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
      // A central ridge gives the small blooms enough depth. Keep the
      // extra fold on the hedges, hanging ivy and close-up sign clusters.
      const u = size * offset, v = size * away;
      frond(kind, x + u * cos(a) + v * sin(a), -.06 * size, z - u * sin(a) + v * cos(a),
        size * w, size * h, a + spin, .89 + random() * .24, random() < .5, kind === "hedge" ? 3 : 2);
    };
    add("hedge", -.28, .08, 1.34, .914, .15);
    add("hedge", -.31, .1, .92, .795, 1.28);
    add("bells", .44, .27, .74, .861, -.28);
    add("daisy", -.188, .429, .755, .563, .188);
    add("daisy", .81, .341, .49, .381, -1.094);
    add("bells", -.809, .335, .55, .419, .791);
  }

  gardenBeds(border, trail);
  for (const side of [-1, 1]) {
    const { x, z } = POST;
    frond("bells", x + side * 1.057, -.026, z + .019, .481, side < 0 ? .798 : .862, side * .746, 1.12, side > 0);
    frond("bells", x + side * .507, -.042, z - .079, .37, .58, -side * .423, 1.04, side < 0);
    frond("daisy", x + side * .532, -.013, z + .071, .299, .206, side * 1.217, 1.13, side < 0);
  }
  // A few low plants where stone meets grass. Across the middle of the
  // school the only foliage is ankle-high, with breaks for every crossing.
  for (const [x, z, size] of [[22.24, 2.42, .39], [22.15, 3.109, .28], [23.673, 3.67, .32],
    [23.609, 4.284, .193], [22.858, 7.344, .211], [21.44, 11.314, .34],
    [19.16, 19.176, .26], [20.7, 19.177, .236], [24.73, 23.153, .229], [36.49, 23.185, .266]]) {
    const spin = random() * PI;
    frond("daisy", x, -.052, z, size * 1.44, size, spin, 1.017, random() > .5, 2);
    frond("daisy", x, -.055, z, size * 1.22, size * .91, spin + 1.382, .91, random() > .5, 2);
  }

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
