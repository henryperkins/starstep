import { Box3, Vector3 } from "three";
import { requireThat as check, close, object, indexIn, vector } from "./binary.mjs";

const unitFloat = (a) =>
  a.componentType === 5126 || ([5121, 5123].includes(a.componentType) && a.normalized);

function attributes(prim, data, loc, uv) {
  const attrs = prim.attributes;
  check(object(attrs), "attribute", loc, "Missing vertex attributes");
  const read = (n) => data.get(attrs[n], "attribute", loc + "/" + n);
  const pos = read("POSITION");
  check(
    pos.componentType === 5126 && pos.type === "VEC3" && pos.spec.min && pos.spec.max,
    "attribute",
    loc,
    "POSITION must have FLOAT VEC3 data and verified min/max",
  );
  for (const n of uv)
    check(n in attrs, "texture", loc, "Missing " + n + " for the assigned material");
  for (const n of Object.keys(attrs)) {
    const a = read(n),
      where = loc + "/" + n;
    check(
      a.count === pos.count &&
        a.byteOffset % 4 === 0 &&
        a.stride % 4 === 0 &&
        (!a.view.target || a.view.target === 34962),
      "attribute",
      where,
      "Expected one aligned entry per position in a vertex buffer",
    );
    if (n === "NORMAL" || n === "TANGENT") {
      check(
        a.componentType === 5126 && a.type === (n === "NORMAL" ? "VEC3" : "VEC4"),
        "attribute",
        where,
        "Invalid " + n,
      );
      for (let v = 0; v < a.count; v++) {
        const [x, y, z, w] = a.row(v);
        check(
          close(Math.hypot(x, y, z), 1, 0.001) && (w === undefined || Math.abs(w) === 1),
          "attribute",
          where,
          "Invalid unit vector or handedness at " + v,
        );
      }
    } else if (/^TEXCOORD_\d+$/.test(n)) {
      check(a.type === "VEC2" && unitFloat(a), "attribute", where, "Invalid UV format");
    } else if (/^COLOR_\d+$/.test(n)) {
      check(
        (a.type === "VEC3" || a.type === "VEC4") &&
          unitFloat(a) &&
          a.values.every((v) => v >= 0 && v <= 1),
        "attribute",
        where,
        "Invalid vertex colors",
      );
    } else
      check(
        n === "POSITION" || /^(JOINTS|WEIGHTS)_\d+$/.test(n) || n.startsWith("_"),
        "attribute",
        where,
        "Unsupported vertex semantic",
      );
  }
  const names = Object.keys(attrs).filter((n) => /^(JOINTS|WEIGHTS)_/.test(n));
  check(
    names.length > 0 && names.length % 2 === 0,
    "influence",
    loc,
    "Missing joint and weight pairs",
  );
  const sets = [];
  for (let i = 0; i < names.length / 2; i++) {
    check(
      "JOINTS_" + i in attrs && "WEIGHTS_" + i in attrs,
      "influence",
      loc,
      "Expected contiguous joint and weight pairs",
    );
    const j = read("JOINTS_" + i),
      w = read("WEIGHTS_" + i);
    check(
      [5121, 5123].includes(j.componentType) && !j.normalized && j.type === "VEC4",
      "influence",
      loc,
      "Joint indices require unsigned byte or short VEC4",
    );
    check(
      unitFloat(w) && w.type === "VEC4",
      "weight",
      loc,
      "Weights require float or normalized unsigned VEC4",
    );
    sets.push([j, w]);
  }
  return { pos, sets };
}

function trianglesFor(prim, data, count, loc) {
  const mode = prim.mode ?? 4;
  check([4, 5, 6].includes(mode), "indices", loc, "Only triangle primitives are supported");
  let list;
  if ("indices" in prim) {
    const ind = data.get(prim.indices, "indices", loc);
    check(
      ind.type === "SCALAR" &&
        [5121, 5123, 5125].includes(ind.componentType) &&
        !ind.normalized &&
        !ind.view.byteStride &&
        (!ind.view.target || ind.view.target === 34963),
      "indices",
      loc,
      "Invalid triangle index stream",
    );
    const reserved = { 5121: 255, 5123: 65535, 5125: 4294967295 }[ind.componentType];
    list = ind.values;
    check(
      list.every((n) => n < count && n !== reserved),
      "indices",
      loc,
      "Reserved or out-of-range vertex index",
    );
  } else list = Uint32Array.from({ length: count }, (_, i) => i);
  check(
    list.length >= 3 && (mode !== 4 || list.length % 3 === 0),
    "indices",
    loc,
    "Incomplete triangle",
  );
  const countTris = mode === 4 ? list.length / 3 : list.length - 2;
  return { list, countTris, mode };
}

function skinVertex(vertex, sets, skel, limit, loc) {
  let sum = 0;
  const weights = new Map(),
    where = loc + "/vertices/" + vertex;
  for (const [i, [j, w]] of sets.entries()) {
    for (let k = vertex * 4; k < vertex * 4 + 4; k++) {
      const slot = j.values[k],
        value = w.values[k];
      check(
        indexIn(skel.palette, slot),
        "influence",
        where,
        "Joint index outside the skin palette",
      );
      check(value >= 0 && value <= 1, "weight", where, "Weights must be in [0,1]");
      if (!value) continue;
      check(
        skel.palette[slot] !== skel.root,
        "root-weight",
        where,
        "Fixed root must have zero influence",
      );
      check(
        !weights.has(slot) && weights.size < limit,
        "influence",
        where,
        "Repeated joint or more than " + limit + " influences",
      );
      check(
        i === 0,
        "influence",
        where,
        "Pack all contributing weights into WEIGHTS_0 for Three.js",
      );
      weights.set(slot, value);
      sum += value;
    }
  }
  check(close(sum, 1), "weight", where, "Weights sum to " + sum + " instead of 1");
  return weights;
}

function morphStreams(primitive, pos, data, where) {
  const targets = primitive.targets ?? [];
  check(Array.isArray(targets), "morph", where, "Invalid morph targets");
  return targets.map((target) => {
    check(object(target) && Object.keys(target).length, "morph", where, "Empty morph");
    let positions;
    for (const [key, index] of Object.entries(target)) {
      const a = data.get(index, "morph", where);
      check(
        ["POSITION", "NORMAL", "TANGENT"].includes(key) &&
          key in primitive.attributes &&
          a.componentType === 5126 &&
          a.type === "VEC3" &&
          a.count === pos.count &&
          (!a.view.target || a.view.target === 34962),
        "morph",
        where,
        "Wrong morph format, length or target",
      );
      if (key === "POSITION") {
        check(a.spec.min && a.spec.max, "morph", where, "Expected verified morph position extrema");
        positions = a;
      }
    }
    return positions;
  });
}

export function geometry(g, data, skel, texture, rig, contract) {
  const box = new Box3(),
    active = new Set(),
    weighted = new Set(),
    usedMaterials = new Set();
  let maxInfluences = 0,
    drawnTriangles = 0,
    vertexEntries = 0,
    visibleTriangles = 0,
    morphTargets = 0;
  for (const [m, mesh] of g.meshes.entries()) {
    const meshPath = "meshes/" + m,
      nodes = g.nodes.filter((n) => n.mesh === m),
      instances = nodes.length;
    check(
      object(mesh) && Array.isArray(mesh.primitives) && mesh.primitives.length,
      "mesh",
      meshPath,
      "Mesh has no primitives",
    );
    check(
      Array.isArray(mesh.primitives[0]?.targets ?? []),
      "morph",
      meshPath,
      "Expected a morph array",
    );
    const numMorphs = mesh.primitives[0]?.targets?.length ?? 0;
    morphTargets += numMorphs;
    const defaults = mesh.weights ?? Array(numMorphs).fill(0);
    check(
      vector(defaults, numMorphs) &&
        nodes.every((n) => !("weights" in n) || vector(n.weights, numMorphs)),
      "morph",
      meshPath,
      "Default weights must match the target count",
    );
    for (const [i, p] of mesh.primitives.entries()) {
      const loc = meshPath + "/primitives/" + i;
      check(
        object(p) && Array.isArray(g.materials) && indexIn(g.materials, p.material),
        "material",
        loc,
        "Missing material slot",
      );
      usedMaterials.add(p.material);
      const { pos, sets } = attributes(p, data, loc, texture.uvFor.get(p.material));
      const deltas = morphStreams(p, pos, data, loc);
      check(
        deltas.length === numMorphs,
        "morph",
        loc,
        "Morph targets must agree across primitives",
      );
      const { list, countTris, mode } = trianglesFor(p, data, pos.count, loc);
      drawnTriangles += countTris * instances;
      vertexEntries += pos.count;
      check(
        drawnTriangles <= contract.triangles.ceiling && vertexEntries <= 200000,
        "budget",
        loc,
        "Instanced triangles or expanded vertices exceed the import budget",
      );
      const used = new Set(list),
        vertices = [];
      for (let v = 0; v < pos.count; v++) {
        const weights = skinVertex(v, sets, skel, contract.bone_weights_max, loc);
        maxInfluences = Math.max(maxInfluences, weights.size);
        if (!used.has(v)) continue;
        // Default face expressions change the neutral positions before skinning.
        for (const node of nodes) {
          const base = new Vector3(...pos.row(v)),
            face = node.weights ?? defaults;
          for (const [d, delta] of deltas.entries())
            if (delta && face[d]) base.addScaledVector(new Vector3(...delta.row(v)), face[d]);
          const point = new Vector3();
          for (const [slot, value] of weights) {
            point.addScaledVector(base.clone().applyMatrix4(skel.bind[slot]), value);
            // Ancestors can drive a clip without having any skin weights of their own.
            weighted.add(skel.palette[slot]);
            for (let n = skel.palette[slot]; skel.deform.has(n); n = skel.parents[n]) active.add(n);
          }
          vertices[v] = point;
          box.expandByPoint(point);
        }
      }
      const u = new Vector3(),
        v = new Vector3();
      for (let t = 0; t < countTris; t++) {
        const k = mode === 4 ? t * 3 : t;
        const a = vertices[list[mode === 6 ? 0 : k]],
          b = vertices[list[k + 1]],
          c = vertices[list[k + 2]];
        if (u.subVectors(b, a).cross(v.subVectors(c, a)).lengthSq() > 0)
          visibleTriangles += instances;
      }
    }
  }
  check(visibleTriangles > 0, "mesh", "meshes", "No non-degenerate triangles");
  check(usedMaterials.size === g.materials.length, "material", "materials", "Unused material slot");
  const bounds = { min: box.min.toArray(), max: box.max.toArray() };
  check(
    close(bounds.min[1], rig.sole_y, 0.0001),
    "sole",
    "bounds",
    "Neutral sole Y " + bounds.min[1] + " differs from " + rig.sole_y,
  );
  const target = rig.target_outer_neutral_bounds;
  check(
    bounds.min.every(
      (x, i) => x >= target.min[i] - 0.0001 && bounds.max[i] <= target.max[i] + 0.0001,
    ),
    "bounds",
    "bounds",
    "Outside proposed visual envelope. Review art extents without changing the collider.",
  );
  return {
    active,
    weighted,
    report: {
      bounds,
      maxInfluences,
      vertexEntries,
      drawnTriangles,
      nondegenerateTriangles: visibleTriangles,
      influencingTransforms: active.size,
      morphTargets,
    },
  };
}
