import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { sceneryDefaults } from "@/game/scenery";
import { LEVELS } from "@/game/levels";
import { windField } from "./wind.ts";

const level = LEVELS.keep;
const on = sceneryDefaults("balanced");
const off = { ...on, wind: false };

type Uniforms = Record<string, { value: number & T.Vector2 }>;

function plant(name: string, parent: T.Object3D, ivy = false) {
  const g = new T.PlaneGeometry(1, 1);
  if (ivy) g.setAttribute("ivyFlex", new T.Float32BufferAttribute([1, 1, 0, 0], 1));
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
  mesh.name = name;
  parent.add(mesh);
  return mesh.material;
}

function uniforms(material: T.Material) {
  const shader = { uniforms: {} as Uniforms, vertexShader: "#include <begin_vertex>", fragmentShader: "" };
  material.onBeforeCompile(shader as never, undefined as never);
  return shader.uniforms;
}

// Work out the farthest lean of one vertex from the plant's own expression.
function lean(material: T.Material, y: number, ivyFlex = 0) {
  const amount = material.customProgramCacheKey().split("/breeze/")[1];
  assert.ok(amount, "The plant has no breeze");
  const { smoothstep } = T.MathUtils;
  const reach = new Function("position", "ivyFlex", "freshWind", "layeredWind", "smoothstep", "min", "return " + amount);
  return reach({ y }, ivyFlex, uniforms(material).freshWind?.value, 1,
    (a: number, b: number, x: number) => smoothstep(x, a, b), Math.min) as number;
}

test("The lawn under the gates joins the breeze when its art arrives, rooted in the ground", () => {
  const root = new T.Group(), wind = windField(root, level, "balanced");
  wind.show(on, 4, false, 4);
  const bed = new T.Group();
  bed.name = "skykeep-spring";
  const lawn = plant("courtyard-plants", bed);
  root.add(bed);
  wind.show(on, 5, false, 5);
  assert.equal(lean(lawn, 0), 0);
  // A short blade reads from the path. A tall frond never lies down.
  assert.ok(lean(lawn, 0.07) > 0.008 && lean(lawn, 0.07) < 0.03, "blade " + lean(lawn, 0.07));
  assert.ok(lean(lawn, 0.6) > 0.04 && lean(lawn, 0.6) < 0.12, "frond " + lean(lawn, 0.6));
  assert.deepEqual(uniforms(lawn).breeze.value.toArray(), [5, 1]);
});

test("Ivy leans on every preset, and below High only with the new breeze", () => {
  for (const preset of ["performance", "balanced", "high"] as const) {
    const root = new T.Group(), wind = windField(root, level, preset);
    const ivy = plant("garden-ivy", root, true);
    wind.show(on, 5, false, 5);
    assert.ok(lean(ivy, 1, 1) > 0.04, preset);
    assert.equal(lean(ivy, 1, 0), 0);
    wind.show(on, 5, false);
    assert.equal(lean(ivy, 1, 1) > 0, preset === "high", preset);
  }
});

test("No switch removes grass that is already on the ground", () => {
  const root = new T.Group(), wind = windField(root, level, "balanced");
  wind.show(on, 5, false, 5);
  const grass = root.getObjectByName("wind-grass")!;
  for (const [options, still] of [[off, false], [on, true], [off, true],
    [{ ...off, terrain: false }, false], [{ ...off, terrain: false }, true]] as const) {
    wind.show(options, 6, still, 5);
    assert.ok(grass.visible, JSON.stringify({ wind: options.wind, terrain: options.terrain, still }));
  }
  wind.show(on, 6, true);
  assert.equal(grass.visible, false, "The earlier view hides it under reduced motion");
});

test("Reduced motion from the first frame shows the grass at rest", () => {
  const root = new T.Group(), wind = windField(root, level, "balanced");
  const trees = plant("orchard-Tree", root);
  wind.show(on, 0, true, 0);
  assert.ok(root.getObjectByName("wind-grass")?.visible);
  wind.show(on, 0, false, 0);
  assert.equal(uniforms(trees).breeze.value.y, 0);
});

test("Turning the wind off holds the lean, and the earlier view shows none of it", () => {
  const root = new T.Group(), wind = windField(root, level, "performance");
  const trees = plant("orchard-Tree", root);
  wind.show(on, 7, false, 5);
  const { breeze } = uniforms(trees);
  const held = breeze.value.toArray();
  assert.deepEqual(held, [5, 0.66]);
  wind.show(off, 30, false, 5);
  assert.deepEqual(breeze.value.toArray(), held);
  wind.show(on, 31, true, 5);
  assert.deepEqual(breeze.value.toArray(), held);
  wind.show(off, 31, false);
  assert.equal(breeze.value.y, 0);
});

test("The ordinary build leaves the lawn, the star banners and low-preset ivy as they were", () => {
  const root = new T.Group(), wind = windField(root, level, "balanced");
  const bed = new T.Group();
  bed.name = "skykeep-spring";
  const still = [plant("courtyard-plants", bed), plant("courtyard-pennants", root), plant("garden-ivy", root, true)];
  const plain = new T.MeshBasicMaterial();
  root.add(bed);
  const trees = plant("orchard-Tree", root);
  for (let i = 0; i < 3; i++) wind.show(on, i, false);
  for (const material of still) {
    assert.equal(material.onBeforeCompile, plain.onBeforeCompile);
    assert.equal(material.customProgramCacheKey(), plain.customProgramCacheKey());
  }
  assert.ok(lean(trees, 1.8) > 0);
  assert.equal(uniforms(trees).freshWind, undefined);
});
