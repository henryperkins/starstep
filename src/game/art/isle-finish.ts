import * as T from "three";
import type { Level, Solid } from "@/game/levels";
import { hewn } from "@/game/art/quarry";
import { Inlay, turn } from "@/game/art/inlay";
import { edges } from "@/game/art/terraces";
import { hangingStone, skyRib } from "@/game/art/cloud-vault";
import { astrolabe } from "@/game/art/astrolabe";
import { cirrus } from "@/game/art/observatory";
import { cloudWash } from "@/game/art/billows";
import { streaming } from "@/game/art/cloud-roll";

const navy = 0x253b5c, ink = 0x2e5774, spray = 0x75c7c7, chalk = 0xf6f0d4;
const oil = 0x694637, metal = 0xbc8136, sun = 0xfcd67b;
const { PI } = Math;

// Paint the upper brass and the return on the slate, exactly flush with
// each outer edge. The movable shuttle gets a paired sweep around the
// ends instead of a stationary floor emblem.
function wing(b: Inlay, x: number, y: number, length: number, scale: number) {
  const s = scale;
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) {
    const v = y + (i - 1) * 0.132 * s;
    const a = x + k * (0.35 + 0.09 * i) * s, end = x + k * length * (0.5 + 0.25 * i);
    b.quad([a, v - 0.058 * s, 0], [end - k * 0.15, v - 0.015 * s, 0],
      [end, v + 0.066 * s, 0], [a + k * 0.045, v + 0.058 * s, 0], i ? metal : ink, i ? sun : spray);
  }
  b.rim(x, y, 0, 0.39 * s, 0, navy, 12, 0, turn, 0, ink);
  b.rim(x, y, 0.296 * s, 0.346 * s, 0, sun, 12, 0, turn, 0, metal);
  b.rim(x, y, 0.137 * s, 0.199 * s, 0, chalk, 10, 0, turn, 0, sun);
  b.quad([x - 0.3 * s, y - 0.14 * s, 0], [x + 0.32 * s, y + 0.07 * s, 0],
    [x + 0.3 * s, y + 0.14 * s, 0], [x - 0.32 * s, y - 0.07 * s, 0], spray, chalk);
}

// A low carved tide mark replaces square corner straps on the fixed
// islands. The tapered curls stay on the dark underside of the slate.
function tideLine(b: Inlay, w: number, h: number, cuts = 6) {
  const n = Math.max(2, Math.floor(w / 2.88)), width = w / n;
  const base = -h + 0.14;
  const point = (j: number, i: number, edge: boolean): [number, number, number] => {
    const t = i / 4;
    const swell = (j % 2 === 0 ? 0.164 : 0.131) * h;
    return [-w / 2 + (j + t) * width, edge ? base + Math.sin(t * PI) * swell : -h, 0];
  };
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < 4; i++) {
      b.quad(point(j, i, false), point(j, i + 1, false), point(j, i + 1, true),
        point(j, i, true), 0x23324f, 0x425d7c);
    }
    const x = -w / 2 + width * (j + 0.5);
    b.rim(x, base + 0.033, 0.196, 0.255, 0, 0x6a879a, cuts, 0.1, PI * 1.08);
  }
}

function fascia(b: Inlay, solid: Solid) {
  const shuttle = !!solid.move;
  edges(b, solid, (brush, w, h) => {
    const cut = shuttle ? 0.38 : Math.min(0.344, h * 0.12);
    brush.rect(0, -cut / 2, w, cut, 0, ink, navy);
    brush.rect(0, -0.089, w, 0.121, 0, shuttle ? 0xe7a645 : metal, sun);
    brush.rect(0, -0.031, w, 0.045, 0, sun, chalk);
    brush.rect(0, -cut + 0.036, w, 0.051, 0, ink, shuttle ? spray : 0x88a3b3);
    brush.rect(0, -h + 0.074, w, 0.09, 0, navy, ink);
    if (!shuttle) tideLine(brush, w, h);
    for (const q of [-1, 1]) {
      const post = q * (w * 0.5 - 0.31);
      if (!shuttle) {
        const y = -cut - 0.427, s = Math.sign(post);
        brush.quad([post - 0.124, -0.033, 0], [post + 0.124, -0.033, 0],
          [post + 0.087, y + 0.123, 0], [post - 0.087, y + 0.123, 0], navy, ink);
        brush.jewel(post, y + 0.123, 0.124, 0.177, 0, sun, oil);
        brush.jewel(post, y + 0.145, 0.059, 0.085, 0, chalk, spray);
        brush.tri([post - 0.123 * s, -cut, 0], [post - 0.681 * s, -cut, 0],
          [post - 0.123 * s, -cut - 0.18, 0], metal, sun, oil);
        continue;
      }
      brush.rect(post, -h / 2, 0.324, h, 0, navy, ink);
      for (const k of [-1, 1]) {
        brush.rect(post + k * 0.126, -h / 2, 0.042, h, 0, oil, sun);
        brush.rect(post + k * 0.049, -h * 0.49, 0.026, h * 0.59, 0, ink, spray);
      }
      for (const y of [-0.126, -h + 0.135]) {
        brush.rect(post, y, 0.39, 0.231, 0, oil, sun);
        brush.jewel(post, y, 0.074, 0.094, 0, chalk, metal);
      }
      // Bands wrap the real side only. No lip or plate spans a gap.
      for (const dir of [1, -1]) {
        const x0 = post - q * 0.14, x = post - q * 0.59;
        const y = dir === 1 ? -h + 0.07 : -0.157;
        brush.quad([x0, y, 0], [x, y, 0], [x - 0.15 * q, y + dir * 0.063, 0],
          [x0, y + dir * 0.267, 0], oil, metal);
      }
      if (shuttle) for (const a of [0.57, 0.88, 1.19]) {
        const y = -0.71;
        for (const v of [-1, 1]) brush.quad([q * a, y, 0], [q * (a + 0.155), y, 0],
          [q * (a - 0.045), y + v * 0.202, 0], [q * (a - 0.18), y + v * 0.202, 0], chalk, spray);
      }
    }
    if (!shuttle) wing(brush, 0, -h * 0.47, Math.min(2.67, w * 0.37), Math.min(h * 0.416, 1.04));
    else {
      brush.jewel(0, -0.705, 0.341, 0.324, 0, navy, ink);
      brush.jewel(0, -0.705, 0.177, 0.194, 0, sun, metal);
    }
  });
}

function corner(b: Inlay, x: number, y: number, dx: number, dy: number, move: boolean) {
  const a = dx > 0 ? (dy > 0 ? 0 : -PI / 2) : dy > 0 ? PI / 2 : PI;
  const r = move ? 0.762 : 0.714;
  const circle = (s: number, e: number, color: number) =>
    b.rim(x, y, s * r, e * r, 0, color, 6, a, PI / 2);
  circle(0, 0.789, ink);
  circle(0.189, 0.245, sun);
  circle(0.708, 0.834, metal);
  circle(0.781, 0.856, sun);
  circle(0.925, 1, 0x86a7b2);
  for (let i = 0; i < 5; i++) {
    const d = a + (i + 0.5) * PI / 10;
    const at = (radius: number, angle = d): [number, number, number] =>
      [x + Math.cos(angle) * r * radius, y + Math.sin(angle) * r * radius, 0];
    b.tri(at(0.275), at(0.617, d - 0.102), at(0.617, d + 0.102), ink, spray, chalk);
  }
  for (const orient of [0, 1]) {
    const ox = orient === 0 ? dx : 0, oy = orient === 0 ? 0 : dy;
    b.rect(x + ox * 0.93, y + oy * 0.93, ox ? 0.76 : 0.076, oy ? 0.76 : 0.076, 0, metal, sun);
  }
}

// An end-on ring and a folded slate cloud mark the far corners.
// Keep the takeoff bands, checkpoint plates and center lane clear.
export function edgePaint(b: Inlay, solid: Solid, shaped?: number) {
  if (shaped == null) fascia(b, solid);
  else skyRib(b, solid, shaped, tideLine, wing);
  const { min: a, max: p } = solid;
  const x = (a[0] + p[0]) / 2, z = (a[2] + p[2]) / 2;
  const w = p[0] - a[0], d = p[2] - a[2], move = !!solid.move;
  b.at("top", x, p[1], z);
  const off = move ? 0.207 : 0.163;
  for (const s of [-1, 1]) {
    b.rect(0, s * (d / 2 - off), w - 2 * off, 0.067, 0, move ? ink : 0x789298, ink);
    b.rect(s * (w / 2 - off), 0, 0.078, d - 2 * off, 0, move ? ink : 0x789298, ink);
    for (const k of [-1, 1]) corner(b, s * (w / 2 - off), k * (d / 2 - off), -s, -k, move);
    if (move) {
      for (let j = 0; j < 2; j++) {
        const dx = (w / 2 - 0.54 - j * 0.318) * s;
        for (const k of [-1, 1]) {
          b.quad([dx, 0, 0], [dx + 0.184 * s, 0, 0], [dx - s * 0.175, k * 0.38, 0],
            [dx - s * 0.353, k * 0.38, 0], ink, 0x38707b);
        }
      }
    } else {
      const n = Math.max(1, Math.floor((d - 2.7) / 1.5));
      for (let j = 0; j < n; j++) {
        const x0 = s * (w / 2 - off - 0.04);
        const y = (j + 0.5 - n / 2) * (d - 2.28) / n;
        b.quad([x0, y - 0.413, 0], [x0 - 0.128 * s, y - 0.181, 0],
          [x0 - 0.17 * s, y + 0.136, 0], [x0, y + 0.369, 0], 0x689097, 0xaecec3);
        b.jewel(x0 - s * 0.255, y + 0.119, 0.062, 0.095, 0, 0x9bbbb4, 0x7099a2);
      }
    }
  }
}

// A pair of footings and a brass compass face turn the existing posts
// into low wayfinders. Neither rises above the old cap or the portal.
function wayfinders(b: Inlay, level: Level) {
  for (const p of level.props) if (p.k === "post") {
    b.at("top", p.x, p.y, p.z);
    b.rim(0, 0, 0.124, 0.304, 0.158, metal, 10, 0, turn, 0.006, navy);
    b.rim(0, 0, 0.087, 0.131, 0.171, sun, 10, 0, turn, 0.149, oil);
    b.rim(0, 0, 0.14, 0.119, 0.477, ink, 10, 0, turn, 0.158, navy);
    b.rim(0, 0, 0.149, 0.14, 0.505, sun, 10, 0, turn, 0.475, metal);
    b.rim(0, 0, 0.276, 0.084, 0.881, sun, 8, 0, turn, 0.717, metal);
    b.rim(0, 0, 0, 0.233, 0.96, ink, 14, 0, turn, 0.96, navy);
    b.rim(0, 0, 0.142, 0.183, 0.96, sun, 14);
    b.jewel(0, 0, 0.062, 0.199, 0.96, chalk, spray);
  }
}

// Long, curved strokes sit below the kill plane, carried with the same
// breeze as the original wisps. There are no flat tops or cast shadows.
export function streamers(level: Level) {
  const b = new Inlay();
  for (const [x, z, size] of [
    [-11, -3, 5], [7, -13, 6], [-5, -17, 8], [-13, -24, 6],
    [3, -24, 5], [11, -27, 7], [-22, -41, 5], [-6, -46, 8],
    [10, -48, 5], [18, -52, 6], [-11, -55, 6],
  ]) {
    for (let j = 0; j < 3; j++) {
      const h = level.killY - 1.88 - j * 0.51;
      const point = (t: number, k: number): [number, number, number] => {
        const hump = Math.sin(PI * t);
        const w = (3 - j) * (0.13 + t * 0.29) * hump;
        return [x + size * (t - 0.56) + j * 0.41, h + w * k * 0.42 + Math.sin(4 * t + j) * 0.34,
          z - k * w + 0.87 * j + Math.cos(PI * t)];
      };
      for (let k = 0; k < 14; k++) {
        const t = k / 14, u = (k + 1) / 14;
        b.quad(point(t, -1), point(u, -1), point(u, 1), point(t, 1),
          j === 0 ? 0xb3c6ef : 0xacc4db, j === 0 ? 0xf9fdff : 0xe0ecff);
      }
    }
  }
  return b.mesh("ring-vapor");
}

export function isleFinish(
  root: T.Group, level: Level, ramp: T.Texture, supports: readonly T.Mesh[],
  cover: (...meshes: T.Mesh[]) => void, texture?: T.Texture, low = false,
) {
  const stone = hewn("clouds", supports, texture);
  const main = new Inlay(), shuttle = new Inlay();
  const index = level.solids.findIndex(s => s.move);
  const moving = supports.find(m => m.name === "ring-shuttle-" + index);
  if (!moving || !level.solids[index].move) throw new Error("M3 shuttle is missing");
  for (const s of level.solids) edgePaint(s.move ? shuttle : main, s);
  wayfinders(main, level);
  const plain = main.indexCount;
  astrolabe(main, level);
  const staticTrim = main.layer("isle-rims", ramp);
  const movingTrim = shuttle.layer("shuttle-rim", ramp);
  const stonework = supports.find(m => m.name === "ring-cloudstone")!;
  const banks = cloudWash(stonework, level, low);
  const floor = stonework.geometry, cabin = moving.geometry;
  const deeper = hangingStone(floor, level.solids, false);
  const slider = hangingStone(cabin, level.solids, true);
  const edge = staticTrim.geometry, slide = movingTrim.geometry;
  const vault = new Inlay(), gondola = new Inlay();
  level.solids.forEach((s, i) => edgePaint(s.move ? gondola : vault, s, i));
  wayfinders(vault, level);
  const cutCount = vault.indexCount;
  astrolabe(vault, level);
  const ribs = vault.geometry(), shoes = gondola.geometry();
  const mist = streamers(level);
  const original = mist.geometry, curled = cirrus(level, low);
  const base = mist.material, glaze = new T.MeshBasicMaterial({
    transparent: true, vertexColors: true, side: T.DoubleSide, depthWrite: false,
  });
  glaze.forceSinglePass = true;
  const stream = streaming(glaze);
  root.add(staticTrim, movingTrim, mist);
  cover(staticTrim, movingTrim);
  function show(tiles: boolean, brass: boolean, carriage: boolean, clouds: boolean, windTime: number,
    cut = false, runner = false, dial = false, vapor = false, air?: number) {
    stone.show(tiles);
    stonework.geometry = cut ? deeper : floor;
    staticTrim.geometry = cut ? ribs : edge;
    staticTrim.geometry.setDrawRange(0, dial ? Infinity : cut ? cutCount : plain);
    moving!.geometry = runner ? slider : cabin;
    movingTrim.geometry = runner ? shoes : slide;
    staticTrim.visible = brass;
    movingTrim.visible = carriage;
    movingTrim.position.copy(moving!.position);
    mist.visible = clouds;
    banks.show(vapor && clouds);
    mist.geometry = vapor ? curled : original;
    mist.material = vapor ? glaze : base;
    mist.renderOrder = vapor ? -8 : 0;
    mist.position.x = vapor ? Math.sin(windTime * 0.228) * 1.935 : Math.sin(windTime * 0.206) * 0.816;
    mist.position.z = Math.cos(windTime * 0.143) * 0.707;
    const alive = vapor ? air : undefined;
    stream(alive);
    banks.roll(alive);
    // The whole layer no longer slides to and fro. Each stroke travels.
    if (alive !== undefined) mist.position.set(0, 0, 0);
  }
  return { show, dispose() {
    stonework.geometry = floor;
    staticTrim.geometry = edge;
    moving!.geometry = cabin;
    movingTrim.geometry = slide;
    mist.geometry = original;
    mist.material = base;
    glaze.dispose();
    banks.dispose();
    for (const g of [deeper, slider, ribs, shoes, curled]) g.dispose();
    stone.dispose();
  } };
}
