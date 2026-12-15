import * as T from "three";
import { RESTORE_FACADE } from "@/game/catalog";
import type { RestoredCourt } from "@/game/restoration";

type Point = [number, number];
function embroidery() {
  const positions: number[] = [], colors: number[] = [];
  const color = new T.Color();
  const triangle = (a: Point, b: Point, c: Point, rgb: number) => {
    color.setHex(rgb);
    for (const [x, y] of [a, b, c]) {
      positions.push(x, y, 0);
      colors.push(color.r, color.g, color.b);
    }
  };
  const rect = (x: number, y: number, w: number, h: number, tint: number) => {
    triangle([x, y], [x, y - h], [x + w, y - h], tint);
    triangle([x, y], [x + w, y], [x + w, y - h], tint);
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

function pennants() {
  const { triangle, rect, finish } = embroidery();
  const gold = 0xf5ba53;
  rect(-0.62, 0, 1.24, 0.075, gold);
  for (const side of [-1, 1]) {
    const edge = 0.47 * side;
    rect(0, -0.075, edge, 1.44, side > 0 ? 0x0c4d5e : 0x147779);
    triangle([0, -1.515], [edge, -1.515], [0, -1.96], side > 0 ? 0x123f54 : 0x146673);
    rect(0.413 * side, -0.075, 0.039 * side, 1.44, gold);
    triangle([0.452 * side, -1.515], [0.413 * side, -1.515], [0, -1.913], gold);
    for (const end of [-1, 1]) {
      const tip: Point = [0, -0.84 + end * 0.51];
      const notch: Point = [0.098 * side, -0.84 + end * 0.091];
      const center: Point = [0, -0.84];
      triangle(center, notch, tip, side === end ? 0xffe4a7 : gold);
      triangle(center, notch, [0.343 * side, -0.84], side !== end ? 0xffe4a7 : gold);
    }
  }
  return finish("courtyard-pennants", 3);
}

// The current campaign has no finale. A later manifest can light this
// crown and skyline independently, even with gaps in the collection.
function restoredSky(root: T.Group, facade: T.Group) {
  const crown = embroidery();
  crown.rect(-0.38, 7.19, 0.76, 0.085, 0xffb24a);
  for (const x of [-0.26, 0, 0.26]) {
    crown.triangle([x - 0.12, 7.19], [x + 0.12, 7.19], [x * 1.57, x ? 7.48 : 7.66], 0xffef9a);
  }
  const crest = crown.finish("finale-crown", 1);
  crest.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, RESTORE_FACADE.facadeZ + 0.19));
  crest.count = 1;
  facade.add(crest);
  const stars = embroidery();
  for (const [x, y] of [[0, 2.1], [-3, 1], [2.7, 1], [5.8, 3.5], [6.3, 1.5], [-5.2, 3.2], [-6.1, 1.6]]) {
    for (const side of [-1, 1]) {
      stars.triangle([x - 0.24, y], [x, y + side * 0.41], [x + 0.24, y], 0xfffada);
    }
  }
  const sky = stars.finish("finale-constellations", 2);
  for (const [i, x] of [-23, 23].entries()) sky.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 16, -49));
  sky.count = 2;
  sky.material.fog = false;
  root.add(sky);
  return { crest, sky };
}

export function courtTrim(root: T.Group, facade: T.Group) {
  const stitches = embroidery();
  for (const sign of [-1, 1]) {
    stitches.triangle([0, 0.125], [sign * 0.11, 0], [0, -0.125], sign > 0 ? 0xffefaf : 0xfab84c);
  }
  const gems = stitches.finish("courtyard-inlay", 10);
  const band = embroidery();
  for (const y of [3.35, 5.63]) band.rect(-3.42, y, 6.84, 0.078, 0xffd26a);
  for (const x of [-3.42, 3.34]) band.rect(x, 5.63, 0.08, 2.31, 0xffd26a);
  const border = band.finish("collection-frame", 1);
  const pose = new T.Matrix4();
  const z = RESTORE_FACADE.facadeZ + 0.105;
  border.setMatrixAt(0, pose.makeTranslation(0, 0, z));
  border.count = 1;
  facade.add(gems, border);
  for (let i = 0; i < 10; i++) {
    gems.setMatrixAt(i, pose.makeTranslation((i % 2 ? -1 : 1) * (0.8 + 0.54 * Math.floor(i / 2)), 5.89, z));
  }

  const rails = [[16.2, 9.79, -5.19, 1.67], [-4.12, 5.49, -11.72, 1.13], [4.12, 5.49, -11.72, 1.13]];
  let cloth: ReturnType<typeof pennants> | undefined;
  let victory: ReturnType<typeof restoredSky> | undefined;
  let previous: RestoredCourt | undefined, from = 0, opened = -Infinity;
  return (court: RestoredCourt, time: number, still: boolean) => {
    if (previous !== court) {
      from = previous?.banners ?? court.banners;
      opened = !still && court.banners > from ? time : -Infinity;
      previous = court;
      gems.count = Math.round(10 * court.glow);
      border.visible = court.complete;
      if (court.finale) victory ??= restoredSky(root, facade);
      if (victory) victory.crest.visible = victory.sky.visible = court.finale;
      if (court.banners && !cloth) {
        cloth = pennants();
        root.add(cloth);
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
}
