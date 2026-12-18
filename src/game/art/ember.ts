import * as THREE from "three";
import type { Level, Solid } from "@/game/levels";
import { seedStream } from "@/game/presentation";
import { disposeOwned } from "@/game/resources";
import type { CourseArt } from "./course-illustration";

type Point = [number, number, number];
type Face = (u: number, v: number) => Point;
type Ink = THREE.Color;

const inks = (...colors: string[]) => colors.map(color => new THREE.Color(color));
const basalt = inks("#42435a", "#535466", "#5d596a", "#49495e", "#625867");
const clay = inks("#916157", "#a56d5b", "#a97661", "#895a57", "#9d6558");
const gallery = inks("#75545a", "#865952", "#8b6158", "#704a50", "#926458");
const limestone = inks("#e7d9be", "#e1cfb4", "#e8dac2", "#e2d1b9", "#ebdec7");
const [dark, bed, clayJoint, galleryJoint, cap, treadJoint, etch, chalk, lip, stamp] = inks(
  "#393743", "#413e4e", "#705254", "#61454b", "#c7b69e", "#c8baa1",
  "#593f42", "#ffedc8", "#c8a17e", "#90665a",
);

class Paint {
  private readonly points: number[] = [];
  private readonly colors: number[] = [];

  triangle(a: Point, b: Point, c: Point, ink: Ink, shade = ink) {
    this.points.push(...a, ...b, ...c);
    this.colors.push(ink.r, ink.g, ink.b, shade.r, shade.g, shade.b, ink.r, ink.g, ink.b);
  }

  quad(a: Point, b: Point, c: Point, d: Point, ink: Ink, shade = ink) {
    this.triangle(a, b, c, ink, shade);
    this.triangle(c, d, a, ink, shade);
  }

  rect(face: Face, u0: number, u1: number, v0: number, v1: number, ink: Ink, shade = ink) {
    if (u1 <= u0 || v1 <= v0) return;
    this.quad(face(u0, v0), face(u1, v0), face(u1, v1), face(u0, v1), ink, shade);
  }

  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(this.points, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
}

function masonry(batch: Paint, solid: Solid, index: number) {
  const { min: [x0, low, z0], max: [x1, top, z1] } = solid;
  const random = seedStream(0x454d4245 + index);
  const color = (palette: Ink[]) => palette[Math.floor(random() * palette.length)];
  const shade = (ink: Ink) => ink.clone().multiplyScalar(0.9 + 0.07 * random());
  // Ordered D13 solids 10-14 are the west gallery. Only the masonry bond changes there.
  const west = index >= 10 && index <= 14;
  const brick = solid.mat === "brick";
  const palette = west ? gallery : brick ? clay : basalt;
  const joint = west ? galleryJoint : brick ? clayJoint : bed;
  const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const visibleBase = Math.max(low, 0);
  const spring = Math.max(low, top - 0.18);
  for (let side = 0; side < corners.length; side++) {
    const [x, z] = corners[side], [nx, nz] = corners[(side + 1) % corners.length];
    const width = Math.hypot(nx - x, nz - z);
    if (width <= 0) continue;
    const face: Face = (u, y) => [nx + (x - nx) * u / width, y, nz + (z - nz) * u / width];
    batch.rect(face, 0, width, low, Math.min(visibleBase, spring), dark);
    batch.rect(face, 0, width, spring, top, cap);
    if (spring <= visibleBase) continue;
    const rows = Math.max(1, Math.ceil((spring - visibleBase) / (west ? 0.44 : brick ? 0.64 : 0.92)));
    const rowHeight = (spring - visibleBase) / rows;
    const block = width / Math.max(1, Math.ceil(width / (west ? 0.96 : brick ? 1.65 : 2.4)));
    for (let row = 0; row < rows; row++) {
      const bottom = visibleBase + row * rowHeight;
      const ceiling = row === rows - 1 ? spring : bottom + rowHeight;
      const mortar = row === 0 ? bottom : Math.min(ceiling, bottom + 0.026);
      batch.rect(face, 0, width, bottom, mortar, joint);
      // Stagger the blocks and drift the vertical joints, but keep the entire face flat.
      for (let edge = 0, next = block * (row % 2 ? 0.5 : 1); edge < width; next += block) {
        const end = next > width - 0.25 ? width : Math.min(width, next + block * (random() - 0.5) * 0.19);
        const start = edge === 0 ? 0 : Math.min(end, edge + 0.033);
        const ink = color(palette);
        batch.rect(face, edge, start, mortar, ceiling, joint);
        batch.rect(face, start, end, mortar, ceiling, ink, shade(ink));
        edge = end;
      }
    }
  }

  const tread: Face = (x, z) => [x, top, -z];
  const cols = Math.max(1, Math.ceil((x1 - x0) / 2.6)), rows = Math.max(1, Math.ceil((z1 - z0) / 1.8));
  const dx = (x1 - x0) / cols, dz = (z1 - z0) / rows;
  // The joints partition the same plane: no bevel extends into a gap or into the kick lane.
  for (let row = 0; row < rows; row++) {
    const start = -z1 + dz * row;
    const end = row === rows - 1 ? -z0 : start + dz;
    const seam = row === 0 ? start : Math.min(end, start + 0.022);
    batch.rect(tread, x0, x1, start, seam, treadJoint);
    for (let col = 0; col < cols; col++) {
      const left = x0 + col * dx, right = col === cols - 1 ? x1 : left + dx;
      const cut = col === 0 ? left : Math.min(right, left + 0.022);
      const ink = color(limestone);
      batch.rect(tread, left, cut, seam, end, treadJoint);
      batch.rect(tread, cut, right, seam, end, ink, shade(ink));
    }
  }
  batch.quad([x0, low, z0], [x1, low, z0], [x1, low, z1], [x0, low, z1], dark);
}

function engrave(batch: Paint, wall: Solid, side: number, floor: number, z: number, second: boolean) {
  const x = side > 0 ? wall.max[0] : wall.min[0];
  const y = Math.min(wall.max[1] - 0.96, floor + (second ? 4.45 : 1.95));
  const face: Face = (u, v) => [x, y + v, z - side * u];
  const width = Math.min(0.85, z - wall.min[2], wall.max[2] - z);
  for (const [base, size] of [[0, 1], [0.42, 0.76]]) {
    const w = width * size, rise = 0.39 * size;
    const layers = [[-0.116, -0.064, etch], [-0.064, 0.066, chalk], [0.066, 0.102, lip]] as const;
    for (const [lo, hi, ink] of layers) {
      batch.quad(face(-w, base + lo), face(0, base + rise + lo),
        face(0, base + rise + hi), face(-w, base + hi), ink);
      batch.quad(face(0, base + rise + lo), face(w, base + lo),
        face(w, base + hi), face(0, base + rise + hi), ink);
    }
  }
}

function forgeStamp(batch: Paint, level: Level) {
  const portal = level.returnPortal;
  if (!portal) throw new Error("Ember Stair artwork requires the Vault portal");
  const deck = level.solids[portal.supportIndex];
  const [x, y, z] = portal.base;
  const middle = (deck.min[2] + z) / 2;
  const face: Face = (u, v) => [x + u, y, middle - v];
  batch.rect(face, -0.46, 0.46, -0.33, -0.22, stamp);
  batch.rect(face, -0.22, 0.24, -0.22, 0, stamp);
  batch.rect(face, -0.51, 0.43, 0, 0.19, stamp);
  batch.triangle(face(0.43, 0), face(0.73, 0.19), face(0.43, 0.19), stamp);
  batch.rect(face, -0.51, 0.73, 0.19, 0.24, lip);
}

// Connected ribbons, not round plates. Only their radiance breathes; the
// banks and channels stay in place even with no heat, embers or animation.
const forgeLava = /* glsl */ `
  vec3 lavaAt(vec2 uv, float time) {
    vec2 p=(uv-.5)*90.;
    vec2 bend=p+vec2(.94*sin(.71*p.y+.23*sin(p.x)),.65*sin(.64*p.x-.39*p.y));
    float phase=.77*bend.x+.53*bend.y+.67*sin(bend.y*.62)+.22*sin(dot(p,vec2(.34,1.5)));
    float river=abs(sin(phase));
    float warm=1.-smoothstep(.09,.94,river);
    float fleck=.5+.5*sin(dot(p,vec2(8.5,-6.3)))*cos(dot(p,vec2(10.1,2.3)));
    vec3 skin=mix(vec3(.35,.113,.112),vec3(.83,.285,.112),warm*.82+.08*fleck);
    float width=.15+.055*sin(p.y*2.2+p.x*.77);
    float braid=(1.-smoothstep(.028,width,river))*(1.-smoothstep(.12,.57,fwidth(phase)));
    float breath=.94+.06*sin(.58*time+p.y*.9);
    return mix(skin, vec3(1.,.70,.29)*breath, braid);
  }
`;

export function buildEmberArt(level: Level, ramp: THREE.Texture): CourseArt {
  if (level.id !== "ember") throw new Error("Forge artwork requires the Ember Stair level");
  const root = new THREE.Group();
  root.name = "ember-forge-art";
  const stone = new Paint(), ink = new Paint();
  level.solids.forEach((solid, index) => masonry(stone, solid, index));
  for (const prop of level.props) {
    if (prop.k !== "marker" || prop.kind !== "wall-cue" || !prop.walls) continue;
    prop.walls.forEach((index, i) => engrave(ink, level.solids[index], i ? -1 : 1, prop.y, prop.z, i === 1));
  }
  forgeStamp(ink, level);
  const stoneMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  const inkMat = new THREE.MeshToonMaterial({
    vertexColors: true, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  const walls = new THREE.Mesh(stone.geometry(), stoneMat);
  walls.name = "ember-masonry";
  walls.castShadow = walls.receiveShadow = true;
  const inlays = new THREE.Mesh(ink.geometry(), inkMat);
  inlays.name = "ember-engraving";
  inlays.receiveShadow = true;
  root.add(walls, inlays);

  let disposed = false;
  return {
    root, supports: [walls, inlays], lavaPaint: forgeLava,
    sync() {}, // The active Ember level has no moving supports.
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      disposeOwned([walls.geometry, inlays.geometry, stoneMat, inkMat]);
    },
  };
}
