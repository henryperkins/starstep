import { fixture } from "./fixtures.mjs";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);

export const controls = [
  ["ancestor", {}],
  ["unweighted", { rootJoint: true }],
  ["reordered", { rootJoint: true, rootLast: true, packedWeights: true }],
  ["target", { rootJoint: true, triangles: 8000, materials: 2 }],
  [
    "four-influences",
    {
      edit: ({ get, attrs }) => {
        get(attrs.JOINTS_0).set([0, 1, 2, 3]);
        for (let i = 0; i < 4; i++) get(attrs.WEIGHTS_0).writeFloatLE(0.25, i * 4);
      },
    },
  ],
  [
    "color-and-data",
    {
      edit: ({ json, blocks, view }) => {
        const image = {
          mimeType: "image/png",
          bufferView: view(Buffer.from(blocks[json.images[0].bufferView])),
        };
        json.images.push(image);
        json.textures.push({ source: 1 });
        json.materials[0].pbrMetallicRoughness.metallicRoughnessTexture = { index: 1 };
      },
    },
  ],
  [
    "cubic-step",
    {
      edit: ({ json, animation, add }) => {
        const s = animation.samplers[0],
          out = new Float32Array(27);
        for (const i of [4, 13, 22]) out[i] = -0.18;
        out[7] = 0.05;
        out[10] = -0.05;
        s.interpolation = "CUBICSPLINE";
        s.output = add("VEC3", out);
        json.animations[1].samplers[0].interpolation = "STEP";
      },
    },
  ],
  [
    "face-morph",
    {
      edit: ({ json, primitive, add, animation }) => {
        const shifts = new Float32Array(78 * 3);
        shifts[0] = 0.001;
        primitive.targets = [
          { POSITION: add("VEC3", shifts, 34962, { min: [0, 0, 0], max: [0.001, 0, 0] }) },
        ];
        json.meshes[0].weights = [0];
        json.meshes[0].extras = { targetNames: ["blink"] };
        animation.channels.push({ sampler: 1, target: { node: 27, path: "weights" } });
        animation.samplers.push({
          input: animation.samplers[0].input,
          output: add("SCALAR", new Float32Array([0, 1, 0])),
        });
      },
    },
  ],
  [
    "non-indexed",
    {
      edit: ({ primitive }) => {
        delete primitive.indices;
      },
    },
  ],
  [
    "signed-rotation",
    {
      edit: ({ add, animation }) => {
        const sample = new Int16Array([0, 0, 0, 32767, 0, 0, 32767, 0, 0, 0, 0, 32767]);
        animation.channels[0].target.path = "rotation";
        const i = add("VEC4", sample, undefined, { normalized: true });
        animation.samplers[0].output = i;
      },
    },
  ],
  [
    "jpeg-atlas",
    {
      edit: ({ json, view }) => {
        const jpeg = req("jpeg-js").encode(
          { width: 2, height: 2, data: Buffer.alloc(16, 255) },
          85,
        );
        json.images[0] = { mimeType: "image/jpeg", bufferView: view(jpeg.data) };
      },
    },
  ],
];
export const makeControl = (name) => fixture(controls.find(([n]) => n === name)[1]);
