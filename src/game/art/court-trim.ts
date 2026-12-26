import * as T from "three";
import { M3_FACADE, type FacadeLayout } from "@/game/catalog";
import type { RestoredCourt, SealSurround } from "@/game/restoration";
import { constellationProgress } from "@/game/victory";
import { constellationFit, hangStars, knots, outlineWings, splitWings, starThread } from "@/game/art/home-sky";

type Point = [number, number];
function embroidery() {
  const positions: number[] = [], colors: number[] = [];
  const color = new T.Color();
  const triangle = (a: Point, b: Point, c: Point, rgb: number, depth = 0) => {
    color.setHex(rgb);
    for (const [x, y] of [a, b, c]) {
      positions.push(x, y, depth);
      colors.push(color.r, color.g, color.b);
    }
  };
  const rect = (x: number, y: number, w: number, h: number, tint: number, depth = 0) => {
    triangle([x, y], [x, y - h], [x + w, y - h], tint, depth);
    triangle([x, y], [x + w, y], [x + w, y - h], tint, depth);
  };
  const finish = (name: string, count: number) => {
    const cloth = new T.BufferGeometry();
    cloth.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    cloth.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mesh = new T.InstancedMesh(cloth,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), count);
    mesh.frustumCulled = false;
    mesh.name = name;
    mesh.count = 0;
    return mesh;
  };
  return { triangle, rect, finish };
}

// Split a convex shape along a level line, in winding order.
function halves(shape: Point[], y: number) {
  const above: Point[] = [], below: Point[] = [];
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length];
    if (a[1] >= y) above.push(a);
    if (a[1] <= y) below.push(a);
    if ((a[1] - y) * (b[1] - y) >= 0) return;
    const p: Point = [a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y];
    above.push(p);
    below.push(p);
  });
  return [above, below];
}

// Cut a flat drawing at even heights so it can bend. Every layer folds along
// the same lines, which keeps the stitching on the fabric beneath it.
function banded(flat: T.BufferGeometry, step: number) {
  const { position, color } = flat.attributes;
  const xyz: number[] = [], rgb: number[] = [];
  for (let i = 0; i < position.count; i += 3) {
    let rest = [0, 1, 2].map((k): Point => [position.getX(i + k), position.getY(i + k)]);
    const heights = rest.map(p => p[1]), bottom = Math.min(...heights);
    for (let y = (Math.ceil(Math.max(...heights) / step - 1e-6) - 1) * step; rest.length; y -= step) {
      const [band, below] = y <= bottom + 1e-6 ? [rest, []] : halves(rest, y);
      for (let j = 2; j < band.length; j++) for (const [u, v] of [band[0], band[j - 1], band[j]]) {
        xyz.push(u, v, position.getZ(i));
        rgb.push(color.getX(i), color.getY(i), color.getZ(i));
      }
      rest = below;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  return g;
}

function pennants(raised: boolean) {
  const { triangle, rect, finish } = embroidery();
  const gold = 0xf5ba53;
  const stitch = raised ? 0.012 : 0;
  rect(-0.62, 0, 1.24, 0.075, gold);
  for (const side of [-1, 1]) {
    const edge = 0.47 * side;
    rect(0, -0.075, edge, 1.44, side > 0 ? 0x0c4d5e : 0x147779);
    triangle([0, -1.515], [edge, -1.515], [0, -1.96], side > 0 ? 0x123f54 : 0x146673);
    rect(0.413 * side, -0.075, 0.039 * side, 1.44, gold, stitch);
    triangle([0.452 * side, -1.515], [0.413 * side, -1.515], [0, -1.913], gold, stitch);
    for (const end of [-1, 1]) {
      const tip: Point = [0, -0.84 + end * 0.51];
      const notch: Point = [0.098 * side, -0.84 + end * 0.091];
      const center: Point = [0, -0.84];
      triangle(center, notch, tip, side === end ? 0xffe4a7 : gold, stitch);
      triangle(center, notch, [0.343 * side, -0.84], side !== end ? 0xffe4a7 : gold, stitch);
    }
  }
  return finish("courtyard-pennants", 3);
}

/** Geometry for the illustrated ending while the model loads or if it fails.
 * Each wing has the same eight points as the illustrated sky. */
export function simpleRegalia(root: T.Group, facade: T.Group, layout: FacadeLayout) {
  const crest = new T.Group(), sky = new T.Group();
  crest.name = "finale-crown";
  sky.name = "finale-constellations";
  crest.position.set(...layout.beacon);
  facade.add(crest);
  root.add(sky);
  const crown = embroidery();
  crown.rect(-0.38, 0.89, 0.76, 0.085, 0xffb24a);
  for (const x of [-0.26, 0, 0.26]) {
    crown.triangle([x - 0.12, 0.89], [x + 0.12, 0.89], [x * 1.57, x ? 1.18 : 1.36], 0xffef9a);
  }
  const badge = crown.finish("crown-outline", 1);
  badge.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, 0.19));
  badge.count = 1;
  crest.add(badge);
  const stars = embroidery();
  for (const side of [-1, 1]) {
    stars.triangle([-0.63, 0], [0, side], [0.63, 0], 0xfffada);
  }
  const points = knots;
  const outline = stars.finish("star-outline", 2 * points.length);
  const pose = new T.Matrix4();
  for (const [x, y, r] of points) {
    for (const sign of [-1, 1]) outline.setMatrixAt(outline.count++, pose.makeScale(r, r, 1).setPosition(sign * x, y, -32));
  }
  const spread = splitWings(outline.material);
  outline.onBeforeRender = (_renderer, _scene, camera) => {
    spread(camera);
    const reach = 18 * constellationProgress(camera);
    let n = 0;
    while (n < points.length && points[n][0] <= reach) n++;
    outline.count = 2 * n;
  };
  outline.material.fog = false;
  sky.add(outline);
  return { crest, sky, badge, outline };
}

function restoredSky(root: T.Group, facade: T.Group, layout: FacadeLayout, register?: (parts: T.Object3D[]) => void) {
  const { crest, sky, badge, outline } = simpleRegalia(root, facade, layout);
  const abort = new AbortController();
  let light: ((phase: number) => void) | undefined;
  let thread: ReturnType<typeof starThread> | undefined;
  let wings: ReturnType<typeof outlineWings> | undefined;
  if (register) {
    register([badge]);
    void import("./restored-sky").then(async ({ installRegalia }) => {
      light = await installRegalia(crest, sky, register, abort.signal);
      badge.visible = outline.visible = false;
    }).catch((error) => {
      if (!abort.signal.aborted) console.warn("Using the simple Skykeep crown", error);
    });
  }
  function frame(camera: T.PerspectiveCamera, stars: boolean, echo: boolean, castle?: boolean) {
    hangStars(sky, stars ? constellationFit(camera.aspect) : 1, castle, camera, stars);
    if (stars && !thread) {
      thread = starThread();
      sky.add(thread);
    }
    if (stars && badge.visible && !wings) {
      wings = outlineWings();
      crest.add(wings);
      register?.([wings]);
    }
    if (thread) thread.visible = stars;
    if (wings) wings.visible = stars && badge.visible;
    light?.(echo ? Math.min(1, constellationProgress(camera) * 2.32) : -1);
  }
  return { crest, sky, frame, dispose: () => abort.abort() };
}

export function courtTrim(
  root: T.Group, facade: T.Group, layout: FacadeLayout = M3_FACADE,
  frame?: SealSurround, register?: (parts: T.Object3D[]) => void,
) {
  const stitches = embroidery();
  for (const sign of [-1, 1]) {
    stitches.triangle([0, 0.08], [sign * 0.071, 0], [0, -0.08], sign > 0 ? 0xffefaf : 0xfab84c);
  }
  const gems = stitches.finish("courtyard-inlay", 10);
  const band = embroidery();
  const { top, bottom, half, pier } = frame ?? { top: 5.63, bottom: 3.35, half: 3.42, pier: 4.12 };
  for (const y of [bottom, top]) band.rect(-half, y, 2 * half, 0.078, 0xffd26a);
  for (const x of [-half, half - 0.08]) band.rect(x, top, 0.08, frame ? top - bottom + 0.078 : 2.31, 0xffd26a);
  const border = band.finish("collection-frame", 1);
  const pose = new T.Matrix4();
  const z = layout.facadeZ + 0.105;
  border.setMatrixAt(0, pose.makeTranslation(0, 0, z));
  border.count = 1;
  facade.add(gems, border);
  if (frame) register?.([gems, border]);
  const space = frame ? (half - 1.2) / 4 : 0.54;
  for (let i = 0; i < 10; i++) {
    gems.setMatrixAt(i, pose.makeTranslation((i % 2 ? -1 : 1) * (0.8 + space * Math.floor(i / 2)), top + 0.26, z));
  }

  const tower = [16.2, 9.79, -5.19, 1.67];
  const pair = [-pier, pier].map(x => [x, top - 0.14, layout.facadeZ + 0.16, 1.13]);
  const rails = frame ? [...pair, tower] : [tower, ...pair];
  let cloth: ReturnType<typeof pennants> | undefined;
  let flat: T.BufferGeometry | undefined, bent: T.BufferGeometry | undefined;
  let victory: ReturnType<typeof restoredSky> | undefined;
  let previous: RestoredCourt | undefined, from = 0, opened = -Infinity;
  const hang = (court: RestoredCourt, time: number, still: boolean) => {
    if (previous !== court) {
      from = previous?.banners ?? court.banners;
      opened = !still && court.banners > from ? time : -Infinity;
      previous = court;
      gems.count = Math.round(10 * court.glow);
      border.visible = court.complete;
      if (court.finale) victory ??= restoredSky(root, facade, layout, register);
      if (victory) victory.crest.visible = victory.sky.visible = court.finale;
      if (court.banners && !cloth) {
        cloth = pennants(!!frame);
        flat = cloth.geometry;
        root.add(cloth);
        if (frame) register?.([cloth]);
      }
    } else if (opened === -Infinity) return;
    if (!cloth) return;
    const amount = still ? 1 : T.MathUtils.smoothstep(time - opened, 0, 0.56);
    cloth.count = court.banners;
    for (let i = 0; i < cloth.count; i++) {
      const [x, y, z, size] = rails[i];
      pose.makeScale(size, size * (i < from ? 1 : 0.25 + 0.75 * amount), 1);
      cloth.setMatrixAt(i, pose.setPosition(x, y, z));
    }
    cloth.instanceMatrix.needsUpdate = true;
    if (amount === 1) opened = -Infinity;
  };
  // Bending cloth is cut into bands. The earlier view keeps the original.
  const show = (court: RestoredCourt, time: number, still: boolean, bends = false) => {
    hang(court, time, still);
    if (cloth && flat) cloth.geometry = bends ? bent ??= banded(flat, 0.245) : flat;
  };
  return Object.assign(show, {
    frame(camera: T.PerspectiveCamera, stars: boolean, echo: boolean, castle?: boolean) {
      if (victory?.crest.visible) victory.frame(camera, stars, echo, castle);
    },
    dispose() {
      victory?.dispose();
      if (cloth && flat) cloth.geometry = flat;
      bent?.dispose();
      bent = undefined;
    },
  });
}
