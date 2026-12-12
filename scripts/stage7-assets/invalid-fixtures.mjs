// Each test changes one property of an otherwise complete binary control.
import { fixture } from "./fixtures.mjs";
import { controls } from "./controls.mjs";
const morph = (edit) =>
  changes((ctx) => {
    controls.find(([n]) => n === "face-morph")[1].edit(ctx);
    edit(ctx);
  });
const changes =
  (edit, options = {}) =>
  () =>
    fixture({ ...options, edit });
const layout = (alter) => () => fixture({ alter });
const bytes = (change) => () => {
  const b = fixture();
  change(b);
  return b;
};
const track = (fn) =>
  changes(({ animation: a, get, add, json }) => fn(a.samplers[0], a.channels[0], get, add, json));
export const invalid = [
  [
    "missing-color-atlas",
    "texture",
    changes(({ json }) => {
      json.images = [];
      json.textures = [];
      delete json.materials[0].pbrMetallicRoughness.baseColorTexture;
    }),
  ],
  [
    "invisible-material",
    "material",
    changes(({ json }) => {
      json.materials[0].alphaMode = "BLEND";
      json.materials[0].pbrMetallicRoughness.baseColorFactor = [1, 1, 1, 0];
    }),
  ],
  [
    "broken-secondary-uv",
    "texture",
    changes(({ json }) => (json.materials[0].pbrMetallicRoughness.baseColorTexture.texCoord = 1)),
  ],
  [
    "wrong-color-role",
    "color-space",
    changes(
      ({ json }) => {
        delete json.materials[0].pbrMetallicRoughness.baseColorTexture;
        json.materials[0].occlusionTexture = { index: 0 };
      },
      { gamma: 45455 },
    ),
  ],
  ["unsupported-primitive", "indices", changes(({ primitive }) => (primitive.mode = 1))],
  ["duplicate-skin-with-root", "skin", changes(({ json, skin }) => json.skins.push(skin))],
  [
    "unused-motion",
    "track",
    changes(({ animation: a, get, attrs }) => {
      a.channels[0].target.node = 26;
      const joints = get(attrs.JOINTS_0);
      for (let i = 0; i < joints.length; i += 4) if (joints[i] === 25) joints[i] = 0;
    }),
  ],
  ["zero-area", "mesh", changes(({ primitive, get }) => get(primitive.indices).fill(0))],
  [
    "wrong-bind-type",
    "bind",
    changes(({ skin, json }) => (json.accessors[skin.inverseBindMatrices].type = "VEC4")),
  ],
  [
    "non-identity-static-root-matrix",
    "root",
    changes(
      ({ json }) =>
        (json.nodes[0] = {
          name: "root",
          children: [1],
          matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0.2, 0, 0, 1],
        }),
    ),
  ],
  ["non-finite-local", "transform", changes(({ json }) => (json.nodes[0].translation[0] = NaN))],
  [
    "missing-ankle-target",
    "joint",
    changes(({ json }) => (json.nodes.find((n) => n.name === "foot.R").name = "other")),
  ],
  [
    "invalid-morph-count",
    "morph",
    changes(({ primitive }) => (primitive.targets = { length: 200 })),
  ],
  [
    "malformed-rotation-integer",
    "track",
    changes(({ animation, add }) => {
      const i = add("VEC4", new Uint16Array(12), undefined, { componentType: 5123 });
      animation.channels[0].target.path = "rotation";
      animation.samplers[0].output = i;
    }),
  ],
  ["mismatched-morph-count", "morph", morph(({ json }) => (json.meshes[0].weights = [0, 0]))],
  [
    "malformed-face-offset",
    "morph",
    morph(({ json, primitive }) => json.accessors[primitive.targets[0].POSITION].count--),
  ],
  [
    "morph-lifts-sole",
    "sole",
    morph(({ json, primitive, get }) => {
      json.meshes[0].weights = [1];
      const i = primitive.targets[0].POSITION;
      json.accessors[i].min[1] = json.accessors[i].max[1] = 0.2;
      for (let n = 4; n < get(i).length; n += 12) get(i).writeFloatLE(0.2, n);
    }),
  ],
  [
    "missing-morph-keys",
    "track",
    morph(({ json, animation }) => json.accessors[animation.samplers[1].output].count--),
  ],
  [
    "mirrored-cubic-root",
    "motion",
    track((s, c, get, add, a) => {
      const v = new Float32Array(36);
      v[7] = 1;
      v[19] = -1;
      v[31] = 1;
      const clip = a.animations[0];
      clip.samplers.push({ input: s.input, output: add("VEC4", v), interpolation: "CUBICSPLINE" });
      clip.channels.push({ sampler: 1, target: { node: 0, path: "rotation" } });
    }),
  ],
  ["duplicate-node-track", "track", changes(({ animation: a }) => a.channels.push(a.channels[0]))],
  [
    "invalid-rotation-key",
    "track",
    track((s, c, g, a) => {
      c.target.path = "rotation";
      s.output = a("VEC4", new Float32Array(12));
    }),
  ],
  [
    "duplicate-influence",
    "influence",
    changes(({ get, attrs }) => {
      get(attrs.WEIGHTS_0).writeFloatLE(0.5, 0);
      get(attrs.WEIGHTS_0).writeFloatLE(0.5, 4);
    }),
  ],
  [
    "wrong-number-of-weights",
    "influence",
    changes(({ primitive }) => delete primitive.attributes.WEIGHTS_0),
  ],
  [
    "index-restart",
    "indices",
    changes(({ get, primitive }) => get(primitive.indices).writeUInt16LE(65535, 0)),
  ],
  ["raw-overage", "budget", changes(({ json }) => (json.extras = { notes: "a".repeat(350000) }))],
  ["magic", "container", bytes((b) => b.writeUInt32LE(0, 0))],
  ["short-file", "container", () => fixture().subarray(0, 26)],
  ["bad-bin-tag", "container", bytes((b) => b.writeUInt32LE(0, 24 + b.readUInt32LE(12)))],
  ["misaligned-chunk", "container", bytes((b) => b.writeUInt32LE(b.readUInt32LE(12) - 1, 12))],
  ["invalid-json", "container", bytes((b) => (b[20] = 0))],
  ["wrong-version", "version", changes(({ json }) => (json.asset.version = "1.0"))],
  [
    "unknown-required-extension",
    "extension",
    changes(({ json }) => {
      json.extensionsUsed = json.extensionsRequired = ["EXT_missing"];
    }),
  ],
  [
    "undeclared-extension",
    "extension",
    changes(({ json }) => (json.nodes[1].extensions = { EXT_missing: {} })),
  ],
  ["external-buffer", "buffer", layout(({ json }) => (json.buffers[0].uri = "outside.bin"))],
  ["missing-binary-bytes", "buffer", layout(({ json }) => (json.buffers[0].byteLength += 8))],
  [
    "view-past-bin",
    "view",
    layout(({ json }) => (json.bufferViews[1].byteOffset = json.buffers[0].byteLength)),
  ],
  ["stride-too-short", "view", changes(({ json }) => (json.bufferViews[1].byteStride = 8))],
  [
    "unbounded-accessor",
    "accessor",
    changes(({ json, attrs }) => (json.accessors[attrs.POSITION].count = 2 ** 32)),
  ],
  [
    "misaligned-accessor",
    "accessor",
    changes(({ json, attrs }) => (json.accessors[attrs.NORMAL].byteOffset = 1)),
  ],
  [
    "nonfinite-position",
    "numeric",
    changes(({ get, attrs }) => get(attrs.POSITION).writeFloatLE(NaN, 4)),
  ],
  [
    "incorrect-minimum",
    "range",
    changes(({ json, attrs }) => (json.accessors[attrs.POSITION].min[0] = -50)),
  ],
  [
    "index-outside-mesh",
    "indices",
    changes(({ get, primitive }) => get(primitive.indices).writeUInt16LE(78, 0)),
  ],
  [
    "short-normal-stream",
    "attribute",
    changes(({ json, attrs }) => json.accessors[attrs.NORMAL].count--),
  ],
  ["missing-skin", "skin", changes(({ json }) => delete json.nodes.at(-1).skin)],
  ["unreachable-model", "scene", changes(({ json }) => json.scenes[0].nodes.pop())],
  ["duplicate-name", "node", changes(({ json }) => (json.nodes.at(-1).name = "pelvis"))],
  ["missing-deform", "joint", changes(({ json }) => (json.nodes[6].name = "unknown"))],
  [
    "wrong-parent",
    "ancestry",
    changes(({ json }) => {
      json.nodes[5].children = [];
      json.nodes[2].children.push(6);
    }),
  ],
  ["cycle", "hierarchy", changes(({ json }) => (json.nodes[7].children = [1]))],
  ["moved-datum", "root", changes(({ json }) => (json.nodes[0].translation = [0, 0.4, 0]))],
  [
    "wrapper-motion",
    "motion",
    track((s, c, g, a, json) => {
      json.nodes.push({ name: "armature", children: [0] });
      json.scenes[0].nodes[0] = 28;
      c.target.node = 28;
    }),
  ],
  [
    "non-unit-rotation",
    "transform",
    changes(({ json }) => (json.nodes[1].rotation = [1, 2, 0, 1])),
  ],
  ["negative-scale", "transform", changes(({ json }) => (json.nodes[1].scale = [1, -1, 1]))],
  ["joint-repeated", "skin", changes(({ skin }) => (skin.joints[1] = skin.joints[0]))],
  ["bad-skeleton", "skin", changes(({ skin }) => (skin.skeleton = 5))],
  ["missing-bind", "bind", changes(({ skin }) => delete skin.inverseBindMatrices)],
  [
    "bind-count",
    "bind",
    changes(({ json, skin }) => json.accessors[skin.inverseBindMatrices].count--),
  ],
  [
    "wrong-inverse",
    "bind",
    changes(({ get, skin }) => get(skin.inverseBindMatrices).writeFloatLE(0.2, 48)),
  ],
  [
    "nonfinite-bind",
    "numeric",
    changes(({ get, skin }) => get(skin.inverseBindMatrices).writeFloatLE(Infinity, 16)),
  ],
  ["bad-local-bind", "bind", changes(({ json }) => (json.nodes[2].translation = [0, 0.015, 0]))],
  ["bad-joint-index", "influence", changes(({ get, attrs }) => (get(attrs.JOINTS_0)[0] = 26))],
  [
    "weighted-root",
    "root-weight",
    changes(({ get, attrs }) => (get(attrs.JOINTS_0)[0] = 0), { rootJoint: true }),
  ],
  [
    "weighted-root-last",
    "root-weight",
    changes(({ get, attrs }) => (get(attrs.JOINTS_0)[0] = 26), { rootJoint: true, rootLast: true }),
  ],
  [
    "negative-weight",
    "weight",
    changes(({ get, attrs }) => {
      get(attrs.WEIGHTS_0).writeFloatLE(-0.1, 0);
      get(attrs.WEIGHTS_0).writeFloatLE(1.1, 4);
    }),
  ],
  [
    "zero-weight-sum",
    "weight",
    changes(({ get, attrs }) => get(attrs.WEIGHTS_0).writeFloatLE(0, 0)),
  ],
  [
    "unnormalized",
    "weight",
    changes(({ get, attrs }) => get(attrs.WEIGHTS_0).writeFloatLE(0.85, 0)),
  ],
  [
    "unscaled-byte-weights",
    "weight",
    changes(({ json, attrs }) => delete json.accessors[attrs.WEIGHTS_0].normalized, {
      packedWeights: true,
    }),
  ],
  [
    "five-influences",
    "influence",
    changes(({ primitive, add, get, attrs }) => {
      const count = get(attrs.JOINTS_0).length;
      const w = new Float32Array(count),
        j = new Uint8Array(count);
      j[0] = 4;
      w[0] = 0.2;
      primitive.attributes.JOINTS_1 = add("VEC4", j, 34962);
      primitive.attributes.WEIGHTS_1 = add("VEC4", w, 34962);
      get(attrs.JOINTS_0).set([0, 1, 2, 3]);
      for (let k = 0; k < 4; k++) get(attrs.WEIGHTS_0).writeFloatLE(0.2, 4 * k);
    }),
  ],
  [
    "floating-sole",
    "sole",
    changes(({ json, attrs, get }) => {
      const b = get(attrs.POSITION);
      for (let i = 4; i < b.length; i += 12) b.writeFloatLE(b.readFloatLE(i) + 0.03, i);
      for (const k of ["min", "max"]) json.accessors[attrs.POSITION][k][1] += 0.03;
    }),
  ],
  [
    "outside-envelope",
    "bounds",
    changes(({ json, attrs, get }) => {
      get(attrs.POSITION).writeFloatLE(2, 0);
      json.accessors[attrs.POSITION].max[0] = 2;
    }),
  ],
  ["missing-uv", "texture", changes(({ primitive }) => delete primitive.attributes.TEXCOORD_0)],
  ["oversized-atlas", "texture", () => fixture({ width: 1025 })],
  [
    "broken-image",
    "image",
    changes(({ json, blocks }) => (blocks[json.images[0].bufferView][43] ^= 128)),
  ],
  ["mislabeled-image", "image", changes(({ json }) => (json.images[0].mimeType = "image/jpeg"))],
  ["external-map", "image", changes(({ json }) => (json.images[0] = { uri: "atlas.png" }))],
  [
    "conflicting-map-use",
    "color-space",
    changes(({ json }) => (json.materials[0].normalTexture = { index: 0 })),
  ],
  ["linear-atlas", "color-space", () => fixture({ gamma: 100000 })],
  ["unbound-material", "material", changes(({ primitive }) => (primitive.material = 7))],
  ["too-many-materials", "budget", () => fixture({ materials: 4 })],
  ["too-many-triangles", "budget", () => fixture({ triangles: 12001 })],
  ["empty-channel-list", "clip", changes(({ animation }) => (animation.channels = []))],
  ["missing-clip", "clip", changes(({ json }) => json.animations.pop())],
  ["duplicate-clip", "clip", changes(({ json }) => (json.animations[0].name = "walk"))],
  ["missing-sampler", "track", track((s, c) => (c.sampler = 7))],
  ["invalid-target", "track", track((s, c) => (c.target.node = 91))],
  ["bad-path", "track", track((s, c) => (c.target.path = "position"))],
  ["constant-only", "track", track((s, c, get) => get(s.output).writeFloatLE(-0.18, 16))],
  ["unsorted-time", "track", track((s, c, get) => get(s.input).writeFloatLE(0, 4))],
  [
    "zero-duration",
    "track",
    track((s, c, get, a, j) => {
      get(s.input).fill(0);
      j.accessors[s.input].max = [0];
    }),
  ],
  ["wrong-key-count", "track", track((s, c, g, a, j) => j.accessors[s.output].count--)],
  ["nonfinite-key", "numeric", track((s, c, get) => get(s.output).writeFloatLE(NaN, 4))],
  ["root-translation", "motion", track((s, c) => (c.target.node = 0))],
  [
    "root-rotation",
    "motion",
    track((s, c, get, add) => {
      c.target = { node: 0, path: "rotation" };
      s.output = add("VEC4", new Float32Array([0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1]));
    }),
  ],
  [
    "root-scale",
    "motion",
    track((s, c) => {
      c.target = { node: 0, path: "scale" };
    }),
  ],
  [
    "root-curve-tangent",
    "motion",
    track((s, c, get, add) => {
      c.target.node = 0;
      s.interpolation = "CUBICSPLINE";
      const v = new Float32Array(27);
      v[6] = 1;
      s.output = add("VEC3", v);
    }),
  ],
];
