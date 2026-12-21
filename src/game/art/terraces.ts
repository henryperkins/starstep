import * as T from "three";
import { fringe, meadowStripes, summit } from "@/game/art/orchard";
import { Inlay } from "@/game/art/inlay";
import { orchardAnchors, terrainGeometry } from "@/game/art/terrain";
import { seedStream } from "@/game/presentation";
import { joinDeck } from "@/game/art/timber-kit";
import { crownShape } from "@/game/art/fruitwood";
import type { Level, Solid } from "../levels";

// Subdivide only the painted top, keeping its actual collision plane. Mix
// ochre and cool green over a much longer period than the blade texture.
// Short cells at the brink keep the sunlit lip distinct at normal distance.
function divisions(span: number, pitch: number) {
  const n = Math.ceil(span / pitch);
  const points = [0, 0.047, 0.153, 0.32];
  for (let i = 1; i < n; i++) if (i * pitch > 0.38 && span - i * pitch > 0.38) points.push(i * pitch);
  return [...points, span - 0.32, span - 0.153, span - 0.047, span];
}

export function grassTops(base: T.BufferGeometry, level: Level, pitch: number) {
  const { position: pos, uv1 } = base.attributes;
  const points: number[] = [], colors: number[] = [], normals: number[] = [], index: number[] = [];
  const uvs: number[] = [], contact: number[] = [];
  const plants = orchardAnchors(level);
  const clamp = T.MathUtils.clamp;
  const { sin, cos, min, max } = Math;
  for (let k = 0; k < pos.count; k += 4) {
    const x0 = pos.getX(k), z0 = pos.getZ(k), y = pos.getY(k);
    const width = pos.getX(k + 1) - x0, depth = pos.getZ(k + 2) - z0;
    const xs = divisions(width, pitch), zs = divisions(depth, pitch);
    const path = y > 0.6 ? 0.35 * cos(z0) : 1.3 * sin(z0);
    const cast = level.solids.filter(s => !s.move && s.min[1] <= y + 0.001 && s.max[1] > y + 0.01);
    const orchard = plants.filter(p => Math.abs(p.y - y) < 0.01);
    for (const v of zs) for (const u of xs) {
      const x = x0 + u, z = z0 + v, i = points.length / 3;
      const distance = min(u, v, width - u, depth - v);
      const patch = sin(0.72 * x + 0.67 * z + cos(z * 1.25)) * 0.48 +
        0.24 * sin(2.6 * x - 2.23 * z + sin(x)) + 0.21 * cos(0.9 * z + 1.42 * x);
      // A worn field, not a strip of extra paving along the coin trail.
      const worn = max(0, 1 - Math.abs(x - path - 0.82 * sin(z * 0.69)) * 0.55);
      const rye = clamp(0.37 + patch * 0.53 + worn * 0.5, 0, 1);
      let shadow = 0;
      if (!uv1) {
        for (const { min: a, max: b } of cast) {
          const d = Math.hypot(max(0, a[0] - x, x - b[0]), max(0, a[2] - z, z - b[2]));
          shadow = max(shadow, 0.44 * max(0, 1 - d / 0.72));
        }
        for (const p of orchard) {
          const r = (p.name === "Shrub" ? 0.69 : 1.32) * p.scale;
          shadow = max(shadow, 0.59 * max(0, 1 - Math.hypot(x - p.x, z - p.z) / r));
        }
      }
      const rim = 1 - T.MathUtils.smoothstep(distance, 0.02, 0.26);
      const sun = 0.99 + 0.18 * patch - shadow;
      colors.push((0.51 + rye * 0.68 + rim * 0.46) * sun, (0.95 + rim * 0.31 + rye * 0.13) * sun,
        (1.31 - 0.61 * rye) * sun);
      points.push(x, y, z);
      normals.push(0, 1, 0);
      uvs.push((x * 0.944 + z * 0.33) / 11.4, (x * 0.33 - z * 0.944) / 11.4);
      if (uv1) contact.push(
        T.MathUtils.lerp(uv1.getX(k), uv1.getX(k + 1), u / width),
        T.MathUtils.lerp(uv1.getY(k), uv1.getY(k + 2), v / depth),
      );
      if (u > 0 && v > 0) {
        const a = i - xs.length;
        index.push(a - 1, i - 1, a, i - 1, i, a);
      }
    }
  }
  const g = new T.BufferGeometry();
  for (const [key, array] of [["position", points], ["normal", normals], ["color", colors], ["uv", uvs]] as const) {
    g.setAttribute(key, new T.Float32BufferAttribute(array, key === "uv" ? 2 : 3));
  }
  if (uv1) g.setAttribute("uv1", new T.Float32BufferAttribute(contact, 2));
  return g.setIndex(index);
}

type Border = (b: Inlay, width: number, height: number, side: number) => void;
export function edges(b: Inlay, solid: Solid, paint: Border) {
  const { min: a, max: z } = solid;
  const x = (a[0] + z[0]) / 2, y = z[1], depth = (a[2] + z[2]) / 2;
  const w = z[0] - a[0], d = z[2] - a[2], h = y - a[1];
  paint(b.at("front", x, y, z[2]), w, h, 0);
  paint(b.at("right", z[0], y, depth), d, h, 1);
  paint(b.at("back", x, y, a[2]), w, h, 2);
  paint(b.at("left", a[0], y, depth), d, h, 3);
}

function pasture(b: Inlay, level: Level) {
  const random = seedStream(1507);
  for (const s of level.solids) {
    if (s.mat !== "grass" || s.move) continue;
    edges(b, s, (_, w, _h, side) => {
      // Signed steps overlap. Omit internal faces where one strip would
      // fight another in the coplanar seam of the grass catch.
      if (s.max[1] === 0 && side === 1 && s.max[0] === 12) return;
      const segments = Math.max(3, Math.round(w / 0.27));
      const width = w / segments;
      let v = 0.22;
      for (let i = 0; i < segments; i++) {
        const a = i * width - w / 2, x = a + width;
        const end = i === segments - 1 ? 0.22 : 0.155 + random() * 0.101;
        const y = (end + v) * 0.5, middle = (a + x) / 2;
        b.quad([a, -v - 0.068, 0.001], [x, -end - 0.068, 0.001], [x, -end + 0.026, 0.001],
          [a, -v + 0.026, 0.001], 0x833f29, 0x462c21);
        b.quad([a, -v, 0.002], [x, -end, 0.002], [x, -0.043, 0.002], [a, -0.043, 0.002],
          i % 3 ? 0x335934 : 0x416328, i % 5 ? 0x84b237 : 0x98bb3d);
        b.tri([a, -v + 0.08, 0.003], [middle, -y - random() * 0.092, 0.003], [x, -end + 0.07, 0.003],
          0x6a9d3b, 0x354824, 0x518731);
        b.tri([a, -0.014, 0.004], [a + 0.053, -0.095 - random() * 0.083, 0.004],
          [middle, -0.042, 0.004], 0xc2d84b, 0x579332, 0x9cbc45);
        if (i % 5 === 2) {
          const n = 0.064 + random() * 0.143;
          b.tri([a, -v, 0.002], [middle, -y - n, 0.002], [middle, -y + 0.024, 0.002],
            0x79401f, 0xcb7f42, 0x8e5731);
          b.tri([middle, -y - n - 0.025, 0.002], [x, -end - 0.05, 0.002], [middle, -y, 0.002],
            0xedb572, 0x995735, 0x824622);
        }
        v = end;
      }
      b.rect(0, -0.026, w, 0.052, 0.004, 0x8fae34, 0xd1d963);
    });
  }
}

function braces(b: Inlay, s: Solid) {
  edges(b, s, (brush, w, h) => {
    brush.rect(0, -0.031, w, 0.058, 0.002, 0x85482d, 0xe9ac5e);
    brush.rect(0, -h + 0.034, w, 0.067, 0.002, 0x472d28, 0x955733);
    brush.rect(0, -h * 0.51, w, 0.031, 0.002, 0xb17141, 0x78442c);
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 0.146);
      brush.rect(x, -h / 2, 0.194, h, 0.004, 0x3f2f32, 0x685043);
      brush.rect(x, -h / 2, 0.129, h, 0.006, 0x564039, 0xb88757);
      brush.jewel(x, -0.101, 0.052, 0.049, 0.009, 0xffd887, 0xa56d3b);
      brush.jewel(x, -h + 0.082, 0.039, 0.036, 0.009, 0xdcb575, 0x69472a);
    }
  });
  const w = s.max[0] - s.min[0], d = s.max[2] - s.min[2];
  b.at("top", (s.min[0] + s.max[0]) / 2, s.max[1], (s.min[2] + s.max[2]) / 2);
  for (const side of [-1, 1]) {
    b.rect(side * (w / 2 - 0.028), 0, 0.056, d, 0.002, 0x713e27);
    b.rect(0, side * (d / 2 - 0.025), w - 0.113, 0.048, 0.002, 0xffcd7b);
    for (const other of [-1, 1]) {
      const x = side * (w / 2 - 0.146), y = other * (d / 2 - 0.146);
      b.rect(x, y, 0.192, 0.192, 0.004, 0x543638, 0x876046);
      b.jewel(x, y, 0.06, 0.06, 0.005, 0xffedac, 0xcc8249);
    }
  }
}

function orchard(geometry: T.BufferGeometry, tiered: boolean) {
  const g = geometry.clone();
  const { position: p, color } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // The signed M03 pivot is on the west brink. Bend the shared trunk
    // into the terrace, returning to the original canopy before the fork.
    if (tiered && y < 0.37) {
      p.setX(i, x + 0.148 * (1 - T.MathUtils.smoothstep(y, 0, 0.34)));
    }
    if (y < 0.36) continue;
    const sun = T.MathUtils.smoothstep(y + x * 0.51 + z * 0.24, 0.4, 1.84);
    const orange = Math.max(0, Math.sin(5 * x + 3 * y) * Math.sin(9 * z - 4 * x));
    color.setXYZ(i,
      color.getX(i) * (0.47 + 0.81 * sun + 0.5 * orange),
      color.getY(i) * (0.74 + 0.46 * sun - 0.1 * orange),
      color.getZ(i) * (1.32 - 0.5 * sun));
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export function terraces(
  root: T.Group, level: Level, ramp: T.Texture, performance: boolean, cover: (mesh: T.Mesh) => void,
) {
  const soil = new Inlay(), timber = new Inlay();
  pasture(soil, level);
  summit(soil, level);
  meadowStripes(timber, level);
  const verge = fringe(level, performance);
  root.add(verge);
  for (const s of level.solids) if (s.mat === "wood" && !s.move) braces(timber, s);
  // Keep the underside in the deck batch so the original camera-cover
  // rule for a landing on the catch applies to the new braces as well.
  const plain = timber.indexCount;
  level.solids.forEach((s, i) => {
    if (s.mat === "wood" && !s.move)
      edges(timber, s, (face, w, h, side) => joinDeck(face, w, h, side, false, i % 2 === 1));
  });
  const finished = timber.indexCount;
  const borders = soil.mesh("grass-border", ramp), ties = timber.mesh("timber-bindings", ramp);
  for (const m of [borders, ties]) {
    m.material.polygonOffset = true;
    m.material.polygonOffsetFactor = -0.5;
    m.material.polygonOffsetUnits = -1;
    root.add(m);
    cover(m);
  }
  const fitted = terrainGeometry(level.id, level.solids, false, true);
  const groups: {
    mesh: T.Mesh; study: T.BufferGeometry; production: T.BufferGeometry;
    kind: "orchard" | "timber" | "terraces"; alternate?: T.BufferGeometry;
  }[] = [];
  for (const mesh of root.children) {
    if (!(mesh instanceof T.Mesh)) continue;
    const study = mesh.geometry as T.BufferGeometry;
    if (mesh.name.startsWith("orchard-")) {
      const production = orchard(study, mesh.name === "orchard-Tiered");
      const alternate = mesh.name === "orchard-Shrub" ? undefined : crownShape(production, mesh.name);
      groups.push({ mesh, study, production, alternate, kind: "orchard" });
      continue;
    }
    if (!mesh.name.startsWith("terrain-")) continue;
    const role = mesh.name.slice(8) as Parameters<typeof fitted.get>[0];
    const chart = fitted.get(role);
    if (!chart) continue;
    fitted.delete(role);
    if (role === "meadow") {
      if (study.attributes.uv1) chart.setAttribute("uv1", study.attributes.uv1);
      const production = grassTops(chart, level, performance ? 0.78 : 0.52);
      chart.dispose();
      groups.push({ mesh, study, production, kind: "terraces" });
    } else {
      if (study.attributes.color.count === chart.attributes.color.count)
        chart.setAttribute("color", study.attributes.color.clone());
      groups.push({ mesh, study, production: chart, kind: role === "timber" || role === "grain" ? "timber" : "terraces" });
    }
  }
  for (const unused of fitted.values()) unused.dispose();
  const current = { terraces: false, timber: false, orchard: false, fruit: false, hedge: false };
  return {
    show(turf: boolean, deck: boolean, trees: boolean, carved = false, fruit = false, hedge = false) {
      borders.visible = verge.visible = turf;
      ties.visible = deck;
      ties.geometry.setDrawRange(0, carved ? finished : plain);
      if (current.terraces === turf && current.timber === deck && current.orchard === trees &&
        current.fruit === fruit && current.hedge === hedge) return;
      current.terraces = turf;
      current.timber = deck;
      current.orchard = trees;
      current.fruit = fruit;
      current.hedge = hedge;
      for (const { mesh, study, production, kind, alternate } of groups) {
        const dressed = alternate && (mesh.name === "orchard-Hedge" ? hedge : fruit);
        mesh.geometry = !current[kind] ? study : dressed ? alternate : production;
      }
    },
    dispose() {
      for (const { mesh, study, production, alternate } of groups) {
        mesh.geometry = study;
        production.dispose();
        alternate?.dispose();
      }
    },
  };
}
