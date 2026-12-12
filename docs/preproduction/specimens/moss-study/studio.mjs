import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { World } from "../../../../src/game/render.ts";
import { Sim } from "../../../../src/game/sim.ts";
import { paint } from "./atlas.mjs";
import { models } from "./carvings.mjs";

export function check(ok, reason) {
  if (!ok) throw Error(reason);
}
const limits = {
  MossCritter: [0.8, 0.69, 0.8, 900],
  Tiered: [1.56, 1.77, 1.56, 420],
  Narrow: [1.15, 1.77, 1.15, 420],
  Low: [1.56, 1.48, 1.56, 420],
  Shrub: [0.76, 0.55, 0.76, 120],
  Hedge: [0.76, 0.55, 0.65, 240],
};
function validate(mesh, source) {
  const { geometry: geo, name } = mesh;
  const p = geo.attributes.position;
  const box = new T.Box3().setFromBufferAttribute(p);
  const size = box.getSize(new T.Vector3()).toArray();
  const limit = limits[name],
    triangles = geo.index.count / 3;
  check(size.every((v, i) => v <= limit[i] + 1e-6) && triangles <= limit[3], name + " budget");
  check(Math.abs(box.min.y + (name === "MossCritter" ? 0.36 : 0)) < 1e-6, "contact " + name);
  check(mesh.matrix.equals(new T.Matrix4()), name + " transform");
  for (const key of ["position", "uv", "normal", "color", "index"]) {
    const array = (g) => (key === "index" ? g.index : g.attributes[key]).array;
    const a = array(geo),
      b = array(source.geometry);
    check(
      a.length === b.length && a.every((v, i) => Number.isFinite(v) && v === b[i]),
      name + " reimport " + key,
    );
  }
  const face = new T.Triangle();
  for (let i = 0; i < geo.index.count; i += 3) {
    for (const [k, v] of ["a", "b", "c"].entries())
      face[v].fromBufferAttribute(p, geo.index.getX(i + k));
    check(face.getArea() > 1e-9, name + " collapsed triangle");
  }
  if (name === "MossCritter") {
    const goals = geo.morphAttributes.position;
    check(goals?.length === 2 && geo.morphTargetsRelative, "stride");
    const soles = [0, 0];
    for (let j = 0; j < p.count; j++) {
      if (p.getY(j) < -0.35999) soles[+(p.getX(j) > 0)]++;
      for (const delta of goals) {
        const v = new T.Vector3()
          .fromBufferAttribute(p, j)
          .add(new T.Vector3().fromBufferAttribute(delta, j));
        check(
          Math.max(Math.abs(v.x), Math.abs(v.z)) <= 0.4 && v.y >= -0.36001 && v.y <= 0.34,
          "stride envelope",
        );
      }
    }
    check(
      soles.every((count) => count >= 3),
      "soles",
    );
  }
  return { triangles, vertices: p.count, box, size, targets: mesh.morphTargetDictionary };
}

export async function studio(quick) {
  const image = paint(),
    atlas = new T.CanvasTexture(image);
  atlas.userData.mimeType = "image/jpeg";
  atlas.flipY = false;
  atlas.colorSpace = T.SRGBColorSpace;
  const ink = new T.MeshStandardMaterial({
    map: atlas,
    roughness: 0.92,
    metalness: 0,
    vertexColors: true,
  });
  ink.name = "MossAndOrchard";
  const original = models(ink);
  const exported = new T.Group();
  for (const mesh of original) {
    const parent = new T.Group();
    parent.name = mesh.name + "Stand";
    parent.add(mesh);
    exported.add(parent);
  }
  // Stands separate the 1:1 previews in a model viewer, leaving mesh-local pivots identity.
  const centers = [0, -3.05, -1.69, 2.34, -0.79, 0.97];
  exported.children.forEach((p, i) =>
    p.position.set(centers[i], i === 0 ? 0.36 : 0, i === 0 ? 0.63 : 0),
  );
  exported.children[4].position.z = -0.56;
  const report = { forms: {} };
  async function saveGLB(name, object) {
    const bytes = await new GLTFExporter().parseAsync(object, { binary: true });
    const data = await new Promise((resolve) => {
      const file = new FileReader();
      file.onload = () => resolve(file.result);
      file.readAsDataURL(new Blob([bytes], { type: "model/gltf-binary" }));
    });
    await window.record(name + ".glb", data);
    const { scene } = await new GLTFLoader().parseAsync(bytes, "");
    report[name] = bytes.byteLength;
    return scene;
  }
  const all = await saveGLB("Orchard", exported);
  const solo = await saveGLB("MossCritter", original[0].clone());
  for (const mesh of original) {
    report.forms[mesh.name] = validate(all.getObjectByName(mesh.name), mesh);
    mesh.geometry.dispose();
  }
  const actor = solo.getObjectByName("MossCritter");
  validate(actor, original[0]);
  check(
    actor.material.map.image.width === 512 && actor.material.map.image.height === 512,
    "atlas dimensions",
  );
  await window.record("Moss-paint.png", image.toDataURL());
  const canvas = document.body.appendChild(document.createElement("canvas"));
  const sim = new Sim();
  sim.load("meadow", false);
  sim.mode = "play";
  const world = new World(canvas, { random: () => 0.5 });
  world.load(sim);
  world.sync(sim, 1);
  const { scene, renderer, grad } = world;
  for (const o of scene.children) if (!o.isLight) o.visible = false;
  scene.background = new T.Color("#fffaf0");
  const material = new T.MeshToonMaterial({
    gradientMap: grad,
    map: actor.material.map,
    vertexColors: true,
  });
  const old = world.enemyRoots[0].clone();
  old.position.set(0, 0, 0);
  old.rotation.set(0, 0, 0);
  const resources = new Set([material, ink, atlas]);
  for (const mesh of [...original.map((m) => all.getObjectByName(m.name)), actor]) {
    resources.add(mesh.geometry);
    resources.add(mesh.material);
    resources.add(mesh.material.map);
    mesh.material = material;
  }
  const cam = new T.OrthographicCamera(-0.51, 0.51, 0.505, -0.515, 0.01, 30);
  renderer.setSize(640, 640);
  async function draw(name, angle, center = 0, up = 0) {
    const a = (angle * Math.PI) / 180;
    cam.position.set(6 * Math.sin(a), center + up, 6 * Math.cos(a));
    cam.lookAt(0, center, 0);
    renderer.render(scene, cam);
    check(renderer.getContext().getError() === 0, "study WebGL");
    await window.record(name + ".png", canvas.toDataURL());
  }
  scene.add(old, actor);
  for (let angle = 0; angle < 360; angle += quick ? 45 : 15) {
    actor.visible = true;
    old.visible = false;
    await draw("ART-MR-V01-moss-" + angle, angle);
    actor.visible = false;
    old.visible = true;
    if (!quick || angle === 0) await draw("ART-MR-V01-prior-" + angle, angle);
  }
  old.removeFromParent();
  actor.removeFromParent();
  const trees = ["Tiered", "Narrow", "Low"].map((name) => all.getObjectByName(name));
  const lineup = new T.Group();
  scene.add(lineup);
  for (const [i, o] of trees.entries()) {
    o.position.set([-1.62, -0.1, 1.45][i], 0, 0);
    lineup.add(o);
  }
  renderer.setSize(1600, 680);
  cam.left = -2.63;
  cam.right = 2.63;
  cam.top = 1.118;
  cam.bottom = -1.118;
  cam.updateProjectionMatrix();
  await draw("ART-MR-V04-orchard", 0, 0.87, 0.57);
  lineup.clear();
  for (const [i, name] of ["Shrub", "MossCritter", "Hedge"].entries()) {
    const o = all.getObjectByName(name);
    o.position.set((i - 1) * 1.06, i === 1 ? 0.36 : 0, 0);
    lineup.add(o);
  }
  cam.left = -1.56;
  cam.right = 1.56;
  cam.top = 0.51;
  cam.bottom = -0.51;
  cam.updateProjectionMatrix();
  renderer.setSize(1560, 510);
  await draw("ART-MR-V01-scale", 0, 0.34, 0.7);
  lineup.removeFromParent();
  resources.forEach((x) => x.dispose());
  world.dispose();
  canvas.remove();
  report.disposed = { ...renderer.info.memory };
  check(!report.disposed.textures && !report.disposed.geometries, "studio disposal");
  return report;
}
