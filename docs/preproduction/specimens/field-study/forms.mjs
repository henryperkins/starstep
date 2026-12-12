import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Clockwise around the box. Rebuild each UV island rather than stretching a
// single tile over a whole island. BoxGeometry has 4 unique vertices per face.
function slab(add, w, h, d, x, y, z, faces) {
  const box = new T.BoxGeometry(w, h, d).translate(x, y, z);
  const { position, uv } = box.attributes;
  for (let face = 0; face < 6; face++) {
    const [role, across = 1, down = 1, tint = "#ffffff"] = faces[face];
    if (!role) continue;
    const patch = new T.BufferGeometry();
    for (const [name, attr] of Object.entries(box.attributes)) {
      const n = attr.itemSize;
      patch.setAttribute(
        name,
        new T.BufferAttribute(attr.array.slice(face * 4 * n, (face + 1) * 4 * n), n),
      );
    }
    patch.setIndex([0, 2, 1, 2, 3, 1]);
    for (let i = 0; i < 4; i++) {
      const j = face * 4 + i;
      if (role === "meadow") {
        // M00, MP00 and MP00B meet at the same height.
        const px = position.getX(j),
          pz = position.getZ(j);
        patch.attributes.uv.setXY(i, (px * 0.94 + pz * 0.34) / 5.5, (px * 0.34 - pz * 0.94) / 5.5);
      } else {
        patch.attributes.uv.setXY(i, uv.getX(j) * across, 1 - (1 - uv.getY(j)) * down);
      }
    }
    add(role, patch, tint);
  }
  box.dispose();
}

function crown(add, w, h, d, x, top, z) {
  const cap = Math.min(0.22, h / 2);
  const a = ["sod", d / 2.2],
    b = ["sod", w / 2.2];
  slab(add, w, cap, d, x, top - cap / 2, z, [a, a, ["meadow"], [], b, b]);
  const c = ["bank", d / 3, (h - cap) / 3],
    e = ["bank", w / 3, (h - cap) / 3];
  slab(add, w, h - cap, d, x, top - (h + cap) / 2, z, [
    c,
    c,
    [],
    ["bank", w / 3, d / 3, "#937363"],
    e,
    e,
  ]);
}

function deck(add, w, h, d, x, top, z) {
  const lip = 0.14;
  const rows = Math.round(d / 0.6) / 4;
  const ends = ["grain", rows],
    edge = ["timber", 1, 0.25];
  slab(add, w, lip, d, x, top - lip / 2, z, [
    ends,
    ends,
    ["timber", 1, rows],
    ["timber", 1, rows, "#965e41"],
    edge,
    edge,
  ]);
  const dark = ["timber", 1, 0.25, "#ae825e"];
  slab(add, w - 0.1, h - lip, d - 0.24, x, top - (h + lip) / 2, z, [
    dark,
    dark,
    [],
    ["timber", 1, rows, "#866652"],
    dark,
    dark,
  ]);
  // Two shallow joist ends, entirely inside the volume, even for MP03/04.
  for (const sign of [-1, 1]) {
    const end = ["grain", 0.25, 1, "#dca774"];
    slab(add, 0.24, h - lip, d - 0.04, x + sign * (w / 2 - 0.32), top - (h + lip) / 2, z, [
      dark,
      dark,
      [],
      dark,
      end,
      end,
    ]);
  }
}

function arch(add, gate) {
  const { x, y, z } = gate;
  function carving(points, depth, tint) {
    const s = new T.Shape(points.map(([u, v]) => new T.Vector2(u, v)));
    const part = new T.ExtrudeGeometry(s, {
      depth: depth - 0.05,
      bevelSegments: 1,
      bevelSize: 0.023,
      bevelThickness: 0.025,
    });
    const { uv } = part.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.5, uv.getY(i) / 1.5);
    add("limestone", part.translate(x, y, z - depth / 2 + 0.025), tint);
  }
  // Closed back, two staggered piers and seven fitted arch stones.
  const block = (cx, w, lo, hi, depth, tint) =>
    carving(
      [
        [cx - w / 2, lo],
        [cx + w / 2, lo],
        [cx + w / 2, hi],
        [cx - w / 2, hi],
      ],
      depth,
      tint,
    );
  block(0, 1.96, 0.025, 2.74, 0.16, "#88775e");
  block(0, 1.94, 0.025, 0.32, 0.29, "#dfd0b2");
  block(0, 1.84, 0.37, 0.49, 0.33, "#fff4db");
  for (const side of [-1, 1]) {
    const cx = side * 1.12;
    block(cx, 0.41, 0.025, 0.29, 0.36, "#dfd0b2");
    block(cx, 0.4, 0.34, 0.44, 0.35, "#fff7de");
    for (let j = 0; j < 4; j++)
      block(cx, 0.31, 0.49 + 0.44 * j, 0.87 + 0.44 * j, 0.3, j % 2 ? "#f4e7cf" : "#fff9eb");
    block(cx, 0.41, 2.25, 2.39, 0.36, "#fff9e8");
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 7 + 0.034,
      b = ((i + 1) * Math.PI) / 7 - 0.034;
    const point = (t, outer) => [
      (outer ? 1.3 : 0.97) * Math.cos(t),
      2.414 + (outer ? (i === 3 ? 0.86 : 0.79) : 0.5) * Math.sin(t),
    ];
    carving(
      [point(a, false), point(a, true), point(b, true), point(b, false)],
      i === 3 ? 0.36 : 0.3,
      i % 2 ? "#fff8e7" : "#eddcc0",
    );
  }
  add("tablet", new T.BoxGeometry(1.91, 2.41, 0.08).translate(x, y + 1.715, z + 0.088));
}

export function buildStudy(world, sim) {
  const buckets = new Map();
  const bounds = [];
  function add(role, geo, tint = "#ffffff") {
    const rgb = new T.Color(tint);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    if (!buckets.has(role)) buckets.set(role, []);
    buckets.get(role).push(geo);
  }
  // Only replace the static grass and timber batches, leaving camera proxies,
  // markers, collectibles, enemies and shadow receivers outside this set intact.
  const keep = sim.level.id === "keep";
  const kinds = keep ? ["grass", "dirt"] : ["grass", "dirt", "plank", "bark"];
  for (const kind of kinds) {
    const map = world.paintCache.get(kind);
    const matches = world.levelRoot.children.filter(
      (o) => o.isMesh && o.material.map === map && o.geometry.type === "BufferGeometry",
    );
    if (!map || matches.length !== 1) throw new Error("unexpected static batch for " + kind);
    matches[0].visible = false;
  }
  sim.solids.forEach(({ min, max, mat, move }, index) => {
    if (mat !== "grass" && (keep || mat !== "wood")) return;
    if (move) throw new Error("unexpected mover");
    const [w, h, d] = max.map((v, i) => v - min[i]);
    const footprint = new T.Box3();
    const topCorners = new Set();
    function checked(role, geo, tint) {
      geo.computeBoundingBox();
      footprint.union(geo.boundingBox);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getY(i) - max[1]) > 1e-5) continue;
        for (const x of [min[0], max[0]])
          for (const z of [min[2], max[2]]) {
            if (Math.abs(p.getX(i) - x) < 1e-5 && Math.abs(p.getZ(i) - z) < 1e-5)
              topCorners.add(x + "/" + z);
          }
      }
      add(role, geo, tint);
    }
    (mat === "grass" ? crown : deck)(checked, w, h, d, min[0] + w / 2, max[1], min[2] + d / 2);
    if (
      topCorners.size !== 4 ||
      footprint.min.distanceTo(new T.Vector3(...min)) > 1e-5 ||
      footprint.max.distanceTo(new T.Vector3(...max)) > 1e-5
    )
      throw new Error("support mismatch at " + index);
    bounds.push({ index, mat, min, max });
  });
  if (keep) {
    const gate = sim.level.props.find((p) => p.k === "arch" && p.label === "Meadow");
    const old = world.levelRoot.children.filter(
      (o) => Math.abs(o.position.x - gate.x) < 1.4 && Math.abs(o.position.z - gate.z) < 0.2,
    );
    if (old.length !== 5) throw new Error("G1 layout changed");
    old.forEach((o) => (o.visible = false));
    arch(add, gate);
  }
  const groups = [];
  for (const [role, parts] of buckets) {
    const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
    const geometry = mergeGeometries(flat);
    for (const g of new Set([...parts, ...flat])) g.dispose();
    groups.push({ role, geometry });
  }
  return { groups, bounds };
}
