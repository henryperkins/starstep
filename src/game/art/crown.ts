import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CROWN } from "@/game/content/crown";
import type { Level, Solid } from "@/game/levels";
import { disposeOwned, type Disposable } from "@/game/resources";
import type { CourseArt } from "./course-illustration";
import { crownPaint } from "./crown-paint";
import { vaultFace } from "./arcade";
import { crownBanks } from "./crown-mist";
import crownURL from "./assets/crown-sunwing.glb?url";

type Finish = keyof ReturnType<typeof crownPaint>["maps"];
type Panels = Map<Finish, T.BufferGeometry[]>;

// Cut the charts directly on the physics box. Cornices, pointing and the
// moving brass corners are pigment, never a second lip or an overhang.
function dress(batch: Panels, level: Level, index: number) {
  const { min, max, move } = level.solids[index];
  const [x0, bottom, z0] = min, [x1, top, z1] = max;
  const x = (x0 + x1) / 2, y = (top + bottom) / 2, z = (z0 + z1) / 2;
  const w = x1 - x0, h = top - bottom, d = z1 - z0;
  function panel(role: Finish, width: number, height: number, shade = 1) {
    const geo = new T.PlaneGeometry(width, height);
    const { uv } = geo.attributes;
    const color = new T.Color(), colors: number[] = [];
    for (let i = 0; i < uv.count; i++) {
      const v = uv.getY(i);
      if (role === "arcade") {
        uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(width / 5)), v * Math.max(1, Math.round(height / 8)));
        color.set(v ? "#ffefd4" : "#6771a3");
      } else {
        // The end grain uses only the rail strip of the timber chart.
        // Keep the lateral arrows and corner pieces on the walking face.
        if (role === "shuttle" && shade < 1) uv.setY(i, 0.845 + v * 0.155);
        color.set(0xffffff);
      }
      colors.push(...color.multiplyScalar(shade).toArray());
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    if (!batch.has(role)) batch.set(role, []);
    batch.get(role)!.push(geo);
    return geo;
  }
  const side = move ? "shuttle" : "arcade";
  const cap = index === CROWN.summit ? "summit" : move ? "shuttle" : "paving";
  panel(cap, w, d).rotateX(-Math.PI / 2).translate(x, top, z);
  panel(side, w, d, 0.4).rotateX(Math.PI / 2).translate(x, bottom, z);
  panel(index === CROWN.left ? "left" : side, d, h, move ? 0.7 : 1).rotateY(Math.PI / 2).translate(x1, y, z);
  panel(index === CROWN.right ? "right" : side, d, h, move ? 0.7 : 1).rotateY(-Math.PI / 2).translate(x0, y, z);
  if (index === CROWN.summit) {
    // The other portions of this face are buried in the two kick walls
    // and the catch floor. Use their exact opening, without a second pane.
    const lo = level.solids[CROWN.shaft].max[1];
    const a = level.solids[CROWN.left].max[0], b = level.solids[CROWN.right].min[0];
    panel("glass", b - a, top - lo).translate((a + b) / 2, (top + lo) / 2, z1);
    const base = level.solids[CROWN.shaft].min[1];
    if (bottom < base) panel(side, w, base - bottom).translate(x, (bottom + base) / 2, z1);
  } else panel(side, w, h, move ? 0.8 : 1).translate(x, y, z1);
  panel(side, w, h, move ? 0.8 : 1).rotateY(Math.PI).translate(x, y, z0);
}

// Scale and translation from meshopt's position quantization must be
// composed with the world placement, including on each belfry instance.
function skyline(root: T.Group, scene: T.Group, floor: Solid, ramp: T.Texture, owned: Disposable[]) {
  const clock = scene.getObjectByName("CrownBeacon"), tower = scene.getObjectByName("CrownBelfry");
  if (!(clock instanceof T.Mesh && tower instanceof T.Mesh) || scene.children.length !== 2) {
    throw new Error("Crown skyline needs the beacon and belfry");
  }
  const glaze = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: T.DoubleSide });
  // MSAA can extrapolate vertex paint past a subpixel eave at the sample
  // center. Keep the enamel in range before lighting and the sRGB transfer.
  glaze.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      diffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 1.0);
    `);
  };
  owned.push(glaze);
  for (const part of [clock, tower]) {
    if (part.material.name !== part.name || !part.geometry.hasAttribute("color") || !part.geometry.hasAttribute("normal")) {
      throw new Error("Missing Crown vertex paint on " + part.name);
    }
    part.material = glaze;
    part.updateMatrix();
  }
  // Sunwing is authored at the original beacon anchor. Keep the open
  // wheel beyond the walkable edge and the return ring in front of it.
  clock.position.multiplyScalar(0.86);
  clock.scale.multiplyScalar(0.86);
  clock.position.y += floor.max[1] - 0.86;
  clock.position.z += floor.min[2] - 5.4;
  root.add(clock);
  const spires = [
    [-22, -2, 4, 1.08], [20, -1, -4, 0.94], [-17, 1.6, -14, 0.98],
    [24, 2, -20, 1.32], [-30, 5.4, -29, 1.55], [21, 3.1, -33, 1.05],
    [-16, 4, -45, 1.08], [24, 8, -51, 1.31], [-15, 10.2, -63, 1.07],
    [13, 11, -69, 1.1], [-24, 10.4, -79, 1.26], [28, 9, -83, 1.6],
  ];
  const steeples = new T.InstancedMesh(tower.geometry, glaze, spires.length);
  steeples.name = "crown-belfries";
  spires.forEach(([x, y, z, s], i) => {
    const placement = new T.Matrix4().makeRotationY((i % 5 - 2) * 0.26);
    steeples.setMatrixAt(i, placement.scale(new T.Vector3(s, s, s)).setPosition(x, y, z).multiply(tower.matrix));
  });
  owned.push(steeples);
  root.add(steeples);
}

// Rounded clouds soften the bases of the towers. No level surface is hidden
// by them: the central bank stays below the fall plane, the rest well outside.
function cloudSea(root: T.Group, killY: number, owned: Disposable[]) {
  const rows = crownBanks(killY);
  const geo = new T.SphereGeometry(1, 12, 8), colors: number[] = [];
  const rose = new T.Color("#fff1cd"), shade = new T.Color("#af9fca");
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const h = geo.attributes.position.getY(i);
    colors.push(...shade.clone().lerp(rose, Math.max(0, h * 0.79 + 0.21)).toArray());
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mat = new T.MeshBasicMaterial({ vertexColors: true });
  const puffs = [[-0.65, 0.01, 0.06, 0.34], [-0.28, 0.1, -0.1, 0.42], [0.03, 0.14, 0, 0.48],
    [0.34, 0.05, -0.17, 0.42], [0.69, -0.04, -0.24, 0.29], [0, -0.06, 0.14, 0.72]];
  const bank = new T.InstancedMesh(geo, mat, rows.length * puffs.length);
  bank.name = "crown-cloud-bank";
  let i = 0;
  for (const [x, y, z, s] of rows) {
    for (const [u, v, w, r] of puffs) {
      const lift = x === 0 ? 0.38 : 0.52 + 0.12 * Math.sin(i);
      bank.setMatrixAt(i++, new T.Matrix4().makeScale(s*r, s*r*lift, s*r*0.85).setPosition(x + u*s, y + v*s, z + w*s));
    }
  }
  owned.push(geo, mat, bank);
  root.add(bank);
}

export async function buildCrownArt(level: Level, ramp: T.Texture, signal: AbortSignal): Promise<CourseArt> {
  if (level.id !== "crown") throw new Error("The sky clock belongs to Crown of Skykeep");
  const response = await fetch(crownURL, { signal });
  if (!response.ok) throw new Error("Crown skyline request " + response.status);
  const bytes = await response.arrayBuffer();
  signal.throwIfAborted();
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, "");
  const root = new T.Group();
  root.name = "crown-sky-clock";
  const owned: Disposable[] = [], supports: T.Mesh[] = [];
  const movers: { index: number; mesh: T.Mesh }[] = [];
  scene.traverse(part => {
    if (part instanceof T.Mesh) owned.push(part.geometry, ...[part.material].flat());
  });
  function dispose() {
    root.removeFromParent();
    disposeOwned(owned);
    owned.length = 0;
  }
  try {
    signal.throwIfAborted();
    skyline(root, scene, level.solids[CROWN.summit], ramp, owned);
    cloudSea(root, level.killY, owned);
    const { maps, sync } = crownPaint(ramp, level);
    let vaults: ((reveal: boolean) => void) | undefined;
    owned.push(...Object.values(maps));
    const finishes = new Map<Finish, T.Material>();
    function install(batch: Panels, index?: number) {
      for (const [role, faces] of batch) {
        if (!finishes.has(role)) {
          const map = maps[role];
          map.wrapS = map.wrapT = T.RepeatWrapping;
          const mat = new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, map });
          if (role === "left" || role === "right" || role === "glass") {
            // Preserve the painted kick targets in the shaded throat.
            mat.emissiveMap = map;
            mat.emissive.setHex(role === "glass" ? 0xb5b4bf : 0x777969);
          }
          finishes.set(role, mat);
          owned.push(mat);
        }
        const geo = mergeGeometries(faces);
        const mesh = new T.Mesh(geo, finishes.get(role)!);
        if (role === "arcade") {
          // Cut only the climbing fronts. Hidden courses between the
          // walls and the long side elevations share the same painted
          // depth at the cost of their original two triangles per face.
          const hollows = faces.map(face =>
            face.attributes.normal.getZ(0) > 0.5 ? vaultFace(face) : face.clone());
          const carved = mergeGeometries(hollows);
          disposeOwned(hollows);
          owned.push(carved);
          vaults = reveal => { mesh.geometry = reveal ? carved : geo; };
        }
        disposeOwned(faces);
        mesh.name = index === undefined ? "crown-" + role : "crown-shuttle-" + index;
        mesh.castShadow = mesh.receiveShadow = true;
        if (index !== undefined) movers.push({ index, mesh });
        owned.push(geo);
        supports.push(mesh);
        root.add(mesh);
      }
    }
    const masonry: Panels = new Map();
    level.solids.forEach((solid, index) => {
      const batch = solid.move ? new Map() : masonry;
      dress(batch, level, index);
      if (solid.move) install(batch, index);
    });
    install(masonry);
    return {
      root, supports, dispose,
      sync(sim) {
        vaults?.(sync());
        for (const { index, mesh } of movers) {
          const { ox, oy, oz } = sim.solids[index];
          mesh.position.set(ox, oy, oz);
        }
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
