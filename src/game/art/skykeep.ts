import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { M2_CREST_MANIFEST, RESTORE_FACADE } from "@/game/catalog";
import { projectRestoreSeals } from "@/game/course-rules";
import type { DoorDef, Prop } from "@/game/levels";
import type { Sim } from "@/game/sim";
import { inlay, limestone, paint, pool, tablet } from "./skykeep-paint";
import { addGateGarden } from "./skykeep-garden";
import { mountOpening } from "./skykeep-opening";

type Arch = Extract<Prop, { k: "arch" }>;
type Finishes = Map<string, THREE.Material>;
type MaterialFactory = (
  key: string,
  options: () => THREE.MeshToonMaterialParameters,
) => THREE.Material;

// The stone supports themselves belong to the terrain pass. These fittings
// share its signed anchors but have no influence on collisions or interaction.
function addArch(stones: THREE.BufferGeometry[], { x, y, z }: Arch) {
  // Bevels and staggered piers from specimens/field-study/forms.mjs.
  const panel: THREE.BufferGeometry[] = [];
  type Point = [number, number];
  function carve(points: Point[], depth: number, tint: string, batch = stones) {
    const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, v)));
    const stone = new THREE.ExtrudeGeometry(shape, {
      depth: depth - 0.05,
      bevelSegments: 1,
      bevelSize: 0.023,
      bevelThickness: 0.025,
    });
    const { uv } = stone.attributes;
    const color = new THREE.Color(tint);
    const colors = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 1.5, uv.getY(i) / 1.5);
      color.toArray(colors, i * 3);
    }
    stone.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    batch.push(stone.translate(x, y, z - depth / 2 + 0.025));
  }
  const block = (cx: number, w: number, lo: number, hi: number, d: number, tint: string, batch = stones) =>
    carve(
      [
        [cx - w / 2, lo],
        [cx + w / 2, lo],
        [cx + w / 2, hi],
        [cx - w / 2, hi],
      ],
      d,
      tint,
      batch,
    );
  // The painted tablet and its backing can clear the view independently
  // of the surrounding arch. Keep the remaining stonework batched.
  block(0, 1.96, 0.025, 2.74, 0.16, "#88775e", panel);
  block(0, 1.94, 0.025, 0.32, 0.29, "#dfd0b2", panel);
  block(0, 1.84, 0.37, 0.49, 0.33, "#fff4db", panel);
  for (const side of [-1, 1]) {
    const cx = side * 1.12;
    block(cx, 0.41, 0.025, 0.29, 0.36, "#dfd0b2");
    block(cx, 0.4, 0.34, 0.44, 0.35, "#fff7de");
    for (let j = 0; j < 4; j++)
      block(cx, 0.31, 0.49 + 0.44 * j, 0.87 + 0.44 * j, 0.3, j % 2 ? "#f4e7cf" : "#fff9eb");
    block(cx, 0.41, 2.25, 2.39, 0.36, "#fff9e8");
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 7 + 0.034,
      b = ((i + 1) * Math.PI) / 7 - 0.034;
    const point = (t: number, outer: boolean): Point => [
      (outer ? 1.3 : 0.97) * Math.cos(t),
      2.414 + (outer ? (i === 3 ? 0.86 : 0.79) : 0.5) * Math.sin(t),
    ];
    carve(
      [point(a, false), point(a, true), point(b, true), point(b, false)],
      i === 3 ? 0.36 : 0.3,
      i % 2 ? "#fff8e7" : "#eddcc0",
    );
  }
  const geometry = mergeGeometries(panel);
  for (const piece of panel) piece.dispose();
  return geometry;
}

function addTablet(root: THREE.Group, arch: Arch, door: DoorDef, finish: MaterialFactory) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.955, 0.51);
  shape.lineTo(0.955, 0.51);
  shape.lineTo(0.955, 2.414);
  shape.absellipse(0, 2.414, 0.955, 0.515, 0, Math.PI, false, 0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 12);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / 1.91, (position.getY(i) - 0.51) / 2.419);
  const material = (open: boolean) =>
    finish("tablet-" + door.course + "-" + open, () => ({
      map: paint(512, 640, (c) => tablet(c, door, open)),
      side: THREE.DoubleSide,
    }));
  let unlocked = door.need === 0;
  const sign = new THREE.Mesh(geo, material(unlocked));
  sign.name = "gate-" + door.course;
  sign.position.set(arch.x, arch.y, arch.z + 0.128);
  root.add(sign);
  return (found: number) => {
    const open = found >= door.need;
    if (open !== unlocked) {
      unlocked = open;
      sign.material = material(open);
    }
  };
}

function addRestoration(root: THREE.Group, sim: Sim, finish: MaterialFactory) {
  const facade = new THREE.Group();
  facade.name = "crest-restoration";
  const tile = new THREE.BoxGeometry(...RESTORE_FACADE.tileSize, 0.055);
  const overlay = new THREE.PlaneGeometry(...RESTORE_FACADE.tileSize);
  const stone = finish("tile", () => ({ map: inlay("inactive") }));
  const gold = finish("brass", () => ({ map: inlay("lit") }));
  const trim = finish("corners", () => ({ map: inlay("pending") }));
  const seals = projectRestoreSeals(M2_CREST_MANIFEST, sim.found, sim.durableFound).seals.map(
    ({ id, x, y, z }) => {
      const face = new THREE.Mesh(tile, stone);
      face.name = id;
      face.position.set(x, y, z);
      const pending = new THREE.Mesh(overlay, trim);
      pending.name = "pending-" + id;
      pending.position.set(x, y, z + 0.032);
      facade.add(face, pending);
      return { face, pending };
    },
  );
  // Stage 7 compass socket. The warm outline alone can never light the center.
  const enamel = (color: string) => finish(color, () => ({ color }));
  const shade = enamel("#453d39"),
    ash = enamel("#635650"),
    brass = enamel("#d9a548"),
    honey = enamel("#ffe4a2");
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.486, 0.49, 0.041, 12).rotateX(Math.PI / 2),
    shade,
  );
  beacon.name = "restoration-beacon";
  beacon.position.set(...RESTORE_FACADE.beacon);
  const compass = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 0.424 : 0.178,
      a = (i * Math.PI) / 4;
    compass[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  compass.closePath();
  const gem = new THREE.ExtrudeGeometry(compass, {
    depth: 0.052,
    bevelSegments: 1,
    bevelThickness: 0.018,
    bevelSize: 0.021,
  });
  const star = new THREE.Mesh(gem, ash),
    inset = new THREE.Mesh(gem, shade);
  star.position.z = 0.036;
  inset.position.z = 0.127;
  inset.scale.set(0.57, 0.57, 0.5);
  beacon.add(star, inset);
  facade.add(beacon);
  root.add(facade);

  let previous = -1;
  return (state: Sim) => {
    // The IDs matter, not just how many were collected. Avoid allocations on
    // unchanged frames, including when a full save is swapped for another.
    let key = 0;
    for (const id of M2_CREST_MANIFEST) {
      key = key * 3 + (state.durableFound.has(id) ? 2 : state.found.has(id) ? 1 : 0);
    }
    if (key === previous) return;
    previous = key;
    const progress = projectRestoreSeals(M2_CREST_MANIFEST, state.found, state.durableFound);
    progress.seals.forEach(({ state }, i) => {
      seals[i].face.material = state === "lit" ? gold : stone;
      seals[i].pending.visible = state === "pending";
    });
    star.material = progress.beacon === "lit" ? brass : progress.beacon === "pending" ? honey : ash;
    inset.material =
      progress.beacon === "lit" ? honey : progress.beacon === "pending" ? ash : shade;
  };
}

function addPool(
  root: THREE.Group,
  prop: Extract<Prop, { k: "fountain" }>,
  finish: MaterialFactory,
) {
  // Keep every decoration inside the signed 3.4 square. The cut-stone border
  // and water read as an inset, leaving the whole top walkable at Y = 1.
  const rim = () =>
    paint(512, 512, (c) => {
      c.translate(256, 256);
      for (const [r, color] of [
        [256, "#907d68"],
        [248, "#e4bc81"],
        [238, "#fff3d3"],
        [220, "#e0c59b"],
        [190, "#947856"],
        [182, "#6f6450"],
      ] as const) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.fill();
      }
      for (let i = 0; i < 16; i++) {
        c.rotate(Math.PI / 8);
        c.fillStyle = "#aa8768";
        c.fillRect(188, -3, 63, 6);
        c.fillStyle = "#fff8db";
        c.fillRect(191, 3, 59, 3);
      }
    });
  const edge = new THREE.Mesh(
    new THREE.CircleGeometry(1.56, 32).rotateX(-Math.PI / 2),
    finish("basin", () => ({ map: rim() })),
  );
  edge.name = "fountain-inlay";
  edge.position.set(prop.x, prop.y + 0.003, prop.z);
  edge.receiveShadow = true;
  const disk = new THREE.Mesh(
    new THREE.CircleGeometry(1.09, 32).rotateX(-Math.PI / 2),
    finish("water", () => ({ map: paint(512, 512, pool) })),
  );
  disk.name = "fountain-ripples";
  disk.position.set(prop.x, prop.y + 0.007, prop.z);
  disk.receiveShadow = true;
  root.add(edge, disk);
  return disk;
}

function addTower(root: THREE.Group, prop: Extract<Prop, { k: "tower" }>, finish: MaterialFactory) {
  // The square limestone support is drawn with terrain. Keep the narrow
  // terracotta silhouette entirely inside its crown and retain the flag socket.
  const top = prop.y + prop.h;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.095, 3.1, 8),
    finish("flagpole", () => ({ color: "#6e4835" })),
  );
  pole.position.set(prop.x, top + 1.55, prop.z);
  const finial = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.145),
    finish("#d9a548", () => ({ color: "#d9a548" })),
  );
  finial.position.y = 1.55;
  const pennant = new THREE.Shape();
  pennant.moveTo(0, -0.19);
  pennant.lineTo(0.7, -0.19);
  pennant.lineTo(0.56, 0);
  pennant.lineTo(0.7, 0.19);
  pennant.lineTo(0, 0.19);
  pennant.closePath();
  const cloth = new THREE.ShapeGeometry(pennant);
  const { position, uv } = cloth.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / 0.7, 0.5 + position.getY(i) / 0.38);
  }
  const flag = new THREE.Mesh(
    cloth,
    finish("pennant", () => ({
      side: THREE.DoubleSide,
      map: paint(128, 64, (c) => {
        c.fillStyle = "#c13e31";
        c.fillRect(0, 0, 128, 64);
        c.fillStyle = "#ee6748";
        c.fill(new Path2D("M0 0H128V16Q92 7 54 29T0 20Z"));
        c.strokeStyle = "#ffd383";
        c.lineWidth = 5;
        c.stroke(new Path2D("M8 5H118L96 32L118 59H8Z"));
      }),
    })),
  );
  flag.name = "skykeep-pennant";
  flag.position.y = 1.25;
  pole.add(flag, finial);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(prop.r * 0.75, 1.96, 12),
    finish("turret", () => ({
      map: paint(128, 256, (c) => {
        c.fillStyle = "#bc4e3b";
        c.fillRect(0, 0, 128, 256);
        for (let i = 0; i < 6; i++) {
          const y = 32 + i * 41;
          c.fillStyle = "#eb7a55";
          c.fillRect(0, y - 5, 128, 5);
          c.fillStyle = "#853832";
          c.fillRect(0, y, 128, 6);
        }
      }),
    })),
  );
  roof.position.set(prop.x, top + 0.98, prop.z);
  roof.castShadow = true;
  root.add(roof, pole);
  return flag;
}

export function addSkykeep(
  root: THREE.Group,
  sim: Sim,
  ramp: THREE.Texture,
  cache: Finishes,
  canvas: HTMLCanvasElement,
  registerCover: (parts: THREE.Object3D[]) => void,
) {
  const finish: MaterialFactory = (key, options) => {
    const found = cache.get(key);
    if (found) return found;
    const mat = new THREE.MeshToonMaterial({ gradientMap: ramp, ...options() });
    mat.name = "skykeep-" + key;
    cache.set(key, mat);
    return mat;
  };
  const stones: THREE.BufferGeometry[] = [];
  const stoneFinish = finish("limestone", () => ({ vertexColors: true, map: limestone() }));
  const tablets: Array<(found: number) => void> = [];
  const systemMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  let water: THREE.Mesh | undefined;
  let flag: THREE.Mesh | undefined;
  for (const prop of sim.level.props) {
    if (prop.k === "arch") {
      const door = sim.level.doors.find((d) => d.x === prop.x && d.z === prop.z);
      if (!door) continue;
      const backing = new THREE.Mesh(addArch(stones, prop), stoneFinish);
      backing.name = "gate-backing-" + door.course;
      backing.castShadow = backing.receiveShadow = true;
      root.add(backing);
      tablets.push(addTablet(root, prop, door, finish));
    } else if (prop.k === "tower") {
      flag = addTower(root, prop, finish);
    } else if (prop.k === "fountain") {
      water = addPool(root, prop, finish);
    }
  }
  if (stones.length) {
    const geometry = mergeGeometries(stones);
    for (const piece of stones) piece.dispose();
    const arches = new THREE.Mesh(geometry, stoneFinish);
    arches.name = "skykeep-arches";
    arches.castShadow = true;
    arches.receiveShadow = true;
    root.add(arches);
  }
  addGateGarden(root, ramp);
  const opening = mountOpening(root, ramp, canvas, registerCover);
  const restore = addRestoration(root, sim, finish);
  const sync = (state: Sim, _dt: number) => {
    restore(state);
    for (const update of tablets) update(state.found.size);
    const time = state.prefs.reducedMotion || systemMotion?.matches ? 0 : state.time;
    opening.sync(time);
    if (water) water.rotation.y = 0.065 * Math.sin(time * 0.65);
    if (flag) flag.rotation.y = 0.4 * Math.sin(time * 2);
  };
  sync(sim, 0);
  return { sync, dispose: opening.dispose };
}
