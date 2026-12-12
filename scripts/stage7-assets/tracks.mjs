import { requireThat as check, indexIn, object, same, close } from "./binary.mjs";

const defaults = { translation: [0, 0, 0], rotation: [0, 0, 0, 1], scale: [1, 1, 1] };
const zeroes = (arr) => arr.every((v) => v === 0);

function channelMotion(g, data, channel, sampler, fixed, where) {
  const verify = (ok, msg) => check(ok, "track", where, msg);
  const { node, path } = channel.target;
  const morph = path === "weights";
  verify(
    indexIn(g.nodes, node) &&
      (morph || Object.hasOwn(defaults, path)) &&
      !("matrix" in g.nodes[node]),
    "Missing animation target or unsupported path",
  );
  const width = morph ? g.meshes[g.nodes[node].mesh]?.primitives[0].targets?.length : 1;
  verify(width > 0, "Weights channel requires matching morphs");
  const method = sampler.interpolation ?? "LINEAR";
  verify(["STEP", "LINEAR", "CUBICSPLINE"].includes(method), "Unsupported interpolation");
  const input = data.get(sampler.input, "track", where),
    output = data.get(sampler.output, "track", where);
  const cubic = method === "CUBICSPLINE";
  verify(
    [input, output].every((a) => !a.view.target && !a.view.byteStride) &&
      input.componentType === 5126,
    "Time data requires packed floats",
  );
  const compact =
    (path === "rotation" || morph) &&
    [5120, 5121, 5122, 5123].includes(output.componentType) &&
    output.normalized;
  verify(
    output.componentType === 5126 || compact,
    "Expected float output or normalized rotation or weight values",
  );
  verify(
    input.type === "SCALAR" && input.spec.min && input.spec.max && input.count >= (cubic ? 2 : 1),
    "Invalid time accessor",
  );
  verify(
    output.type === (morph ? "SCALAR" : path === "rotation" ? "VEC4" : "VEC3") &&
      output.count === input.count * (cubic ? 3 : 1) * width,
    "Invalid key count or target dimension",
  );
  const values = (i) =>
    morph ? Array.from(output.values.subarray(i * width, (i + 1) * width)) : output.row(i);
  let last = -1,
    first,
    moves = false;
  for (let key = 0; key < input.count; key++) {
    const t = input.values[key];
    verify(t >= 0 && t > last, "Times must be nonnegative and strictly increasing");
    last = t;
    const at = cubic ? key * 3 + 1 : key;
    const value = values(at);
    const tangent =
      cubic &&
      ((key > 0 && !zeroes(values(at - 1))) || (key + 1 < input.count && !zeroes(values(at + 1))));
    // Quaternion signs are equivalent. A cubic segment can still move between equal keys.
    const equivalent = (ref) =>
      same(value, ref, 1e-7) ||
      (path === "rotation" &&
        same(
          value,
          ref.map((x) => -x),
          1e-7,
        ));
    if (fixed && !morph) {
      check(
        equivalent(defaults[path]) && !tangent,
        "motion",
        where,
        "Animated root, mesh or fixed ancestor at key " + key,
      );
      if (cubic && first && path === "rotation")
        check(
          same(value, first),
          "motion",
          where,
          "Cubic root interpolation crosses the zero quaternion",
        );
    }
    if (path === "rotation")
      verify(close(Math.hypot(...value), 1, 0.0001), "Rotation key is not a unit quaternion");
    if (path === "scale")
      verify(
        value.every((v) => v > 0),
        "Non-positive animated scale",
      );
    first ??= value;
    if (!equivalent(first) || tangent) moves = true;
  }
  return { moves, end: last, start: input.values[0], keys: input.count };
}

export function animationTracks(g, data, skel, active, required) {
  const names = new Set(),
    tracks = [];
  check(Array.isArray(g.animations), "clip", "animations", "No animation array");
  for (const [i, clip] of g.animations.entries()) {
    const loc = "animations/" + i;
    check(
      object(clip) && typeof clip.name === "string" && clip.name.trim() && !names.has(clip.name),
      "clip",
      loc,
      "Empty or duplicate clip name",
    );
    names.add(clip.name);
    check(
      Array.isArray(clip.channels) &&
        clip.channels.length &&
        Array.isArray(clip.samplers) &&
        clip.samplers.length,
      "clip",
      loc,
      "Empty clip " + clip.name,
    );
    const targets = new Set(),
      used = new Set();
    let duration = 0,
      movingChannels = 0,
      keys = 0;
    for (const [j, c] of clip.channels.entries()) {
      const where = loc + "/channels/" + j;
      check(
        object(c) &&
          indexIn(clip.samplers, c.sampler) &&
          object(clip.samplers[c.sampler]) &&
          object(c.target),
        "track",
        where,
        "Missing channel target or sampler",
      );
      const { node, path } = c.target,
        k = node + "/" + path;
      check(!targets.has(k), "track", where, "Repeated node and path");
      targets.add(k);
      used.add(c.sampler);
      const sample = channelMotion(
        g,
        data,
        c,
        clip.samplers[c.sampler],
        skel.fixed.has(node),
        where,
      );
      duration = Math.max(duration, sample.end);
      keys += sample.keys;
      if (active.has(node) && sample.moves && sample.end > sample.start) movingChannels++;
    }
    check(
      used.size === clip.samplers.length && movingChannels > 0 && duration > 0,
      "track",
      loc,
      "Clip " + clip.name + " needs changing deformation over time and fully connected samplers",
    );
    tracks.push({ name: clip.name, duration, channels: targets.size, movingChannels, keys });
  }
  check(
    names.size === required.length && required.every((n) => names.has(n)),
    "clip",
    "animations",
    "Expected exactly the scheduled Pip clips",
  );
  return { tracks, usableClips: tracks.length };
}
