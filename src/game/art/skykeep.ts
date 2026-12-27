import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mountGeometry } from "@/game/art/geometry-buffers";
import { projectRestoreSeals } from "@/game/course-rules";
import type { DoorDef, Prop } from "@/game/levels";
import type { Sim } from "@/game/sim";
import { gateCopy, type GateState } from "@/game/progression";
import { crownInlay, inlay, limestone, picture, pool, repaint, tablet, type Paint } from "./skykeep-paint";
import { addGateGarden, towerTiles } from "./skykeep-garden";
import { castlePaint } from "./skykeep-craft";
import { castleArt } from "./skykeep-castle";
import { finishFallback } from "./terrain";
import { wallBadge } from "./terrain-paint";
import { courierMap, mountOpening } from "./skykeep-opening";
import { mountSchool } from "./courier-art";
import { plantSchool } from "./courier-planting";
import type { SchoolView } from "../courier-school";
import { changed } from "@/game/comparison";
import { produced } from "@/game/production";
import { addDirection, directionEnamel } from "./skykeep-paving";
import { filterSurface } from "./surface-shading";
import { courtyardCollection, restoredCourt, sealSurround, type SealSurround } from "@/game/restoration";
import { courtyardBlooms } from "./courtyard-blooms";
import { courtTrim } from "./court-trim";
import { homeLight } from "./home-light";
import { towerFlag } from "./tower-flag";

type Arch = Extract<Prop, { k: "arch" }>;
type Finishes = Map<string, THREE.Material>;
type MaterialFactory = (
  key: string,
  options: (paint: Paint) => THREE.MeshToonMaterialParameters,
) => THREE.Material;

// The stone supports themselves belong to the terrain pass. These fittings
// share its signed anchors but have no influence on collisions or interaction.
function addArch(stones: THREE.BufferGeometry[], { x, y, z }: Arch, crown = false) {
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
    const { uv, normal } = stone.attributes;
    const color = new THREE.Color(tint);
    // Keep the pale faces distinct from the wall. Shade the existing cuts
    // in vertex color so the enamel still has a light surround in shadow.
    const colors = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 1.5, uv.getY(i) / 1.5);
      const shade = Math.abs(normal.getZ(i)) > 0.99 ? 1 : 0.5;
      colors[i * 3] = color.r * shade;
      colors[i * 3 + 1] = color.g * shade;
      colors[i * 3 + 2] = color.b * shade;
    }
    stone.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    batch.push(stone.translate(x, y, z - depth / 2 + 0.025));
  }
  const block = (
    cx: number,
    w: number,
    lo: number,
    hi: number,
    d: number,
    tint: string,
    batch = stones,
  ) =>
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
  block(0, 1.94, 0.025, 0.32, 0.29, "#b39b87", panel);
  block(0, 1.84, 0.37, 0.49, 0.33, "#fffff8", panel);
  for (const side of [-1, 1]) {
    const cx = side * 1.12;
    block(cx, 0.41, 0.025, 0.29, 0.36, "#b39b87");
    block(cx, 0.4, 0.34, 0.44, 0.35, "#fffff8");
    for (let j = 0; j < 4; j++)
      block(cx, 0.31, 0.49 + 0.44 * j, 0.87 + 0.44 * j, 0.3, j % 2 ? "#e6dac8" : "#fffff8");
    block(cx, 0.41, 2.25, 2.39, 0.36, "#fffff8");
    if (crown) {
      // Enamel strips on the pier faces stop above the existing K02 coping.
      block(cx, 0.135, 0.83, 2.18, 0.42, "#ffce67");
      block(cx, 0.082, 0.91, 2.1, 0.48, "#413563");
      for (const base of [0.97, 1.98]) {
        carve([[cx, base], [cx + 0.055, base + 0.07], [cx, base + 0.14], [cx - 0.055, base + 0.07]], 0.55, "#91ffde");
      }
      block(cx, 0.425, 2.26, 2.3, 0.43, "#ffbd55");
    }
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
      i % 2 ? "#fffff8" : "#e6dac8",
    );
    if (crown) {
      const rim = (t: number, radius: number): Point => [
        (radius + 0.47) * Math.cos(t), 2.414 + radius * Math.sin(t),
      ];
      carve([rim(a, 0.56), rim(a, 0.65), rim(b, 0.65), rim(b, 0.56)], 0.41, "#ffce67");
      carve([rim(a, 0.59), rim(a, 0.62), rim(b, 0.62), rim(b, 0.59)], 0.47, "#413563");
    }
  }
  if (crown) {
    carve([[-0.15, 3.08], [0, 3.32], [0.15, 3.08], [0, 2.87]], 0.53, "#ffc056");
    carve([[-0.075, 3.08], [0, 3.21], [0.075, 3.08], [0, 2.96]], 0.59, "#458d98");
    block(0, 1.93, 0.76, 0.81, 0.46, "#f8bf5b", panel);
  }
  const geometry = mergeGeometries(panel);
  for (const piece of panel) piece.dispose();
  return geometry;
}

type Stonework = {
  layout: string;
  backings: THREE.BufferGeometry["attributes"][];
  frame: THREE.BufferGeometry["attributes"];
};

// Each World keeps the latest row of arches and the shallow Crown relief.
const masonry = new WeakMap<THREE.Texture, { court?: Stonework; crown?: Stonework }>();

function archStonework(ramp: THREE.Texture, arches: Arch[], kind: "court" | "crown") {
  let world = masonry.get(ramp);
  if (!world) masonry.set(ramp, world = {});
  const layout = arches.map(({ x, y, z }) => [x, y, z].join(",")).join("/");
  let saved = world[kind];
  if (saved?.layout !== layout) {
    const blocks: THREE.BufferGeometry[] = [];
    const backings = arches.map(arch => addArch(blocks, arch, kind === "crown"));
    const frame = mergeGeometries(blocks);
    for (const block of blocks) block.dispose();
    if (kind === "crown") {
      // Stay over the K02 coping and behind the tablet at the door center.
      const { z } = arches[0];
      for (const part of [frame, ...backings]) part.translate(0, 0, -z).scale(1, 1, 0.58).translate(0, 0, z + 0.035);
    }
    saved = { layout, backings: backings.map(g => g.attributes), frame: frame.attributes };
    world[kind] = saved;
  }
  // The high preset shades vertex colours in place. Give each visit its own
  // colours, bounds and GPU buffers, sharing only the fixed arrays.
  return { backings: saved.backings.map(attributes => mountGeometry(attributes)), frame: mountGeometry(saved.frame) };
}

function tabletGeometry(floor = 0.51) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.955, floor);
  shape.lineTo(0.955, floor);
  shape.lineTo(0.955, 2.414);
  shape.absellipse(0, 2.414, 0.955, 0.515, 0, Math.PI, false, 0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 12);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / 1.91, (position.getY(i) - floor) / (2.929 - floor));
  return geo;
}

// What each gate's canvas already shows, from this visit or an earlier one.
const faces = new WeakMap<HTMLCanvasElement, string>();

function bindGateFace(map: THREE.CanvasTexture, door: DoorDef, sim: Sim, brushes?: (() => void)[]) {
  let last: GateState | undefined;
  let lastFace = -1;
  const ids = sim.context.campaign.objectives.filter(o => o.course === door.course).map(o => o.id);
  const sync = (state: Sim) => {
    const gate = state.gateFor(door.course);
    const face = produced("porticos") ? (gate.open && ids.length && ids.every(id => state.durableFound.has(id)) ? 2 : 1) : 0;
    // A fresh snapshot with the same requirements does not change a
    // painted tablet. Preserve the identity captured by any queued draw.
    if (face === lastFace && (gate === last || (last && gate.open === last.open && gate.legacy === last.legacy &&
      gate.requiredCount === last.requiredCount && gate.missingCount === last.missingCount &&
      gate.missingIds.length === last.missingIds.length &&
      gate.missingIds.every((id, i) => id === last!.missingIds[i])))) return;
    last = gate;
    lastFace = face;
    const copy = gateCopy(state.context.campaign, gate);
    const draw = () => {
      // A later sync can replace the queued face before the first draw.
      if (gate !== last || face !== lastFace) return;
      const shown = JSON.stringify([copy, face]);
      if (faces.get(map.image) === shown) return;
      repaint(map.image, (c) => tablet(c, door, copy.open, copy, face));
      faces.set(map.image, shown);
      map.needsUpdate = true;
    };
    if (brushes) {
      brushes.push(draw);
      brushes = undefined;
    } else draw();
  };
  sync(sim);
  return sync;
}

function addTablet(root: THREE.Group, arch: Arch, door: DoorDef, finish: MaterialFactory, sim: Sim, brushes?: (() => void)[]) {
  const geo = tabletGeometry();
  if (sim.context.stage === "integrated") {
    const mat = finish("campaign-tablet-" + door.course, (paint) => ({
      map: paint(512, 640), side: THREE.DoubleSide,
    })) as THREE.MeshToonMaterial;
    const sign = new THREE.Mesh(geo, mat);
    sign.name = "gate-" + door.course;
    sign.position.set(arch.x, arch.y, arch.z + 0.128);
    root.add(sign);
    return bindGateFace(mat.map as THREE.CanvasTexture, door, sim, brushes);
  }
  const material = (open: boolean) =>
    finish("tablet-" + door.course + "-" + open, (paint) => ({
      map: paint(512, 640, (c) => tablet(c, door, open)),
      side: THREE.DoubleSide,
    }));
  let unlocked = sim.gateFor(door.course).open;
  const sign = new THREE.Mesh(geo, material(unlocked));
  sign.name = "gate-" + door.course;
  sign.position.set(arch.x, arch.y, arch.z + 0.128);
  root.add(sign);
  return (state: Sim) => {
    const open = state.gateFor(door.course).open;
    if (open !== unlocked) {
      unlocked = open;
      sign.material = material(open);
    }
  };
}

/** One shallow, closed tower relief in both treatments. Its tablet is repainted
 * in place when a route changes, even at the same count. Each visit owns
 * its GPU resources, including the single live tablet texture. */
export function addCrownGate(root: THREE.Group, sim: Sim, door: DoorDef, ramp: THREE.Texture, brushes?: (() => void)[]) {
  const arch = sim.level.props.find((p): p is Arch => p.k === "arch" && p.x === door.x && p.z === door.z);
  const marker = sim.level.props.find(p => p.k === "marker" && p.kind === "crown");
  if (!arch || marker?.k !== "marker") throw new Error("Crown gate requires its tower arch and lawn inlay");
  const { backings, frame } = archStonework(ramp, [arch], "crown");
  const stone = new THREE.MeshToonMaterial({ map: limestone(brushes, ramp), vertexColors: true, gradientMap: ramp });
  const backing = new THREE.Mesh(backings[0], stone);
  const surround = new THREE.Mesh(frame, stone);
  backing.name = "gate-backing-crown";
  surround.name = "gate-frame-crown";
  for (const part of [backing, surround]) {
    part.castShadow = part.receiveShadow = true;
  }
  const map = picture(ramp, "crown-tablet", 512, 640);
  const sign = new THREE.Mesh(tabletGeometry(0.82), new THREE.MeshToonMaterial({ map, gradientMap: ramp }));
  sign.name = "gate-crown";
  sign.position.set(arch.x, arch.y, arch.z + 0.13);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.38).rotateX(-Math.PI / 2),
    new THREE.MeshToonMaterial({ map: picture(ramp, "crown-inlay", 256, 256, crownInlay), gradientMap: ramp, alphaTest: 0.45 }));
  badge.name = "keep-crown-marker";
  badge.position.set(marker.x, marker.y, marker.z);
  badge.receiveShadow = true;
  root.add(backing, surround, sign, badge);
  return bindGateFace(map, door, sim, brushes);
}

function addRestoration(
  root: THREE.Group, sim: Sim, finish: MaterialFactory, frame: SealSurround | undefined,
  registerCover: (parts: THREE.Object3D[]) => void,
) {
  const { facade: layout, finale } = sim.context.campaign;
  const collection = finale ? { ids: sim.manifest, finale } : courtyardCollection;
  const facade = new THREE.Group();
  facade.name = "crest-restoration";
  const tile = new THREE.BoxGeometry(...layout.tileSize, 0.055);
  const overlay = new THREE.PlaneGeometry(...layout.tileSize);
  let cut = produced("seals");
  const stone = finish("tile", (paint) => ({ map: inlay("inactive", cut, paint) })) as THREE.MeshToonMaterial;
  const gold = finish("brass", (paint) => ({ map: inlay("lit", cut, paint), emissive: "#64300a" })) as THREE.MeshToonMaterial;
  const trim = finish("corners", (paint) => ({ map: inlay("pending", cut, paint) })) as THREE.MeshToonMaterial;
  function batch(name: string, geometry: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(geometry, material, collection.ids.length);
    mesh.name = name;
    facade.add(mesh);
    return mesh;
  }
  const inactive = batch("seals-stone", tile, stone);
  const lit = batch("seals-lit", tile, gold);
  const pending = batch("seals-pending", overlay, trim);
  const seals = [inactive, lit, pending];
  const pose = new THREE.Matrix4();
  // Stage 7 compass socket. The warm outline alone can never light the center.
  const shade = finish("recess", () => ({ color: "#352d2a" }));
  const ash = finish("inactive-rose", () => ({ color: "#89725c" }));
  const brass = finish("lit-rose", () => ({ color: "#ffc04c", emissive: "#85400b" }));
  const honey = finish("pending-rose", () => ({ color: "#ffdb84" }));
  const light = finish("beacon-light", () => ({ color: "#fff8c5", emissive: "#ffce68" }));
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.486, 0.49, 0.041, 12).rotateX(Math.PI / 2),
    shade,
  );
  beacon.name = "restoration-beacon";
  beacon.position.set(...layout.beacon);
  // Engraved dial and cut brass bezel. Emission is confined to the durable
  // fill and does not add a light or affect the surrounding limestone.
  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(0.485, 48),
    finish("compass-dial", (paint) => ({
      map: paint(384, 384, (c) => {
        c.translate(192, 192);
        c.fillStyle = "#153b3b";
        c.fillRect(-192, -192, 384, 384);
        for (const [r, w, ink] of [
          [184, 14, "#7d4721"],
          [174, 10, "#ffc65c"],
          [165, 7, "#ffedb1"],
          [130, 5, "#896439"],
        ] as const) {
          c.beginPath();
          c.arc(0, 0, r, 0, Math.PI * 2);
          c.lineWidth = w;
          c.strokeStyle = ink;
          c.stroke();
        }
        for (let i = 0; i < 32; i++) {
          c.rotate(Math.PI / 16);
          c.fillStyle = i % 4 ? "#d0b273" : "#fff4a0";
          c.fillRect(-3, 139, 6, i % 4 ? 13 : 23);
          if (i % 8 === 4) {
            c.fillStyle = "#e0a044";
            c.beginPath();
            c.moveTo(0, 133);
            c.lineTo(16, 83);
            c.lineTo(-16, 83);
            c.closePath();
            c.fill();
          }
        }
      }),
    })),
  );
  dial.position.z = 0.023;
  beacon.add(dial);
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
  inset.name = "beacon-core";
  inset.position.z = 0.127;
  inset.scale.set(0.57, 0.57, 0.5);
  beacon.add(star, inset);
  facade.add(beacon);
  root.add(facade);
  // The two-part seals and beacon remain a fixed assembly.
  // Session-owned ornament batches are released with the level.
  const ornaments = new THREE.Group();
  ornaments.name = "courtyard-ornaments";
  root.add(ornaments);

  let previous = -1;
  let court = restoredCourt(sim.durableFound, collection);
  let flowers: ReturnType<typeof courtyardBlooms> | undefined;
  let regalia: ReturnType<typeof courtTrim> | undefined;
  let ornament: ReturnType<typeof homeLight> | undefined;
  const refresh = (state: Sim) => {
    const requested = produced("seals");
    if (previous < 0 || requested !== cut) {
      cut = requested;
      inlay("inactive", cut, stone.map as THREE.CanvasTexture);
      inlay("pending", cut, trim.map as THREE.CanvasTexture);
      inlay("lit", cut, gold.map as THREE.CanvasTexture);
    }
    // The IDs matter, not just how many were collected. Avoid allocations on
    // unchanged frames, including when a full save is swapped for another.
    let key = 0;
    for (const id of collection.ids) {
      key = key * 3 + (state.durableFound.has(id) ? 2 : state.found.has(id) ? 1 : 0);
    }
    if (key === previous) return;
    previous = key;
    court = restoredCourt(state.durableFound, collection);
    const progress = projectRestoreSeals(collection.ids, state.found, state.durableFound, layout);
    for (const mesh of seals) mesh.count = 0;
    for (const { state, x, y, z } of progress.seals) {
      const face = state === "lit" ? lit : inactive;
      face.setMatrixAt(face.count++, pose.makeTranslation(x, y, z));
      if (state === "pending") pending.setMatrixAt(pending.count++, pose.makeTranslation(x, y, z + 0.032));
    }
    for (const mesh of seals) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      // A different seal can move the whole batch across the facade.
      mesh.computeBoundingSphere();
    }
    star.material = progress.beacon === "lit" ? brass : progress.beacon === "pending" ? honey : ash;
    inset.material =
      progress.beacon === "lit" ? light : progress.beacon === "pending" ? ash : shade;
  };
  function present(time: number, still: boolean, bends: boolean) {
    if (!flowers && court.count > 0) {
      flowers = courtyardBlooms(root);
      // A saved game already has its flowers on entry. A new confirmation
      // grows from the previous state, including when several saves retry.
      if (!initial.count) flowers(initial, time, true);
    }
    flowers?.(court, time, still, produced("homeLight"));
    if (!regalia && court.count > 1) {
      regalia = courtTrim(root, ornaments, layout, frame, registerCover);
      regalia(initial, time, true);
    }
    regalia?.(court, time, still, bends);
  }
  const initial = court;
  function finishSky(camera: THREE.PerspectiveCamera) {
    if (court.finale) regalia?.frame(camera, produced("returnSky"), produced("beacon"), sim.level.castle);
    const on = produced("homeLight");
    if (on && frame && court.glow && !ornament) {
      ornament = homeLight(layout, frame);
      ornaments.add(ornament.mesh);
      registerCover([ornament.mesh]);
    }
    ornament?.show(court, on);
  }
  return { facade, ornaments, refresh, present, finishSky, restored: () => court, dispose: () => regalia?.dispose() };
}

function addPracticeMarker(
  root: THREE.Group,
  prop: Extract<Prop, { k: "marker" }>,
  finish: MaterialFactory,
) {
  if (prop.kind === "direction") {
    return addDirection(
      root,
      prop,
      finish("direction", (paint) => ({ map: directionEnamel(paint), alphaTest: 0.48 })),
    );
  }
  const stripe = prop.kind === "stripe";
  const surface = stripe
    ? new THREE.PlaneGeometry(2.28, 0.23)
    : new THREE.PlaneGeometry(1.31, 1.31);
  surface.rotateX(-Math.PI / 2);
  // The second signed stripe origin sits 6 cm over the gap. Inset only its
  // artwork onto KP04. Keep the authored origin and the full gap unchanged.
  if (stripe && prop.z === 15.84) surface.translate(0, 0, 0.19);
  const material = finish(prop.kind, (paint) => ({
    alphaTest: 0.45,
    map: stripe
      ? paint(512, 56, (c) => {
          for (const [y, tint] of [
            [5, "#563226"],
            [9, "#ffe192"],
            [14, "#264957"],
          ] as const) {
            c.fillStyle = tint;
            c.beginPath();
            c.roundRect(12, y, 488, 56 - y * 2, 10);
            c.fill();
          }
          for (const x of [42, 470]) {
            c.fillStyle = "#fce3a6";
            c.beginPath();
            c.arc(x, 28, 7, 0, Math.PI * 2);
            c.fill();
          }
          c.fillStyle = "#ffdf80";
          c.fill(
            new Path2D(
              "M69 22H200L191 34H69ZM441 22H312L321 34H441ZM204 37L256 15L308 37L278 38L256 30L235 38Z",
            ),
          );
        })
      : paint(256, 256, (c) => {
          c.translate(128, 128);
          c.scale(1.25, 1.25);
          wallBadge(c);
        }),
  }));
  const mark = new THREE.Mesh(surface, material);
  mark.position.set(prop.x, prop.y, prop.z);
  mark.name = "practice-marker-" + prop.kind;
  mark.receiveShadow = true;
  root.add(mark);
}

function addRoofPost(
  root: THREE.Group,
  prop: Extract<Prop, { k: "post" }>,
  finish: MaterialFactory,
) {
  // This projection follows the live pickup, including an unsaved pickup.
  // The socket stays flush when walking through the old post location.
  const socket = new THREE.Mesh(
    new THREE.CircleGeometry(0.243, 16).rotateX(-Math.PI / 2),
    finish("roof-socket", (paint) => ({
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      map: paint(128, 128, (c) => {
        c.translate(64, 64);
        for (const [r, tint] of [
          [65, "#632d26"],
          [58, "#eab36c"],
          [52, "#93633d"],
          [43, "#724532"],
          [37, "#492625"],
          [30, "#885239"],
        ] as const) {
          c.fillStyle = tint;
          c.beginPath();
          c.arc(0, 0, r, 0, 2 * Math.PI);
          c.fill();
        }
        for (let i = 0; i < 6; i++) {
          c.rotate(Math.PI / 3);
          c.fillStyle = "#5e3925";
          c.fillRect(-5, 42, 10, 9);
          c.fillStyle = "#eec37e";
          c.fillRect(-4, 44, 8, 5);
        }
      }),
    })),
  );
  socket.name = "roof-socket";
  socket.position.set(prop.x, prop.y, prop.z);
  socket.receiveShadow = true;
  const raised = new THREE.Group();
  raised.name = "roof-timber";
  raised.position.copy(socket.position);
  const timber = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.9, 10),
    finish("timber", (paint) => ({
      map: paint(128, 192, (c) => {
        c.fillStyle = "#9f6339";
        c.fillRect(0, 0, 128, 192);
        for (let i = 0; i < 35; i++) {
          const x = (i * 37) % 128,
            y = (i * 77) % 192;
          c.lineWidth = i % 4 === 0 ? 3.2 : 1.7;
          c.strokeStyle = i % 2 ? "#5f3327a6" : "#e7a663b0";
          c.beginPath();
          c.moveTo(x, 0);
          c.bezierCurveTo(x - 5, y + 9, x + 6, y - 14, x, 192);
          c.stroke();
        }
        for (const y of [0, 155]) {
          c.fillStyle = "#613524";
          c.fillRect(0, y, 128, 37);
          c.fillStyle = "#c28645";
          c.fillRect(0, y + 5, 128, 27);
          c.fillStyle = "#ffce76";
          c.fillRect(0, y + 5, 128, 5);
          for (let x = 0; x < 128; x += 16) {
            c.fillStyle = "#7e4f37";
            c.fillRect(x, y + 16, 7, 8);
            c.fillStyle = "#f2c779";
            c.fillRect(x, y + 15, 6, 5);
          }
        }
      }),
    })),
  );
  timber.position.y = 0.45;
  const cap = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0, 0.88],
        [0.18, 0.88],
        [0.252, 0.9],
        [0.252, 0.926],
        [0.235, 0.941],
        [0.17, 0.94],
        [0.145, 0.96],
        [0, 0.96],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      12,
    ),
    finish("roof-crown", () => ({ color: "#ebb564" })),
  );
  cap.castShadow = timber.castShadow = true;
  raised.add(timber, cap);
  root.add(socket, raised);
  return (state: Sim) => {
    raised.visible = !state.found.has("keep-roof");
  };
}

function addPool(
  root: THREE.Group,
  prop: Extract<Prop, { k: "fountain" }>,
  finish: MaterialFactory,
) {
  // Keep every decoration inside the signed 3.4 square. The cut-stone border
  // and water read as an inset, leaving the whole top walkable at Y = 1.
  const rim = (paint: Paint) =>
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
    finish("basin", (paint) => ({ map: rim(paint) })),
  );
  edge.name = "fountain-inlay";
  edge.position.set(prop.x, prop.y + 0.003, prop.z);
  edge.receiveShadow = true;
  const disk = new THREE.Mesh(
    new THREE.CircleGeometry(1.09, 32).rotateX(-Math.PI / 2),
    finish("water", (paint) => ({ map: paint(512, 512, pool) })),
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
    new THREE.LatheGeometry(
      [
        [0, -0.22],
        [0.084, -0.19],
        [0.084, -0.125],
        [0.056, -0.11],
        [0.135, 0.01],
        [0.095, 0.096],
        [0, 0.255],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      12,
    ),
    finish("finial", () => ({ color: "#ffc663" })),
  );
  pole.name = "skykeep-flagstaff";
  finial.name = "skykeep-finial";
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
    finish("pennant", (paint) => ({
      side: THREE.DoubleSide,
      map: paint(384, 192, (c) => {
        const fold = c.createLinearGradient(0, 0, 384, 45);
        for (const [x, tint] of [
          [0, "#892131"],
          [0.15, "#ed5334"],
          [0.49, "#a52628"],
          [0.83, "#ea5732"],
          [1, "#812130"],
        ] as const)
          fold.addColorStop(x, tint);
        c.fillStyle = fold;
        c.fillRect(0, 0, 384, 192);
        const seam = new Path2D("M19 12H352L286 96L352 180H19Z");
        c.strokeStyle = "#ffcb69";
        c.lineWidth = 9;
        c.stroke(seam);
        c.setLineDash([5, 6]);
        c.strokeStyle = "#ffe9b6";
        c.lineWidth = 3;
        c.stroke(new Path2D("M29 24H325L268 96L325 168H29Z"));
        c.fillStyle = "#ffe49b";
        c.fill(
          new Path2D(
            "M106 150Q126 53 233 42Q208 136 131 126L184 78Q137 96 106 150ZM102 120Q50 116 58 47Q120 62 112 105L78 74Z",
          ),
        );
      }),
    })),
  );
  flag.name = "skykeep-pennant";
  flag.position.y = 1.25;
  flag.scale.set(1.54, 1.28, 1);
  pole.add(flag, finial);
  // Overlapping courses form the shadow line and the rolled eave. Keep the
  // silhouette and all its decoration within the signed square crown.
  const tiles = towerTiles(prop.r);
  const roof = new THREE.Mesh(
    tiles,
    finish("turret", (paint) => ({
      map: paint(1024, 512, (c) => {
        c.fillStyle = "#793c34";
        c.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 7; i++) {
          const y = 512 - ((i * 4 + 3) * 512) / 27;
          const n = 26 - i * 3,
            w = 1024 / n;
          for (let j = -1; j < n; j++) {
            const x = (j + 0.5 * (i % 2)) * w;
            const glaze = c.createLinearGradient(x, y, x + w, y);
            glaze.addColorStop(0, "#873734");
            glaze.addColorStop(0.14, "#ed8752");
            glaze.addColorStop(
              0.62,
              ["#cf5e3c", "#bd4930", "#dc6940", "#c04b3d"][(i * 7 + j + 4) % 4],
            );
            glaze.addColorStop(1, "#983a33");
            c.fillStyle = glaze;
            c.beginPath();
            c.roundRect(x + 1, y, w - 2, 52, [0, 0, 7, 7]);
            c.fill();
            c.fillStyle = "#f59b60";
            c.fillRect(x + 4, y + 44, w - 8, 4);
            c.fillStyle = "#7b2e2766";
            c.fillRect(x + 2, y, w - 4, 9);
          }
        }
      }),
    })),
  );
  roof.name = "skykeep-turret";
  roof.position.set(prop.x, top, prop.z);
  roof.castShadow = true;
  root.add(roof, pole);
  return flag;
}

export function addSkykeep(
  root: THREE.Group,
  sim: Sim,
  ramp: THREE.Texture,
  cache: Finishes,
  filtering: number,
  canvas: HTMLCanvasElement,
  registerCover: (parts: THREE.Object3D[]) => void,
  onIllustrated?: (retired: THREE.Object3D[], ...grounds: THREE.MeshToonMaterial[]) => void,
  brushes?: (() => void)[],
  school?: SchoolView,
) {
  const finish: MaterialFactory = (key, options) => {
    // Roles include their map variant (gate + lock, seal finish, etc.).
    // This cache belongs to one world, with a fixed ramp and filtering level.
    const variant = "toon-A/" + key;
    const found = cache.get(variant);
    if (found) return found;
    const mat = new THREE.MeshToonMaterial({
      gradientMap: ramp, ...options((width, height, draw) => picture(ramp, key, width, height, draw)),
    });
    // Unlocks create a new tablet after both the load and illustrated passes.
    filterSurface(mat, filtering);
    mat.name = "skykeep-" + key;
    cache.set(variant, mat);
    return mat;
  };
  const gates = new Map<Arch, DoorDef>();
  for (const prop of sim.level.props) {
    if (prop.k !== "arch") continue;
    const door = sim.level.doors.find(d => d.x === prop.x && d.z === prop.z);
    if (door && door.course !== "crown") gates.set(prop, door);
  }
  const row = gates.size ? archStonework(ramp, [...gates.keys()], "court") : undefined;
  let nextBacking = 0;
  const stoneFinish = finish("limestone", () => ({ vertexColors: true, map: limestone(brushes, ramp) }));
  const tablets: Array<(state: Sim) => void> = [];
  const systemMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  let roofPost: ReturnType<typeof addRoofPost> | undefined;
  let water: THREE.Mesh | undefined;
  let flag: THREE.Mesh | undefined, pennant: ReturnType<typeof towerFlag> | undefined;
  let direction: THREE.Mesh | undefined;
  for (const prop of sim.level.props) {
    if (prop.k === "marker") {
      if (prop.kind !== "crown") {
        const marker = addPracticeMarker(root, prop, finish);
        if (marker) direction = marker;
      }
    } else if (prop.k === "arch") {
      const door = gates.get(prop);
      if (!door || !row) continue;
      const backing = new THREE.Mesh(row.backings[nextBacking++], stoneFinish);
      backing.name = "gate-backing-" + door.course;
      backing.castShadow = backing.receiveShadow = true;
      root.add(backing);
      tablets.push(addTablet(root, prop, door, finish, sim, brushes));
    } else if (prop.k === "post") {
      roofPost = addRoofPost(root, prop, finish);
    } else if (prop.k === "tower") {
      flag = addTower(root, prop, finish);
      pennant = towerFlag(flag, prop.x, prop.z);
    } else if (prop.k === "fountain") {
      water = addPool(root, prop, finish);
    }
  }
  if (row) {
    const arches = new THREE.Mesh(row.frame, stoneFinish);
    arches.name = "skykeep-arches";
    arches.castShadow = true;
    arches.receiveShadow = true;
    root.add(arches);
  }
  const { facade: layout, finale } = sim.context.campaign;
  const frame = finale ? sealSurround(sim.manifest.length, layout) : undefined;
  const wallIvy = addGateGarden(root, ramp, frame, sim.level.castle ? sim.level : undefined);
  if (sim.level.castle) {
    const castle = castleArt(sim.level, ramp, castlePaint(ramp));
    root.add(castle);
    registerCover([castle]);
  }
  const planting = sim.level.castle ? plantSchool(root, cache, ramp) : null;
  const courier = sim.level.castle ? mountSchool(root, sim.level,
    finish("school", () => ({ map: courierMap(ramp, "courier"), vertexColors: true, side: THREE.DoubleSide })), registerCover, school) : null;
  const opening = mountOpening(root, ramp, canvas, registerCover, (retired, ...grounds) => {
    water = undefined;
    onIllustrated?.(retired, ...grounds);
  }, () => finishFallback(root, ramp), sim.level.castle);
  const { facade, ornaments, refresh, present, finishSky, restored, dispose } = addRestoration(root, sim, finish, frame, registerCover);
  // Directly behind an arch the signed boom looks down along K01, inside
  // its shallow relief. Cull only the front dressing when behind its lip.
  const faceCamera = (eyeZ: number, camera?: THREE.PerspectiveCamera) => {
    if (camera) {
      finishSky(camera);
      courier?.frame(camera, planting?.());
    }
    facade.visible = ornaments.visible = wallIvy.visible = eyeZ > layout.beacon[2] + (frame ? 0.35 : 0.19);
  };
  const sync = (state: Sim, elapsed: number, air?: number) => {
    refresh(state);
    roofPost?.(state);
    for (const update of tablets) update(state);
    const still = state.prefs.reducedMotion || !!systemMotion?.matches;
    const time = still ? 0 : elapsed;
    present(time, still, air !== undefined);
    courier?.sync(state, still);
    const { glow } = restored();
    // Use the same session objective as the HUD bearing. A saved Lookout
    // alone still calls for Meadow, even where a different door is open.
    const seekingSummit = !state.found.has("meadow-summit");
    if (direction) direction.visible = seekingSummit || !changed("return");
    opening.sync(time, glow, seekingSummit && changed("fountain"));
    if (water) {
      water.rotation.y = 0.065 * Math.sin(time * 0.65);
      if (water.material instanceof THREE.MeshToonMaterial) {
        water.material.emissive.setRGB(0.018 * glow, 0.16 * glow, 0.14 * glow);
      }
    }
    pennant?.show(air);
    if (flag && air === undefined) flag.rotation.y = 0.4 * Math.sin(time * 2);
  };
  sync(sim, 0);
  return { sync, faceCamera, restored, dispose() { dispose(); opening.dispose(); pennant?.dispose(); } };
}
