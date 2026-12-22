import * as T from "three";
import type { Level } from "@/game/levels";
import { rolling } from "@/game/art/cloud-roll";

const { PI, sin, cos, max, min } = Math;

// The original fourteen stations are shared by both treatments. The
// three middle banks stay below recovery even at the crest of the wind.
export const crownBanks = (killY: number) => [
  [-19, -5, 3, 8], [20, -5, -8, 11], [-17, -4, -16, 9], [22, -4, -20, 10],
  [-23, 0, -30, 14], [19, -2, -34, 10], [-15, 0, -44, 8], [21, 3, -54, 12],
  [-17, 4, -65, 9], [19, 5, -72, 11], [0, 5, -80, 12],
  [0, killY - 5.5, -9, 14], [0, killY - 5.5, -26, 13], [0, killY - 5.5, -45, 15],
];

// Closed painted volumes. Each arc is drawn along a spine with a different
// slope. Keep the lower reflected light under a cool band of violet shadow.
// Geometry and light are shared by every instance, even in the still pose.
export function cloudProfile(low: boolean) {
  const xyz: number[] = [], tint: number[] = [], faces: number[] = [];
  const shadow = new T.Color(0x9c89cb), lilac = new T.Color(0xd5bdda);
  const rose = new T.Color(0xffd9c8), gold = new T.Color(0xffefd0), white = new T.Color(0xfffceb);
  const hue = new T.Color();
  function swell(steps: number, sides: number, x: number, y: number, z: number,
    length: number, height: number, depth: number, slope: number, turn: number, band: number) {
    const start = xyz.length / 3;
    for (let i = 0; i <= steps; ++i) {
      const angle = PI * i / steps, u = -cos(angle), w = sin(angle);
      const crest = cos(10 * u + turn) * .041 + sin(7.45 * u + .2) * .073;
      const bell = max(0, 1 - (u - .127) ** 2 * 6.1) ** 2;
      const radius = w ** .79 * (.941 + crest + .063 * bell);
      const seam = i === 0 || i === steps;
      for (let j = 0; j < (seam ? 1 : sides); ++j) {
        const a = 2 * PI * j / sides;
        const v = cos(a), p = sin(a);
        const curl = radius * (.032 * sin(9.6 * u + 2 * p + turn) + .021 * cos(4 * a - u));
        xyz.push(x + length * (u + w * (.047 * v + .039 * p)),
          y + slope * u + height * (v * radius + (.039 + .34 * crest) * w + curl),
          z + depth * ((radius + curl) * p + .171 * u + .139 * sin(u * 4) * w));
        const high = .83 * v + .22 * u - .193 * p + curl;
        const light = min(1, max(0, .371 + high * .51 + .055 * bell - band));
        hue.copy(shadow).lerp(lilac, T.MathUtils.smoothstep(light, .106, .48));
        hue.lerp(rose, T.MathUtils.smoothstep(light, .34, .67));
        hue.lerp(gold, T.MathUtils.smoothstep(light, .629, .934));
        if (high < -.34) hue.lerp(rose, min(.296, -.434 * (high + .34)));
        if (w < .24) hue.lerp(lilac, .49);
        if (v > .1) hue.lerp(white, w * .308 * max(0, cos(5.4 * (high - .778))));
        tint.push(hue.r, hue.g, hue.b);
      }
    }
    const end = xyz.length / 3 - 1;
    for (let j = 0; j < sides; ++j) {
      const k = (j + 1) % sides;
      faces.push(start, start + k + 1, start + j + 1, end - sides + j, end - sides + k, end);
      for (let base = start + 1; base + sides < end; base += sides) {
        faces.push(base + j, base + k, base + sides + j,
          base + k, base + sides + k, base + sides + j);
      }
    }
  }
  swell(low ? 16 : 24, low ? 8 : 12, 0, -.047, -.044, .998, .254, .497, -.048, .192, .026);
  swell(low ? 10 : 14, low ? 6 : 9, -.064, .121, -.139, .636, .211, .26, -.036, -.76, 0);
  swell(low ? 8 : 11, low ? 5 : 7, .192, -.019, .241, .614, .152, .209, .048, 1.03, .076);
  if (!low) swell(7, 6, -.418, .013, .238, .35, .094, .138, .024, -.39, .08);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Uint8BufferAttribute(tint.map(v => Math.round(v * 255)), 3, true));
  geo.setIndex(faces);
  return geo;
}

export function dawnSea(root: T.Group, source: T.InstancedMesh, level: Level, low: boolean) {
  const rows = crownBanks(level.killY);
  if (source.count !== rows.length * 6) throw Error("Crown cloud group changed");
  let cloud: T.InstancedMesh | undefined, roll: ReturnType<typeof rolling> | undefined;
  return (show: boolean, time: number | null, air?: number) => {
    if (!cloud && show) {
      cloud = new T.InstancedMesh(cloudProfile(low), new T.MeshBasicMaterial({ vertexColors: true }), rows.length);
      cloud.name = "crown-dawn";
      roll = rolling(cloud.material as T.Material, "dawn");
      const matrix = new T.Matrix4(), scale = new T.Vector3(), ink = new T.Color();
      rows.forEach(([x, y, z, s], i) => {
        const turn = (i % 2 ? PI : 0) + .285 * sin(i * 1.647);
        // The western bank beneath the glass sits closest to the broad
        // stone elevation. Let it turn fully within its original cove.
        scale.set(x === -15 ? .866 * s : s, s * (x ? 1 + .112 * sin(3.87 * i) : .73),
          s * (.956 + .129 * cos(i * 5)));
        cloud!.setMatrixAt(i, matrix.makeRotationY(turn).scale(scale).setPosition(x, y, z));
        cloud!.setColorAt(i, ink.setRGB(1, .97 + .03 * cos(1.82 * i), .949 + .049 * sin(2.13 * i)));
      });
      root.add(cloud);
    }
    source.visible = !show;
    if (!cloud) return;
    cloud.visible = show;
    roll?.(air);
    // Rolling banks stay on their stations, on Performance too.
    const t = low || air !== undefined ? 0 : time ?? 0;
    cloud.position.set(.41 * sin(.167 * t), .066 * sin(.256 * t), .112 * sin(.201 * t));
  };
}
