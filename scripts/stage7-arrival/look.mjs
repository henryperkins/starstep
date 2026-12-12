// Detached presentation switch. The signed World owns simulation, lights, roots and camera.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { buildStudy } from "./field-study/forms.mjs";
import { revised, meadowTop } from "./meadow-pass/materials.mjs";
import { sod, bank, sky } from "./moss-study/landscape.mjs";

export function requireThat(ok, label) {
  if (!ok) throw Error(label);
}

async function loadGlb(data) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  return (await new GLTFLoader().parseAsync(bytes.buffer, "")).scene;
}

function batches(world, kind) {
  const texture = world.paintCache.get(kind);
  const matches = world.levelRoot.children.filter(
    (o) => o.isMesh && o.geometry.type === "BufferGeometry" && o.material.map === texture,
  );
  requireThat(
    texture && matches.length === (kind === "sand" ? 2 : 1),
    "signed " + kind + " batch changed",
  );
  return matches;
}

export function readTerrain(world) {
  const meshes = ["grass", "dirt", "plank", "bark", "sand"].flatMap((kind) =>
    batches(world, kind).map((mesh) => [kind, mesh]),
  );
  return () =>
    meshes.map(([kind, mesh]) => {
      requireThat(mesh.visible && mesh.parent === world.levelRoot, "hidden signed terrain " + kind);
      const { attributes, index } = mesh.geometry;
      return {
        kind,
        transform: mesh.matrixWorld.elements.slice(),
        positions: Array.from(attributes.position.array),
        normals: Array.from(attributes.normal.array),
        indices: Array.from(index.array),
      };
    });
}

// Do not substitute the study's flush slabs in the matched pair. Each native
// tileBox has six faces with four distinct UV vertices and six indices per face.
// Reuse the actual position, normal and index buffers. Only UVs and paint vary.
function repaint(source, kind, materials, own) {
  const geo = own(new T.BufferGeometry());
  const { position, normal, uv: baseUV } = source.attributes;
  const uv = baseUV.clone();
  geo.setAttribute("position", position);
  geo.setAttribute("normal", normal);
  geo.setAttribute("uv", uv);
  geo.setIndex(source.index);
  requireThat(
    position.count % 24 === 0 && source.index.count === 1.5 * position.count,
    "tileBox layout",
  );
  const roles = [],
    runs = [];
  for (let start = 0; start < position.count; start += 4) {
    const f = (start / 4) % 6;
    const end = f === 0 || f === 1;
    const role =
      kind === "grass"
        ? f === 2
          ? "meadow"
          : "sod"
        : kind === "dirt"
          ? "bank"
          : end
            ? "grain"
            : "timber";
    if (!roles.includes(role)) roles.push(role);
    const last = runs.at(-1);
    if (last?.role === role) last.count += 6;
    else runs.push({ start: start * 1.5, count: 6, role });
    const p = (i) => new T.Vector3().fromBufferAttribute(position, start + i);
    const across = p(0).distanceTo(p(1)),
      down = p(0).distanceTo(p(2));
    for (let i = start; i < start + 4; i++) {
      const x = position.getX(i),
        z = position.getZ(i);
      const u = Number(baseUV.getX(i) > 0),
        v = Number(baseUV.getY(i) > 0);
      if (role === "meadow")
        uv.setXY(i, (x * 0.944 + z * 0.33) / 11.4, (x * 0.33 - z * 0.944) / 11.4);
      if (role === "sod") uv.setXY(i, (u * across) / 2.2, v);
      if (role === "bank") uv.setXY(i, (u * across) / 3, 1 - ((1 - v) * down) / 3);
      if (role === "grain") uv.setXY(i, (u * Math.round(across / 0.6)) / 4, v);
      if (role === "timber")
        uv.setXY(i, u, 1 - ((1 - v) * Math.max(1, Math.round(down / 0.6))) / 4);
    }
  }
  for (const run of runs) geo.addGroup(run.start, run.count, roles.indexOf(run.role));
  return { geometry: geo, material: roles.map((r) => materials[r]) };
}

const forms = [
  "Tiered",
  "Low",
  "Narrow",
  "Tiered",
  "Narrow",
  "Low",
  "Tiered",
  "Shrub",
  "Shrub",
  "Hedge",
];
function foliage(world, sim, library, ink, own, support, switches) {
  const places = sim.level.props.filter(({ k }) => k === "tree" || k === "bush");
  requireThat(places.length === forms.length, "foliage anchors");
  const anchors = places.map(({ k, x, y, z, s = 1 }, i) => {
    const old = world.levelRoot.children.filter(
      (o) =>
        o.isMesh &&
        o.position.x === x &&
        o.position.z === z &&
        (k === "tree" ? ["CylinderGeometry", "ConeGeometry"] : ["SphereGeometry"]).includes(
          o.geometry.type,
        ),
    );
    requireThat(old.length === (k === "tree" ? 4 : 1), "signed foliage lookup " + i);
    switches.push((on) => old.forEach((o) => (o.visible = !on)));
    const ground = support.find(
      ({ min, max }) =>
        Math.abs(max[1] - y) < 1e-6 && x >= min[0] && x <= max[0] && z >= min[2] && z <= max[2],
    );
    const margin = ground
      ? Math.min(x - ground.min[0], ground.max[0] - x, z - ground.min[2], ground.max[2] - z)
      : null;
    return { k, name: forms[i], x, y, z, s, support: ground?.index ?? null, margin };
  });
  const held = anchors.filter((p) => p.support == null);
  requireThat(
    JSON.stringify(held.map((p) => [p.x, p.y, p.z])) === "[[7.2,0.15,-8],[7.4,0.15,-14]]",
    "M05 tree decision changed",
  );
  for (const name of new Set(forms)) {
    const visible = anchors.filter((p) => p.name === name && p.support != null);
    const mesh = own(
      new T.InstancedMesh(library.getObjectByName(name).geometry, ink, visible.length),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    visible.forEach(({ x, y, z, s }, i) =>
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(s, s, s).setPosition(x, y, z)),
    );
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    world.scene.add(mesh);
    switches.push((on) => (mesh.visible = on));
  }
  return anchors;
}

// Resolve the original seeded 2D studies before opening a WebGL context.
// Never admit a canvas whose PNG differs from the archived tile. Keep every
// attempt's digest so a platform-dependent raster difference is visible.
export async function preparePaint(reference, digest) {
  const tiles = {},
    paint = {},
    attempts = {};
  for (const role of ["meadow", "timber", "grain", "sod", "bank", "sky"]) {
    const make = { sod, bank, sky }[role] ?? revised[role];
    attempts[role] = [];
    for (let trial = 0; trial < 3; trial++) {
      const image = make();
      const url = image.toDataURL();
      const bytes = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
      const sha = await digest(bytes);
      attempts[role].push(sha);
      if (sha === reference[role]) {
        tiles[role] = image;
        paint[role] = url;
        break;
      }
    }
    requireThat(tiles[role], "unmatched " + role + " raster " + attempts[role].join(", "));
  }
  return { tiles, paint, attempts };
}

export async function prepare(world, sim, { pipBytes, orchardBytes, tiles }) {
  const { renderer, scene, grad, hero, enemyRoots } = world;
  const resources = new Set();
  const own = (o) => {
    resources.add(o);
    return o;
  };
  const switches = [];
  const toon = (map, vertexColors = false) =>
    own(new T.MeshToonMaterial({ map, vertexColors, gradientMap: grad }));
  const [pipScene, orchard] = await Promise.all([loadGlb(pipBytes), loadGlb(orchardBytes)]);
  const pip = pipScene.getObjectByName("Pip"),
    moss = orchard.getObjectByName("MossCritter");
  for (const model of [pipScene, orchard])
    model.traverse((o) => {
      if (!o.isMesh) return;
      own(o.geometry);
      own(o.material);
      own(o.material.map);
      requireThat(o.matrix.equals(new T.Matrix4()), "mesh local transform " + o.name);
      requireThat(o === pip || o.material.map === moss.material.map, "orchard atlas");
    });
  requireThat(
    pip.geometry.index.count === 10376 * 3 && moss.geometry.index.count === 864 * 3,
    "unexpected model",
  );
  const box = new T.Box3().setFromBufferAttribute(pip.geometry.attributes.position);
  requireThat(Math.abs(box.min.y + 0.58) < 1e-6 && box.max.y <= 0.80001, "Pip datum");
  const original = hero.children.slice();
  pip.material = toon(pip.material.map);
  pip.castShadow = true;
  hero.add(pip);
  switches.push((on) => {
    pip.visible = on;
    for (const o of original) o.visible = !on;
  });
  const ink = toon(moss.material.map, true);
  requireThat(enemyRoots.length === 4 && sim.enemies[0].id === "me1", "patrol hookup");
  const actors = enemyRoots.map((root) => {
    const old = root.children.slice();
    const actor = new T.Mesh(moss.geometry, ink);
    actor.castShadow = true;
    root.add(actor);
    switches.push((on) => {
      actor.visible = on;
      old.forEach((o) => (o.visible = !on));
    });
    return actor;
  });
  const materials = {},
    painted = {};
  for (const [role, image] of Object.entries(tiles)) {
    const map = own(new T.CanvasTexture(image));
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    if (role !== "sky") {
      map.wrapS = map.wrapT = T.RepeatWrapping;
      materials[role] = toon(map);
      painted[role] = toon(map, true);
    } else {
      const shell = scene.children.find((o) => o.material === world.skyMat);
      const panorama = own(
        new T.MeshBasicMaterial({ map, side: T.BackSide, depthWrite: false, fog: false }),
      );
      switches.push((on) => (shell.material = on ? panorama : world.skyMat));
    }
  }
  for (const kind of ["grass", "dirt", "plank", "bark"]) {
    const [mesh] = batches(world, kind);
    const base = { material: mesh.material, geometry: mesh.geometry };
    const study = repaint(base.geometry, kind, materials, own);
    switches.push((on, fit) => {
      Object.assign(mesh, on && !fit ? study : base);
      mesh.visible = !fit;
    });
  }
  // The historical surface study replaces render batches. It belongs in a
  // separate view because the signed graybox draws its visual lips at 101.2%.
  const { groups, bounds } = buildStudy(world, sim);
  requireThat(bounds.length === 20 && bounds.every((b) => b.index !== 6), "study support count");
  for (const { role, geometry } of groups) {
    const geo = role === "meadow" ? meadowTop(geometry) : geometry;
    if (geo !== geometry) geometry.dispose();
    const o = new T.Mesh(own(geo), painted[role]);
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
    switches.push((_, fit) => (o.visible = fit));
  }
  const anchors = foliage(world, sim, orchard, ink, own, bounds, switches);
  function select(mode) {
    requireThat(["graybox", "A", "fit"].includes(mode), "unknown treatment");
    for (const apply of switches) apply(mode !== "graybox", mode === "fit");
  }
  select("graybox");
  return {
    anchors,
    bounds,
    box,
    actors,
    pip,
    select,
    follow(live) {
      actors.forEach((actor, i) => {
        const enemy = live.enemies[i],
          root = enemyRoots[i];
        const swing = enemy.alive ? Math.sin(live.time * 7) : 0;
        actor.morphTargetInfluences[0] = Math.max(0, -swing);
        actor.morphTargetInfluences[1] = Math.max(0, swing);
        requireThat(
          root.position.distanceTo(new T.Vector3(enemy.x, enemy.y, enemy.z)) < 1e-8 &&
            root.visible === enemy.deadT < 0.8,
          "enemy anchor " + i,
        );
      });
    },
    dispose() {
      select("graybox");
      // Unlink our scene nodes first. World.dispose owns the original resources.
      pip.removeFromParent();
      for (const animal of actors) animal.removeFromParent();
      for (const mesh of scene.children.slice())
        if (resources.has(mesh.geometry)) mesh.removeFromParent();
      resources.forEach((r) => r.dispose());
    },
  };
}
