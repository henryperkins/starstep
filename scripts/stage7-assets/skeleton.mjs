import { Matrix4, Vector3, Quaternion } from "three";
import { requireThat as ensure, object, indexIn, vector, same, close } from "./binary.mjs";

const identity = new Matrix4().elements;
const byName = (js) => new Map(js.map((j, i) => [j.name, i]));

function localMatrix(node, i) {
  const where = "nodes/" + i;
  if ("matrix" in node) {
    ensure(
      vector(node.matrix, 16) &&
        !["translation", "rotation", "scale"].some((k) => k in node) &&
        same([node.matrix[3], node.matrix[7], node.matrix[11], node.matrix[15]], [0, 0, 0, 1]),
      "transform",
      where,
      "Use a finite affine transform or TRS",
    );
    const m = new Matrix4().fromArray(node.matrix);
    const p = new Vector3(),
      q = new Quaternion(),
      s = new Vector3();
    m.decompose(p, q, s);
    ensure(
      m.determinant() > 0 && same(m.elements, new Matrix4().compose(p, q, s).elements),
      "transform",
      where,
      "Invalid scale or shear",
    );
    return m;
  }
  const { translation: t = [0, 0, 0], rotation: r = [0, 0, 0, 1], scale: s = [1, 1, 1] } = node;
  ensure(
    vector(t, 3) &&
      vector(s, 3) &&
      s.every((v) => v > 0) &&
      vector(r, 4) &&
      close(Math.hypot(...r), 1),
    "transform",
    where,
    "Expected finite translation, positive scale and unit quaternion",
  );
  return new Matrix4().compose(new Vector3(...t), new Quaternion(...r), new Vector3(...s));
}

export function skeleton(g, data, rig) {
  const nodes = g.nodes,
    scenes = g.scenes;
  ensure(
    Array.isArray(nodes) && nodes.length > 0 && nodes.every(object),
    "node",
    "nodes",
    "Missing nodes",
  );
  ensure(
    Array.isArray(scenes) && indexIn(scenes, g.scene ?? 0),
    "scene",
    "scene",
    "Missing default scene",
  );
  const parents = nodes.map(() => -1);
  const names = new Set();
  const locals = nodes.map((node, i) => {
    const loc = "nodes/" + i;
    if ("name" in node) {
      ensure(
        typeof node.name === "string" && node.name.trim() && !names.has(node.name),
        "node",
        loc,
        "Missing or duplicate node name " + node.name,
      );
      names.add(node.name);
    }
    ensure(
      !("children" in node) || Array.isArray(node.children),
      "hierarchy",
      loc,
      "Invalid children",
    );
    for (const n of node.children ?? []) {
      ensure(
        indexIn(nodes, n) && n !== i && parents[n] === -1,
        "hierarchy",
        loc,
        "Cycle, missing child or multiple parents",
      );
      parents[n] = i;
    }
    return localMatrix(node, i);
  });
  for (const [i, s] of scenes.entries()) {
    ensure(
      object(s) &&
        Array.isArray(s.nodes) &&
        new Set(s.nodes).size === s.nodes.length &&
        s.nodes.every((n) => indexIn(nodes, n) && parents[n] === -1),
      "scene",
      "scenes/" + i,
      "Invalid scene roots",
    );
  }
  const global = new Map();
  // Traverse iteratively. Referencing a required node in an unused scene cannot satisfy the rig.
  const stack = [...scenes[g.scene ?? 0].nodes];
  while (stack.length) {
    const n = stack.pop(),
      p = parents[n];
    ensure(!global.has(n), "hierarchy", "nodes/" + n, "Repeated node");
    const m = p === -1 ? locals[n] : global.get(p).clone().multiply(locals[n]);
    ensure(
      m.elements.every(Number.isFinite),
      "transform",
      "nodes/" + n,
      "Non-finite global transform",
    );
    global.set(n, m);
    for (const c of nodes[n].children ?? []) stack.push(c);
  }
  ensure(
    global.size === nodes.length,
    "scene",
    "nodes",
    "Unreachable or cyclic nodes in active export",
  );
  const indices = byName(nodes),
    root = indices.get("root");
  ensure(indexIn(nodes, root), "joint", "root", "Missing fixed root transform");
  const fixed = new Set();
  for (let n = root; n !== -1; n = parents[n]) {
    ensure(
      same(locals[n].elements, identity, 1e-7),
      "root",
      "nodes/" + n,
      "The body datum and its ancestors must be identity transforms",
    );
    fixed.add(n);
  }
  const deform = new Set();
  const positions = [];
  for (const target of rig.joints) {
    const i = indices.get(target.name);
    ensure(indexIn(nodes, i), "joint", "nodes", "Missing named transform " + target.name);
    if (target.name === "root") continue;
    ensure(
      nodes[parents[i]]?.name === target.parent,
      "ancestry",
      "nodes/" + i,
      target.name + " requires parent " + target.parent,
    );
    deform.add(i);
    const model = new Vector3().setFromMatrixPosition(global.get(i));
    const delta = model.distanceTo(new Vector3(...target.rest_local_model));
    positions.push({
      name: target.name,
      parent: target.parent,
      model: model.toArray(),
      targetDelta: delta,
    });
  }
  ensure(deform.size === 26, "joint", "nodes", "Expected 26 distinct deform targets");
  ensure(
    Array.isArray(g.skins) && g.skins.length === 1 && object(g.skins[0]),
    "skin",
    "skins",
    "Use one coherent shared hero skin",
  );
  const skin = g.skins[0],
    palette = skin.joints;
  ensure(
    Array.isArray(palette) &&
      palette.length === new Set(palette).size &&
      palette.every((n) => deform.has(n) || n === root) &&
      [...deform].every((n) => palette.includes(n)),
    "skin",
    "skins/0/joints",
    "Expected all 26 deform nodes in the same skin and optionally the root",
  );
  if ("skeleton" in skin) {
    const ancestor = (n) => {
      for (let k = n; k !== -1; k = parents[k]) if (k === skin.skeleton) return true;
      return false;
    };
    ensure(
      palette.every(ancestor),
      "skin",
      "skins/0/skeleton",
      "Skeleton must be a common ancestor",
    );
  }
  const ibm = data.get(skin.inverseBindMatrices, "bind", "skins/0");
  ensure(
    ibm.type === "MAT4" &&
      ibm.componentType === 5126 &&
      ibm.count === palette.length &&
      !ibm.view.byteStride &&
      !ibm.view.target,
    "bind",
    "skins/0",
    "Expected one FLOAT MAT4 inverse bind per skin entry",
  );
  let maxBindError = 0;
  const bind = palette.map((node, slot) => {
    const matrix = new Matrix4().fromArray(ibm.row(slot));
    const product = global.get(node).clone().multiply(matrix);
    const residual = Math.max(...product.elements.map((v, i) => Math.abs(v - identity[i])));
    ensure(
      Number.isFinite(residual) && residual < 0.0001,
      "bind",
      "skins/0/" + slot,
      "Inverse bind does not undo the model-space bind for " + nodes[node].name,
    );
    maxBindError = Math.max(maxBindError, residual);
    return product;
  });
  const meshes = new Set();
  let instances = 0;
  for (const [n, node] of nodes.entries()) {
    if (!("mesh" in node)) {
      ensure(!("skin" in node), "skin", "nodes/" + n, "Skin without a mesh");
      continue;
    }
    ensure(
      Array.isArray(g.meshes) && indexIn(g.meshes, node.mesh),
      "mesh",
      "nodes/" + n,
      "Missing mesh",
    );
    ensure(
      node.skin === 0,
      "skin",
      "nodes/" + n,
      "Every production hero mesh must use the same skin",
    );
    ensure(
      same(global.get(n).elements, identity),
      "transform",
      "nodes/" + n,
      "Apply the mesh transform before skinning",
    );
    for (let k = n; k !== -1; k = parents[k]) if (!deform.has(k)) fixed.add(k);
    meshes.add(node.mesh);
    instances++;
  }
  ensure(
    instances && meshes.size === g.meshes.length,
    "scene",
    "meshes",
    "No placed mesh or orphan mesh",
  );
  return {
    root,
    deform,
    bind,
    fixed,
    parents,
    palette,
    report: {
      rootForm: palette.includes(root) ? "unweighted-joint" : "ancestor",
      transforms: deform.size + 1,
      deformJoints: deform.size,
      joints: palette.length,
      maxBindError,
      positions,
      instances,
      maxTargetDelta: Math.max(...positions.map((p) => p.targetDelta)),
    },
  };
}
