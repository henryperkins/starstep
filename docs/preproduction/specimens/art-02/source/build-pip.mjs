/**
 * Canonical nonproduction Pip specimen.
 *
 * Lineage: the MR-KF02 pip-proxy construction (ellipsoids, four-band tail,
 * soles at Y=-0.58, root at the body center, +Z front). The nose is seated
 * on the scheduled muzzle front (z=0.358) so it does not stick past that
 * datum. Expressions are groups of the same mesh, not separate sculpts.
 *
 * This file is the editable generator. `pip-specimen.obj` is the DCC source
 * it writes. Neither file is a production hero.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Ray, Vector3 } from "three";

export const PALETTE = {
  fur: "#EAB18C",
  muzzle: "#F5E7CF",
  innerEar: "#D9917C",
  cap: "#B74C3D",
  cuff: "#E8DDC1",
  scarf: "#D9A548",
  coat: "#477B70",
  boot: "#352B26",
  sole: "#211D1D",
  ink: "#253845",
  tailTeal: "#477B70",
  tailCream: "#E8DDC1",
  tailTip: "#D9A548",
};

const ENVELOPE = { width: 0.78, height: 1.38, depth: 0.93 };
const MUZZLE_FRONT_Z = 0.255 + 0.103;

function add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function scale(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}
function len(a) {
  return Math.hypot(a[0], a[1], a[2]);
}
function norm(a) {
  const l = len(a) || 1;
  return scale(a, 1 / l);
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function group(name, role) {
  return { name, role, positions: [], indices: [] };
}

function ellipsoid(mesh, c, r, lat, lon) {
  // Share the seam and each pole so normals are continuous and pole fans
  // contain only real triangles. Longitude runs from +X towards +Z.
  const north = mesh.positions.length / 3;
  mesh.positions.push(c[0], c[1] + r[1], c[2]);
  for (let i = 1; i < lat; i++) {
    const phi = (i / lat) * Math.PI;
    const sy = Math.cos(phi);
    const sr = Math.sin(phi);
    for (let j = 0; j < lon; j++) {
      const theta = (j / lon) * Math.PI * 2;
      mesh.positions.push(c[0] + r[0] * sr * Math.cos(theta), c[1] + r[1] * sy, c[2] + r[2] * sr * Math.sin(theta));
    }
  }
  const south = mesh.positions.length / 3;
  mesh.positions.push(c[0], c[1] - r[1], c[2]);
  for (let j = 0; j < lon; j++) {
    const next = (j + 1) % lon;
    mesh.indices.push(north, north + 1 + next, north + 1 + j);
    for (let row = north + 1; row < south - lon; row += lon) {
      const a = row + j;
      const b = row + next;
      mesh.indices.push(a, b, a + lon, b, b + lon, a + lon);
    }
    mesh.indices.push(south - lon + j, south - lon + next, south);
  }
}

function ring(center, axis, radius, n, helper) {
  const dir = norm(axis);
  const u = norm(cross(dir, helper));
  const v = cross(dir, u);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return add(center, add(scale(u, Math.cos(t) * radius), scale(v, Math.sin(t) * radius)));
  });
}

function tube(mesh, rings, startCap, endCap) {
  const n = rings[0].length;
  for (const row of rings) mesh.positions.push(...row.flat());
  for (let row = 0; row < rings.length - 1; row++) {
    for (let i = 0; i < n; i++) {
      const a = row * n + i;
      const b = row * n + (i + 1) % n;
      mesh.indices.push(a, b, a + n, b, b + n, a + n);
    }
  }
  if (startCap) {
    const center = mesh.positions.length / 3;
    mesh.positions.push(...startCap);
    for (let i = 0; i < n; i++) mesh.indices.push(center, (i + 1) % n, i);
  }
  if (endCap) {
    const center = mesh.positions.length / 3;
    mesh.positions.push(...endCap);
    const last = (rings.length - 1) * n;
    for (let i = 0; i < n; i++) mesh.indices.push(center, last + i, last + (i + 1) % n);
  }
}

function box(mesh, c, r) {
  const x0 = c[0] - r[0];
  const y0 = c[1] - r[1];
  const z0 = c[2] - r[2];
  const x1 = c[0] + r[0];
  const y1 = c[1] + r[1];
  const z1 = c[2] + r[2];
  const base = mesh.positions.length / 3;
  const verts = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ];
  for (const v of verts) mesh.positions.push(v[0], v[1], v[2]);
  const faces = [
    [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7],
    [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5],
    [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7],
  ];
  for (const f of faces) mesh.indices.push(base + f[0], base + f[1], base + f[2]);
}

function tri(mesh, a, b, c) {
  const base = mesh.positions.length / 3;
  for (const p of [a, b, c]) mesh.positions.push(p[0], p[1], p[2]);
  mesh.indices.push(base, base + 1, base + 2);
}

function boundsOf(groups) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  for (const mesh of groups) {
    triangles += mesh.indices.length / 3;
    for (let i = 0; i < mesh.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = mesh.positions[i + k];
        if (v < min[k]) min[k] = v;
        if (v > max[k]) max[k] = v;
      }
    }
  }
  return {
    min,
    max,
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
    triangles,
  };
}

function bodyGroups() {
  const g = [];
  const addE = (name, role, c, r, lat = 7, lon = 12) => {
    const mesh = group(name, role);
    ellipsoid(mesh, c, r, lat, lon);
    g.push(mesh);
  };
  addE("body-torso", "coat", [0, -0.075, 0], [0.237, 0.2, 0.182]);
  addE("body-head", "fur", [0, 0.285, 0.008], [0.3, 0.265, 0.25], 8, 14);
  addE("body-muzzle", "muzzle", [0, 0.225, 0.255], [0.17, 0.09, 0.103]);
  addE("body-cap", "cap", [0, 0.53, -0.018], [0.294, 0.145, 0.265]);
  addE("body-cap-cuff", "cuff", [0, 0.447, -0.012], [0.302, 0.045, 0.269], 5, 12);
  addE("body-pom", "scarf", [0, 0.727, -0.02], [0.073, 0.073, 0.073], 6, 10);
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? "L" : "R";
    const ear = group(`body-ear-${side}`, "fur");
    const base = [sign * 0.24, 0.44, -0.01];
    const tip = [sign * 0.3, 0.67, 0.005];
    const axis = sub(tip, base);
    tube(ear, [ring(base, axis, 0.095, 6, [0, 0, 1]), ring(tip, axis, 0.008, 6, [0, 0, 1])], base, tip);
    g.push(ear);
    const inner = group(`body-inner-ear-${side}`, "innerEar");
    tri(inner, [sign * 0.205, 0.47, 0.065], [sign * 0.29, 0.64, 0.032], [sign * 0.292, 0.47, 0.059]);
    if (sign > 0) inner.indices.reverse();
    g.push(inner);
    addE(`body-leg-${side}`, "coat", [sign * 0.115, -0.365, 0.035], [0.078, 0.128, 0.086], 6, 10);
    addE(`body-boot-${side}`, "boot", [sign * 0.115, -0.522, 0.066], [0.092, 0.058, 0.137], 6, 10);
    addE(`body-boot-cuff-${side}`, "cuff", [sign * 0.115, -0.458, 0.038], [0.093, 0.04, 0.095], 5, 10);
    addE(`body-sole-${side}`, "sole", [sign * 0.115, -0.555, 0.066], [0.09, 0.025, 0.135], 4, 10);
    addE(`body-arm-${side}`, "coat", [sign * 0.298, -0.104, 0.003], [0.072, 0.144, 0.079], 6, 10);
    addE(`body-paw-${side}`, "fur", [sign * 0.303, -0.222, 0.015], [0.061, 0.06, 0.062], 5, 8);
  }
  // Keep the wrap below the cheek and the clasp embedded in the coat.
  addE("body-collar", "cuff", [0, 0.064, 0.015], [0.247, 0.04, 0.195], 5, 12);
  addE("body-scarf", "scarf", [0, 0.095, 0.015], [0.245, 0.057, 0.204], 5, 12);
  addE("body-scarf-back", "scarf", [0, 0.087, -0.169], [0.09, 0.11, 0.035], 5, 8);
  addE("body-clasp", "scarf", [0, 0.019, 0.159], [0.038, 0.038, 0.016], 5, 8);
  addE("body-clasp-face", "cuff", [0, 0.019, 0.173], [0.016, 0.016, 0.006], 4, 8);
  // Nose front is the scheduled muzzle front. The MR-KF02 proxy put this
  // ellipsoid at z=0.355 with half-depth 0.018, which reached z=0.373.
  addE("body-nose", "ink", [0, 0.256, MUZZLE_FRONT_Z - 0.018], [0.039, 0.027, 0.018], 5, 8);
  // Continue the first teal band into the coat through the v0.3 tail.01
  // and pelvis landmarks. The exterior base, curve and tip stay in place.
  const points = [
    [0, -0.18, 0],
    [0, -0.16, -0.16],
    [0, -0.11, -0.235],
    [0, -0.068, -0.3],
    [0, -0.015, -0.36],
    [0, 0.042, -0.438],
    [0, 0.08, -0.55],
  ];
  const radii = [0.055, 0.083, 0.088, 0.084, 0.075, 0.061, 0.008];
  // One cross section per joint, shared across color boundaries. Only
  // the buried end and tip have caps.
  const rings = points.map((point, i) => {
    const axis = sub(points[i + 1] ?? point, points[i - 1] ?? point);
    return ring(point, axis, radii[i], 10, [0, 1, 0]);
  });
  const bands = ["tailTeal", "tailCream", "tailTeal", "tailTip"];
  bands.forEach((role, index) => {
    const mesh = group(`body-tail-${index}-${role}`, role);
    const rows = index === 0 ? rings.slice(0, 4) : rings.slice(index + 2, index + 4);
    tube(mesh, rows, index === 0 ? points[0] : null, index === bands.length - 1 ? points.at(-1) : null);
    g.push(mesh);
  });
  return g;
}

// Fit the marks to the actual triangulated surface, including the cheek
// slope in profile. Their local Z now measures relief from that surface.
function fitToFace(mesh, surface) {
  const vertices = surface.indices.map((i) => new Vector3().fromArray(surface.positions, 3 * i));
  const ray = new Ray(new Vector3(), new Vector3(0, 0, -1));
  const hit = new Vector3();
  for (let i = 0; i < mesh.positions.length; i += 3) {
    ray.origin.set(mesh.positions[i], mesh.positions[i + 1], 1);
    let z = -Infinity;
    for (let j = 0; j < vertices.length; j += 3) {
      if (ray.intersectTriangle(vertices[j], vertices[j + 1], vertices[j + 2], true, hit)) {
        z = Math.max(z, hit.z);
      }
    }
    if (!Number.isFinite(z)) throw new Error(`${mesh.name} misses ${surface.name}`);
    mesh.positions[i + 2] += z;
  }
  return mesh;
}

function expressionGroups(body) {
  const g = [];
  const head = body.find((mesh) => mesh.name === "body-head");
  const muzzle = body.find((mesh) => mesh.name === "body-muzzle");
  const eyes = (id, x, y, r) => {
    for (const sign of [-1, 1]) {
      const mesh = group(`expr-${id}-eye-${sign < 0 ? "L" : "R"}`, "ink");
      ellipsoid(mesh, [sign * x, y, 0], r, 5, 8);
      g.push(fitToFace(mesh, head));
    }
  };
  function mouth(id, y, width, height, lift) {
    const mesh = group(`expr-${id}-mouth`, "ink");
    ellipsoid(mesh, [0, y, 0], [width, height, 0.008], 6, 12);
    const p = mesh.positions;
    for (let i = 0; i < p.length; i += 3) {
      p[i + 1] += lift * (p[i] / width) ** 2;
    }
    g.push(fitToFace(mesh, muzzle));
  }
  eyes("neutral", 0.115, 0.325, [0.028, 0.036, 0.012]);
  mouth("neutral", 0.19, 0.038, 0.006, 0.005);

  eyes("focused", 0.112, 0.318, [0.026, 0.02, 0.01]);
  for (const sign of [-1, 1]) {
    const brow = group(`expr-focused-brow-${sign < 0 ? "L" : "R"}`, "ink");
    box(brow, [sign * 0.12, 0.36, 0], [0.04, 0.008, 0.008]);
    for (let i = 0; i < brow.positions.length; i += 3) {
      brow.positions[i + 1] += 0.24 * (Math.abs(brow.positions[i]) - 0.12);
    }
    g.push(fitToFace(brow, head));
  }
  mouth("focused", 0.19, 0.03, 0.006, 0);

  eyes("hurt", 0.115, 0.322, [0.03, 0.01, 0.01]);
  const hurtMouth = group("expr-hurt-mouth", "muzzle");
  ellipsoid(hurtMouth, [0, 0.182, 0.334], [0.04, 0.028, 0.012], 5, 8);
  g.push(hurtMouth);
  const hurtInner = group("expr-hurt-mouth-inner", "ink");
  ellipsoid(hurtInner, [0, 0.182, 0.345], [0.022, 0.014, 0.008], 4, 8);
  g.push(hurtInner);

  for (const sign of [-1, 1]) {
    const eye = group(`expr-celebrate-eye-${sign < 0 ? "L" : "R"}`, "ink");
    box(eye, [sign * 0.115, 0.33, 0], [0.032, 0.008, 0.008]);
    g.push(fitToFace(eye, head));
  }
  mouth("celebrate", 0.18, 0.054, 0.012, 0.019);
  return g;
}

export function buildPip() {
  const body = bodyGroups();
  const expressions = expressionGroups(body);
  const groups = [...body, ...expressions];
  const bodyBounds = boundsOf(body);
  const allBounds = boundsOf(groups);
  const neutral = boundsOf([...body, ...expressions.filter((mesh) => mesh.name.startsWith("expr-neutral"))]);
  const problems = [];
  if (bodyBounds.min[0] < -0.370001 || bodyBounds.max[0] > 0.370001) problems.push("decorative side overhang exceeds 0.05");
  if (bodyBounds.max[1] > 0.800001) problems.push("decorative height exceeds 0.22 above the collider");
  if (bodyBounds.max[2] > MUZZLE_FRONT_Z + 1e-6) problems.push(`forward extent ${bodyBounds.max[2]} exceeds muzzle front ${MUZZLE_FRONT_Z}`);
  if (bodyBounds.min[1] < -0.5800001 || bodyBounds.min[1] > -0.579) problems.push(`sole datum ${bodyBounds.min[1]} is not -0.58`);
  if (bodyBounds.size[0] > ENVELOPE.width + 1e-6) problems.push(`width ${bodyBounds.size[0]} exceeds ${ENVELOPE.width}`);
  if (bodyBounds.size[1] > ENVELOPE.height + 1e-6) problems.push(`height ${bodyBounds.size[1]} exceeds ${ENVELOPE.height}`);
  if (bodyBounds.size[2] > ENVELOPE.depth + 1e-6) problems.push(`depth ${bodyBounds.size[2]} exceeds ${ENVELOPE.depth}`);
  if (neutral.max[2] > MUZZLE_FRONT_Z + 1e-6) problems.push("neutral expression exceeds the muzzle front");
  const tailRoles = groups.filter((mesh) => mesh.name.startsWith("body-tail-")).map((mesh) => mesh.role);
  if (tailRoles.join(",") !== "tailTeal,tailCream,tailTeal,tailTip") problems.push(`tail roles ${tailRoles.join(",")}`);
  const bootRoles = groups.filter((mesh) => mesh.name.startsWith("body-boot-") && !mesh.name.includes("cuff")).map((mesh) => mesh.role);
  if (bootRoles.some((role) => role !== "boot")) problems.push("boots do not share the boot role");
  return {
    groups,
    bodyBounds,
    neutralBounds: neutral,
    allBounds,
    envelope: ENVELOPE,
    muzzleFrontZ: MUZZLE_FRONT_Z,
    palette: PALETTE,
    problems,
    datum: {
      up: "+Y",
      front: "+Z",
      characterLeft: "+X",
      root: "body center",
      solesY: -0.58,
      runtimeAabbHalf: [0.32, 0.58, 0.32],
    },
  };
}

function srgbKd(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function parseSpecimenObj(text) {
  const positions = [];
  const groups = [];
  let current = null;
  let role = "coat";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split(/\s+/);
    if (parts[0] === "g") {
      current = { name: parts[1], role, positions: [], indices: [], map: new Map() };
      groups.push(current);
    } else if (parts[0] === "usemtl") {
      role = parts[1];
      if (current) current.role = role;
    } else if (parts[0] === "v") {
      positions.push(Number(parts[1]), Number(parts[2]), Number(parts[3]));
    } else if (parts[0] === "f" && current) {
      const ids = parts.slice(1).map((token) => Number(token.split("/")[0]) - 1);
      const local = (global) => {
        const known = current.map.get(global);
        if (known !== undefined) return known;
        const next = current.positions.length / 3;
        current.map.set(global, next);
        current.positions.push(positions[global * 3], positions[global * 3 + 1], positions[global * 3 + 2]);
        return next;
      };
      current.indices.push(local(ids[0]), local(ids[1]), local(ids[2]));
    }
  }
  return groups.map(({ name, role: groupRole, positions: groupPositions, indices }) => ({
    name,
    role: groupRole,
    positions: groupPositions,
    indices,
  }));
}

export function writeSpecimenFiles(dir, model = buildPip()) {
  if (model.problems.length) throw new Error(model.problems.join("; "));
  const roles = [...new Set(model.groups.map((mesh) => mesh.role))];
  const mtl = ["# sRGB byte values stored in Kd. Not a certified linear material.", ...roles.flatMap((role) => {
    const kd = srgbKd(PALETTE[role]).map((v) => v.toFixed(6)).join(" ");
    return [`newmtl ${role}`, `Kd ${kd}`, "Ka 0 0 0", "Ks 0 0 0", "d 1", "illum 1", ""];
  })].join("\n");
  const lines = ["# STARSTEP Pip specimen proxy. Nonproduction. Generated by build-pip.mjs.", "mtllib pip-specimen.mtl", "o pip_specimen"];
  let vertexBase = 1;
  for (const mesh of model.groups) {
    lines.push(`g ${mesh.name}`, `usemtl ${mesh.role}`);
    for (let i = 0; i < mesh.positions.length; i += 3) {
      lines.push(`v ${mesh.positions[i].toFixed(6)} ${mesh.positions[i + 1].toFixed(6)} ${mesh.positions[i + 2].toFixed(6)}`);
    }
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const a = vertexBase + mesh.indices[i];
      const b = vertexBase + mesh.indices[i + 1];
      const c = vertexBase + mesh.indices[i + 2];
      lines.push(`f ${a} ${b} ${c}`);
    }
    vertexBase += mesh.positions.length / 3;
  }
  writeFileSync(join(dir, "pip-specimen.mtl"), `${mtl}\n`);
  writeFileSync(join(dir, "pip-specimen.obj"), `${lines.join("\n")}\n`);
  return model;
}

const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const model = writeSpecimenFiles(here);
  console.log(JSON.stringify({
    body: model.bodyBounds,
    neutral: model.neutralBounds,
    triangles: model.allBounds.triangles,
    problems: model.problems,
  }, null, 2));
}
