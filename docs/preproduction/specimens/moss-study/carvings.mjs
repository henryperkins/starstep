import * as T from "three";
import { regions } from "./atlas.mjs";

const tau = Math.PI * 2;
const v3 = (...args) => new T.Vector3(...args);
const gray = new T.Color(0xffffff);

// Join polar strips with indexed caps. Each chart shares the normal across its UV seam.
function carving(name, material) {
  const xyz = [],
    colors = [],
    uv = [],
    indices = [],
    seams = [],
    feet = [];
  function put(p, tile, u, v, tint, foot = 0) {
    const [x, y, w, h] = regions[tile],
      index = xyz.length / 3;
    xyz.push(...p);
    uv.push((x + w * u) / 512, (y + h * v) / 512);
    colors.push(tint.r, tint.g, tint.b);
    feet.push(foot);
    return index;
  }
  function join(a, b, n) {
    for (let j = 0; j < n; j++) {
      if (a.length > 1) indices.push(a[j], a[j + 1], b[j] ?? b[0]);
      if (b.length > 1) indices.push(a[j + 1] ?? a[0], b[j + 1], b[j]);
    }
  }
  function bulb(n, rings, tile, { tint = gray, foot = 0, shape = (p) => p } = {}) {
    let last;
    const bottom = rings[0][0],
      height = rings.at(-1)[0] - bottom;
    for (const [i, [y, rx, rz = rx]] of rings.entries()) {
      const loop = [],
        v = 1 - (y - bottom) / height;
      for (let j = 0; j <= (rx ? n : 0); j++) {
        const u = rx ? j / n : 0.5,
          a = tau * (u - 0.5);
        const p = shape([rx * Math.sin(a), y, rz * Math.cos(a)], a, i, v);
        loop.push(put(p, tile, u, v, tint, foot));
      }
      if (rx) seams.push([loop[0], loop[n]]);
      if (last) join(last, loop, n);
      last = loop;
    }
  }
  function eye(side, profile) {
    // A shallow convex inlay follows the curved seed face at its perimeter.
    const n = 16;
    let last;
    for (const [r, lift] of [
      [1, -0.013],
      [0.956, 0.011],
      [0.82, 0.034],
      [0.5, 0.055],
      [0, 0.065],
    ]) {
      const loop = [];
      for (let i = 0; i <= (r ? n : 0); i++) {
        const a = (tau * i) / n,
          u = r * Math.cos(a),
          v = r * Math.sin(a);
        const x = side * (0.128 + 0.011 * v) + u * 0.101,
          y = 0.085 + v * 0.119;
        const k = profile.findIndex(([level]) => level >= y),
          [h0, w0, d0] = profile[k - 1],
          [h1, w1, d1] = profile[k];
        const t = (y - h0) / (h1 - h0),
          w = w0 + t * (w1 - w0),
          d = d0 + t * (d1 - d0);
        const z = d * Math.sqrt(1 - (x / w) ** 2) + lift;
        loop.push(put([x, y, z], "eye", 0.5 + 0.5 * u * side, 0.5 - 0.5 * v, gray));
      }
      if (r) seams.push([loop[0], loop[n]]);
      if (last) join(last, loop, n);
      last = loop;
    }
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const normals = geo.attributes.normal;
    for (const [a, b] of seams) {
      const q = v3()
        .fromBufferAttribute(normals, a)
        .add(v3().fromBufferAttribute(normals, b))
        .normalize();
      for (const i of [a, b]) normals.setXYZ(i, q.x, q.y, q.z);
    }
    if (feet.some(Boolean)) {
      // A small alternating stride and body roll. The rigid soles never move below neutral.
      geo.morphTargetsRelative = true;
      geo.morphAttributes.position = [-1, 1].map((sign) => {
        const delta = [];
        for (const [i, side] of feet.entries()) {
          const x = xyz[i * 3],
            y = xyz[i * 3 + 1];
          if (side) delta.push(0, side === sign ? 0.041 : 0, 0.069 * side * sign);
          else delta.push(0.049 * y * sign, -0.049 * x * sign, 0);
        }
        const attr = new T.Float32BufferAttribute(delta, 3);
        attr.name = sign === 1 ? "StepRight" : "StepLeft";
        return attr;
      });
    }
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    return mesh;
  }
  return { bulb, eye, finish };
}

function critter(material) {
  const { bulb, eye, finish } = carving("MossCritter", material);
  const body = [
    [-0.3, 0, 0],
    [-0.286, 0.148, 0.13],
    [-0.249, 0.257, 0.236],
    [-0.176, 0.336, 0.295],
    [-0.086, 0.38, 0.332],
    [0, 0.388, 0.346],
    [0.083, 0.373, 0.331],
    [0.166, 0.327, 0.288],
    [0.236, 0.261, 0.23],
    [0.291, 0.172, 0.153],
    [0.32, 0.089, 0.08],
    [0.33, 0, 0],
  ];
  bulb(20, body, "coat");
  for (const side of [-1, 1]) {
    eye(side, body);
    bulb(
      12,
      [
        [-0.36, 0, 0],
        [-0.36, 0.075, 0.107],
        [-0.338, 0.103, 0.146],
        [-0.302, 0.113, 0.153],
        [-0.266, 0.104, 0.131],
        [-0.238, 0.076, 0.094],
        [-0.216, 0, 0],
      ],
      "soles",
      {
        foot: side,
        shape: ([x, y, z]) => [x + side * (0.164 + 0.14 * z), y, z + 0.081 - (y + 0.3) * 0.36],
      },
    );
  }
  return finish();
}

function orchard(material, variant) {
  const { bulb, finish } = carving(["Tiered", "Narrow", "Low"][variant], material);
  bulb(
    7,
    [
      [0, 0],
      [0, 0.144],
      [0.1, 0.119],
      [0.31, 0.087],
      [0.63, 0.069],
      [0.78, 0],
    ],
    "bark",
    {
      shape: ([x, y, z]) => [x + 0.048 * Math.sin(y * 8), y, z + y * 0.02],
    },
  );
  // x,z, centre, radius, half height, warmth of each branch mass
  const tiers = [
    [
      [0, 0, 0.77, 0.738, 0.39, 0xa3c5a8],
      [-0.046, 0.018, 1.12, 0.609, 0.42, 0xd6eba6],
      [0.06, -0.03, 1.45, 0.39, 0.309, 0xffffcb],
    ],
    [
      [0, 0, 0.79, 0.538, 0.41, 0x9ebfab],
      [0.032, -0.025, 1.16, 0.43, 0.408, 0xcbe3b6],
      [-0.048, 0.022, 1.467, 0.31, 0.291, 0xf5fabc],
    ],
    [
      [0, 0, 0.762, 0.734, 0.393, 0xb2cd93],
      [-0.259, 0.051, 1.049, 0.451, 0.389, 0xe1efb0],
      [0.327, -0.05, 1.061, 0.38, 0.328, 0xfff7a7],
    ],
  ][variant];
  for (const [i, [cx, cz, cy, width, height, ink]] of tiers.entries()) {
    const phase = i * 1.74 + variant;
    bulb(
      10,
      [
        [-1, 0],
        [-0.79, 0.61],
        [-0.47, 0.98],
        [0.11, 0.964],
        [0.595, 0.742],
        [0.88, 0.383],
        [1, 0],
      ],
      "canopy",
      {
        tint: new T.Color(ink),
        shape: ([x, y, z], a, j) => {
          const k = 1 + 0.05 * Math.sin(3 * a + phase) + 0.03 * Math.cos(5 * a + j);
          const flutes =
            Math.abs(x) + Math.abs(z) > 0.01
              ? 0.092 * Math.sin(a * 5 + phase) * Math.max(0, 0.63 - y)
              : 0;
          return [cx + width * x * k, cy + height * (y + flutes), cz + z * width * 0.964 * k];
        },
      },
    );
  }
  return finish();
}

function shrub(material, hedge) {
  const { bulb, finish } = carving(hedge ? "Hedge" : "Shrub", material);
  const lobes = hedge
    ? [
        [-0.171, 0.01, 0.181, 0.201, 0.181],
        [0.025, -0.051, 0.266, 0.224, 0.266],
        [0.183, 0.065, 0.179, 0.189, 0.179],
      ]
    : [
        [-0.102, 0, 0.235, 0.26, 0.235],
        [0.139, 0.037, 0.179, 0.225, 0.179],
      ];
  for (const [i, [x, z, y, rx, ry]] of lobes.entries()) {
    bulb(
      7,
      [
        [-1, 0],
        [-0.69, 0.75],
        [-0.05, 1],
        [0.56, 0.807],
        [0.851, 0.503],
        [1, 0],
      ],
      "canopy",
      {
        tint: new T.Color(i % 2 ? 0x83b499 : 0x9aba93),
        shape: ([u, v, w]) => [x + u * rx + 0.024 * v, y + v * ry, z + w * (rx + 0.02)],
      },
    );
  }
  return finish();
}

export function models(material) {
  return [
    critter(material),
    ...[0, 1, 2].map((k) => orchard(material, k)),
    shrub(material, false),
    shrub(material, true),
  ];
}
