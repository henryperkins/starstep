import * as T from "three";
import { mountGeometry } from "@/game/art/geometry-buffers";
import { painting, picture, type Paint } from "@/game/art/skykeep-paint";
import { castleSupport } from "@/game/content/castle";
import { LEVELS, type Prop } from "@/game/levels";

const tau = Math.PI * 2;

// The asymmetrical swallowtail runs from the signed pivot toward the west
// stones. The brass point still reads on a narrow screen behind Pip.
export function directionEnamel(paint: Paint) {
  return paint(768, 384, (c) => {
    const arrow = new Path2D(
      "M20 97 Q134 79 343 18 L276 100 Q470 104 683 308 Q429 218 263 215 L286 318 Q156 190 20 97Z",
    );
    c.lineJoin = "round";
    c.lineCap = "round";
    for (const [width, tint] of [
      [32, "#472b1c"],
      [23, "#bd6929"],
      [12, "#ffdf82"],
    ] as const) {
      c.lineWidth = width;
      c.strokeStyle = tint;
      c.stroke(arrow);
    }
    c.fillStyle = "#114c48";
    c.fill(arrow);
    c.fillStyle = "#217c65";
    c.fill(new Path2D("M35 100L317 33L245 116Q431 112 613 275Q341 138 35 100"));
    c.fillStyle = "#ffea9e";
    c.fill(new Path2D("M69 107L261 65L190 114Q417 144 565 248Q366 165 188 155L238 239Z"));
    c.fillStyle = "#e8a549";
    c.fill(new Path2D("M69 107L188 155L238 239Z"));
    for (const [x, y, r] of [
      [557, 190, 17],
      [624, 228, 13],
      [686, 275, 8],
    ]) {
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fillStyle = "#ffde83";
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = "#71432a";
      c.stroke();
    }
  });
}

export function addDirection(
  root: T.Group,
  prop: Extract<Prop, { k: "marker" }>,
  material: T.Material,
) {
  const geo = new T.PlaneGeometry(2.05, 1.05).rotateX(-Math.PI / 2).translate(-0.62, 0.012, 0);
  const mark = new T.Mesh(geo, material);
  mark.position.set(prop.x, prop.y, prop.z);
  mark.name = "practice-marker-direction";
  mark.receiveShadow = true;
  root.add(mark);
  return mark;
}

// Broad washes and the blades' scale, by position in the court. The castle's
// extra grass uses the same ones, so its joins with K00 don't show.
export function lawnPaint(x: number, z: number, castle = false) {
  const angle = 0.29;
  const soft = (d: number, width: number) => Math.exp((-d * d) / (width * width));
  const patch =
    Math.sin(x * 0.9 + Math.cos(z)) * Math.cos(z * 1.2) * 0.085 +
    Math.sin(0.32 * x - 0.6 * z) * 0.12;
  const wall = soft(z + 12, 2.8) * Math.min(1, Math.max(0, 14 - Math.abs(x)));
  const base = soft(Math.max(0, Math.abs(x) - 1.52, Math.abs(z - 10) - 1.52), 0.39);
  // The castle's ground meets every edge of K00 but the last metre at the
  // north end of the west side. Only that one still falls away.
  const drop = castle ? Math.hypot(x + 24, Math.max(0, z + 18)) : Math.min(24 - Math.abs(x), 21 - Math.abs(z - 2));
  const shadow = 1 - 0.47 * wall - 0.5 * base - 0.32 * soft(drop, 3.2);
  const band = soft(Math.hypot(x, z - 10) - 3, 0.96);
  // Lighter warm shoots across the grass and cool texture in the shade.
  // Both planes sample in world space right through the joins.
  const sun = 0.96 + 1.33 * patch + 0.089 * band;
  const gold = 0.053 * Math.sin(0.91 * z + 0.36 * x + Math.sin(x * 1.03)) + 0.32 * patch;
  return {
    uv: [(x * Math.cos(angle) + z * Math.sin(angle)) / 6.6, (x * Math.sin(angle) - z * Math.cos(angle)) / 6.6],
    color: [(sun + 0.02 + gold) * shadow, (sun - 0.04) * shadow, (sun + 0.37 - gold) * shadow],
  };
}

// Keep the exact grid at every join and under the basin. Elsewhere omit
// alternating samples when the neighbouring colours already describe them.
// UVs are affine in world space, so the blade texture is unaffected.
function lawnFaces(geo: T.PlaneGeometry, stride: number) {
  const p = geo.attributes.position, color = geo.attributes.color.array;
  const rows = geo.parameters.heightSegments;
  const faces = geo.index!.array;
  let previous: number[] = [], count = 0;
  for (let row = 0; row <= rows; row++) {
    const current: number[] = [];
    for (let col = 0; col < stride; col++) {
      const i = row * stride + col;
      if (row > 0 && row < rows && col % 2 && col < stride - 1 &&
          (Math.abs(p.getX(i)) > 3 || Math.abs(p.getZ(i) - 10) > 3)) {
        let error = 0;
        for (let k = i * 3; k < i * 3 + 3; k++) {
          error = Math.max(error, Math.abs(color[k] - (color[k - 3] + color[k + 3]) / 2));
        }
        if (error <= 0.05) continue;
      }
      current.push(i);
    }
    // Advance along whichever row has the next corner, keeping the
    // original diagonal on ties. Both strips share the exact same seam.
    if (row) {
      let a = 0, b = 0;
      while (a + 1 < previous.length || b + 1 < current.length) {
        faces[count++] = previous[a];
        faces[count++] = current[b];
        const back = b + 1 === current.length ||
          (a + 1 < previous.length && previous[a + 1] + stride <= current[b + 1]);
        faces[count++] = back ? previous[++a] : current[++b];
      }
    }
    previous = current;
  }
  geo.setIndex(new T.BufferAttribute(faces.subarray(0, count), 1));
}

// Keep the original K00 silhouette. A low frequency color layer follows the
// world and the painted blades repeat at a separate, much finer scale.
export function lawnGeometry(castle = false) {
  // Only the contact shadow at the basin needs a half-metre grid. Keep
  // those extra rows local and interpolate the broad lawn washes elsewhere.
  const geo = new T.PlaneGeometry(48, 42, 54, 48);
  geo.rotateX(-Math.PI / 2);
  const { position, uv } = geo.attributes;
  const colors: number[] = [];
  const stride = geo.parameters.widthSegments + 1;
  const distance = (i: number) => i - Math.max(-3, Math.min(3, i / 2));
  for (let i = 0; i < position.count; i++) {
    // The spring sits 24m from the left edge and 29m from the back.
    const x = distance(i % stride - (24 + 3));
    const z = 10 + distance(Math.floor(i / stride) - (29 + 3));
    position.setXYZ(i, x, 0, z);
    const paint = lawnPaint(x, z, castle);
    uv.setXY(i, paint.uv[0], paint.uv[1]);
    colors.push(...paint.color);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  if (castle) lawnFaces(geo, stride);
  return geo;
}

type Point = [number, number, number];
class Batch {
  private readonly palette = new Map<number, T.Color>();
  coords: number[] = [];
  uvs: number[] = [];
  colors: number[] = [];
  triangle(a: Point, b: Point, c: Point, tint: number, shade = 1) {
    let ink = this.palette.get(tint);
    if (!ink) this.palette.set(tint, ink = new T.Color(tint));
    const r = ink.r * shade, g = ink.g * shade, blue = ink.b * shade;
    this.coords.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.uvs.push(a[0] * 0.65, a[2] * 0.65, b[0] * 0.65, b[2] * 0.65, c[0] * 0.65, c[2] * 0.65);
    this.colors.push(r, g, blue, r, g, blue, r, g, blue);
  }
  vertices() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.coords, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    return g.attributes;
  }
}

// Broad folded leaves and small dog roses. Tilt each flower up and out of
// its bed so that the petals stay visible from the walls as well as the path.
function borders(plants: Batch, shade: (x: number, z: number, radius: number, opacity: number) => void) {
  let seed = 12013;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const greens = [0x679929, 0x9cc535, 0x437d35, 0x508c2e, 0x83ac22];
  const petals = [0xfff5cf, 0xffd476, 0xfff8df, 0xff907c, 0xfffbe3];

  function rose(x: number, z: number, height: number, r: number, angle: number, ink: number) {
    const turn = Math.sin(angle) * 0.96, tilt = 0.7 + 0.33 * Math.sin(angle * 2.3);
    const sx = Math.sin(turn), cz = Math.cos(turn), up = Math.cos(tilt), out = Math.sin(tilt);
    const p = (a: number, scale: number, lift: number): Point => {
      const u = Math.cos(a) * r * scale, v = Math.sin(a) * r * scale;
      const forward = out * lift - up * v;
      return [x + cz * u + sx * forward, height + v * out + lift * up, z - sx * u + cz * forward];
    };
    // Two tapered ribbons meet beneath the cup, visible even from the wall.
    const base: Point = [x - Math.sin(angle) * height * 0.25, 0.01, z - Math.cos(angle) * height * 0.25];
    const disk = p(0, 0, r * 0.36);
    const bend = (dx: number, dz: number): Point => [x - sx * r + dx, height * 0.62, z - cz * r + dz];
    for (const [dx, dz] of [[r * 0.09, 0], [0, r * 0.09]]) {
      const l = bend(-dx, -dz), h = bend(dx, dz);
      plants.triangle(base, l, h, 0x3c702a);
      plants.triangle(l, h, disk, 0x649627);
    }
    const n = 5, spread = tau / n;
    for (let j = 0; j < n; j++) {
      const a = j * spread + angle;
      const curl = r * (0.22 + 0.1 * Math.sin(3 * a));
      const l = p(a - spread / 2, 0.35, r * 0.1), q = p(a + spread / 2, 0.35, r * 0.1);
      const t = p(a - 0.51, 0.75, curl), h = p(a + 0.51, 0.75, curl);
      const left = p(a - 0.3, 0.98, curl), tip = p(a, 1.07, curl - r * 0.08), right = p(a + 0.3, 0.98, curl);
      plants.triangle(l, q, disk, j < 3 ? 0xffbe23 : 0xe58018, 1.15);
      plants.triangle(l, t, q, ink, 0.83);
      plants.triangle(q, t, h, ink, 1.04);
      plants.triangle(t, left, tip, ink, 1.18);
      plants.triangle(t, tip, h, ink, 1.12);
      plants.triangle(h, tip, right, ink, 1.03);
    }
  }

  function bed(x: number, z: number, size: number, flowers: number) {
    shade(x, z, size * 1.63, 0.71);
    const foot: Point = [x, 0.01, z];
    // Keep 52 seed samples before the roses so each bed retains its
    // sequence of cream, gold and coral flowers.
    const phase = random() * tau, arch = random();
    for (let i = 0; i < 10; i++) {
      const a = phase + 2.4 * i + random() * 0.35;
      const reach = size * (0.54 + random() * 0.48);
      const height = size * (1.24 - reach / size * 0.83 + random() * 0.19);
      const width = 0.22 + random() * 0.1;
      const p = (l: number, w: number, h: number): Point => [
        x + Math.sin(a) * reach * l + Math.cos(a) * size * w,
        height * h,
        z + Math.cos(a) * reach * l - Math.sin(a) * size * w,
      ];
      const mid = p(0.51, 0, 1), tip = p(1, Math.sin(a * 3) * 0.08, 0.65 + 0.29 * arch);
      const ink = greens[Math.floor(random() * greens.length)];
      for (const s of [-1, 1]) {
        const edge = p(0.45, s * width, 0.73), rim = p(0.8, s * width * 0.69, 0.87);
        plants.triangle(foot, edge, mid, ink, s < 0 ? 0.76 : 0.49);
        if (i % 5 === 4) {
          plants.triangle(mid, edge, tip, ink, s < 0 ? 1.32 : 0.94);
          continue;
        }
        plants.triangle(mid, edge, rim, ink, s < 0 ? 1.23 : 0.82);
        plants.triangle(mid, rim, tip, ink, s < 0 ? 1.48 : 1.04);
      }
    }
    for (let i = 0; i < flowers; i++) {
      const a = i * 2.4 + phase, r = size * (0.32 + 0.28 * random());
      rose(x + Math.sin(a) * r, z + Math.cos(a) * r,
        size * ((i ? 0.82 : 1.06) + random() * 0.28), size * ((i ? 0.16 : 0.19) + random() * 0.09), a,
        petals[Math.floor(random() * petals.length)]);
    }
  }

  for (const s of [-1, 1]) {
    // Frame the start without planting across the fork, the coins or the
    // practice markings. Taller shrubs grow against stone, away from landings.
    bed(s * 4.35, 19.17, 0.88, 4);
    bed(s * 3.64, 19.54, 0.51, 2);
    bed(s * 4.94, 18.86, 0.63, 1);
    bed(s * 2.06, 17.89, 0.49, 3);
    bed(s * 1.78, 11.73, 0.44, 3);
    bed(s * 1.79, 8.26, 0.45, 2);
    bed(s * 3.47, 9.71 + s * 0.45, 0.47, 2);
    bed(s * 4.73, -11.55, 0.62, 3);
    bed(s * 5.41, -11.61, 0.39, 1);
    bed(s * 12.25, -11.57, 0.67, 3);
  }
  // The wall footing is planted in low drifts with irregular breaks for
  // the tablets, courier crates and the silhouette of each arch.
  for (const s of [-1, 1]) {
    bed(s * 3.48, -11.5, 0.71, 3);
    bed(s * 2.86, -11.29, 0.392, 1);
    bed(s * 10.63, -11.4, 0.65, 2);
    bed(s * 11.31, -11.21, 0.418, 0);
    bed(s * 4.23, 18.86, 0.69, 2);
  }
  bed(-17.04, -12.46, 0.72, 2);
  bed(-21.96, -9.87, 0.55, 2);
  bed(13.3, -4.52, 0.44, 1);
  for (const [x, z, size] of [[-22.55, -9.92, 0.83], [-23.51, -9.97, 0.54], [-14.93, -12.4, 0.65],
    [18.56, -4.87, 0.73], [13.88, -4.88, 0.68], [22.99, -7.94, 0.84], [-9.65, 8.94, 0.57],
    [8.74, 4.64, 0.51], [-5.84, 16.36, 0.48], [6.91, 15.19, 0.59]]) bed(x, z, size, 3);
}

function layPaving() {
  // A second, unlit grayscale brush layer carries only contact and broad
  // dappled shade. The repeatable grass image retains its full blade detail.
  // Collect its strokes while the stones are laid and paint them last, on the
  // first visit only. The stones come out the same whether or not they run.
  const strokes: ((ink: CanvasRenderingContext2D) => void)[] = [];
  function shade(x: number, z: number, radius: number, opacity: number) {
    strokes.push((ink) => {
      const wash = ink.createRadialGradient(x, z, 0, x, z, radius);
      wash.addColorStop(0, "rgba(0,0,0," + opacity + ")");
      wash.addColorStop(1, "rgba(0,0,0,0)");
      ink.fillStyle = wash;
      ink.fillRect(x - radius, z - radius, radius * 2, radius * 2);
    });
  }
  for (const [x, z, r] of [
    [-7, 17, 5.5],
    [6, 15.4, 5.8],
    [10, 12, 6],
    [-7.5, 7, 5],
    [1, 5, 3.8],
    [-12, -3, 6],
    [5, -1, 6],
    [-2, -7, 4],
    [3, 19.5, 5.6],
  ]) {
    shade(x, z, r, 0.41);
    for (let i = 0; i < 16; i++)
      shade(
        x + Math.cos(3.84 * i) * r * 0.62,
        z + Math.sin(i * 9.2) * r * 0.68,
        r * (0.24 + 0.03 * (i % 6)),
        0.18,
      );
  }
  // Anchor the seven plants and the practice masonry to K00. Use the
  // authored footprints so the washes cannot imply a wider landing.
  for (const prop of LEVELS.keep.props) {
    if (prop.k !== "tree" && prop.k !== "bush") continue;
    const r = (prop.k === "tree" ? 0.66 : 0.41) * (prop.s ?? 1);
    shade(prop.x, prop.z, r * 1.55, 0.49);
    shade(prop.x, prop.z, r * 0.7, 0.83);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        dx = Math.sin(a) * r * 0.62,
        dz = Math.cos(a) * r * 0.62;
      shade(prop.x + dx, prop.z + dz, r * 0.43, 0.17);
    }
  }
  for (const { min, max } of LEVELS.keep.solids.slice(1, castleSupport(17))) {
    if (Math.abs(min[1]) > 0.001) continue;
    const w = max[0] - min[0],
      d = max[2] - min[2];
    strokes.push((ink) => {
      for (let n = 1; n <= 6; n++) {
        const r = n * 0.058;
        ink.fillStyle = "rgba(0,0,0," + 0.17 / n + ")";
        ink.beginPath();
        ink.roundRect(min[0] - r, min[2] - r, w + 2 * r, d + 2 * r, r);
        ink.fill();
      }
    });
  }
  const footprints: Array<(x: number, z: number) => boolean> = [];
  let seed = 83241;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const slabs = new Batch(),
    leaves = new Batch(),
    plants = new Batch();
  const palette = [0xdfeeff, 0xcee2fb, 0xe0dfe1, 0xdadfe0, 0xcecedc, 0xeaece6];
  function sprigPlate(p: (u: number, v: number) => Point) {
    const first = leaves.uvs.length;
    const a = p(-0.5, -0.5),
      b = p(0.5, -0.5),
      e = p(-0.5, 0.5),
      f = p(0.5, 0.5);
    leaves.triangle(a, e, f, 0xffffff);
    leaves.triangle(a, f, b, 0xffffff);
    leaves.uvs.splice(first, 12, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
  }
  // Each worn flagstone has its own chipped corners, bevel and dark joint.
  // The thin deck is decorative, with no new support or step up.
  function flag(x: number, z: number, w: number, d: number, a: number, leaf = false, spur = false) {
    const ca = Math.cos(a),
      sa = Math.sin(a);
    const point = (u: number, v: number, y: number): Point => [
      x + u * ca - v * sa,
      y,
      z + u * sa + v * ca,
    ];
    const k = () => 0.54 + random() * 0.36;
    const corners = [
      [-1, -k()],
      [-k(), -1],
      [k(), -1],
      [1, -k()],
      [1, k()],
      [k(), 1],
      [-k(), 1],
      [-1, k()],
    ];
    const col = palette[Math.floor(random() * palette.length)];
    const outside = corners.map(([u, v]) => point((u * w) / 2, (v * d) / 2, 0.001));
    const inside = corners.map(([u, v]) => point(u * (w / 2 - 0.03), v * (d / 2 - 0.028), 0.014));
    footprints.push(
      (u, v) =>
        Math.abs((u - x) * ca + (v - z) * sa) < w / 2 + 0.11 &&
        Math.abs((v - z) * ca - (u - x) * sa) < d / 2 + 0.09,
    );
    // The optional spur can disappear on a return or a live switch.
    // Keep its silhouette out of the permanent lawn contact texture.
    if (!spur) {
      strokes.push((ink) => {
        ink.save();
        ink.shadowColor = "rgba(18,11,6,.75)";
        ink.shadowBlur = 2.6;
        ink.shadowOffsetX = -1.4;
        ink.shadowOffsetY = 1.5;
        ink.fillStyle = "#5a5a5a";
        ink.beginPath();
        for (const p of outside) ink.lineTo(p[0], p[2]);
        ink.closePath();
        ink.fill();
        ink.restore();
      });
    }
    const center = point(0, 0, 0.014);
    const uvStart = slabs.uvs.length;
    const tileX = Math.floor(random() * 3) / 3,
      tileY = random() > 0.5 ? 1 / 6 : 3 / 6;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      slabs.triangle(center, inside[j], inside[i], col, 0.88 + random() * 0.08);
      const tint = i < 3 ? 0xf5f2eb : 0x9e9188;
      slabs.triangle(outside[i], inside[j], outside[j], tint);
      slabs.triangle(outside[i], inside[i], inside[j], tint);
    }
    // Select an individual block face from the limestone painting. Keep
    // the paving inside the edges of its course, away from the mortar.
    for (let i = uvStart; i < slabs.uvs.length; i += 2) {
      const dx = slabs.uvs[i] / 0.65 - x,
        dz = slabs.uvs[i + 1] / 0.65 - z;
      slabs.uvs[i] = tileX + 0.17 + (0.23 * (ca * dx + sa * dz)) / w;
      slabs.uvs[i + 1] = tileY + 0.083 - (0.108 * (ca * dz - sa * dx)) / d;
    }
    if (leaf) {
      // One painted inlay is shared by all the stones. Its tip follows the
      // tangent of the winding path. Keep the plate inside the bevel.
      const p = (u: number, v: number) => point(u * w * 0.84, v * d * 0.84, 0.018);
      sprigPlate(p);
    }
  }
  // Bent rows at arrival run right up to the start of the western sweep.
  for (const [x, z, w, a] of [
    [0.38, 17.3, 0.75, -0.17],
    [0.23, 16.53, 0.98, -0.1],
    [-0.18, 15.75, 1, 0.16],
    [-0.69, 15.07, 1.18, 0.42],
    [-1.33, 14.44, 1.08, 0.53],
    [-1.99, 13.93, 1.19, 0.63],
    [-2.65, 13.37, 1.08, 0.73],
    [-3.11, 12.7, 0.89, 0.86],
  ]) {
    flag(x, z, w, 0.59, -a, z === 15.07 || z === 13.93 || z === 12.7);
    const s = random() > 0.5 ? 1 : -1;
    if (z > 14.5)
      flag(
        x + s * Math.cos(a) * (w / 2 + 0.26),
        z - s * Math.sin(a) * (w / 2 + 0.26),
        0.37 + random() * 0.11,
        0.39 + random() * 0.11,
        -a + 0.11,
      );
  }
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 26;
    const r = 2.89 + 0.03 * Math.sin(3 * a);
    flag(
      r * Math.sin(a),
      10 + r * Math.cos(a),
      0.572 + random() * 0.05,
      0.74 + random() * 0.15,
      -a,
    );
  }
  // Follow the first diagonal past the spring. The next sprig should stay
  // in front of Pip as Smart Follow turns through the west fork.
  const west = new T.CatmullRomCurve3(
    [
      [-3.93, 12.13],
      [-5.85, 10.28],
      [-7.45, 8.18],
      [-7.41, 5.75],
      [-6.43, 3.02],
      [-6.88, 0.5],
      [-7.67, -2],
      [-8, -6.4],
      [-8, -9.1],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  const count = Math.round(west.getLength() / 0.79);
  for (let i = 0; i <= count; i++) {
    const p = west.getPointAt(i / count),
      v = west.getTangentAt(i / count);
    const a = Math.atan2(v.x, -v.z);
    const angle = a + (random() - 0.5) * 0.13;
    const offset = (i % 2 ? -0.16 : 0.16) + (random() - 0.5) * 0.09;
    const w = 0.86 + random() * 0.22;
    flag(
      p.x + offset * Math.cos(a),
      p.z + offset * Math.sin(a),
      w,
      0.636,
      angle,
      i % 4 === 0 || i === 2,
    );
    for (const s of [-1, 1]) {
      if ((i < 7 && s === 1) || (random() < 0.25 && i < count - 4)) continue;
      const dx = s * (w / 2 + 0.35) + offset;
      flag(
        p.x + dx * Math.cos(a),
        p.z + dx * Math.sin(a),
        0.39 + 0.17 * random(),
        0.42 + random() * 0.16,
        angle + (random() - 0.5) * 0.25,
      );
    }
  }
  for (const gate of [0, 8]) {
    for (let i = 0; i < 16; i++) {
      const p = i / 15;
      const x = gate === 0 ? 0 : 8 - 4.5 * p * p;
      flag(
        x + (random() - 0.5) * 0.23,
        -9 + i * 0.995,
        0.7 + 0.38 * random(),
        0.53,
        0.18 * random() - (gate === 0 ? 0 : -0.52 * p),
      );
    }
  }

  // Folded leaves catch the sun on one side and carry a painted cool shadow
  // on the other. Keep the centerline and the jump approaches clear.
  const shoots = [0x66a827, 0x7cba25, 0x9ac834, 0x438928, 0x337939];
  function rosette(x: number, z: number, size: number, n: number) {
    shade(x, z, size * 1.34, 0.8);
    const rootPoint: Point = [x, 0.003, z];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + random() * 0.36;
      const reach = size * (0.52 + random() * 0.55),
        rise = size * (0.35 + random() * 0.55);
      const p = (u: number, v: number, h: number): Point => [
        x + reach * (Math.sin(a) * u + Math.cos(a) * v),
        rise * h,
        z + reach * (Math.cos(a) * u - Math.sin(a) * v),
      ];
      const tip = p(1, 0, 0.54 + 0.25 * random()), mid = p(0.54, 0, 0.97);
      const color = shoots[Math.floor(random() * shoots.length)];
      for (const s of [-1, 1]) {
        const side = p(0.47, 0.19 * s, 0.72), rim = p(0.77, 0.14 * s, 0.82);
        const sun = s === 1 ? 1.24 : 0.9;
        plants.triangle(rootPoint, side, mid, color, 0.67 * sun);
        plants.triangle(side, rim, mid, color, 1.04 * sun);
        plants.triangle(mid, rim, tip, color, 1.3 * sun);
      }
    }
  }
  // Hand-placed clusters along the verge, with young, curled yellow fronds.
  function frond(x: number, z: number, size: number, side: number) {
    const sample = (u: number, h: number, v: number): Point => [
      x + size * side * (u + 0.31 * h * h),
      0.01 + h * size,
      z + v * size,
    ];
    for (let i = 0; i < 6; i++) {
      const h = 0.2 + i * 0.126;
      const a = sample(0, h, 0),
        b = sample(0, h + 0.16, 0);
      plants.triangle(a, sample(0.036, h, 0), b, 0xb1bb4c);
      for (const s of [-1, 1]) {
        const w = (0.25 - 0.02 * i) * s;
        const tip = sample(w, h + 0.16, -0.046);
        const outer = sample(w * 0.51, h + 0.147, -0.032);
        plants.triangle(a, outer, tip, i < 3 ? 0x83ad36 : 0xd7cf54);
        plants.triangle(a, sample(w * 0.54, h + 0.047, 0.02), tip, i < 3 ? 0x669134 : 0xc2ab35);
      }
    }
  }
  for (const [x, z, s] of [
    [-2.32, 16.76, 0.55],
    [2.55, 16.85, 0.69],
    [-2.55, 15.55, 0.51],
    [2.35, 15, 0.52],
    [-1.79, 11.56, 0.36],
    [1.72, 11.65, 0.41],
    [-1.8, 8.31, 0.29],
    [1.81, 8.43, 0.34],
    [-7.34, 11.2, 0.56],
    [-5.77, 5.47, 0.31],
    [-2.3, 5, 0.4],
    [-9.3, -1.52, 0.58],
    [-10.24, -6.3, 0.48],
    [-6, -6.25, 0.45],
    [3.9, 11.85, 0.38],
    [-4.14, -0.06, 0.55],
    [4.6, 6.41, 0.38],
  ]) {
    rosette(x, z, s, 11);
    frond(x, z, s * 1.14, x < 0 ? -1 : 1);
    rosette(x + 0.42, z + 0.11, s * 0.61, 8);
    rosette(x - 0.2, z + 0.3, s * 0.45, 8);
  }
  for (let i = 0; i < 800; i++) {
    const x = random() * 23 - 12,
      z = random() * 26 - 9;
    if (Math.abs(x) < 1.96 && Math.abs(z - 10) < 1.96) continue;
    if (footprints.some((inside) => inside(x + 0.093, z + 0.03))) continue;
    for (let j = 0; j < 4; j++) {
      const u = x + random() * 0.19,
        v = z + random() * 0.07;
      plants.triangle(
        [u, 0, v],
        [u + 0.05, 0.025 + random() * 0.073, v - 0.03],
        [u + 0.04, 0, v + 0.018],
        j % 2 ? 0xabb84d : 0x749940,
      );
    }
  }
  // Finish the original seeded scene first. This connector shares both
  // batches, leaving the jump, the coin and every support intact.
  const originals = leaves.coords.length / 3;
  const stones = slabs.coords.length / 3;
  flag(-1.02, 3.98, 1.7, 1.06, -1.12, true, true);
  flag(-1.94, 3.61, 1.04, 0.68, -1.32, false, true);
  flag(-2.69, 3.4, 0.94, 0.61, -1.41, false, true);
  flag(-3.49, 3.22, 1.13, 0.7, -1.38, true, true);
  flag(-4.29, 3.16, 0.92, 0.61, -1.53, false, true);
  flag(-5.06, 3.18, 0.94, 0.62, -1.62, false, true);
  // Multiplication by one preserves the red contact channel. Green
  // carries foot wear along the dry bend, clear of the wet basin ring.
  strokes.push((ink) => {
    const route = new Path2D("M0.29 17.3Q0 15.62 -2.61 13.39C-5.72 10.87 -8.8 9.2 -7.2 5S-6.9 0.1 -7.66 -2Q-8.12 -4 -8 -9");
    ink.save();
    ink.globalCompositeOperation = "multiply";
    ink.lineCap = "round";
    for (const [width, strength] of [[2.83, 0.063], [2.31, 0.105], [1.86, 0.151], [1.37, 0.258], [0.87, 0.245]]) {
      ink.lineWidth = width;
      ink.strokeStyle = "rgba(255,0,255," + strength + ")";
      ink.stroke(route);
    }
    for (let j = 0; j < 81; j++) {
      const p = west.getPointAt(j / 81);
      const v = (j % 2 ? 1 : -1) * (0.51 + 0.36 * random());
      ink.fillStyle = "rgba(255,0,255,0.13)";
      ink.beginPath();
      ink.ellipse(p.x + v, p.z + v * 0.24, 0.064 + random() * 0.139, 0.109 + random() * 0.184, j, 0, tau);
      ink.fill();
    }
    ink.restore();
  });
  borders(plants, shade);
  function paint(ink: CanvasRenderingContext2D) {
    ink.fillStyle = "white";
    ink.fillRect(0, 0, 1152, 1008);
    ink.scale(24, 24);
    ink.translate(24, 19);
    for (const stroke of strokes) stroke(ink);
  }
  return {
    paint,
    data: { slabs: slabs.vertices(), leaves: leaves.vertices(), plants: plants.vertices(), originals, stones },
  };
}

// A new contact painting needs the same seeded paths and their strokes.
// Keep only the vertex data with the finished canvas, never the paint commands.
type Paving = ReturnType<typeof layPaving>["data"];
const pavingPlans = new WeakMap<HTMLCanvasElement, Paving>();

export function addPaving(
  root: T.Group,
  ramp: T.Texture,
  stone: T.Texture,
) {
  let fresh: Paving | undefined;
  const contacts = painting(ramp, "contacts", 1152, 1008, (ink) => {
    const plan = layPaving();
    plan.paint(ink);
    fresh = plan.data;
  });
  const plan = fresh ?? pavingPlans.get(contacts) ?? layPaving().data;
  pavingPlans.set(contacts, plan);
  const { slabs, leaves, plants, originals, stones } = plan;

  function add(attributes: T.BufferGeometry["attributes"], name: string, material: T.Material) {
    // Every visit controls its own draw ranges. Surface shading also edits
    // the vertex colours in place, so it needs a fresh copy of those.
    const g = mountGeometry(attributes);
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    root.add(mesh);
    return g;
  }
  const paving = add(
    slabs,
    "meadow-paving",
    new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, map: stone }),
  );
  const sprig = picture(ramp, "west-leaves", 384, 256, (c) => {
    const stem = new Path2D("M176 236Q183 153 254 102Q207 158 204 229Z");
    const right = new Path2D(
      "M191 170Q184 58 359 14Q355 178 216 168Q240 119 297 75Q215 107 191 170Z",
    );
    const left = new Path2D("M167 198Q61 194 27 65Q181 77 176 174Q150 130 96 119Q147 156 167 198Z");
    const brass = c.createLinearGradient(60, 0, 310, 200);
    brass.addColorStop(0, "#b67128");
    brass.addColorStop(0.42, "#ffe48d");
    brass.addColorStop(1, "#ab5b1d");
    c.lineJoin = "round";
    for (const path of [stem, left, right]) {
      c.lineWidth = 20;
      c.strokeStyle = "#542f20";
      c.stroke(path);
      c.lineWidth = 10;
      c.strokeStyle = brass;
      c.stroke(path);
      c.fillStyle = path === stem ? brass : "#125249";
      c.fill(path);
    }
    c.fillStyle = "#4d9360";
    c.fill(
      new Path2D("M201 147Q219 60 344 26Q248 81 201 147M163 159Q116 112 42 78Q155 99 163 159"),
    );
    c.fillStyle = "#9bb75f";
    c.fill(new Path2D("M240 155Q313 136 345 47Q331 153 240 155"));
  });
  const enamel = new T.MeshToonMaterial({ gradientMap: ramp, map: sprig, alphaTest: 0.36 });
  const trail = add(leaves, "west-leaves", enamel);
  add(
    plants,
    "courtyard-plants",
    new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, side: T.DoubleSide }),
  );
  paving.setDrawRange(0, stones);
  trail.setDrawRange(0, originals);
  return {
    shade: new T.CanvasTexture(contacts),
    showLeaf(show: boolean, worn = false) {
      enamel.emissive.setRGB(worn ? 0.031 : 0, worn ? 0.047 : 0, worn ? 0.008 : 0);
      paving.setDrawRange(0, show ? paving.attributes.position.count : stones);
      trail.setDrawRange(0, show ? trail.attributes.position.count : originals);
    },
  };
}

const bladeGrade = `
      vec3 blade=diffuseColor.rgb;
      float light=dot(blade,vec3(.23,.66,.11));`;

// The castle's extra grass has K00's blades and grade, without its contact map.
export function shadeTurf(ground: T.MeshToonMaterial) {
  ground.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
      #include <map_fragment>${bladeGrade}
      diffuseColor.rgb = mix(blade,vec3(light),.095)*vec3(.78,1.02,.69);
    `,
    );
  };
  ground.customProgramCacheKey = () => "skykeep-turf";
  ground.needsUpdate = true;
}

export function shadeLawn(ground: T.MeshToonMaterial, contacts: T.Texture, castle = false) {
  ground.onBeforeCompile = (shader) => {
    shader.uniforms.contactMap = { value: contacts };
    shader.vertexShader =
      "varying vec2 courtUv;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\ncourtUv=vec2((position.x+24.)/48.,(23.-position.z)/42.);",
      );
    shader.fragmentShader =
      "uniform sampler2D contactMap; varying vec2 courtUv;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>${bladeGrade}
      float shade=texture2D(contactMap,courtUv).r;${castle ? `
      // One broad dapple runs off the south edge. Let it fade out where the grass goes on.
      shade=mix(1.,shade,smoothstep(0.,.036,courtUv.y));` : ""}
      vec3 turf = mix(blade,vec3(light),.095)*vec3(.78,1.02,.69);
      diffuseColor.rgb = turf * mix(vec3(.085,.17,.34),vec3(1.),shade);
    `,
      );
  };
  ground.customProgramCacheKey = () => castle ? "skykeep-grass/castle" : "skykeep-grass";
  // The fallback may already have compiled while the textures were in flight.
  ground.needsUpdate = true;
}
