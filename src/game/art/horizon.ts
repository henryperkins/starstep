import * as T from "three";
import type { CourseId } from "@/game/levels";
import { seedStream } from "@/game/presentation";

// Watercolour cut-outs painted back to front in a single draw. All distances
// are well beyond the route. The unlit tints already include aerial perspective.
export function landscape(course: CourseId, high: boolean) {
  const { sin, cos, PI } = Math;
  const random = seedStream(887);
  const xyz: number[] = [], rgba: number[] = [], faces: number[] = [];
  const ember = course === "ember", isles = course === "clouds", crown = course === "crown";
  const center = crown ? -25 : isles || ember ? -16 : 0;
  const fog = new T.Color(crown ? 0xffdec6 : ember ? 0xffbd86 : isles ? 0xc5e2ff : 0xe2f6db);
  const light = new T.Color(crown ? 0xffdfbe : ember ? 0xffc18b : 0xfff6d8);
  const brush = new T.Color();
  const count = high ? 320 : 224;

  // Draw on a cylinder. Each pair of rows can have a broken, independently
  // painted edge. Share the last column with the first to hide the seam.
  function point(a: number, r: number, h: number, ink: T.Color, alpha: number) {
    xyz.push(sin(a) * r, h * r, center - cos(a) * r);
    rgba.push(ink.r, ink.g, ink.b, alpha);
    return xyz.length / 3 - 1;
  }
  function quad(a: number, b: number, c: number, d: number) {
    faces.push(a, b, c, c, b, d);
  }
  function ridge(r: number, color: number, height: (a: number) => number, distant = false) {
    const base = xyz.length / 3;
    const ink = new T.Color(color);
    const step = 2 * PI / count;
    for (let i = 0; i < count; ++i) {
      const a = i * step, y = height(a);
      const slope = (height(a + step) - height(a - step)) / step;
      const sun = T.MathUtils.clamp(0.12 + slope * cos(a + 0.4) * 0.24, 0, 0.51);
      const snow = distant && !ember && !isles ? T.MathUtils.smoothstep(y, 0.076, 0.15) : 0;
      const edge = point(a, r, y, brush.copy(ink).lerp(light, snow * (0.52 + sun * 0.64) + 0.12 * sun), 0.92);
      point(a, r, y - 0.003 - snow * (0.007 + 0.031 * random()), brush, 0.85);
      point(a, r, y - 0.039 - 0.058 * random(), brush.copy(ink).lerp(light, sun * 0.72), 0.89);
      point(a, r, -0.41, fog, 0);
      const next = base + (i + 1) % count * 4;
      for (let j = 0; j < 3; j++) quad(edge + j, edge + j + 1, next + j, next + j + 1);
    }
  }

  // Scalloped banks of cloud. The pale edge is narrow at the sides and
  // opens into a broad sunlit cap on the highest lobe.
  function cloud(a: number, radius: number, y: number, width: number, lift: number) {
    const white = new T.Color(crown ? 0xfff1d5 : isles ? 0xfffcfa : 0xfff6dc);
    const shadow = new T.Color(crown ? 0xc1a5c2 : isles ? 0xb6caf4 : 0xb1d2ea);
    for (let i = 0; i <= 28; i++) {
      const t = i / 14 - 1;
      const lobe = (x: number, w: number, h: number) =>
        h * Math.sqrt(Math.max(0, 1 - ((t - x) / w) ** 2));
      const shape = Math.max(lobe(-0.61, 0.39, 0.35), lobe(-0.14, 0.48, 1),
        lobe(0.29, 0.38, 0.68), lobe(0.57, 0.43, 0.32));
      const angle = a + t * width;
      const alpha = (1 - Math.abs(t) ** 3) * (isles ? 0.95 : 0.87);
      const top = point(angle, radius, y + lift * shape, white, alpha);
      point(angle, radius, y + lift * (shape * 0.28 - 0.02), shadow, alpha * 0.93);
      point(angle, radius, y - lift * 0.32, white, 0);
      if (i) {
        quad(top - 3, top - 2, top, top + 1);
        quad(top - 2, top - 1, top + 1, top + 2);
      }
    }
  }

  if (!ember) {
    for (let i = 0; i < (high ? 16 : 11); i++) {
      cloud(i * 2.4 + 0.38, 133, 0.018 + random() * 0.21, 0.11 + random() * 0.23, 0.042 + random() * 0.074);
    }
  }
  if (crown) {
    // Bare peaks above the tree line. Leave a quiet patch of dawn behind
    // the compass at the summit, looking north through its open dial.
    ridge(124, 0xb492ad, a => {
      const valley = T.MathUtils.smoothstep(1 - cos(a), 0.01, 0.11);
      const peaks = 1 - Math.abs(sin(a * 8 + 1.15 + sin(3 * a)));
      return -0.022 + valley * (0.178 * peaks + 0.021 * cos(23 * a) + 0.011 * sin(43 * a));
    }, true);
    ridge(109, 0x897faa, a => -0.072 + 0.033 * sin(5 * a) + 0.019 * cos(17 * a));
    for (let i = 0; i < 18; i++) {
      cloud(i * 2.4, 88, -0.16 - random() * 0.08, 0.38 + 0.24 * random(), 0.12 + 0.036 * random());
    }
  } else if (isles) {
    // Drifting cloud sea below the playable brass rims. Taper the distant
    // hanging rocks to points, without walkable caps or reward colours.
    ridge(119, 0xabc2ee, a => -0.08 + 0.041 * sin(5 * a) + 0.015 * cos(29 * a));
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + 0.31, y = 0.17 * random() - 0.05;
      const w = 0.028 + 0.05 * random();
      // Each hanging crag has a broken, mossy silhouette. The underside
      // dissolves into mist behind a cloud running through the rock.
      const rock = (x: number, h: number, color: number, opacity: number) =>
        point(a + x * w, 98, y + h * w, brush.setHex(color), opacity);
      for (let j = 0; j <= 12; j++) {
        const t = j / 6 - 1;
        const moss = (1 - t * t) * (0.23 + 0.08 * sin(i + j)) - t * 0.12;
        const shade = Math.sin(i + j * 2.5);
        const p = rock(t, moss, 0xa7d7c4, 0.84);
        rock(t, moss - 0.13 - 0.07 * shade, 0x659daf, 0.77);
        rock(t * 0.82, -0.48 + 0.11 * shade, shade > 0 ? 0x829fc9 : 0x627cac, 0.78);
        rock(t * 0.64, -0.63 - (1 - Math.abs(t)) * (0.54 + 0.37 * cos(i + j * 4)), 0x7695c1, 0.18);
        if (j) for (let k = 0; k < 3; k++) quad(p + k - 4, p + k - 3, p + k, p + k + 1);
      }
      for (let j = 0; j < 6; j++) {
        const t = -0.67 + 0.19 * j;
        const p = rock(t - 0.11, 0.14, 0x5b95ab, 0.83);
        rock(t, 0.46 + 0.18 * cos(i + j * 4), 0x699cb7, 0.74);
        rock(t + 0.11, 0.12, 0x5b95ab, 0.83);
        faces.push(p, p + 1, p + 2);
      }
      cloud(a + 0.013, 95, y - w * 0.53, w * 1.53, w * 0.27);
    }
    for (let i = 0; i < 15; i++) cloud(i * 2.4, 81, -0.14 - random() * 0.10, 0.44, 0.13);
  } else {
    const phase = course === "meadow" ? 2.5 : 0;
    ridge(124, ember ? 0x945060 : 0x7799c4, a => {
      const peaks = 1 - Math.abs(sin(7 * a + phase + 0.7 * sin(a * 3)));
      return 0.026 + 0.117 * peaks + 0.028 * cos(13 * a) + 0.014 * sin(31 * a) + 0.004 * cos(65 * a);
    }, true);
    ridge(102, ember ? 0x6d4054 : 0x5b98ae, a =>
      0.009 + 0.043 * sin(4 * a + phase + 2) + 0.023 * cos(12 * a) + 0.008 * sin(33 * a));
    const near = (a: number) => -0.054 + 0.033 * cos(7 * a + phase) + 0.015 * sin(15 * a);
    ridge(83, ember ? 0x492f45 : 0x4f9088, near);
    // Clusters of dark firs across the high pastures, jagged basalt at Ember.
    const dark = new T.Color(ember ? 0x523648 : 0x4c8982);
    for (let i = 0; i < (high ? 58 : 36); i++) {
      const start = i * 2.4;
      for (let j = 0; j < 6; j++) {
        const a = start + j * 0.012, h = 0.009 + random() * (ember ? 0.07 : 0.025);
        const y = near(a), w = h * (ember ? 0.44 : 0.24);
        const root = point(a - w, 82, y - 0.006, dark, 0.45);
        point(a, 82, y + h, dark, 0.68);
        point(a + w, 82, y - 0.006, dark, 0.48);
        faces.push(root, root + 1, root + 2);
        if (!ember) {
          const bough = point(a - w * 0.87, 82, y + h * 0.33, dark, 0.57);
          point(a + w * 0.87, 82, y + h * 0.33, dark, 0.57);
          faces.push(bough, root + 1, bough + 1);
        }
      }
    }
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("color", new T.Uint8BufferAttribute(rgba.map(c => Math.round(c * 255)), 4, true));
  geometry.setIndex(faces);
  const material = new T.MeshBasicMaterial({
    transparent: true, side: T.DoubleSide, vertexColors: true, depthWrite: false, fog: false,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geometry, material);
  mesh.renderOrder = -10;
  mesh.name = course + "-distant-ridges";
  return mesh;
}
