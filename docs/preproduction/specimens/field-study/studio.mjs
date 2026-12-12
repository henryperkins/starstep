// Dev-only fixture. Never imported by the game. Private World fields here
// mirror art02-mount.ts so that the hashed historical harness stays intact.
import * as T from "three";
import { Sim, TUNE } from "../../../../src/game/sim.ts";
import { World } from "../../../../src/game/render.ts";
import { paints } from "./paint.mjs";
import { buildStudy } from "./forms.mjs";

const roughness = {
  meadow: 0.72,
  bank: 0.88,
  sod: 0.8,
  timber: 0.85,
  grain: 0.85,
  limestone: 0.9,
  tablet: 0.9,
  fur: 0.92,
  cap: 0.88,
  scarf: 0.86,
  boot: 0.92,
  sole: 0.95,
  ink: 0.85,
  tailTip: 0.86,
};

// Same scale and sole line at every azimuth. Leave the model, light rig and
// expression fixed, orbit only the orthographic camera. Restore before play.
async function turnaround(world, sim) {
  const { hero, scene, renderer } = world;
  const { domElement: canvas } = renderer;
  canvas.style.width = "720px";
  canvas.style.height = "960px";
  world.resize();
  world.sync(sim, 1);
  hero.rotation.set(0, 0, 0);
  const hidden = scene.children.filter((o) => o.visible && o !== hero && !o.isLight);
  hidden.forEach((o) => (o.visible = false));
  const background = scene.background;
  scene.background = new T.Color("#ffffff");
  const camera = new T.OrthographicCamera(-0.63, 0.63, 0.84, -0.84, 0.05, 30);
  const center = hero.position.clone();
  center.y += 0.11;
  const views = [];
  for (let degrees = 0; degrees < 360; degrees += 15) {
    const radians = T.MathUtils.degToRad(degrees);
    camera.position
      .copy(center)
      .add(new T.Vector3(4 * Math.sin(radians), 0, 4 * Math.cos(radians)));
    camera.lookAt(center);
    renderer.render(scene, camera);
    const name = "ART-PIP-V01-" + String(degrees).padStart(3, "0") + "-A";
    await window.savePlate(name, canvas.toDataURL());
    views.push({ name, degrees });
  }
  hidden.forEach((o) => (o.visible = true));
  scene.background = background;
  return {
    views,
    buffer: [canvas.width, canvas.height],
    height: 1.68,
    center: center.toArray(),
    radius: 4,
  };
}

export async function renderStudy({ course, meshData, colors, poses, savePaint }) {
  const canvas = document.createElement("canvas");
  document.body.append(canvas);
  const world = new World(canvas, { random: () => 0.5 });
  const sim = new Sim();
  sim.load(course, false);
  sim.mode = "play";
  world.load(sim);
  const { renderer, hero, scene, grad } = world;
  const gl = renderer.getContext();
  const gpu = gl.getExtension("WEBGL_debug_renderer_info");
  const sun = scene.getObjectByName("sun");
  const profile = {
    three: T.REVISION,
    gpu: gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : "unavailable",
    dpr: window.devicePixelRatio,
    pixelRatio: renderer.getPixelRatio(),
    antialias: gl.getContextAttributes().antialias,
    shadowSize: sun.shadow.mapSize.toArray(),
    toneMapping: renderer.toneMapping,
  };
  const { groups, bounds } = buildStudy(world, sim);
  const textures = new Map();
  const subjects = [];
  const materials = new Map();
  function add(parent, role, geometry, color, map, vertexColors) {
    const pair = ["A", "B"].map((mode) => {
      // Constant zero emission. Reuse only within this fixture's single profile.
      const rough = roughness[role] ?? 0.9;
      const key = [mode, role, map?.uuid, color, vertexColors, rough].join("|");
      if (!materials.has(key)) {
        const opts = { color, map, vertexColors };
        materials.set(
          key,
          mode === "A"
            ? new T.MeshToonMaterial({ ...opts, gradientMap: grad })
            : new T.MeshStandardMaterial({ ...opts, roughness: rough, metalness: 0 }),
        );
      }
      return materials.get(key);
    });
    const mesh = new T.Mesh(geometry, pair[0]);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    subjects.push({ mesh, pair });
  }
  // One neutral specimen. Only its parent receives runtime placement and yaw.
  hero.children.forEach((child) => (child.visible = false));
  const pip = new T.Group();
  hero.add(pip);
  for (const data of meshData) {
    if (!data.name.startsWith("body-") && !data.name.startsWith("expr-neutral-")) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(data.positions, 3));
    geo.setIndex(data.indices);
    geo.computeVertexNormals();
    add(pip, data.role, geo, colors[data.role], null, false);
  }
  const sign = sim.level.doors.find((d) => d.course === "meadow");
  const recipe = {};
  for (const { role, geometry } of groups) {
    const paint = paints[role](sign?.label);
    if (savePaint) await window.savePlate("tile-" + role, paint.toDataURL());
    const map = new T.CanvasTexture(paint);
    map.colorSpace = T.SRGBColorSpace;
    if (role !== "tablet") map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    textures.set(role, map);
    add(scene, role, geometry, 0xffffff, map, true);
    recipe[role] = {
      triangles: geometry.attributes.position.count / 3,
      roughnessB: roughness[role],
    };
  }
  const orthographic = savePaint && course === "meadow" ? await turnaround(world, sim) : undefined;
  const frames = [];
  for (const pose of poses) {
    const { name, w, h, x, y, z, yaw = 0, pitch = 0.32, air = false } = pose;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    world.resize();
    const p = sim.player;
    Object.assign(p.pos, { x, y, z });
    Object.assign(p.vel, { x: 0, y: 0, z: 0 });
    Object.assign(p, { yaw: 0, invuln: 0, grounded: !air, action: air ? "jump" : "idle" });
    Object.assign(sim, { camYaw: yaw, moveYaw: yaw, camPitch: pitch, snapCam: true, shake: 0 });
    world.sync(sim, 1);
    const { eye, look, eyeDist, fov, heroVisible, landingVisible } = world.cameraDebug();
    pip.updateWorldMatrix(true, true);
    const sole = new T.Box3().setFromObject(pip, true).min.y;
    if (!heroVisible || Math.abs(sole - (y - TUNE.halfY)) > 1e-5)
      throw new Error(
        name + " hero placement " + sole + " vs " + (y - TUNE.halfY) + " visible " + heroVisible,
      );
    if (
      !air &&
      !sim.solids.some(
        ({ min, max }) =>
          min[0] <= x &&
          max[0] >= x &&
          min[2] <= z &&
          max[2] >= z &&
          Math.abs(max[1] - sole) < 1e-5,
      )
    )
      throw new Error(name + " unsupported");
    const enemy = sim.enemies.find((e) => e.id === "me1");
    const me1X = enemy
      ? ((new T.Vector3(enemy.x, enemy.y, enemy.z).project(world.camera).x + 1) * w) / 2
      : null;
    const frame = {
      pose,
      eye,
      look,
      eyeDist,
      fov,
      sole,
      landingVisible,
      me1X,
      buffer: [canvas.width, canvas.height],
    };
    for (const [i, mode] of ["A", "B"].entries()) {
      for (const { mesh, pair } of subjects) mesh.material = pair[i];
      world.render(sim);
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw new Error("WebGL failure");
      frame[mode] = world.renderCounts();
      const png = canvas.toDataURL();
      await window.savePlate(name + "-" + mode, png);
    }
    if (pose.overlay) {
      for (const { mesh, pair } of subjects) mesh.material = pair[0];
      const lines = new T.Group();
      const wire = new T.LineBasicMaterial({ color: 0xfff8d6 });
      for (const { min, max } of sim.solids) {
        const size = max.map((v, i) => v - min[i]);
        const box = new T.BoxGeometry(...size);
        const edges = new T.LineSegments(new T.EdgesGeometry(box), wire);
        edges.position.fromArray(min.map((v, i) => v + size[i] / 2));
        lines.add(edges);
        box.dispose();
      }
      scene.add(lines);
      world.render(sim);
      await window.savePlate(name + "-edges", canvas.toDataURL());
      scene.remove(lines);
      lines.children.forEach((s) => s.geometry.dispose());
      wire.dispose();
    }
    frames.push(frame);
  }
  for (const { mesh } of subjects) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  materials.forEach((m) => m.dispose());
  textures.forEach((m) => m.dispose());
  world.dispose();
  canvas.remove();
  return {
    course,
    profile,
    orthographic,
    bounds,
    recipe,
    frames,
    afterDispose: { ...renderer.info.memory },
  };
}
