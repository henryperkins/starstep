import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { deckBearing, onTimberCatch } from "@/game/art/timber-guide";
import { CameraCover } from "@/game/camera-cover";
import { LEVELS } from "@/game/levels";

const trail = LEVELS.meadow.longJump!;
const launch = LEVELS.meadow.solids[trail.fromSupport];
const deck = LEVELS.meadow.solids[trail.toSupport];
const x = (launch.min[0] + launch.max[0]) / 2;
const z = (launch.min[2] + deck.max[2]) / 2;

test("the extra reveal is confined to the actual lower catch between the two lips", () => {
  assert.ok(onTimberCatch({ x, y: 0.04, z }));
  for (const point of [
    { x, y: deck.max[1], z },
    { x, y: 0, z: deck.max[2] },
    { x, y: 0, z: launch.min[2] },
    { x: launch.min[0] - 0.01, y: 0, z },
    { x: launch.max[0] + 0.01, y: 0, z },
  ]) assert.equal(onTimberCatch(point), false);
});

test("the approach bearing follows the projected receiving lip and clears for direct or reverse views", () => {
  const camera = new T.PerspectiveCamera(55, 390 / 844, 0.1, 100);
  const look = (offset: number, sign = 1) => {
    camera.position.set(x + offset, 3, deck.max[2] + 6 * sign);
    camera.lookAt(x + offset, deck.max[1], deck.max[2] + 6 * sign - 6);
    camera.updateMatrixWorld();
    return deckBearing(camera);
  };
  assert.equal(look(0), 0);
  assert.equal(look(4), -1);
  assert.equal(look(-4), 1);
  assert.equal(look(4, -1), 0);
  camera.aspect = 844 / 390;
  camera.updateProjectionMatrix();
  assert.equal(look(4), 0);
});

test("the wood and stripe share one temporary reveal and never change material depth rules", () => {
  const cover = new CameraCover();
  const camera = new T.PerspectiveCamera();
  camera.position.set(x, 4, z + 5);
  const source = new T.MeshToonMaterial();
  const geometry = new T.BoxGeometry();
  const meshes = ["terrain-timber", "practice-marker-stripe", "terrain-grain", "terrain-sod"].map(name => {
    const mesh = new T.Mesh(geometry, source);
    mesh.name = name;
    return mesh;
  });
  const point = new T.Vector3(x, 0.04, z);
  cover.add(...meshes);
  cover.update(camera, { x, y: 4, z }, point);
  const wood = meshes[0].material;
  assert.equal(wood, meshes[1].material);
  assert.equal(wood, meshes[2].material);
  assert.equal(wood.customProgramCacheKey(), "pip-timber");
  assert.equal(meshes[3].material.customProgramCacheKey(), "pip-detail");
  assert.ok(wood.depthTest && wood.depthWrite);
  const shader = { uniforms: {} as Record<string, { value: T.Vector3 }>, vertexShader: "#include <project_vertex>", fragmentShader: "#include <clipping_planes_fragment>" };
  wood.onBeforeCompile(shader as unknown as Parameters<typeof wood.onBeforeCompile>[0], {} as T.WebGLRenderer);
  const live = shader.uniforms.catchPoint.value;
  assert.ok(live.equals(point.clone().applyMatrix4(camera.matrixWorldInverse)));
  assert.match(shader.fragmentShader, /coverPosition.z > catchPoint.z/);
  cover.restore();
  assert.ok(meshes.every(mesh => mesh.material === source));
  cover.update(camera, { x, y: 4, z });
  assert.equal(live.length(), 0);
  cover.clear();
  geometry.dispose();
  source.dispose();
});
