/**
 * Isolated ART-02 specimen harness.
 *
 * Loaded only by scripts/art02-specimen.mjs through the dev server.
 * The game routes do not import this module. It does not change collision,
 * save data, or the production hero.
 */
import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { Input } from "@/game/input";
import { LEVELS } from "@/game/levels";
import { World } from "@/game/render";
import { Sim, TUNE } from "@/game/sim";

type RuntimeWorld = {
  hero: THREE.Group;
  levelRoot: THREE.Group;
  paintCache: Map<string, THREE.CanvasTexture>;
  mats: Map<string, THREE.MeshToonMaterial>;
};

export type SpecimenMesh = {
  name: string;
  role: string;
  positions: number[];
  indices: number[];
};

export type ShotSpec = {
  id: string;
  treatment: "A" | "B";
  course: "meadow" | "keep";
  width: number;
  height: number;
  x: number;
  y: number;
  z: number;
  grounded: boolean;
  yaw?: number;
  camYaw?: number;
  overlay?: boolean;
  grayscale?: boolean;
  background: "course" | "bright" | "dark";
  showGrass?: boolean;
  showTimber?: boolean;
  showArch?: boolean;
  showHero?: boolean;
  hideTerrain?: boolean;
  hideArchProps?: boolean;
  expression?: "neutral" | "focused" | "hurt" | "celebrate";
  ortho?: "front" | "profile" | "rear" | "three-quarter";
  stressPixels?: number;
};

type Spec = {
  palette: Record<string, string>;
  meshes: SpecimenMesh[];
  shots: ShotSpec[];
  sampleFrames?: boolean;
  captureApron?: boolean;
};

const ROUGHNESS: Record<string, number> = {
  coat: 0.9,
  fur: 0.92,
  muzzle: 0.9,
  innerEar: 0.9,
  cap: 0.88,
  cuff: 0.9,
  scarf: 0.86,
  boot: 0.92,
  sole: 0.95,
  ink: 0.85,
  tailTeal: 0.9,
  tailCream: 0.9,
  tailTip: 0.86,
  grass: 0.72,
  soil: 0.88,
  plank: 0.85,
  bark: 0.9,
  stone: 0.9,
  leaf: 0.8,
};

function runtime(world: World) {
  return world as unknown as RuntimeWorld;
}

function solid(id: "meadow" | "keep", index: number) {
  const box = LEVELS[id].solids[index];
  if (!box) throw new Error(`missing solid ${id} ${index}`);
  return box;
}

function slab(min: number[], max: number[], top: number, bottom: number, inset: number) {
  const geo = new THREE.BoxGeometry(
    Math.max(0.02, max[0] - min[0] - inset * 2),
    Math.max(0.02, top - bottom),
    Math.max(0.02, max[2] - min[2] - inset * 2),
  );
  geo.translate((min[0] + max[0]) / 2, (top + bottom) / 2, (min[2] + max[2]) / 2);
  return geo;
}

function paintMap(world: World, kind: string) {
  return runtime(world).paintCache.get(kind) ?? null;
}

function sharedGradient(world: World) {
  let gradient: THREE.Texture | null = null;
  world.scene.traverse((object) => {
    if (gradient) return;
    if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshToonMaterial && object.material.gradientMap) {
      gradient = object.material.gradientMap;
    }
  });
  if (!gradient) throw new Error("the live renderer did not expose its shared gradient map");
  return gradient as THREE.Texture;
}

function encodePixels(gl: WebGLRenderingContext | WebGL2RenderingContext, grayscale: boolean) {
  const width = gl.drawingBufferWidth;
  const height = gl.drawingBufferHeight;
  const buffer = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas unavailable");
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const src = (height - 1 - y) * width * 4;
    image.data.set(buffer.subarray(src, src + width * 4), y * width * 4);
  }
  if (grayscale) {
    for (let i = 0; i < image.data.length; i += 4) {
      const gray = image.data[i] * 0.2126 + image.data[i + 1] * 0.7152 + image.data[i + 2] * 0.0722;
      image.data[i] = gray;
      image.data[i + 1] = gray;
      image.data[i + 2] = gray;
    }
  }
  context.putImageData(image, 0, 0);
  const url = canvas.toDataURL("image/png");
  return { width, height, png: url.slice(url.indexOf(",") + 1) };
}

function boxEdges(min: number[], max: number[], target: number[]) {
  const corners = [
    [min[0], min[1], min[2]], [max[0], min[1], min[2]], [max[0], max[1], min[2]], [min[0], max[1], min[2]],
    [min[0], min[1], max[2]], [max[0], min[1], max[2]], [max[0], max[1], max[2]], [min[0], max[1], max[2]],
  ];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [a, b] of edges) {
    target.push(...corners[a], ...corners[b]);
  }
}

function percentile(samples: number[], p: number) {
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
}

function wallClearance(pip: THREE.Group) {
  const wallX = solid("meadow", 1).min[0];
  function gap(prefix: string) {
    const bounds = new THREE.Box3();
    for (const part of pip.children) {
      if (part.name.startsWith(prefix)) bounds.expandByObject(part, true);
    }
    if (bounds.isEmpty()) throw new Error(`missing ${prefix}`);
    return wallX - bounds.max.x;
  }
  return { wallX, sleevePenetration: -gap("body-arm-"), tailSeparation: gap("body-tail-") };
}

export async function capture(spec: Spec) {
  const host = document.querySelector("#fixture");
  if (!host) throw new Error("fixture host missing");
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block";
  host.append(canvas);
  const world = new World(canvas, {
    random: () => 0.5,
  });
  const sim = new Sim();
  world.load(sim);
  const live = runtime(world);
  const gradient = sharedGradient(world);
  const grassTex = paintMap(world, "grass");
  const soilTex = paintMap(world, "dirt");
  const plankTex = paintMap(world, "plank");
  const barkTex = paintMap(world, "bark");
  const stoneTex = paintMap(world, "stone");

  const materialCache = new Map<string, THREE.Material>();
  function material(treatment: "A" | "B", role: string, hex: string, map: THREE.Texture | null) {
    const key = `${treatment}|${role}|${hex}|${map?.uuid ?? "flat"}`;
    const cached = materialCache.get(key);
    if (cached) return cached;
    const created = treatment === "A"
      ? new THREE.MeshToonMaterial({ color: map ? "#ffffff" : hex, map, gradientMap: gradient })
      : new THREE.MeshStandardMaterial({
        color: map ? "#ffffff" : hex,
        map,
        roughness: ROUGHNESS[role] ?? 0.9,
        metalness: 0,
      });
    materialCache.set(key, created);
    return created;
  }

  function meshFrom(data: SpecimenMesh, treatment: "A" | "B") {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));
    geometry.setIndex(data.indices);
    geometry.computeVertexNormals();
    const hex = spec.palette[data.role];
    if (!hex) throw new Error(`no palette role ${data.role}`);
    const mesh = new THREE.Mesh(geometry, material(treatment, data.role, hex, null));
    mesh.name = data.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.role = data.role;
    mesh.userData.hex = hex;
    return mesh;
  }

  const pip = new THREE.Group();
  pip.name = "pip-specimen";
  // The runtime hero group sits on the player center when the presentation
  // scale is 1. The specimen root is that same center, so soles at local
  // Y=-0.58 meet the contact plane without a second offset.
  for (const data of spec.meshes) pip.add(meshFrom(data, "A"));
  live.hero.add(pip);
  live.hero.traverse((object) => {
    if (object === pip || pip.children.includes(object) || pip.getObjectById(object.id)) return;
    if (object instanceof THREE.Mesh) object.visible = false;
  });

  function applyExpression(name: string, root = pip) {
    for (const child of root.children) {
      if (!child.name.startsWith("expr-")) continue;
      child.visible = child.name.startsWith(`expr-${name}`);
    }
  }
  applyExpression("neutral");

  function surface(role: string, geometry: THREE.BufferGeometry, treatment: "A" | "B", map: THREE.Texture | null, hex: string) {
    const mesh = new THREE.Mesh(geometry, material(treatment, role, hex, map));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.role = role;
    mesh.userData.hex = hex;
    return mesh;
  }

  const proxies = new THREE.Group();
  proxies.name = "art02-proxies";
  world.scene.add(proxies);
  const grass = new THREE.Group();
  const timber = new THREE.Group();
  const arch = new THREE.Group();
  proxies.add(grass, timber, arch);

  function buildEnvironment(treatment: "A" | "B") {
    grass.clear();
    timber.clear();
    arch.clear();
    for (const index of [0, 1]) {
      const box = solid("meadow", index);
      const height = box.max[1] - box.min[1];
      const crown = Math.min(0.22, height * 0.5);
      grass.add(surface("grass", slab(box.min, box.max, box.max[1], box.max[1] - crown, 0), treatment, grassTex, "#6fbf4a"));
      grass.add(surface("soil", slab(box.min, box.max, box.max[1] - crown, box.min[1], 0.02), treatment, soilTex, "#8d5a32"));
    }
    const deck = solid("meadow", 7);
    const deckHeight = deck.max[1] - deck.min[1];
    const plank = Math.min(0.08, deckHeight * 0.25);
    timber.add(surface("plank", slab(deck.min, deck.max, deck.max[1], deck.max[1] - plank, 0), treatment, plankTex, "#e0a15a"));
    timber.add(surface("bark", slab(deck.min, deck.max, deck.max[1] - plank, deck.min[1], 0.04), treatment, barkTex, "#8d5a30"));
    const gate = LEVELS.keep.props.find((prop) => prop.k === "arch" && prop.label === "Meadow");
    if (!gate || gate.k !== "arch") throw new Error("Skykeep Meadow arch anchor missing");
    const postGeo = new THREE.BoxGeometry(0.28, 2.5, 0.28);
    const left = surface("bark", postGeo, treatment, barkTex, "#8d5a30");
    const right = surface("bark", postGeo.clone(), treatment, barkTex, "#8d5a30");
    left.position.set(gate.x - 1.15, gate.y + 1.25, gate.z);
    right.position.set(gate.x + 1.15, gate.y + 1.25, gate.z);
    const lintel = surface("bark", new THREE.BoxGeometry(2.7, 0.28, 0.36), treatment, barkTex, "#8d5a30");
    lintel.position.set(gate.x, gate.y + 2.55, gate.z);
    const seal = surface("stone", new THREE.BoxGeometry(2.02, 2.2, 0.18), treatment, stoneTex, "#d9d2c3");
    seal.position.set(gate.x, gate.y + 1.25, gate.z);
    const leaf = surface("leaf", new THREE.ConeGeometry(0.28, 0.42, 4), treatment, null, "#3f9a45");
    leaf.position.set(gate.x, gate.y + 1.7, gate.z + 0.12);
    const signCanvas = document.createElement("canvas");
    signCanvas.width = 256;
    signCanvas.height = 96;
    const signContext = signCanvas.getContext("2d");
    if (!signContext) throw new Error("sign canvas unavailable");
    signContext.fillStyle = "#f8f4e9";
    signContext.fillRect(0, 0, 256, 96);
    signContext.fillStyle = "#3f9a45";
    signContext.fillRect(0, 0, 256, 12);
    signContext.fillStyle = "#253845";
    signContext.font = "700 48px sans-serif";
    signContext.textAlign = "center";
    signContext.textBaseline = "middle";
    signContext.fillText("Meadow", 128, 56);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.56, 0.08),
      material(treatment, "stone", "#f8f4e9", signTex),
    );
    sign.position.set(gate.x, gate.y + 3.05, gate.z);
    sign.userData.role = "stone";
    sign.userData.hex = "#f8f4e9";
    arch.add(left, right, lintel, seal, leaf, sign);
    arch.userData.anchor = [gate.x, gate.y, gate.z];
  }
  buildEnvironment("A");

  const overlay = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: "#ffe08a" }),
  );
  overlay.visible = false;
  overlay.frustumCulled = false;
  world.scene.add(overlay);

  function setOverlay(shot: ShotSpec) {
    overlay.visible = Boolean(shot.overlay);
    if (!shot.overlay) return;
    const points: number[] = [];
    for (const box of sim.solids) boxEdges(box.min, box.max, points);
    const px = sim.player.pos.x;
    const py = sim.player.pos.y;
    const pz = sim.player.pos.z;
    boxEdges(
      [px - TUNE.halfX, py - TUNE.halfY, pz - TUNE.halfX],
      [px + TUNE.halfX, py + TUNE.halfY, pz + TUNE.halfX],
      points,
    );
    overlay.geometry.dispose();
    overlay.geometry = new THREE.BufferGeometry();
    overlay.geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  }

  function hideLarge(hide: boolean) {
    live.levelRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || !object.geometry) return;
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      const size = object.geometry.boundingBox?.getSize(new THREE.Vector3());
      if (size && Math.max(size.x, size.y, size.z) > 4) object.visible = !hide;
    });
  }

  function hideArchProps(hide: boolean) {
    const anchor = arch.userData.anchor as number[] | undefined;
    if (!anchor) return;
    live.levelRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const dx = object.position.x - anchor[0];
      const dy = object.position.y - anchor[1] - 1.5;
      const dz = object.position.z - anchor[2];
      if (Math.hypot(dx, dy, dz) < 2.6 && object.parent === live.levelRoot) object.visible = !hide;
    });
  }

  const skyState: { top: string; bottom: string; fog: string } = {
    top: LEVELS.meadow.skyTop,
    bottom: LEVELS.meadow.skyBottom,
    fog: LEVELS.meadow.fog,
  };
  function skyMeshes() {
    const found: THREE.Mesh[] = [];
    world.scene.traverse((object) => {
      if (object instanceof THREE.Mesh && object.material instanceof THREE.ShaderMaterial && object.material.uniforms.top) {
        found.push(object);
      }
    });
    return found;
  }
  function applyBackground(kind: ShotSpec["background"], course: "meadow" | "keep") {
    const level = LEVELS[course];
    const top = kind === "dark" ? "#1c2430" : kind === "bright" ? "#f4f7fb" : level.skyTop;
    const bottom = kind === "dark" ? "#10151c" : kind === "bright" ? "#ffffff" : level.skyBottom;
    const fog = kind === "dark" ? "#141a22" : kind === "bright" ? "#f7f4ee" : level.fog;
    for (const sky of skyMeshes()) {
      const materialSky = sky.material as THREE.ShaderMaterial;
      (materialSky.uniforms.top.value as THREE.Color).set(top);
      (materialSky.uniforms.bottom.value as THREE.Color).set(bottom);
      sky.visible = kind === "course";
    }
    world.scene.fog = new THREE.Fog(fog, kind === "course" ? 28 : 80, kind === "course" ? 78 : 160);
    world.scene.background = kind === "course" ? null : new THREE.Color(bottom);
    skyState.top = level.skyTop;
    skyState.bottom = level.skyBottom;
    skyState.fog = level.fog;
  }

  function assignTreatment(root: THREE.Object3D, treatment: "A" | "B") {
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const role = String(object.userData.role ?? "");
      const hex = String(object.userData.hex ?? spec.palette[role] ?? "#ffffff");
      const current = object.material;
      const map = current instanceof THREE.Material && "map" in current ? (current.map as THREE.Texture | null) : null;
      object.material = material(treatment, role, hex, map);
    });
  }

  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 30);
  const shots = [];
  const save = (window as unknown as { starstepSaveShot?: (name: string, png: string) => Promise<void> }).starstepSaveShot;
  if (!save) throw new Error("shot sink missing");

  for (const shot of spec.shots) {
    if (sim.level.id !== shot.course) {
      sim.load(shot.course, false);
      world.load(sim);
    }
    canvas.style.width = `${shot.width}px`;
    canvas.style.height = `${shot.height}px`;
    world.resize();
    sim.mode = "play";
    sim.player.pos.x = shot.x;
    sim.player.pos.y = shot.y;
    sim.player.pos.z = shot.z;
    sim.player.vel.x = 0;
    sim.player.vel.y = 0;
    sim.player.vel.z = 0;
    sim.player.grounded = shot.grounded;
    sim.player.action = shot.grounded ? "idle" : "jump";
    sim.player.yaw = shot.yaw ?? 0;
    sim.player.invuln = 0;
    sim.camYaw = shot.camYaw ?? 0;
    sim.moveYaw = sim.camYaw;
    sim.camPitch = 0.32;
    sim.snapCam = true;
    sim.shake = 0;
    assignTreatment(pip, shot.treatment);
    assignTreatment(proxies, shot.treatment);
    applyExpression(shot.expression ?? "neutral");
    live.levelRoot.visible = shot.background === "course";
    grass.visible = Boolean(shot.showGrass);
    timber.visible = Boolean(shot.showTimber);
    arch.visible = Boolean(shot.showArch);
    pip.visible = shot.showHero !== false;
    hideLarge(Boolean(shot.hideTerrain) || shot.background !== "course");
    hideArchProps(Boolean(shot.hideArchProps));
    applyBackground(shot.background, shot.course);
    setOverlay(shot);
    world.sync(sim, 1);
    if (shot.ortho) live.hero.rotation.set(0, 0, 0);
    const center = pip.localToWorld(new THREE.Vector3(0, 0, 0));
    if (shot.stressPixels) {
      let height = canvas.clientHeight || shot.height;
      for (let pass = 0; pass < 3; pass++) {
        world.sync(sim, 1);
        const solePoint = pip.localToWorld(new THREE.Vector3(0, -TUNE.halfY, 0));
        const topPoint = pip.localToWorld(new THREE.Vector3(0, 0.8, 0));
        const pixels = Math.abs(topPoint.clone().project(world.camera).y - solePoint.clone().project(world.camera).y)
          * 0.5 * height * world.renderer.getPixelRatio();
        if (pixels < 1) break;
        height = Math.max(64, Math.round(height * (shot.stressPixels / pixels)));
        canvas.style.width = `${height}px`;
        canvas.style.height = `${height}px`;
        world.resize();
      }
      world.sync(sim, 1);
    }
    const chase = world.cameraDebug();
    if (shot.background !== "course") {
      world.scene.traverse((object) => {
        if (object instanceof THREE.Mesh && object.geometry instanceof THREE.CircleGeometry && object.material instanceof THREE.MeshBasicMaterial) {
          object.visible = false;
        }
      });
    }
    if (shot.ortho) {
      const frame = 1.15;
      const aspect = shot.width / shot.height;
      ortho.left = -frame * aspect;
      ortho.right = frame * aspect;
      ortho.top = frame;
      ortho.bottom = -frame;
      ortho.position.copy(center);
      if (shot.ortho === "front") ortho.position.z += 4;
      if (shot.ortho === "rear") ortho.position.z -= 4;
      if (shot.ortho === "profile") ortho.position.x += 4;
      if (shot.ortho === "three-quarter") ortho.position.add(new THREE.Vector3(2.4, 0.35, 2.4));
      ortho.lookAt(center);
      ortho.updateProjectionMatrix();
      for (const sky of skyMeshes()) sky.visible = false;
      world.renderer.render(world.scene, ortho);
    } else {
      world.render(sim);
    }
    const gl = world.renderer.getContext();
    const color = encodePixels(gl, false);
    const gray = shot.grayscale ? encodePixels(gl, true) : null;
    await save(`${shot.id}.png`, color.png);
    if (gray) await save(`${shot.id}-gray.png`, gray.png);
    const sole = pip.localToWorld(new THREE.Vector3(0, -TUNE.halfY, 0));
    const top = pip.localToWorld(new THREE.Vector3(0, 0.8, 0));
    const soleNdc = sole.clone().project(world.camera);
    const topNdc = top.clone().project(world.camera);
    const pixelHeight = Math.abs(topNdc.y - soleNdc.y) * 0.5 * color.height;
    const counts = world.renderCounts();
    shots.push({
      id: shot.id,
      treatment: shot.treatment,
      course: shot.course,
      viewport: { width: shot.width, height: shot.height },
      drawingBuffer: { width: color.width, height: color.height },
      pixelRatio: world.renderer.getPixelRatio(),
      expression: shot.expression ?? "neutral",
      ortho: shot.ortho ?? null,
      background: shot.background,
      eye: chase.eye,
      look: chase.look,
      eyeDist: chase.eyeDist,
      fov: chase.fov,
      aspect: chase.aspect,
      near: chase.near,
      heroVisible: chase.heroVisible,
      landingVisible: chase.landingVisible,
      measuredCharacterPixels: shot.ortho ? null : pixelHeight,
      orthoCamera: shot.ortho ? { x: ortho.position.x, y: ortho.position.y, z: ortho.position.z } : null,
      soleWorldY: sole.y,
      contactPlaneY: sim.player.pos.y - TUNE.halfY,
      wallClearance: shot.id.startsWith("near-wall-") ? wallClearance(pip) : undefined,
      counts,
    });
    world.scene.traverse((object) => {
      if (object instanceof THREE.Mesh && object.material instanceof THREE.ShaderMaterial) object.visible = true;
    });
    live.levelRoot.visible = true;
    hideLarge(false);
    hideArchProps(false);
  }

  const cpuSamples: number[] = [];
  const rafSamples: number[] = [];
  if (spec.sampleFrames) {
    canvas.style.width = "960px";
    canvas.style.height = "540px";
    world.resize();
    if (sim.level.id !== "meadow") {
      sim.load("meadow", false);
      world.load(sim);
    }
    sim.mode = "play";
    sim.player.pos.x = 0;
    sim.player.pos.y = 0.58;
    sim.player.pos.z = 18;
    sim.player.grounded = true;
    sim.player.action = "idle";
    sim.camYaw = 0;
    sim.camPitch = 0.32;
    sim.snapCam = true;
    for (let i = 0; i < 12; i++) {
      world.sync(sim, 1 / 60);
      world.render(sim);
    }
    for (let i = 0; i < 48; i++) {
      const started = performance.now();
      world.sync(sim, 1 / 60);
      world.render(sim);
      cpuSamples.push(performance.now() - started);
    }
    await new Promise<void>((resolve) => {
      let last = performance.now();
      let n = 0;
      const step = (now: number) => {
        if (n > 0) rafSamples.push(now - last);
        last = now;
        world.sync(sim, 1 / 60);
        world.render(sim);
        n += 1;
        if (n < 30) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  // A separate input-driven diagnostic. Only the starting position is set.
  // Advance every simulation and camera tick through a full second of support.
  async function captureApron(treatment: "A" | "B") {
    const run = new Sim();
    run.mode = "play";
    run.load("meadow", false);
    const start = { x: 16.3, y: 2.83, z: 11 };
    Object.assign(run.player.pos, start);
    world.load(run);
    canvas.style.width = "1280px";
    canvas.style.height = "800px";
    world.resize();
    proxies.visible = false;
    overlay.visible = false;
    applyBackground("course", "meadow");
    applyExpression("neutral");
    assignTreatment(pip, treatment);
    const input = new Input();
    const frames = [];
    const trace = [];
    const steps = [
      { through: 0, keys: [] },
      { through: 6, keys: ["KeyW"] },
      { through: 10, keys: ["KeyW", "KeyD"] },
      { through: 13, keys: ["KeyW"] },
      { through: 14, keys: ["KeyW", "ShiftLeft", "Space"] },
      { through: 106, keys: [] },
    ];
    try {
      for (let tick = 0; tick <= 106; tick++) {
        const step = steps.find((phase) => tick <= phase.through)!;
        input.setOverride(step.keys);
        input.beginFrame();
        run.step(1 / 60, true, input);
        input.clearEdges();
        world.sync(run, 1 / 60);
        const { action, grounded, support, pos, health } = run.player;
        const expectedSupport = tick < 14 ? 19 : tick < 46 ? -1 : 16;
        if (run.mode !== "play" || support !== expectedSupport || grounded !== (support >= 0)
          || (!grounded && action !== "long") || health !== 8 || run.masteryQualified) {
          throw new Error(`unexpected Timber miss at tick ${tick}: ${action}, support ${support}, health ${health}`);
        }
        trace.push({ tick, action, grounded, support, pos: { ...pos }, health, mastery: run.masteryQualified });
        if (![13, 24, 41, 46, 106].includes(tick)) continue;
        world.render(run);
        const name = `ART-MR-V08-apron-t${tick}-${treatment}.png`;
        const { png, width, height } = encodePixels(world.renderer.getContext(), false);
        await save!(name, png);
        const { eye, look, eyeDist, fov, heroVisible } = world.cameraDebug();
        frames.push({ name, tick, width, height, eye, look, eyeDist, fov, heroVisible });
      }
    } finally {
      input.dispose();
    }
    return { start, hz: 60, steps, trace, frames };
  }

  let apron;
  if (spec.captureApron) {
    const a = await captureApron("A");
    const b = await captureApron("B");
    if (JSON.stringify(a.trace) !== JSON.stringify(b.trace)) throw new Error("Timber traces diverged");
    apron = { ...a, frames: [...a.frames, ...b.frames] };
  }

  // Export the same geometry buffers. The default scene shows neutral Pip.
  // Each alternate scene selects one expression, sharing the body meshes.
  assignTreatment(pip, "B");
  const scenes = ["neutral", "focused", "hurt", "celebrate"].map((name) => {
    const scene = new THREE.Scene();
    scene.name = name;
    const model = pip.clone();
    applyExpression(name, model);
    scene.add(model);
    return scene;
  });
  const glb = await new GLTFExporter().parseAsync(scenes, { binary: true });
  if (!(glb instanceof ArrayBuffer)) throw new Error("binary specimen export failed");
  const bytes = new Uint8Array(glb);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 4096) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 4096));
  }
  await save("pip-specimen.glb.b64", btoa(binary));

  const ownedBefore = materialCache.size;
  const gradientAlive = gradient.image !== null;
  const gl = world.renderer.getContext();
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const attrs = gl.getContextAttributes();
  const sun = world.scene.getObjectByName("sun");
  const shadow = sun instanceof THREE.DirectionalLight ? sun.shadow.mapSize.toArray() : null;
  const rendererFacts = {
    gpu: debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)),
    vendor: debug ? String(gl.getParameter(debug.UNMASKED_VENDOR_WEBGL)) : String(gl.getParameter(gl.VENDOR)),
    antialias: Boolean(attrs?.antialias),
    shadowMap: shadow,
    output: "sRGB",
    toneMapping: "NoToneMapping",
    pixelRatio: world.renderer.getPixelRatio(),
    devicePixelRatio: window.devicePixelRatio,
    pointerCoarse: window.matchMedia("(pointer: coarse)").matches,
    innerWidth: window.innerWidth,
    userAgent: navigator.userAgent,
  };
  const worldToonCacheSize = live.mats.size;
  for (const owned of materialCache.values()) owned.dispose();
  materialCache.clear();
  const memoryAfterSpecimenDispose = {
    geometries: world.renderer.info.memory.geometries,
    textures: world.renderer.info.memory.textures,
  };
  world.dispose();

  return {
    shots,
    apron,
    frames: {
      cpuSubmissionMs: { n: cpuSamples.length, p50: percentile(cpuSamples, 0.5), p95: percentile(cpuSamples, 0.95), p99: percentile(cpuSamples, 0.99) },
      rafMs: { n: rafSamples.length, p50: percentile(rafSamples, 0.5), p95: percentile(rafSamples, 0.95), p99: percentile(rafSamples, 0.99) },
      note: "Software WebGL timing is a correctness sample, not physical-device performance.",
    },
    renderer: rendererFacts,
    materials: {
      ownedBeforeDispose: ownedBefore,
      sharedGradientAliveBeforeDispose: gradientAlive,
      grassTextureShared: grassTex !== null,
      soilTextureShared: soilTex !== null,
      plankTextureShared: plankTex !== null,
      barkTextureShared: barkTex !== null,
      stoneTextureShared: stoneTex !== null,
      worldToonCacheSize,
      memoryAfterSpecimenDispose,
      metalness: 0,
      roughnessSeeds: ROUGHNESS,
    },
  };
}
