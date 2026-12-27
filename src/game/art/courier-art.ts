import * as T from "three";
import { castleSupport } from "../content/castle";
import { ALL_STAMPS } from "../courier-record";
import { BELL, type SchoolView } from "../courier-school";
import type { Sim } from "../sim";
import type { Level } from "../geometry";
import { mountGeometry } from "./geometry-buffers";
import { gardenPost, POST, wells } from "./courier-post";
import { garden, wallFlowers } from "./courier-garden";
import { yard, lane, mailFerry } from "./courier-yard";
import { bell, belfry, festival, glints, hoist, pennants, PIVOT } from "./courier-belfry";

function draw(level: Level) {
  const verge = garden(), vine = wallFlowers();
  return { ...gardenPost(), flowers: verge.geometry, ivy: vine.geometry, lane: lane(level), yard: yard(level),
    ferry: mailFerry(level), beam: belfry(), bell: bell(), flags: pennants(), glints: glints(), sparks: festival(),
    verge: [verge.start, verge.count] as const, vine: [vine.start, vine.count] as const };
}

const drawings = new WeakMap<Level, ReturnType<typeof draw>>();
const blank: SchoolView = { mask: 0, bell: 10, graduation: 10 };
const ferrySupport = castleSupport(86);

function impressions(g: T.BufferGeometry, template: T.BufferGeometry) {
  const source = template.attributes.uv;
  const uv = new T.BufferAttribute(source.array.slice(), 2, true);
  const position = new T.BufferAttribute(template.attributes.position.array.slice(), 3);
  const color = new T.BufferAttribute(new Float32Array(position.count * 3).fill(1), 3);
  g.setAttribute("uv", uv);
  g.setAttribute("position", position);
  g.setAttribute("color", color);
  const size = position.count / wells.length;
  let shown = -1, sweeping = false;
  return (mask: number, light: number) => {
    if (mask !== shown) {
      for (let i = 0; i < wells.length; i++) {
        const bit = 1 << i;
        if (shown >= 0 && !((shown ^ mask) & bit)) continue;
        for (let k = size * i; k < size * (i + 1); k++) {
          uv.setY(k, source.getY(k) + (mask & bit ? 112 / 1024 : 0));
          position.setZ(k, mask & bit ? 0.008 : -0.015);
        }
      }
      uv.needsUpdate = position.needsUpdate = true;
      shown = mask;
    }
    if (!sweeping && light >= 1) return;
    sweeping = light < 1;
    const x = -1.1 + 2.2 * light;
    for (let k = 0; k < position.count; k++) {
      const d = x - position.getX(k) + (position.getY(k) - 1.53) * 0.24;
      const hot = sweeping ? 3.4 * Math.max(0, 1 - 4.2 * Math.abs(d)) : 0;
      color.setXYZ(k, 1 + hot, 1 + hot, 1 + hot * 1.6);
    }
    color.needsUpdate = true;
  };
}

export function mountSchool(root: T.Group, level: Level, finish: T.Material,
  cover: (meshes: T.Object3D[]) => void, view = blank) {
  let drawing = drawings.get(level);
  if (!drawing) drawings.set(level, drawing = draw(level));
  const meshes: T.Mesh[] = [];
  const place = (name: Exclude<keyof ReturnType<typeof draw>, "standing" | "verge" | "vine">, shadow = false) => {
    const g = drawing[name], mesh = new T.Mesh(mountGeometry(g.attributes, g.index), finish);
    mesh.name = "courier-school-" + name;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    root.add(mesh);
    meshes.push(mesh);
    return mesh;
  };
  const post = place("post", true), flowers = place("flowers"), medals = place("medals"), lights = place("glints");
  for (const part of [post, flowers, medals, lights]) part.position.set(POST.x, 0, POST.z);
  // The roof, legs and solid frame cast the silhouette. The nine thin
  // bezels and tiny fittings need no second pass over the same surface.
  const { standing } = drawing;
  post.onBeforeShadow = () => post.geometry.setDrawRange(0, standing);
  post.onAfterShadow = () => post.geometry.setDrawRange(0, Infinity);
  lights.receiveShadow = false;
  const shower = hoist(place("sparks"), drawing.sparks);
  const stamp = impressions(medals.geometry, drawing.medals);
  place("lane");
  place("yard");
  const wall = place("ivy");
  place("beam");
  const boat = place("ferry", true), chime = place("bell", true), flags = place("flags", true);
  // The bell sits entirely under an opaque roof. Bake a warm interior
  // bounce into its colours instead of adding a light or a shader pass.
  chime.receiveShadow = false;
  chime.position.set(BELL.x, BELL.y + PIVOT, BELL.z);
  cover(meshes);

  return {
    sync(state: Sim, still: boolean) {
      // Ride exactly the same translated box as Pip, including while held,
      // at either turnaround and with decorative motion disabled.
      const box = state.colliders[ferrySupport];
      boat.position.set((box.minX + box.maxX) / 2, box.maxY, (box.minZ + box.maxZ) / 2);
      const t = still ? 10 : view.bell;
      chime.rotation.z = t < 2.1 ? 0.42 * Math.sin(t * 10) * Math.exp(-2.2 * t) : 0;
      flags.visible = view.mask === ALL_STAMPS;
      shower(still || !flags.visible ? 10 : view.graduation);
      const lift = still ? 1 : T.MathUtils.smoothstep(view.graduation, 0.08, 1.1);
      flags.position.y = 12.02 + lift * 1.09;
      flags.scale.y = 0.12 + 0.88 * lift;
      const light = still ? 1 : T.MathUtils.smoothstep(view.graduation, 0.18, 1.55);
      stamp(view.mask, light);
      lights.visible = light > 0.09 && light < 0.91;
      if (lights.visible) {
        lights.position.x = POST.x - 0.83 + 1.66 * light;
        const fade = T.MathUtils.smoothstep(light, 0.09, 0.22) * (1 - T.MathUtils.smoothstep(light, 0.78, 0.91));
        lights.scale.x = (0.56 + Math.abs(Math.sin(light * 17)) * 0.69) * fade;
      }
    },
    frame(camera: T.Camera, planted = false) {
      // Keep the sculpted grass edge and carved vine. The low-poly flower
      // heads remain available if the painted plants fail to decode.
      if (planted) {
        flowers.geometry.setDrawRange(...drawing.verge);
        wall.geometry.setDrawRange(...drawing.vine);
      } else {
        flowers.geometry.setDrawRange(0, Infinity);
        wall.geometry.setDrawRange(0, Infinity);
      }
      // Cull only the flower heads and leaves once they are a few pixels.
      // The school, signs, stamps and moving deck stay in the main frustum.
      flowers.visible = camera.position.distanceToSquared(post.position) < 28 * 28;
      const { x, z } = camera.position;
      wall.visible = (x - 30) ** 2 + (z + 8.4) ** 2 < 41 ** 2;
    },
  };
}
