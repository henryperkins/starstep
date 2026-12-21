import * as T from "three";
import type { Level } from "@/game/levels";
import { Inlay, type Point, turn } from "@/game/art/inlay";
import { dressCanopy, orchardAnchors } from "@/game/art/terrain";
import { wheat } from "@/game/art/orchard";

const { sin, cos, abs, min } = Math;

// Shape the supported tree variants above their original forks. Keep the
// trunk toe (including the west brink correction) and every instance fixed.
export function crownShape(source: T.BufferGeometry, name: string) {
  const g = source.clone(), { position, uv, color } = g.attributes;
  const hedge = name === "orchard-Hedge", low = name === "orchard-Low", tall = name === "orchard-Narrow";
  const turn = tall ? 0.069 : low ? -0.135 : 0.081;
  for (let i = 0; i < position.count; i++) {
    // The crown and its attached blades share the upper atlas chart.
    if (uv.getY(i) < 0.643) continue;
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const lobe = sin(x * 6.8 + z * 4.1 + turn) * cos(z * 7.5 - y * 2.93);
    if (hedge) {
      const curl = sin(17 * x - 6 * z);
      const high = 2.34 - 0.55 * x + 0.21 * curl;
      position.setXYZ(i, x * 2.91 + 0.088 * y * curl, y * high, z * 2.07 + 0.23 * x);
    } else {
      const raised = low ? 0.126 : 0.157;
      const shift = T.MathUtils.smoothstep(y, 0.43, 1.74);
      const width = 0.973 + (low ? 0.05 : tall ? -0.041 : 0) + lobe * 0.049;
      position.setXYZ(i, x * width + shift * turn,
        min(1.94, y + raised + shift * (tall ? -0.033 : -0.142) + lobe * 0.054), z * width + 0.043 * sin(3 * y));
    }
    if (hedge) {
      const sun = T.MathUtils.smoothstep(y + lobe * 0.128, 0.03, 0.424);
      color.setXYZ(i, 0.44 + 0.97 * sun, 0.62 + 0.62 * sun, 0.89 - 0.28 * sun);
      continue;
    }
    const sun = T.MathUtils.smoothstep(y + lobe * 0.39, 0.33, 1.52);
    color.setXYZ(i, color.getX(i) * (0.67 + sun * 0.36), color.getY(i) * (0.79 + sun * 0.23),
      color.getZ(i) * (1.29 - 0.23 * sun));
  }
  if (hedge) dressCanopy(g, false);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

function branch(b: Inlay, from: Point, to: Point, r: number, tip: number) {
  const axis = new T.Vector3(...to).sub(new T.Vector3(...from)).normalize();
  const u = new T.Vector3().crossVectors(axis, new T.Vector3(0, 0, 1)).normalize();
  const v = new T.Vector3().crossVectors(axis, u);
  function p(a: number, point: Point, size: number): Point {
    const x = size * cos(a), z = size * sin(a);
    return [point[0] + u.x * x + v.x * z, point[1] + u.y * x + v.y * z, point[2] + u.z * x + v.z * z];
  }
  for (let j = 0; j < 5; j++) {
    const a = turn * j / 5, e = turn * (j + 1) / 5;
    b.quad(p(a, from, r), p(e, from, r), p(e, to, tip), p(a, to, tip),
      j < 2 ? 0x754225 : 0x593322, j < 2 ? 0xbd7742 : 0x925131);
  }
}

function pairLeaf(b: Inlay, tip: Point, size: number, angle: number, amber = false) {
  const p = (u: number, v: number, y: number): Point => [
    tip[0] + (cos(angle) * u - sin(angle) * v) * size,
    tip[1] + size * y,
    tip[2] + (sin(angle) * u + cos(angle) * v) * size,
  ];
  const end = p(1, 0, 0.34), mid = p(0.46, 0, 0.38);
  for (const s of [-1, 1]) {
    const wing = p(0.38, 0.285 * s, 0.151);
    const tone = s < 0 ? 0x58812d : 0x88a235, sun = amber ? 0xd7c24b : 0xb2ce55;
    b.tri(tip, mid, wing, 0x335234, sun, tone);
    b.tri(wing, mid, end, tone, sun, 0x739d36);
  }
}

// Hanging fruit is matte, softly lobed and grouped in pairs. Reserve the
// symmetrical diamond, central hole and bright surround for collectible reds.
function fruit(b: Inlay, x: number, y: number, z: number, r: number, yellow: boolean, low: boolean) {
  const n = low ? 5 : 7, russet = yellow ? 0xb85d23 : 0x8f3025;
  const p = (a: number, w: number, h: number): Point => [x + r * w * cos(a), y + r * h, z + r * w * sin(a)];
  for (let i = 0; i < n; i++) {
    const a = turn * i / n, e = turn * (i + 1) / n;
    const bright = cos(a) * 0.49 + sin(a) > 0;
    const blush = yellow ? (bright ? 0xe8a13d : 0xc57b28) : (bright ? 0xcf4f2b : 0xb33925);
    const sun = yellow ? 0xfacf60 : 0xfa8640;
    const u = p(a, 1, 0.055), v = p(e, 1, 0.055);
    if (low) b.tri(p(0, 0, -1), v, u, 0x673222, russet, blush);
    else {
      b.quad(p(a, 0.58, -0.77), p(e, 0.58, -0.77), v, u, russet, blush);
      b.tri(p(0, 0, -0.695), p(e, 0.58, -0.77), p(a, 0.58, -0.77), 0x653622, russet, russet);
    }
    b.quad(u, v, p(e, 0.65, 0.87), p(a, 0.65, 0.87), blush, bright ? sun : blush);
    b.tri(p(a, 0.65, 0.87), p(e, 0.65, 0.87), p(0, 0, 0.64), bright ? sun : blush, blush, russet);
  }
}

export function boughs(name: string, low: boolean) {
  const b = new Inlay();
  const narrow = name.endsWith("Narrow"), wide = name.endsWith("Low");
  const r = narrow ? 0.535 : 0.746, phase = narrow ? 0.37 : wide ? 0.67 : 0.08;
  const count = low ? 4 : 6;
  for (let j = 0; j < count; ++j) {
    const a = phase + turn * j / count;
    const p = (d: number, h: number): Point => [d * r * cos(a), h, d * r * sin(a)];
    const joint = p(0.54, 0.481 + 0.045 * cos(5 * a));
    branch(b, [0, 0.228 + 0.031 * j, 0.021], joint, 0.059, 0.041);
    branch(b, joint, p(0.767, 0.778), 0.041, 0.019);
    pairLeaf(b, joint, 0.239, a - 0.47);
    const gold = wide ? j % 4 !== 0 : narrow ? j % 2 === 1 : j % 3 === 0;
    const y = 0.75 + 0.076 * cos(a * 3) + (!low && j % 3 === 0 ? 0.383 : 0);
    const d = y > 1 ? 0.848 : 0.977;
    const stem = p(d, y + 0.132);
    branch(b, p(d - 0.305, y + 0.244), stem, 0.022, 0.014);
    branch(b, stem, p(d, y + 0.042), 0.013, 0.011);
    pairLeaf(b, stem, 0.176, a + 0.89, gold);
    fruit(b, stem[0], y, stem[2], 0.102, gold, low);
    if (!low || j % 2 === 0) {
      const x = stem[0] - sin(a) * 0.148, z = stem[2] + cos(a) * 0.148;
      branch(b, stem, [x, y + 0.005, z], 0.012, 0.007);
      fruit(b, x, y - 0.063, z, 0.081, gold, low);
    }
  }
  return b.geometry();
}

export function groundLeaves(level: Level) {
  const b = new Inlay();
  for (const tree of orchardAnchors(level)) {
    if (tree.name === "Hedge" || tree.name === "Shrub") continue;
    const support = level.solids.find(({ min: a, max: c }) => tree.y === c[1] &&
      tree.x >= a[0] && tree.x <= c[0] && tree.z >= a[2] && tree.z <= c[2])!;
    // The summit tree is at the corner. Draw only where its own turf
    // reaches. The shadow map or the low detail vertex chart supplies shade.
    b.at("top", tree.x, tree.y, tree.z);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4, r = (0.21 + 0.48 * abs(sin(j * 7.1))) * tree.scale;
      const x = cos(a) * r, y = sin(a) * r;
      if (tree.x + x < support.min[0] + 0.174 || tree.x + x > support.max[0] - 0.174 ||
          tree.z - y < support.min[2] + 0.174 || tree.z - y > support.max[2] - 0.174) continue;
      wheat(b, x, y, 0.007, 0.108 + 0.034 * sin(a), a - 1.16, 0x53712a, j % 3 ? 0x9fa338 : 0xdfa541);
    }
  }
  return b.mesh("leaf-fall");
}

export function fruitTrees(root: T.Group, level: Level, low: boolean, cover: (mesh: T.Mesh) => void) {
  const parts: T.Mesh[] = [groundLeaves(level)];
  for (const key of ["Tiered", "Low", "Narrow"]) {
    const tree = root.getObjectByName("orchard-" + key);
    if (!(tree instanceof T.InstancedMesh)) continue;
    const extras = new T.InstancedMesh(boughs(key, low), new T.MeshBasicMaterial({
      vertexColors: true, side: T.DoubleSide,
    }), tree.count);
    extras.name = "orchard-fruit-" + key;
    extras.instanceMatrix.copy(tree.instanceMatrix);
    parts.push(extras);
  }
  for (const mesh of parts) {
    root.add(mesh);
    cover(mesh);
  }
  return (active: boolean) => { for (const m of parts) m.visible = active; };
}
