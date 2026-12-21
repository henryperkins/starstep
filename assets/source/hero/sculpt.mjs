// STARSTEP production Pip. Based on our accepted pip-craft/sculpt.mjs.
// World units. +Z nose, +X character left. Each named ring group carries a
// continuous skin region. Expression shapes reuse identical indices and UVs.
import * as T from "three";

const { PI, sin, cos, abs, exp, sqrt } = Math;
const bell = (x, w) => exp(-((x / w) ** 2));
const tau = 2 * PI;
const steps = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1), i));
const sides = [-1, 1];
const skull = [
  [0.02, 0.062, 0.07, 0.012],
  [0.075, 0.125, 0.124, 0.02],
  [0.097, 0.188, 0.178, 0.023],
  [0.116, 0.232, 0.197, 0.026],
  [0.139, 0.269, 0.21, 0.023],
  [0.162, 0.285, 0.222, 0.021],
  [0.187, 0.299, 0.23, 0.017],
  [0.208, 0.301, 0.232, 0.014],
  [0.229, 0.298, 0.235, 0.014],
  [0.239, 0.296, 0.237, 0.013],
  [0.255, 0.294, 0.24, 0.011],
  [0.268, 0.292, 0.243, 0.009],
  [0.29, 0.289, 0.248, 0.008],
  [0.32, 0.284, 0.248, 0.008],
  [0.35, 0.28, 0.243, 0.006],
  [0.385, 0.271, 0.235, 0.004],
  [0.43, 0.248, 0.218, 0.004],
  [0.485, 0.196, 0.179, 0.002],
  [0.535, 0.082, 0.073, 0.002],
  [0.55, 0.023, 0.024, 0.002],
];
function faceZ(x, y) {
  const high = skull.findIndex((r) => r[0] >= y);
  const a = skull[high - 1],
    b = skull[high];
  const [, w, d, z] = a.map((v, i) => v + ((b[i] - v) * (y - a[0])) / (b[0] - a[0]));
  return z + d * sqrt(Math.max(0, 1 - (x / w) ** 2)) + snout(x, y);
}
function snout(x, y) {
  const cheek = bell(abs(x) - 0.063, 0.093) * bell(y - 0.194, 0.067);
  return (
    (0.054 * cheek +
      0.052 * bell(x, 0.062) * bell(y - 0.23, 0.051) +
      0.019 * bell(x, 0.132) * bell(y - 0.163, 0.067)) *
    Math.min(1, Math.max(0, (0.287 - y) / 0.049))
  );
}
export function sculpt(uv, expression = "neutral") {
  const pos = [],
    tex = [],
    tri = [],
    joins = [],
    parts = [];
  // Close the two ends with fans. A rim can deliberately stay open where it
  // sinks into the skull, as in the eye inlays.
  function surface(
    name,
    role,
    n,
    rows,
    point,
    { reverse = false, start = true, end = true, coord } = {},
  ) {
    const first = pos.length / 3,
      begin = tri.length;
    function vertex(p, st) {
      pos.push(...p);
      tex.push(...uv(role, ...st));
      return pos.length / 3 - 1;
    }
    function face(a, b, c) {
      tri.push(a, reverse ? c : b, reverse ? b : c);
    }
    const stride = n + 1;
    rows.forEach((line, j) => {
      const v = j / (rows.length - 1),
        row = first + j * stride;
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          t = tau * (u - 0.5),
          s = sin(t),
          c = cos(t);
        vertex(point(line, s, c, u, v, i % n), coord ? coord(line, s, c, u, v) : [u, v]);
        if (j && i < n) {
          const k = row + i - stride;
          face(k, k + 1, k + stride);
          face(k + stride, k + 1, k + stride + 1);
        }
      }
      joins.push([row, row + n]);
    });
    function close(row, top) {
      const middle = [0, 0, 0],
        st = [0, 0];
      for (let i = row; i < row + n; i++) {
        middle.forEach((_, a) => (middle[a] += pos[3 * i + a] / n));
        st.forEach((_, a) => (st[a] += tex[i * 2 + a] / n));
      }
      const k = pos.length / 3;
      pos.push(...middle);
      tex.push(...st);
      for (let i = row; i < row + n; i++) {
        if (top) face(i, i + 1, k);
        else face(i + 1, i, k);
      }
    }
    if (start) close(first, false);
    if (end) close(first + stride * (rows.length - 1), true);
    parts.push({ name, role, first, count: pos.length / 3 - first, begin, triangles: (tri.length - begin) / 3 });
  }
  // Rows are y, half-width, half-depth, center-z, center-x.
  function lathe(name, role, n, rows, deform, options) {
    surface(
      name,
      role,
      n,
      rows,
      (r, s, c, u, v) => {
        const [y, w, d = w, z = 0, x = 0] = r,
          p = [x + w * s, y, z + d * c];
        return deform ? deform(p, s, c, u, v, r) : p;
      },
      options,
    );
  }
  function oval(name, role, center, radii, n = 10, m = 5, warp) {
    const [x, y, z] = center,
      [a, b, d] = radii;
    lathe(
      name,
      role,
      n,
      steps(m, (t) => {
        const f = PI * (t - 0.5) * 0.89;
        return [y + b * sin(f), a * cos(f), d * cos(f), z, x];
      }),
      warp,
    );
  }
  // Continuous strokes follow the surface, with a varying section at each end.
  function line(name, role, path, n = 4) {
    const sections = path.map(([x, y, z, r], i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        len = Math.hypot(dx, dy);
      return [x, y, z, r, dy / len, -dx / len];
    });
    surface(name, role, n, sections, ([x, y, z, r, dx, dy], s, c) => [
      x + dx * r * s,
      y + dy * r * s,
      z + r * c,
    ]);
  }
  lathe("skull", "face", 32, skull, ([x, y, z], s, c) => [x, y, z + (c > 0 ? snout(x, y) : 0)], {
    coord: ([y], s, c, u) => [u, (y - 0.02) / 0.53],
  });
  for (const side of sides) {
    // A pair of swept, overlapping clumps continues the muzzle mask past the jaw.
    for (const [i, curve] of [
      [
        [0.151, 0.175, 0.11, 0.037],
        [0.199, 0.175, 0.108, 0.052],
        [0.246, 0.188, 0.101, 0.043],
        [0.296, 0.199, 0.087, 0.031],
        [0.322, 0.214, 0.079, 0.015],
        [0.34, 0.229, 0.068, 0.002],
      ],
      [
        [0.157, 0.137, 0.103, 0.027],
        [0.194, 0.135, 0.103, 0.038],
        [0.242, 0.145, 0.09, 0.032],
        [0.275, 0.154, 0.083, 0.021],
        [0.306, 0.173, 0.071, 0.003],
      ],
    ].entries()) {
      surface(
        "cheek " + i,
        "muzzle",
        7,
        curve,
        ([x, y, z, r], s, c) => [side * x, y + r * s, z + r * c * 1.4],
        { reverse: side > 0 },
      );
    }
    // Hollow pinna. The back, rolled fur rim and recessed shell share one loop.
    const rim = [
      [0.347, 0.634],
      [0.363, 0.6],
      [0.365, 0.568],
      [0.349, 0.464],
      [0.325, 0.418],
      [0.27, 0.401],
      [0.244, 0.417],
      [0.203, 0.49],
      [0.221, 0.55],
      [0.251, 0.581],
      [0.296, 0.615],
      [0.333, 0.632],
    ];
    const earPoint = ([k, d], s, c, u, v, i) => {
      const [x, y] = rim[i],
        ex = 0.285 + k * (x - 0.285),
        ey = 0.5 + k * (y - 0.5);
      return [side * ex, ey + 0.014 * bell(ey - 0.634, 0.055), 0.119 + d - 0.79 * (ex - 0.285) - 0.16 * (ey - 0.5)];
    };
    surface(
      "ear",
      "peach",
      rim.length,
      [
        [0.17, -0.095],
        [0.72, -0.061],
        [0.96, -0.017],
        [1, 0.01],
        [0.962, 0.046],
        [0.849, 0.063],
        [0.736, 0.052],
      ],
      earPoint,
      { reverse: side > 0, end: false },
    );
    surface(
      "pinna",
      "shell",
      rim.length,
      [
        [0.736, 0.052],
        [0.66, 0.032],
        [0.44, 0.015],
        [0.16, 0.009],
      ],
      earPoint,
      {
        start: false,
        reverse: side > 0,
        coord: ([k], s, c, u) => {
          const [x, y] = rim[Math.round(u * rim.length) % rim.length];
          return [0.5 + (x - 0.285) * k * 6.8, 0.5 + (y - 0.5) * k * 4.72];
        },
      },
    );
  }
  // A raised front edge clears the brows. Drape the back lower than the front.
  const hat = ([x, y, z], s, c, u, v) => [
    x,
    y + (0.065 * c + 0.018 * (2 * c * c - 1)) * (1 - 0.52 * v),
    z,
  ];
  lathe(
    "knit crown",
    "crown",
    28,
    [
      [0.399, 0.264, 0.236, -0.015],
      [0.434, 0.289, 0.252, -0.017],
      [0.486, 0.295, 0.262, -0.018],
      [0.546, 0.283, 0.255, -0.018],
      [0.6, 0.241, 0.217, -0.018],
      [0.643, 0.173, 0.153, -0.018],
      [0.667, 0.102, 0.097, -0.018],
      [0.674, 0.04, 0.042, -0.018],
    ],
    (p, s, c, u, v) => {
      const f = 0.997 + 0.003 * cos(14 * tau * u);
      return [p[0] * f, p[1] + 0.068 * c * (1 - v), p[2] * f];
    },
  );
  lathe(
    "folded cuff",
    "brim",
    32,
    [
      [0.352, 0.287, 0.251, -0.008],
      [0.354, 0.3, 0.267, -0.008],
      [0.37, 0.314, 0.281, -0.008],
      [0.406, 0.318, 0.283, -0.008],
      [0.44, 0.313, 0.278, -0.008],
      [0.452, 0.305, 0.277, -0.008],
      [0.454, 0.29, 0.248, -0.008],
    ],
    paddedHat,
  );
  function paddedHat(p, s, c, u) {
    const [x, y, z] = hat(p, s, c, u, 0);
    const tuck = bell(abs(x) - 0.278, 0.047) * bell(z - 0.126, 0.087);
    return [x * (1 - 0.104 * tuck), y, z - 0.022 * tuck];
  }
  // Seed-shaped lobes keep the pom small when backlit.
  lathe(
    "pom",
    "pom",
    16,
    steps(8, (v, i) => {
      const a = PI * (v - 0.5) * 0.92;
      return [0.727 + 0.073 * sin(a), 0.071 * cos(a), 0.071 * cos(a), -0.02, 0, i];
    }),
    ([x, y, z], s, c, u, v, r) => {
      const f =
        0.976 + 0.094 * cos(8 * tau * u + PI * Math.floor(r[5] / 2)) + 0.052 * sin(8 * PI * v);
      return [x * f, y + sin(PI * v) * 0.005 * cos(tau * 5 * u), -0.02 + (z + 0.02) * f];
    },
  );
  // Eyelids, lip and the inner smile share the curved muzzle.
  const smile = expression === "celebrate";
  const hurt = expression === "hurt";
  const focus = expression === "focused";
  const shut = smile || hurt || expression === "blink";
  const mouthWidth = focus ? 0.067 : smile ? 0.085 : 0.096;
  const lip = t => hurt ? 0.184 + 0.009 * sin(PI * t) - 0.008 * t
    : 0.185 - (focus ? 0.005 : smile ? 0.004 : 0.019) * sin(t * PI) + 0.013 * t * t;
  const lash = x => {
    const t = Math.max(0, Math.min(1, (x - 0.051) / 0.114));
    return 0.29 + (smile ? 0.032 : hurt ? -0.02 : 0.012) * sin(PI * t);
  };
  function stroke(name, curve, depth = 0.004) {
    line(name, "boot", curve.map(([x, y, r]) => [x, y, faceZ(x, y) + depth, r]));
  }
  for (const side of sides) {
    surface(
      "eye", side < 0 ? "eye" : "eyeLeft", 16,
      [[0.19], [0.61], [0.93], [1.033]],
      ([r], s, c) => {
        const x = side * (0.108 + 0.057 * s * r);
        const y = shut ? lash(abs(x)) + 0.0012 * c * r :
          0.305 + (focus ? 0.051 : 0.062) * c * r + (focus ? 0.009 : 0.002) * s * r;
        return [x, y, faceZ(x, y) + (shut ? 0.002 : 0.023 * (1 - r * r) + 0.004)];
      },
      { reverse: side < 0, end: false, coord: ([r], s, c) => [0.5 + 0.48 * s * r, 0.5 + 0.48 * c * r] }
    );
    stroke("lid", steps(8, t => [
      side * (0.051 + 0.114 * t),
      shut ? lash(0.051 + 0.114 * t) : 0.305 + (focus ? 0.049 : 0.059) *
        sqrt(1 - (2 * t - 1) ** 2) + (2 * t - 1) * (focus ? 0.009 : 0.002),
      0.002 + (shut ? 0.008 : 0.004) * sin(PI * t),
    ]), shut ? 0.0085 : 0.005);
    stroke("brow", steps(7, t => [
      side * (0.059 + 0.096 * t),
      (focus ? 0.353 : hurt ? 0.365 : smile ? 0.385 : 0.379)
        + (focus ? 0.014 : hurt ? 0.006 : 0.019) * sin(PI * t)
        + (focus ? 0.029 : hurt ? -0.031 : -0.009) * t,
      0.0018 + 0.009 * sin(PI * (0.09 + 0.91 * t)),
    ]));
    stroke("mouth", steps(8, t => [side * mouthWidth * t, lip(t), 0.0034 + 0.0015 * t]), 0.008);
  }
  // The smile opens down from the lip. Every column stays in front of the
  // muzzle at both extremes. Interpolating through the muzzle caused gaps
  // while smiling, especially in profile and on the title screen.
  function ribbon(name, role, columns, rows, sample) {
    const first = pos.length / 3, begin = tri.length;
    for (let i = 0; i < columns; i++) {
      const u = i / (columns - 1);
      for (let j = 0; j < rows; j++) {
        const v = j / (rows - 1);
        pos.push(...sample(2 * u - 1, v));
        tex.push(...uv(role, 0.52 + 0.15 * u, 0.77 + 0.07 * v));
        if (i && j) {
          const d = pos.length / 3 - 1;
          tri.push(d - rows - 1, d - 1, d, d - rows - 1, d, d - rows);
        }
      }
    }
    parts.push({ name, role, first, count: columns * rows, begin, triangles: (tri.length - begin) / 3 });
  }
  function aperture(a, v) {
    const t = abs(a);
    const x = a * mouthWidth;
    const depth = smile ? 0.052 * (1 - t * t) : 0;
    const y = lip(t) - (1 - v) * (0.0009 + depth);
    return [x, y, faceZ(x, y) + 0.007 + (smile ? 0.005 * (1 - t) : 0)];
  }
  ribbon("laugh", "boot", 15, 3, aperture);
  // Keep the tongue on the same columns as the jaw, with the same crease
  // at the middle. Partial smiles then retain a single uninterrupted arc.
  ribbon("tongue", "innerEar", 7, 2, (a, v) => {
    const t = a * 3 / 7;
    const [x, y, z] = aperture(t, 0);
    const [, y2, z2] = aperture(t, 0.5);
    const u = 0.16 + 0.5 * v * (1.04 - a * a);
    return [x, y + (y2 - y) * u, z + (z2 - z) * u + 0.001];
  });
  oval("nose", "boot", [0, 0.235, 0.333], [0.039, 0.027, 0.025], 10, 5, ([x, y, z]) => [
    x * (1 + (y - 0.237) * 11),
    y,
    z,
  ]);
  oval("nose light", "cuff", [-0.011, 0.247, 0.354], [0.008, 0.003, 0.002], 6, 3);
  stroke("cleft", [
    [0, 0.228, 0.0029],
    [0, 0.214, 0.0029],
    [0, 0.195, 0.0027],
    [0, 0.185, 0.0029],
  ]);
  // Flared shell and a short, softly rolled lining.
  lathe("coat lining", "rib", 16, [
    [-0.275, 0.201, 0.156],
    [-0.271, 0.222, 0.168],
    [-0.257, 0.232, 0.177],
    [-0.229, 0.225, 0.174],
  ]);
  lathe(
    "coat shell",
    "jacket",
    22,
    [
      [-0.258, 0.222, 0.169],
      [-0.25, 0.234, 0.18],
      [-0.232, 0.237, 0.182],
      [-0.198, 0.226, 0.175],
      [-0.133, 0.208, 0.161],
      [-0.078, 0.199, 0.156],
      [-0.014, 0.199, 0.154],
      [0.028, 0.19, 0.152],
      [0.061, 0.166, 0.136],
      [0.091, 0.113, 0.113],
    ],
    ([x, y, z], s, c, u, v) => [x, y, z + 0.005 * bell(s, 0.14) * c * (1 - v)],
  );
  for (const side of sides) {
    const col = ([x, y, z]) => [x * side, y, z];
    // Each arm follows the elbow bend, independently of the coat flare.
    function limb(name, role, rows, tilt = 0) {
      lathe(
        name,
        role,
        10,
        rows,
        ([x, y, z], s, c, u, v, r) => [x * side, y + tilt * (x - r[4]), z],
        { reverse: side < 0 },
      );
    }
    limb(
      "sleeve",
      "sleeve",
      [
        [-0.187, 0.062, 0.065, 0.027, 0.293],
        [-0.161, 0.077, 0.079, 0.023, 0.284],
        [-0.127, 0.073, 0.075, 0.018, 0.273],
        [-0.093, 0.07, 0.07, 0.014, 0.257],
        [-0.05, 0.077, 0.078, 0.012, 0.238],
        [0.002, 0.074, 0.075, 0.011, 0.218],
        [0.035, 0.059, 0.06, 0.012, 0.198],
        [0.051, 0.028, 0.03, 0.014, 0.186],
      ],
      0.31,
    );
    limb(
      "sleeve cuff",
      "rib",
      [
        [-0.216, 0.068, 0.068, 0.029, 0.298],
        [-0.21, 0.075, 0.082, 0.029, 0.294],
        [-0.194, 0.079, 0.086, 0.027, 0.29],
        [-0.159, 0.082, 0.086, 0.025, 0.284],
        [-0.148, 0.077, 0.081, 0.025, 0.28],
        [-0.149, 0.066, 0.069, 0.023, 0.279],
      ],
      0.33,
    );
    limb(
      "paw",
      "peach",
      [
        [-0.323, 0.021, 0.023, 0.051, 0.323],
        [-0.311, 0.041, 0.048, 0.05, 0.325],
        [-0.287, 0.05, 0.058, 0.046, 0.318],
        [-0.244, 0.057, 0.059, 0.041, 0.313],
        [-0.201, 0.052, 0.052, 0.034, 0.302],
        [-0.181, 0.03, 0.031, 0.031, 0.301],
      ],
      0.13,
    );
    oval("thumb", "peach", col([0.282, -0.258, 0.09]), [0.023, 0.041, 0.026], 6, 4, ([x, y, z]) => [
      x + side * 0.22 * (y + 0.258),
      y,
      z,
    ]);
    limb("leg", "trouser", [
      [-0.433, 0.059, 0.061, 0.018, 0.115],
      [-0.383, 0.066, 0.069, 0.018, 0.115],
      [-0.345, 0.073, 0.08, 0.018, 0.115],
      [-0.31, 0.076, 0.083, 0.012, 0.114],
      [-0.28, 0.086, 0.085, 0.005, 0.109],
      [-0.221, 0.079, 0.081, 0.003, 0.107],
    ]);
    const boot = (name, role, rows) =>
      lathe(name, role, 12, rows, ([x, y, z]) => [x + side * 0.115, y, z]);
    boot("outsole", "sole", [
      [-0.58, 0.083, 0.127, 0.066],
      [-0.575, 0.091, 0.136, 0.066],
      [-0.551, 0.092, 0.137, 0.066],
      [-0.544, 0.089, 0.13, 0.066],
    ]);
    boot("boot", "shoe", [
      [-0.548, 0.087, 0.129, 0.066],
      [-0.534, 0.089, 0.134, 0.066],
      [-0.507, 0.087, 0.127, 0.063],
      [-0.483, 0.081, 0.113, 0.055],
      [-0.47, 0.072, 0.091, 0.036],
      [-0.452, 0.069, 0.075, 0.02],
      [-0.414, 0.072, 0.074, 0.015],
      [-0.386, 0.065, 0.067, 0.014],
    ]);
    boot("gaiter", "rib", [
      [-0.425, 0.071, 0.076, 0.015],
      [-0.419, 0.083, 0.082, 0.015],
      [-0.403, 0.086, 0.084, 0.015],
      [-0.373, 0.084, 0.08, 0.016],
      [-0.367, 0.072, 0.071, 0.017],
    ]);
  }
  // Dipped, overlapping folds. The ribbons curve back over the shoulders.
  lathe(
    "scarf",
    "wrap",
    22,
    [
      [-0.025, 0.178, 0.167, 0.022],
      [-0.013, 0.205, 0.185, 0.022],
      [0.021, 0.219, 0.196, 0.023],
      [0.043, 0.204, 0.185, 0.021],
      [0.052, 0.215, 0.198, 0.019],
      [0.07, 0.221, 0.205, 0.018],
      [0.098, 0.211, 0.202, 0.013],
      [0.119, 0.174, 0.187, 0.012],
    ],
    ([x, y, z], s, c, u, v) => [
      x,
      y + 0.036 * s * (2 * v - 1) + 0.009 * (1 - c) - 0.009 * cos(2 * tau * u),
      z,
    ],
  );
  for (const side of sides) {
    const offset = side > 0 ? 0 : 0.035;
    lathe(
      "scarf end",
      "streamer",
      8,
      [
        [-0.106, 0.055, 0.019, -0.239, 0.134],
        [-0.102, 0.062, 0.025, -0.234, 0.131],
        [-0.079, 0.063, 0.026, -0.226, 0.126],
        [-0.04, 0.061, 0.027, -0.213, 0.108],
        [0.02, 0.06, 0.026, -0.193, 0.081],
        [0.074, 0.055, 0.029, -0.182, 0.069],
        [0.113, 0.052, 0.027, -0.135, 0.056],
      ],
      ([x, y, z], s, c, u, v, r) => [
        side * x,
        y + 0.29 * (x - r[4]) + offset * (1 - v),
        z + 0.005 * cos(4 * tau * u),
      ],
      { reverse: side < 0 },
    );
  }
  // One non-emissive compass fastening, four raised facets over a felt rosette.
  oval("clasp seat", "coatShadow", [0, -0.073, 0.164], [0.05, 0.054, 0.014], 12, 4);
  const star = [
    [0, 0.047],
    [0.013, 0.014],
    [0.043, 0],
    [0.013, -0.014],
    [0, -0.047],
    [-0.012, -0.014],
    [-0.043, 0],
    [-0.012, 0.014],
  ];
  for (let i = 0; i < 8; i++) {
    const base = pos.length / 3;
    for (const [x, y, z] of [
      [0, 0, 0.195],
      [...star[(i + 1) % 8], 0.17],
      [...star[i], 0.17],
    ]) {
      pos.push(x, y - 0.073, z);
      tex.push(...uv(i % 2 === 0 ? "scarf" : "cuff"));
    }
    tri.push(base, base + 1, base + 2);
  }
  parts.push({ name: "compass", role: "scarf", first: pos.length / 3 - 24, count: 24, begin: tri.length - 24, triangles: 8 });
  // One curved shell. Crossing a band only changes the paint.
  surface(
    "tail",
    "tail",
    12,
    [
      [-0.18, 0, 0.036, 0],
      [-0.16, -0.115, 0.066, 0.09],
      [-0.145, -0.183, 0.084, 0.19],
      [-0.117, -0.238, 0.092, 0.28],
      [-0.092, -0.296, 0.088, 0.39],
      [-0.063, -0.343, 0.081, 0.48],
      [-0.032, -0.385, 0.075, 0.56],
      [0.006, -0.435, 0.069, 0.65],
      [0.043, -0.475, 0.06, 0.75],
      [0.071, -0.505, 0.048, 0.84],
      [0.093, -0.524, 0.033, 0.91],
      [0.115, -0.539, 0.016, 0.97],
      [0.125, -0.546, 0.005, 1],
    ],
    ([y, z, r, v], s, c) => {
      const a = 0.26 + 0.58 * v;
      return [r * s, y + r * c * cos(a), z + r * c * sin(a)];
    },
    { coord: ([, , , v], s, c, u) => [u, v] },
  );
  // Edge wear breaks the profile of the heel. Retain a level contact patch.
  for (const {name,first,count} of parts) {
    if (name !== "outsole" && name !== "boot") continue;
    for (let i = first * 3; i < (first + count) * 3; i += 3) {
      const z = pos[i + 2];
      pos[i + 1] += Math.max(0, z - 0.14) ** 2 * 2.4;
      pos[i] += Math.sign(pos[i]) * (z - 0.066) * 0.036;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute(
    "uv",
    new T.Uint16BufferAttribute(
      tex.map((f) => Math.round(f * 65535)),
      2,
      true,
    ),
  );
  geo.setIndex(tri);
  geo.computeVertexNormals();
  const normals = geo.getAttribute("normal");
  for (const [a, b] of joins) {
    const n = new T.Vector3()
      .fromBufferAttribute(normals, a)
      .add(new T.Vector3().fromBufferAttribute(normals, b))
      .normalize();
    for (const i of [a, b]) normals.setXYZ(i, n.x, n.y, n.z);
  }
  geo.computeBoundingBox();
  return { geo, parts };
}
