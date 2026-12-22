import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { CAMERA_LENS } from "../camera-lens.ts";
import { TUNE } from "../sim.ts";
import { titleGarden } from "./title-garden.ts";

test("The greeting is a single removable scene and does not own the campaign ramp", () => {
  const ramp = new T.Texture();
  const scene = new T.Scene();
  for (const low of [true, false]) {
    const { root, dispose, update } = titleGarden(ramp, low);
    scene.add(root);
    let released = 0, meshes = 0, triangles = 0;
    const count = () => { released++; };
    root.traverse(child => {
      if (!(child instanceof T.Mesh)) return;
      meshes++;
      triangles += child.geometry.index!.count / 3;
      for (const key of ["normal", "position", "color"]) {
        assert.ok(child.geometry.attributes[key].array.every(Number.isFinite));
      }
      child.geometry.addEventListener("dispose", count);
      child.material.addEventListener("dispose", count);
    });
    assert.equal(meshes, 6);
    assert.ok(triangles > 0 && triangles < 20000);
    const turf = root.getObjectByName("greeting-turf") as T.Mesh<T.BufferGeometry, T.MeshToonMaterial>;
    assert.equal(turf.material.gradientMap, ramp);
    turf.material.map!.addEventListener("dispose", count);
    ramp.addEventListener("dispose", count);
    const pos = new T.Vector3(4, TUNE.halfY, 8);
    update(pos, 390, 844, 0, true);
    assert.deepEqual(root.position.toArray(), [4, 0, 8]);
    assert.deepEqual(pos.toArray(), [4, TUNE.halfY, 8]);
    const sky = root.getObjectByName("greeting-clouds")!;
    const flags = root.getObjectByName("greeting-pennants") as T.Mesh;
    const cloth = flags.geometry.attributes.position as T.BufferAttribute;
    const still = cloth.array.slice();
    update(pos, 390, 844, 2, true);
    assert.notDeepEqual(still, cloth.array);
    assert.ok(sky.visible && sky.position.x > 0);
    update(pos, 844, 390, 0, false);
    const version = cloth.version;
    update(pos, 844, 390, 0, false);
    assert.equal(version, cloth.version);
    assert.deepEqual(still, cloth.array);
    assert.ok(!sky.visible && !root.getObjectByName("greeting-hills")!.visible);
    assert.equal(sky.position.x, 0);
    assert.equal(released, 0);
    dispose();
    dispose();
    assert.equal(released, 13);
    assert.equal(scene.children.length, 0);
    assert.equal(root.children.length, 0);
  }
});

test("The greeting meadow leans with the shared gust, and stands still without it", () => {
  for (const low of [false, true]) {
    const { root, dispose, update } = titleGarden(new T.Texture(), low);
    const get = (name: string) => root.getObjectByName(name) as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
    const meadow = get("greeting-meadow");
    const shader = { uniforms: {} as Record<string, { value: T.Vector2 }>, vertexShader: "#include <begin_vertex>", fragmentShader: "" };
    meadow.material.onBeforeCompile(shader as never, undefined as never);
    const { breeze } = shader.uniforms;
    const pos = new T.Vector3(8.85, TUNE.halfY, 20.3);
    update(pos, 1280, 800, 5, true);
    assert.equal(breeze.value.y, 0);
    update(pos, 1280, 800, 5, true, true);
    assert.deepEqual(breeze.value.toArray(), [5, low ? 0.66 : 1]);
    // Reduced motion from the first frame keeps the picture it had before.
    update(pos, 1280, 800, 0, true, true);
    assert.equal(breeze.value.y, 0);
    // The hills, clouds and castle share one plain program. If the meadow
    // joined it, either nothing would lean or everything would.
    for (const name of ["greeting-hills", "greeting-clouds", "greeting-skykeep", "greeting-pennants"]) {
      const { material } = get(name);
      assert.notEqual(meadow.material.customProgramCacheKey(), material.customProgramCacheKey(), name);
      const plain = { uniforms: {}, vertexShader: "#include <begin_vertex>", fragmentShader: "" };
      material.onBeforeCompile(plain as never, undefined as never);
      assert.deepEqual(plain.uniforms, {}, name);
    }
    assert.equal((meadow.geometry.attributes.position as T.BufferAttribute).version, 0);
    dispose();
  }
});

test("The camera looks onto grass all the way to the lower corners, including the portrait Start control", () => {
  const { root, dispose, update } = titleGarden(new T.Texture(), false);
  const target = new T.Vector3(0, TUNE.halfY, 0);
  const turf = root.getObjectByName("greeting-turf")!;
  const ray = new T.Raycaster();
  for (const [w, h] of [[320,568], [390,844], [432,932], [640,640], [1024,1366], [568,320], [1280,800], [2560,1080]]) {
    const aspect = w / h;
    const tall = w < 1024 && w <= h;
    const dist = tall ? Math.max(h < 650 ? 3.78 : 3.48, 1.34 / aspect) : 2.5 / Math.min(1, aspect);
    const camera = new T.PerspectiveCamera(CAMERA_LENS.fov, aspect, CAMERA_LENS.near, CAMERA_LENS.far);
    camera.position.set(dist * Math.sin(0.14), 0.83, dist * Math.cos(0.14));
    camera.lookAt(target);
    camera.setViewOffset(w, h, tall ? 0 : -Math.min(w * 0.25, 294), tall ? h * (h < 650 ? 0.225 : 0.21) : 0, w, h);
    camera.updateMatrixWorld();
    update(target, w, h, 0, true);
    root.updateMatrixWorld(true);
    for (const x of [-1, 0, 1]) {
      ray.setFromCamera(new T.Vector2(x, -1), camera);
      assert.ok(ray.intersectObject(turf).length, `Missing grass at ${w}x${h} x=${x}`);
    }
  }
  dispose();
});
