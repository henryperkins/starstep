// Skinning in bind space. Area ownership comes from sculpt groups, never
// nearest-bone queries (the tail, coat and two scarf ends overlap).
import { MathUtils } from "three";
import targets from "../../../docs/preproduction/pip-v0.3/data/pip-rig-targets.proposed.json" with { type: "json" };
import { sculpt } from "./sculpt.mjs";
import { strict as assert } from "node:assert";

export const rig = targets.joints;
const byName = new Map(rig.map((joint, i) => [joint.name, i]));
export function index(name) {
  assert(byName.has(name), name);
  return byName.get(name);
}

export function skeleton() {
  const nodes = rig.map(({ name, rest_local_model: p, parent }) => {
    const children = rig.flatMap((j, i) => j.parent === name ? [i] : []);
    const offset = parent ? rig[index(parent)].rest_local_model : [0, 0, 0];
    const translation = p.map((v, i) => +(v - offset[i]).toFixed(6));
    return { name, ...(parent && { translation }), ...(children.length && { children }) };
  });
  const inverse = rig.flatMap(({ rest_local_model: [x, y, z] }) =>
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]);
  return { nodes, inverse };
}

const S = MathUtils.smoothstep;
function skin(part, x, y, z) {
  const side = x > 0 ? ".L" : ".R";
  const one = (name) => [[name, 1]];
  const mix = (a, b, t) => [[a, 1 - t], [b, t]];
  switch (part) {
    case "ear": case "pinna":
      return mix("head", "ear" + side, S(y, 0.404, 0.532));
    case "coat shell": case "coat lining": {
      // Yield at the front hem when a thigh lifts past the lining.
      const w = 0.32 * S(z, 0.015, 0.12) * S(-y, 0.161, 0.27) * S(Math.abs(x), 0, 0.09);
      const t = S(y, -0.205, 0.02);
      return [["pelvis", (1 - t) * (1 - w)], ["spine", t * (1 - w)], ["thigh" + side, w]];
    }
    case "sleeve": case "sleeve cuff": {
      const t = S(-y, 0.093, 0.191);
      const shoulder = S(y, 0.01, 0.062) * 0.56;
      return [["spine", shoulder], ["upperArm" + side, 1 - t - shoulder], ["forearm" + side, t]];
    }
    case "paw": case "thumb":
      return mix("forearm" + side, "hand" + side, S(-y, 0.206, 0.257));
    case "leg":
      return mix("thigh" + side, "shin" + side, S(-y, 0.317, 0.398));
    case "outsole": return one("foot" + side);
    case "gaiter": case "boot":
      return mix("shin" + side, "foot" + side, S(-y, 0.397, 0.476));
    case "scarf":
      return mix("spine", "scarf.front.01", S(z, 0.065, 0.17));
    case "scarf end":
      return mix("scarf.back" + side + ".01", "scarf.back" + side + ".02", S(-y, -0.045, 0.073));
    case "compass": case "clasp seat":
      return mix("spine", "scarf.front.02", 0.66);
    case "tail":
      if (z > -0.215) return mix("pelvis", "tail.01", S(-z, 0.1, 0.215));
      if (z > -0.343) return mix("tail.01", "tail.02", S(-z, 0.215, 0.36));
      return mix("tail.02", "tail.03", S(-z, 0.353, 0.5));
    default: return one("head");
  }
}

// Quantize only after splitting by garment. Assign any residual to the
// largest influence. A zero weight slot always has index zero as well.
function weights(group, p) {
  const rows = skin(group, ...p)
    .map(([name, weight]) => [index(name), Math.round(255 * weight)])
    .filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]);
  assert(rows.length > 0 && rows.length <= 4);
  rows[0][1] += 255 - rows.reduce((sum, [, w]) => sum + w, 0);
  while (rows.length < 4) rows.push([0, 0]);
  return [rows.map(([i]) => i), rows.map(([, w]) => w)];
}

export const expressions = ["blink", "focused", "hurt", "celebrate"];
const face = new Set(["eye", "lid", "brow", "mouth", "laugh", "tongue"]);

export function knit(uv) {
  const { geo, parts } = sculpt(uv);
  const { position, normal, uv: tex } = geo.attributes;
  const expressionsData = expressions.map((key) => {
    const target = sculpt(uv, key).geo;
    assert.deepEqual(target.index.array, geo.index.array);
    assert.deepEqual(target.attributes.uv.array, tex.array);
    return target.attributes.position.array;
  });
  const used = new Set();
  const meshes = ["Pip", "Expression"].map((name, id) => {
    const p = [], n = [], uv = [], joints = [], w = [], triangles = [];
    const deltas = id ? expressions.map(() => []) : [];
    for (const part of parts) {
      if (face.has(part.name) !== Boolean(id)) continue;
      const base = p.length / 3;
      for (let i = part.first; i < part.first + part.count; i++) {
        assert(!used.has(i));
        used.add(i);
        const point = Array.from(position.array.subarray(i * 3, i * 3 + 3));
        p.push(...point);
        n.push(...normal.array.subarray(i * 3, i * 3 + 3));
        uv.push(...tex.array.subarray(i * 2, i * 2 + 2));
        const [ji, wi] = weights(part.name, point);
        joints.push(...ji);
        w.push(...wi);
        deltas.forEach((values, j) => values.push(...point.map((v, k) => expressionsData[j][i * 3 + k] - v)));
      }
      for (let t = part.begin; t < part.begin + part.triangles * 3; t++) {
        const local = geo.index.array[t] - part.first;
        assert(local >= 0 && local < part.count);
        triangles.push(base + local);
      }
    }
    return { name, p, n, uv, joints, w, triangles, deltas };
  });
  assert.equal(used.size, position.count);
  assert.equal(meshes.reduce((sum, m) => sum + m.triangles.length, 0), geo.index.count);
  return meshes;
}
