import * as T from "three";
import type { Level, Solid } from "@/game/levels";
import { seedStream } from "@/game/presentation";
import { hewn } from "@/game/art/quarry";
import { Inlay, type Point, turn } from "@/game/art/inlay";
import { edges } from "@/game/art/terraces";
import { brickWash, dressedPiers, furnace, heatStains, workingFace } from "@/game/art/metalwork";
import { currentPaint } from "@/game/art/molten-rock";
import { calderaColumns } from "@/game/art/cinders";
import { bellows } from "@/game/art/bellows";
import { hearthFire, kindle } from "@/game/art/hearth-fire";
export { brickWash as firelight } from "@/game/art/metalwork";

const iron = 0x39303d, ironBlue = 0x494255, coal = 0x251e2c, oxide = 0x883831;
const copper = 0xc26c32, sun = 0xffc067, white = 0xffedc0, clay = 0xb05737;
const ember = 0xec5734;
const { PI } = Math;

function rivet(b: Inlay, x: number, y: number, size = 0.06) {
  b.rim(x, y, 0, size, 0, sun, 6, 0, turn, 0, copper);
}

// A fluted heat shield. Its flame is broken into three cuts, with a
// pale center and two baked orange edges, legible without emission.
function kiln(b: Inlay, y: number, width: number) {
  const s = Math.min(width * 0.34, 0.84);
  const p = (x: number, v: number): Point => [x * s, y + v * s, 0];
  b.rim(0, y, 0, s, 0, oxide, 10, PI / 2, turn, 0, iron);
  b.rim(0, y, 0.87 * s, s, 0, copper, 10, PI / 2, turn, 0, sun);
  b.rim(0, y, 0.72 * s, 0.768 * s, 0, copper, 10, PI / 2);
  b.tri(p(-0.391, -0.23), p(-0.116, -0.502), p(-0.49, 0.17), ember, copper, sun);
  b.quad(p(-0.25, -0.374), p(0.204, -0.408), p(0.175, 0.152), p(-0.246, 0.031), copper, sun);
  b.tri(p(-0.246, -0.062), p(0.184, 0.091), p(-0.097, 0.607), ember, sun, white);
  b.tri(p(0.103, -0.456), p(0.413, -0.21), p(0.415, 0.312), sun, ember, white);
  b.jewel(0, y - s * 0.18, 0.182 * s, 0.32 * s, 0, white, sun);
  for (const q of [-1, 1]) {
    b.quad(p(q * 0.32, -0.726), p(q * 0.123, -1.79), p(q * 0.01, -2.31),
      p(q * 0.016, -0.914), iron, 0x604044);
  }
}

function tower(b: Inlay, w: number, h: number, side: number, twin: boolean, ironwork?: number) {
  b.rect(0, -0.36, w, 0.398, 0, oxide, iron);
  b.rect(0, -0.261, w, 0.115, 0, copper, sun);
  b.rect(0, 0.288 - h, w, 0.576, 0, coal, ironBlue);
  b.rect(0, 0.598 - h, w, 0.071, 0, copper, sun);
  for (const dir of [-1, 1]) {
    const x = (w / 2 - 0.168) * dir;
    b.rect(x, -h / 2, 0.309, h, 0, iron, ironBlue);
    b.rect(x - dir * 0.124, -h / 2, 0.04, h, 0, oxide, sun);
    for (const off of [0.284, h * 0.468, h - 0.34]) {
      b.rect(x, -off, 0.332, 0.344, 0, coal, 0x6c5351);
      rivet(b, x, -off, 0.074);
    }
    for (const q of [-1, 1]) {
      const y = q < 0 ? -0.341 : 0.587 - h;
      const l = x - dir * 0.148, reach = Math.min(0.72, w * 0.272);
      b.quad([l, y, 0], [l - dir * reach * 0.72, y, 0], [l - dir * reach * 0.89, y + q * 0.168, 0],
        [l, y + q * 0.765, 0], iron, oxide);
      b.tri([l, y + q * 0.21, 0], [l - dir * reach * 0.53, y + q * 0.21, 0],
        [l, y + q * 0.534, 0], copper, sun, copper);
    }
  }
  if (side % 2 === 0) {
    if (ironwork !== undefined) {
      furnace(b, w, h, ironwork, side);
      return;
    }
    kiln(b, -h * 0.504, w);
    if (twin) for (const k of [-1, 1]) {
      b.rect(k * 1.21, -h * 0.5, 0.192, 2.325, 0, iron, oxide);
      b.rect(k * 1.21, -h * 0.5, 0.073, 1.97, 0, sun, copper);
      b.jewel(k * 1.21, -h * 0.5 + 1.17, 0.158, 0.326, 0, white, copper);
    }
  }
}

export function forgeEdge(b: Inlay, solid: Solid, index: number, chimney: boolean, fitted = false) {
  const { min: a, max: p } = solid;
  const gallery = index >= 10 && index <= 14;
  edges(b, solid, (wall, w, h, side) => {
    if (chimney) {
      tower(wall, w, h, side, index === 17 || index === 18, fitted ? index : undefined);
      return;
    }
    // In the gallery the top is always pale. Warm brick jointing and a
    // soot line sit below it, never painted across the traversable lip.
    wall.rect(0, -0.277, w, 0.205, 0, coal, gallery ? oxide : ironBlue);
    wall.rect(0, -0.187, w, 0.044, 0, copper, sun);
    wall.rect(0, -0.415, w, 0.076, 0, iron, gallery ? clay : 0x6d5b62);
    for (const s of [-1, 1]) {
      const x = (w / 2 - 0.239) * s;
      wall.rect(x, -0.41, 0.383, 0.712, 0, iron, oxide);
      wall.rect(x, -0.246, 0.392, 0.112, 0, copper, sun);
      rivet(wall, x, -0.548, 0.064);
      wall.tri([x - 0.185, -0.761, 0], [x, -0.968, 0], [x + 0.185, -0.761, 0], iron, copper, iron);
    }
    if (w > 2.5) {
      const n = Math.max(1, Math.floor(w / 2.12));
      for (let j = 0; j < n; j++)
        rivet(wall, (j + 0.5 - n / 2) * ((w - 1.01) / n), -0.311, 0.045);
    }
    if (fitted) dressedPiers(wall, w, p[1], index, side);
  });
  b.at("top", (a[0] + p[0]) / 2, p[1], (a[2] + p[2]) / 2);
  const w = p[0] - a[0], d = p[2] - a[2];
  for (const s of [-1, 1]) {
    if (w > 2.7) {
      b.rect(s * (w / 2 - 0.15), 0, 0.204, d, 0, gallery ? 0x9b553c : 0x684047, oxide);
      b.rect(s * (w / 2 - 0.144), 0, 0.065, d, 0, sun, white);
    }
    for (const t of [-1, 1]) {
      const x = (w / 2 - 0.054) * s, y = (d / 2 - 0.054) * t;
      const r = Math.min(0.93, w * 0.38);
      b.tri([x, y, 0], [x - s * r, y, 0], [x, y - t * r, 0], coal, oxide, clay);
      b.tri([x, y, 0], [x - s * r * 0.8, y, 0], [x, y - t * r * 0.8, 0], copper, sun, copper);
      b.jewel(x - 0.162 * s, y - 0.162 * t, 0.082, 0.082, 0, white, oxide);
    }
  }
}

// Use the same inside faces and contact heights as the engraved masonry.
// The center of the existing double chevron stays clear. Three staggered
// rails and a pale perimeter keep the target legible in deep shadow.
export function hotPlates(level: Level) {
  const b = new Inlay();
  for (const p of level.props) {
    if (p.k !== "marker" || p.kind !== "wall-cue" || !p.walls) continue;
    p.walls.forEach((index, j) => {
      const s = level.solids[index];
      const x = j === 0 ? s.max[0] : s.min[0];
      const y = Math.min(s.max[1] - 0.96, p.y + (j === 0 ? 1.95 : 4.45));
      b.at(j === 0 ? "right" : "left", x, y, p.z);
      for (const k of [-1, 1]) {
        b.rect(k * 1.122, 0.261, 0.17, 1.302, 0, coal, ironBlue);
        b.rect(k * 1.123, 0.261, 0.06, 1.302, 0, copper, sun);
        for (let q = 0; q < 3; q++) {
          const v = 0.03 + q * 0.285;
          b.quad([k * 1.184, v, 0], [k * 1.532, v - 0.234, 0],
            [k * 1.532, v - 0.083, 0], [k * 1.184, v + 0.15, 0], iron, oxide);
          b.quad([k * 1.184, v + 0.069, 0], [k * 1.461, v - 0.11, 0],
            [k * 1.461, v - 0.034, 0], [k * 1.184, v + 0.15, 0], sun, white);
        }
      }
      for (const k of [-1, 1]) {
        b.quad([0, -0.106, 0], [k * 0.863, -0.509, 0], [k * 0.863, -0.355, 0],
          [0, 0.058, 0], copper, sun);
      }
    });
  }
  return b;
}

// The stamped hearth surrounds the original anvil and stops short of
// the return marker. Retain its position, height and availability rule.
export function stampVault(b: Inlay, level: Level) {
  const gate = level.returnPortal!;
  const [x, y, z] = gate.base, floor = level.solids[gate.supportIndex];
  const middle = (floor.min[2] + z) / 2;
  b.at("top", x, y, middle);
  for (const k of [-1, 1]) {
    b.rim(0, 0, 0.648, 0.738, 0, oxide, 12, (k > 0 ? 0 : PI) + 0.213, PI - 0.426);
    b.rim(0, 0, 0.768, 0.824, 0, copper, 8, (k > 0 ? 0 : PI) + 0.41, PI - 0.82);
    b.rect(k * 1.744, 0, 1.636, 0.15, 0, oxide, copper);
    b.jewel(k * 2.761, 0, 0.245, 0.196, 0, white, copper);
    for (let i = 0; i < 3; i++) {
      b.rect(k * (1.112 + i * 0.355), 0.19, 0.208, 0.061, 0, copper, oxide);
    }
  }
  for (const p of level.props) if (p.k === "post") {
    b.at("top", p.x, p.y, p.z);
    b.rim(0, 0, 0.167, 0.36, 0.124, copper, 8, 0, turn, 0, coal);
    b.rim(0, 0, 0.123, 0.17, 0.28, iron, 8, 0, turn, 0.123, ironBlue);
    b.rim(0, 0, 0.129, 0.153, 0.32, sun, 8, 0, turn, 0.259, copper);
    b.rim(0, 0, 0.103, 0.129, 0.762, iron, 8, 0, turn, 0.318, ironBlue);
    b.rim(0, 0, 0.285, 0.098, 0.888, copper, 8, 0, turn, 0.699, coal);
    b.rect(0, 0, 0.526, 0.526, 0.96, iron, oxide);
    b.jewel(0, 0, 0.195, 0.195, 0.96, sun, copper);
    for (const side of ["front", "back"] as const) {
      b.at(side, p.x, p.y + 0.92, p.z + (side === "front" ? 0.275 : -0.275));
      b.rect(0, 0, 0.55, 0.078, 0, iron, copper);
    }
  }
}

// The outer banks end the 90-unit lava painting in folded rock, far
// beyond the traversal space. No upper plane or horizontal ledges.
export function caldera(level: Level, low?: boolean) {
  const lava = level.props.find(p => p.k === "lava");
  const z = lava?.k === "lava" ? lava.centerZ ?? 0 : 0;
  const b = new Inlay();
  const random = seedStream(0x2317b);
  const n = 45;
  const points: Point[] = [];
  for (const face of ["front", "right", "back", "left"]) {
    for (let j = 0; j < n; j++) {
      const edge = 40.2 + 2.3 * random();
      const dx = (2 * j / n - 1) * edge;
      const h = 1.2 + 1.36 * random() + Math.max(0, 2.37 * Math.cos(j * 0.509)) +
        Math.sin(0.35 * j) * 0.71;
      switch (face) {
        case "front": points.push([dx, h, z + edge]); break;
        case "right": points.push([edge, h, z - dx]); break;
        case "back": points.push([-dx, h, z - edge]); break;
        case "left": points.push([-edge, h, z + dx]); break;
      }
    }
  }
  for (let i = 0; i < points.length; i++) {
    const a = points[i], c = points[(i + 1) % points.length];
    const tint = c[1] < a[1] ? 0x57344a : 0x8a4952;
    const foot = ([x, , v]: Point): Point => [x * 0.979, -0.6, (v - z) * 0.979 + z];
    const fold = ([x, y, v]: Point): Point => [x * 0.963, y * 0.218, (v - z) * 0.963 + z];
    b.quad(foot(a), foot(c), fold(c), fold(a), 0xfe7033, 0x773141);
    b.tri(fold(a), fold(c), a, 0x833941, 0x944333, tint);
    b.tri(fold(c), c, a, tint, tint, 0xb45e4c);
    // From the Vault the camera can see over the rim. Close each
    // fold over the last strip of lava and vary the outer silhouette.
    const crest = ([x, y, v]: Point): Point => {
      const stretch = 44.996 / Math.max(Math.abs(x), Math.abs(v - z));
      return [x * stretch, 1.16 + y * 0.76, (v - z) * stretch + z];
    };
    b.quad(a, c, crest(c), crest(a), 0x774056, 0xba655d);
  }
  const plain = b.indexCount;
  if (low !== undefined) calderaColumns(b, z, low);
  const rocks = b.mesh("distant-caldera");
  rocks.userData.plain = plain;
  rocks.material.fog = false;
  return rocks;
}

export function forgeFinish(
  root: T.Group, level: Level, ramp: T.Texture, supports: readonly T.Mesh[],
  cover: (...meshes: T.Mesh[]) => void, texture?: T.Texture, low = false,
) {
  const walls = supports.find(m => m.name === "ember-masonry");
  if (!walls) throw new Error("Expected M3 forge masonry");
  const stone = hewn("ember", [walls], texture);
  const reflect = brickWash(walls, level);
  const rocks = caldera(level, low);
  const towers = new Set<number>();
  for (const p of level.props) if (p.k === "marker" && p.kind === "wall-cue")
    p.walls?.forEach(i => towers.add(i));
  const b = new Inlay(), forge = new Inlay(), factory = new Inlay();
  level.solids.forEach((s, i) => forgeEdge(b, s, i, towers.has(i)));
  level.solids.forEach((s, i) => forgeEdge(factory, s, i, towers.has(i), true));
  const plain = b.indexCount, wrought = factory.indexCount, fitted = factory.vertexCount;
  heatStains(b, level);
  heatStains(factory, level);
  const trim = b.layer("hearth-fluting", ramp);
  const original = trim.geometry, ironwork = factory.geometry();
  kindle(ironwork, fitted);
  const plates = hotPlates(level).layer("kick-engravings");
  stampVault(forge, level);
  const stamp = forge.indexCount;
  workingFace(forge, level);
  const vault = forge.layer("vault-gilt", ramp);
  root.add(trim, plates, vault, rocks);
  cover(trim, plates, vault);
  const drive = bellows(root, low), burn = hearthFire(trim);
  function show(masonry: boolean, cues: boolean, ceremony: boolean, horizon = false,
    doors = false, magma = false, hearth = false, terrain = false, mill = false, time: number | null = null,
    tall = false) {
    stone.show(masonry);
    reflect(masonry, magma, doors, hearth);
    trim.geometry = doors ? ironwork : original;
    trim.geometry.setDrawRange(0, magma ? Infinity : doors ? wrought : plain);
    vault.geometry.setDrawRange(0, hearth ? Infinity : stamp);
    rocks.visible = horizon;
    rocks.geometry.setDrawRange(0, terrain ? Infinity : rocks.userData.plain);
    drive(horizon && mill, time, tall);
    trim.visible = masonry;
    plates.visible = cues;
    vault.visible = ceremony;
  }
  return { show, burn, dispose() {
    trim.geometry = original;
    ironwork.dispose();
    reflect(false);
    stone.dispose();
  } };
}

// Switch the surface and the heat shimmer together. The channels are
// anchored to the plane. Only the reflected streaks move along the flow.
export function molten(underpaint: string) {
  return underpaint.replace("lavaAt(", "earlierLava(") + /* glsl */ `
    uniform bool furnace;
    ${currentPaint}
    vec3 glazedLava(vec2 uv, float time) {
      vec2 p=(uv-.5)*90.;
      vec2 bend=p+vec2(.94*sin(.71*p.y+.23*sin(p.x)),.65*sin(.64*p.x-.39*p.y));
      float phase=.77*bend.x+.53*bend.y+.67*sin(bend.y*.62)+.22*sin(dot(p,vec2(.34,1.5)));
      float flow=dot(bend,vec2(-1.08,1.34));
      float river=abs(sin(phase));
      float fine=1.-smoothstep(.14,.67,fwidth(phase));
      float width=.19+.067*sin(flow*1.78+sin(phase));
      float bank=1.-smoothstep(width,.98,river);
      float glass=1.-smoothstep(.042,width,river);
      float drift=.5+.5*sin(2.86*flow+.8*sin(flow)-time*.81);
      float remelt=1.-smoothstep(.018,.105,abs(river-width-.169-.041*sin(flow*4.)));
      float crush=abs(sin(phase*4.+flow*.32+.29*sin(4.5*flow)));
      float cinder=(1.-smoothstep(.49,.73,crush))*smoothstep(.75,.96,river);
      vec3 rock=mix(vec3(.265,.071,.125),vec3(.463,.115,.128),.5+.5*sin(flow*2.-crush));
      rock=mix(rock,vec3(.217,.063,.113),.68*cinder*fine);
      vec3 pool=mix(rock,vec3(.934,.283,.086),bank*(.86+.075*drift));
      pool=mix(pool,vec3(.998,.467,.137),remelt*fine*(.29+.34*drift));
      float white=(1.-smoothstep(.017,.084,river))*smoothstep(.5,.94,drift);
      vec3 channel=mix(vec3(1.,.567,.116),vec3(1.,.858,.412),.18*drift+.81*white);
      vec3 close=mix(pool,channel,glass*fine);
      return mix(vec3(.575,.165,.114),close,.27+.73*fine);
    }
    vec3 lavaAt(vec2 uv, float time) {
      if (magma) return calderaFlow(uv, time);
      return furnace ? glazedLava(uv, time) : earlierLava(uv, time);
    }
  `;
}
