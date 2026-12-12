// Only this detached specimen loads the new courier. Use the game light,
// gradient and camera. The turntable moves its own orthographic camera.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { World } from "../../../../src/game/render.ts";
import { Sim } from "../../../../src/game/sim.ts";
import { paintAtlas } from "./atlas.mjs";
import { sculpt } from "./sculpt.mjs";

function verify(ok, reason) {
  if (!ok) throw Error(reason);
}

export async function review(palette, original) {
  const { canvas: paint, uv, regions } = paintAtlas(palette);
  const { geo, parts } = sculpt(uv);
  const source = new T.CanvasTexture(paint);
  source.colorSpace = T.SRGBColorSpace;
  source.flipY = false;
  source.userData.mimeType = "image/jpeg";
  const material = new T.MeshStandardMaterial({ map: source, roughness: 0.92, metalness: 0 });
  material.name = "Pip · painted cloth";
  const mesh = new T.Mesh(geo, material);
  mesh.name = "Pip";
  const bytes = await new GLTFExporter().parseAsync(mesh, { binary: true, maxTextureSize: 896 });
  const parsed = await new GLTFLoader().parseAsync(bytes, "");
  const pip = parsed.scene.getObjectByName("Pip");
  const reloaded = pip.geometry;
  for (const key of ["position", "uv", "normal", "index"]) {
    const attribute = (g) => (key === "index" ? g.index : g.attributes[key]);
    const a = attribute(geo),
      b = attribute(reloaded);
    verify(
      a.normalized === b.normalized &&
        a.array.length === b.array.length &&
        a.array.every((v, i) => v === b.array[i]),
      "reimport " + key,
    );
  }
  const map = pip.material.map;
  verify(map.image.width === 896 && map.image.height === 896, "atlas dimensions");
  verify(bytes.byteLength <= 350000 && reloaded.index.count / 3 <= 12000, "study budget");
  verify(pip.matrix.equals(new T.Matrix4()) && parsed.scene.children.length === 1, "root");
  // Reject collapsed faces, missing contact on either side and any enlarged envelope.
  function check(shape) {
    const xyz = shape.getAttribute("position");
    const leftRight = [0, 0],
      epsilon = 1e-6,
      face = new T.Triangle();
    for (let i = 0; i < shape.index.count; i += 3) {
      for (const [j, key] of ["a", "b", "c"].entries()) {
        face[key].fromBufferAttribute(xyz, shape.index.getX(i + j));
      }
      verify(face.getArea() > 1e-10, "collapsed face " + i / 3);
    }
    for (let i = 0; i < xyz.count; i++) {
      const x = xyz.getX(i),
        y = xyz.getY(i),
        z = xyz.getZ(i);
      verify(
        Math.abs(x) <= 0.37 + epsilon &&
          y >= -0.58 - epsilon &&
          y <= 0.8 + epsilon &&
          z >= -0.56 - epsilon &&
          z <= 0.358 + epsilon,
        "clearance",
      );
      if (Math.abs(y + 0.58) < epsilon) leftRight[x < 0 ? 0 : 1]++;
    }
    verify(
      leftRight.every((count) => count >= 3),
      "sole contact",
    );
    return leftRight;
  }
  const contact = check(reloaded);
  const result = {
    triangles: reloaded.index.count / 3,
    contact,
    vertices: reloaded.attributes.position.count,
    box: geo.boundingBox,
    bytes: bytes.byteLength,
    parts,
    regions,
  };
  console.log(
    "export",
    JSON.stringify({ ...result, parts: parts.length, regions: Object.keys(regions).length }),
  );
  const canvas = document.body.appendChild(document.createElement("canvas"));
  const world = new World(canvas, { random: () => 0.5 }),
    sim = new Sim();
  sim.load("meadow", false);
  sim.mode = "play";
  world.load(sim);
  const { hero, scene, renderer, grad } = world;
  const toon = new T.MeshToonMaterial({ map, gradientMap: grad });
  const matte = pip.material;
  pip.material = toon;
  pip.castShadow = true;
  hero.children.forEach((c) => (c.visible = false));
  hero.add(pip);
  const prior = await new GLTFLoader().parseAsync(
    Uint8Array.from(atob(original), (c) => c.charCodeAt(0)).buffer,
    "",
  );
  const baseline = prior.scene;
  const oldMaterials = new Set();
  baseline.traverse((o) => {
    if (!o.isMesh) return;
    oldMaterials.add(o.material);
    o.material = new T.MeshToonMaterial({ color: o.material.color, gradientMap: grad });
    o.castShadow = true;
  });
  baseline.visible = false;
  hero.add(baseline);
  const gl = renderer.getContext();
  const gpu = gl.getExtension("WEBGL_debug_renderer_info");
  result.renderer = {
    three: T.REVISION,
    gpu: gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : null,
    dpr: renderer.getPixelRatio(),
    shadow: scene.getObjectByName("sun").shadow.mapSize.toArray(),
  };
  const save = async (name) => {
    verify(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, "lost context");
    await window.record(name + ".png", canvas.toDataURL());
  };
  function place(w, h) {
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    world.resize();
    Object.assign(sim.player.pos, { x: 0, y: 0.58, z: 18 });
    Object.assign(sim.player, { yaw: 0, invuln: 0, grounded: true, action: "idle" });
    Object.assign(sim, { camYaw: 0, moveYaw: 0, camPitch: 0.32, snapCam: true, shake: 0 });
    world.sync(sim, 1);
  }
  place(840, 1024);
  hero.rotation.set(0, 0, 0);
  const hidden = scene.children.filter((c) => c.visible && c !== hero && !c.isLight);
  hidden.forEach((c) => (c.visible = false));
  const bg = scene.background;
  scene.background = new T.Color("#fffaf0");
  const cam = new T.OrthographicCamera(-0.63, 0.63, 0.768, -0.768, 0.05, 20);
  const center = hero.position.clone();
  center.y += 0.11;
  async function draw(degrees, stem) {
    const a = (degrees * Math.PI) / 180;
    cam.position.copy(center).add(new T.Vector3(4 * Math.sin(a), 0, 4 * Math.cos(a)));
    cam.lookAt(center);
    renderer.render(scene, cam);
    await save(stem);
  }
  for (let degrees = 0; degrees < 360; degrees += 15) {
    const angle = String(degrees).padStart(3, "0");
    await draw(degrees, "ART-PIP-V01-" + angle);
    pip.visible = false;
    baseline.visible = true;
    await draw(degrees, "ART-PIP-V01-prior-" + angle);
    baseline.visible = false;
    pip.visible = true;
  }
  for (const mode of ["focused", "hurt", "celebrate"]) {
    pip.geometry = sculpt(uv, mode).geo;
    check(pip.geometry);
    await draw(0, "ART-PIP-expression-" + mode);
    pip.geometry.dispose();
  }
  pip.geometry = reloaded;
  baseline.removeFromParent();
  oldMaterials.forEach((m) => m.dispose());
  baseline.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  // Measure the same projected sole-to-crown datum as the earlier stress tests.
  const height = () => {
    const project = (y) => pip.localToWorld(new T.Vector3(0, y, 0)).project(world.camera).y;
    return ((project(0.8) - project(-0.58)) * canvas.height) / 2;
  };
  result.readability = [];
  for (const size of [48, 72, 96]) {
    let h = 320;
    for (let pass = 0; pass < 3; pass++) {
      place(h, h);
      h = Math.round((h * size) / height());
    }
    verify(Math.abs(height() - size) < 0.25, "projection");
    result.readability.push({ size, projected: height(), buffer: canvas.height });
    for (const [field, hex] of [
      ["bright", "#f4f7fb"],
      ["dark", "#1c2430"],
    ]) {
      scene.background.set(hex);
      renderer.render(scene, world.camera);
      await save("ART-PIP-scale-" + size + "-" + field);
    }
  }
  hidden.forEach((c) => (c.visible = true));
  scene.background = bg;
  place(1920, 1080);
  world.render(sim);
  const { eye, look, eyeDist, fov, heroVisible } = world.cameraDebug();
  const sole = new T.Box3().setFromObject(pip, true).min.y;
  verify(
    heroVisible && Math.abs(sole) < 1e-6 && Math.abs(eyeDist - 5.7) < 1e-6 && fov === 52,
    "grounded entry",
  );
  result.entry = { sole, eye, look, eyeDist, fov };
  await save("ART-MR-V01-entry");
  const base64 = await new Promise((resolve) => {
    const f = new FileReader();
    f.onload = () => resolve(f.result);
    f.readAsDataURL(new Blob([bytes], { type: "model/gltf-binary" }));
  });
  await window.record("pip-craft.glb", base64);
  await window.record("pip-atlas.png", paint.toDataURL());
  pip.removeFromParent();
  for (const o of [reloaded, matte, map, toon, source, material, geo]) o.dispose();
  world.dispose();
  result.disposed = { ...renderer.info.memory };
  verify(result.disposed.geometries === 0 && result.disposed.textures === 0, "fixture disposal");
  canvas.remove();
  return result;
}
