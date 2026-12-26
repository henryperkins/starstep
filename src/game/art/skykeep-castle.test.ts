import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { CameraCover, type CoverParts } from "@/game/camera-cover";
import { castleSupport, type CastlePiece } from "@/game/content/castle";
import { buildIntegratedContext } from "@/game/content/integrated";
import { constellationProgress, frameRestoration, revealSeconds, wingGap } from "@/game/victory";
import { constellationFit, hangStars, knots } from "./home-sky.ts";
import { castleArt } from "./skykeep-castle.ts";

const { levels, campaign: { facade } } = buildIntegratedContext();
const level = levels.keep!, solids = JSON.stringify(level.solids);
const castle = castleArt(level, new T.Texture()), { geometry } = castle;
const { position, color, coverPart } = geometry.attributes, index = geometry.index!.array;
const { shown } = castle.userData.coverParts as CoverParts;
// In the order castleArt numbers its roofs, with the title's colours.
const towers: [CastlePiece, "teal" | "red"][] = [[56, "teal"], [57, "red"], [58, "teal"], [40, "red"], [35, "red"], [36, "red"]];
const solid = (piece: CastlePiece) => level.solids[castleSupport(piece)];
const point = (i: number) => new T.Vector3().fromBufferAttribute(position, i);
const faces = Array.from({ length: index.length / 3 }, (_, i) => [index[3 * i], index[3 * i + 1], index[3 * i + 2]]);

function shadowRange() {
  (castle.onBeforeShadow as () => void)();
  const { start, count } = geometry.drawRange;
  (castle.onAfterShadow as () => void)();
  return { start, count };
}

/** The first face that a ray meets, among some of them. */
function meet(ray: T.Ray, among: number[][]) {
  const at = new T.Vector3();
  let best: { face: number[]; at: T.Vector3; d: number } | undefined;
  for (const face of among) {
    if (!ray.intersectTriangle(point(face[0]), point(face[1]), point(face[2]), false, at)) continue;
    const d = at.distanceTo(ray.origin);
    if (!best || d < best.d) best = { face, at: at.clone(), d };
  }
  return best;
}

test("The castle is drawn once for every visit, adds nothing solid, and only its roofs and battlements throw a shadow", () => {
  const ramp = new T.Texture(), again = castleArt(level, ramp);
  assert.equal(again.geometry, geometry);
  assert.equal(again.material.gradientMap, ramp);
  assert.notEqual(castle.material.gradientMap, ramp);
  assert.notEqual(again.userData.coverParts.shown, shown);
  assert.equal(JSON.stringify(level.solids), solids);
  assert(faces.length < 10_000, `${faces.length} triangles`);
  const { start, count } = shadowRange();
  assert.equal(start, 0);
  assert(count > 0 && count / 3 < 700, `${count / 3} triangles in the shadow pass`);
  assert.equal(geometry.drawRange.count, Infinity);
});

test("Each hidden roof drops its whole shadow without masking the battlements or another visit", () => {
  const mesh = castleArt(level, new T.Texture()), other = castleArt(level, new T.Texture());
  const depth = mesh.customDepthMaterial;
  assert(depth instanceof T.MeshDepthMaterial);
  assert.notEqual(depth, other.customDepthMaterial);
  const shader = { ...T.ShaderLib.depth, uniforms: {} as Record<string, T.IUniform> };
  depth.onBeforeCompile(shader as never, undefined as never);
  assert.match(shader.vertexShader, /hiddenRoofs & \(1 << int\(coverPart\)\).*gl_Position = vec4\(2\.0/);
  assert.equal(shader.fragmentShader, T.ShaderLib.depth.fragmentShader);
  const { count } = shadowRange(), parts = new Set<number>();
  for (const [a, b, c] of faces.slice(0, count / 3)) {
    const part = coverPart.getX(a);
    assert(part === coverPart.getX(b) && part === coverPart.getX(c));
    parts.add(part);
  }
  assert.deepEqual(parts, new Set([0, 1, 2, 3, 4, 5, 6]));

  const cover = new CameraCover(), camera = new T.PerspectiveCamera(52, 1.6);
  cover.add(mesh);
  const mask = () => {
    (mesh.onBeforeShadow as () => void)();
    assert.equal(geometry.drawRange.count, count);
    (mesh.onAfterShadow as () => void)();
    return shader.uniforms.hiddenRoofs.value;
  };
  for (const [i, [piece]] of towers.entries()) {
    const { min, max } = solid(piece), x = (min[0] + max[0]) / 2, y = max[1] + 0.58, z = (min[2] + max[2]) / 2;
    camera.position.set(x, y + 3, z + 8);
    camera.lookAt(x, y + 0.3, z);
    cover.update(camera, { x, y, z });
    assert.equal(mask(), 1 << (i + 1), "on " + piece);
    cover.restore();
  }
  cover.update(camera, null);
  assert.equal(mask(), 0);
  cover.clear();
  const visible = (mesh.userData.coverParts as CoverParts).shown.value;
  visible[0] = visible[3] = 0;
  visible[2] = 0.25;
  assert.equal(mask(), (1 << 1) | (1 << 4));
  (other.onBeforeShadow as () => void)();
  (other.onAfterShadow as () => void)();
  assert.equal(shader.uniforms.hiddenRoofs.value, (1 << 1) | (1 << 4));
  let disposals = 0;
  depth.addEventListener("dispose", () => disposals++);
  mesh.material.dispose();
  assert.equal(disposals, 1);
  other.material.dispose();
});

test("The six tiled roofs, glazing and weathered caps share one set of bounded atlas coordinates", () => {
  const paint = new T.Texture(), mesh = castleArt(level, new T.Texture(), paint);
  assert.equal(mesh.material.map, paint);
  const uv = mesh.geometry.attributes.uv;
  assert.equal(uv.count, position.count);
  const tiled = new Set<number>();
  let windows = 0;
  for (let i = 0; i < uv.count; i++) {
    const x = uv.getX(i) * 512, y = (1 - uv.getY(i)) * 768;
    assert(x > 0 && x < 512 && y > 0 && y < 768);
    if (x < 240 && y < 112 && coverPart.getX(i)) tiled.add(coverPart.getX(i));
    if (x > 250 && x < 375 && y < 256) windows++;
  }
  assert.deepEqual(tiled, new Set([1, 2, 3, 4, 5, 6]));
  assert(windows >= 40 * 4, "all the major windows use the same painted reveal");
  mesh.material.dispose();
  paint.dispose();
});

test("Every tower wears its colour from the title, with a roof that hides its flat top", () => {
  for (const [i, [piece, glaze]] of towers.entries()) {
    const own = faces.filter(([a]) => coverPart.getX(a) === i + 1), { min, max } = solid(piece);
    let warmth = 0, top = 0, front = -Infinity;
    for (const v of new Set(own.flat())) {
      warmth += color.getX(v) - color.getZ(v);
      top = Math.max(top, position.getY(v));
      front = Math.max(front, position.getZ(v));
    }
    assert.equal(warmth > 0 ? "red" : "teal", glaze, `tower ${piece}`);
    for (const x of [min[0], (min[0] + max[0]) / 2, max[0]]) for (const z of [min[2], (min[2] + max[2]) / 2, max[2]]) {
      const hit = meet(new T.Ray(new T.Vector3(x, 40, z), new T.Vector3(0, -1, 0)), own);
      assert(hit && hit.at.y > max[1], `the top of ${piece} shows at ${x}, ${z}`);
    }
    // The approved finial is decorative. Its front must remain behind the star thread.
    if (piece === 56) assert(Math.abs(top - 26.24) < 1e-4 && front < -32.15, `${top}, ${front}`);
    else assert(top < 22);
  }
});

test("The upper arcade windows sit on their own stone facets and disappear with their roofs", () => {
  const uv = geometry.attributes.uv;
  const pane = (i: number) => uv.getX(i) * 512 > 250 && uv.getX(i) * 512 < 375;
  for (const [part, [piece]] of towers.slice(0, 3).entries()) {
    const { min, max } = solid(piece);
    const x = (min[0] + max[0]) / 2, z = (min[2] + max[2]) / 2;
    const own = faces.filter(([a]) => coverPart.getX(a) === part + 1);
    const stone = own.filter(([a]) => !pane(a));
    const panes = own.filter(([a]) => pane(a));
    assert.equal(panes.length, 8 * 6, "eight arched windows on " + piece);
    const sectors = new Set<number>();
    for (const i of new Set(panes.flat())) {
      const p = point(i);
      assert(p.y > max[1] && coverPart.getX(i) === part + 1);
      const inward = new T.Vector3(x - p.x, 0, z - p.z).normalize();
      const hit = meet(new T.Ray(p, inward), stone);
      assert(hit && hit.d > 0 && hit.d < 0.021, "detached pane at " + p.toArray());
      sectors.add(Math.round(Math.atan2(p.x - x, p.z - z) * 4 / Math.PI) & 7);
    }
    assert.equal(sectors.size, 8);
  }
});

test("All six ribbons fly downwind with the Crown pennant and stay on the same cover part as their staff", () => {
  for (const [i, [piece]] of towers.entries()) {
    const { min, max } = solid(piece);
    const x = (min[0] + max[0]) / 2;
    const cloth = Array.from({ length: position.count }, (_, j) => j).filter(j =>
      coverPart.getX(j) === i + 1 && geometry.attributes.ivyFlex.getX(j) > 0);
    assert.ok(cloth.length > 0 && cloth.every(j => position.getX(j) > x), "wind at " + piece);
    assert.ok(Math.max(...cloth.map(j => position.getX(j) - x)) > 2, "visible curl at " + piece);
  }
});

test("The carved portal wedges, upper drums and both wooden closures use the same sheet", () => {
  const { uv } = geometry.attributes;
  let boards = 0, wedges = 0;
  const drums = towers.map(() => 0);
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i) * 512, v = (1 - uv.getY(i)) * 768;
    if (v < 138 || v >= 256) continue;
    if (u > 458 && v < 216) boards++;
    if (u > 385 && u < 455) {
      if (coverPart.getX(i)) drums[coverPart.getX(i) - 1]++;
      else if (Math.abs(position.getX(i)) < 2.53 && position.getZ(i) > 27) wedges++;
    }
  }
  assert.equal(boards, (8 + 7) * 4);
  assert.deepEqual(drums, [24 * 4, 16 * 4, 16 * 4, 0, 0, 0]);
  assert(wedges >= 11 * 2 * 4);
});

test("Each square landing has a rounded roof above its eaves, even from the rear", () => {
  for (const [i, [piece]] of towers.entries()) {
    const own = faces.filter(([a]) => coverPart.getX(a) === i + 1);
    const { min, max } = solid(piece);
    const center = new T.Vector3((min[0] + max[0]) / 2, max[1] + 2.4, (min[2] + max[2]) / 2);
    const edge = (angle: number) => {
      const direction = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const hit = meet(new T.Ray(center.clone().addScaledVector(direction, 10), direction.negate()), own);
      assert(hit, `gap in tower ${piece} at ${angle}`);
      return hit.at.sub(center);
    };
    const rx = edge(0).x, rz = edge(Math.PI / 2).z;
    // Compare to an ellipse, since the great tower has a wider frontage.
    for (let j = 0; j < 16; j++) {
      const p = edge(j * Math.PI / 8);
      const radius = Math.hypot(p.x / rx, p.z / rz);
      assert(Math.abs(radius - 1) < 0.09, `square hip on ${piece} at ${j}, radius ${radius}`);
    }
  }
});

test("The great tower’s curved ashlar meets both side walls without narrowing the landing", () => {
  const front = solid(56).max[2], east = solid(56).max[0];
  const facings = faces.filter(([a]) => !coverPart.getX(a));
  for (const y of [11.12, 11.67, 12.28, 13.83, 14.98]) {
    for (const sign of [-1, 1]) {
      // Side of the curved front returns to the real corner, including at
      // the foot. A camera on either side must not look down its seam.
      const side = meet(new T.Ray(new T.Vector3(sign * (east + 0.6), y, front + 0.03),
        new T.Vector3(-sign, 0, 0)), facings);
      assert(side && Math.abs(side.at.x - sign * east) < 0.12, `open return at ${sign}, ${y}`);
    }
    const foot = meet(new T.Ray(new T.Vector3(0, y, front + 1), new T.Vector3(0, 0, -1)), facings);
    assert(foot && foot.d >= 0.68 && foot.d < 0.99, `facing exceeds Pip's half-width at ${y}`);
  }
});

test("The two carved pinnacles stay beyond the rear edge, never over a roof or recovery landing", () => {
  const hall = solid(55);
  for (const side of [-1, 1]) {
    const finials = faces.filter(([a]) => !coverPart.getX(a) && Math.abs(side * position.getX(a) - 9.25) < 2.6 &&
      position.getZ(a) < -30 && position.getY(a) > hall.max[1]);
    assert(finials.length > 0);
    const glazing = (i: number) => {
      const u = geometry.attributes.uv.getX(i) * 512;
      return u > 250 && u < 375;
    };
    const stone = faces.filter(([a]) => !glazing(a) && position.getZ(a) < -38);
    const glass = [...new Set(finials.flat())].filter(glazing);
    assert(glass.length >= 6 * 4);
    for (const i of glass) {
      const p = point(i);
      const inward = new T.Vector3(side * 9.64 - p.x, 0, -39.77 - p.z).normalize();
      const wall = meet(new T.Ray(p, inward), stone);
      assert(wall && wall.d > 0 && wall.d < 0.018, "detached window at " + p.toArray());
    }
    const points = finials.flat().map(point);
    const bounds = new T.Box3().setFromPoints(points);
    assert(bounds.max.y > solid(56).max[1] && bounds.max.y < 19);
    for (const p of points) assert(p.z < hall.min[2] && side * p.x < 12, "clear of the hall and its two landings");
  }
});

const lenses = [0.42, 0.45, 390 / 844, 0.5, 320 / 568, 0.68, 0.92, 1.2, 1.6, 844 / 390, 2.5];

test("Nothing on the castle crosses the ending's stars, and every one hangs in open sky", () => {
  const sky = new T.Group(), v = new T.Vector3();
  const depth = (face: number[]) => Math.max(...face.map(i => position.getZ(i)));
  const behind = faces.filter(face => depth(face) <= -32.15);
  // Every star stands higher than this over anything nearer the lens.
  const ahead = faces.filter(face => depth(face) > -32.15 && Math.max(...face.map(i => position.getY(i))) > 7);
  const near = [...new Set(ahead.flat())];
  const flat = new Map<number, [x: number, y: number]>();
  for (const aspect of lenses) {
    const camera = new T.PerspectiveCamera(48, aspect, 0.12, 210);
    for (let t = 0; t <= 64; t++) {
      frameRestoration(camera, facade, revealSeconds * t / 64, true);
      hangStars(sky, constellationFit(aspect), true, camera);
      sky.updateMatrix();
      const gap = wingGap(camera);
      camera.updateMatrixWorld(true);
      const reach = 18 * constellationProgress(camera);
      flat.clear();
      for (const i of near) {
        v.fromBufferAttribute(position, i).applyMatrix4(camera.matrixWorldInverse);
        if (v.z > -0.2) continue;
        v.applyMatrix4(camera.projectionMatrix);
        flat.set(i, [v.x, v.y]);
      }
      for (const [x, y, radius] of knots) for (const side of [-1, 1]) {
        if (x > reach) continue;
        const r = radius * 1.13 + 0.124;
        const on = (dx: number, dy: number) => {
          v.set(x * side + dx, y + dy, -32.15).applyMatrix4(sky.matrix);
          v.x += side * gap;
          return v.project(camera);
        };
        const left = on(-r, 0).x, right = on(r, 0).x, foot = on(0, -r).y;
        for (const face of ahead) {
          const [a, b, c] = face.map(i => flat.get(i));
          if (!a || !b || !c || Math.max(a[0], b[0], c[0]) < left || Math.min(a[0], b[0], c[0]) > right) continue;
          assert(Math.max(a[1], b[1], c[1]) < foot, `a star at ${x * side} is crossed, lens ${aspect}, step ${t}`);
        }
      }
    }
    // The last picture, which stays up. Look past each star to what it hangs against.
    for (const [x, y, radius] of knots) for (const side of [-1, 1]) for (let k = 0; k < 33; k++) {
      const r = (radius * 1.13 + 0.124) * (k === 0 ? 0 : k > 16 ? 0.5 : 1), a = k * Math.PI / 8;
      const at = new T.Vector3(x * side + Math.cos(a) * r, y + Math.sin(a) * r, -32.15).applyMatrix4(sky.matrix);
      at.x += side * wingGap(camera);
      const hit = meet(new T.Ray(at, at.clone().sub(camera.position).normalize()), behind);
      assert(!hit, `roof behind the star at ${x * side}, lens ${aspect}`);
    }
  }
});

test("After Continue, the complete wings clear the castle in the five opening views", () => {
  // Independent normal-motion endpoints from the opening studies, in world units.
  const views = [
    [1280, 800, 55.8, 4.525, 26.38, 0.064], [844, 390, 59, 4.55, 26.16, 0.152],
    [390, 844, 71, 4.625, 26.2, 0.179], [360, 800, 71, 4.625, 26.2, 0.179],
    [320, 568, 78.75, 4.7, 26.2, 0.197],
  ];
  const sky = new T.Group(), ray = new T.Ray(), hit = new T.Vector3();
  const stone = faces.map(([a, b, c]) => [point(a), point(b), point(c)]);
  for (const [w, h, fov, height, z, down] of views) {
    const eye = new T.PerspectiveCamera(fov, w / h, 0.12, 210);
    eye.position.set(0, height, z);
    eye.rotation.x = -down;
    eye.updateMatrixWorld();
    hangStars(sky, constellationFit(eye.aspect), true, eye);
    sky.updateMatrix();
    for (const [x, y, size] of knots) for (const side of [-1, 1]) {
      const radius = size * 1.13 + 0.124;
      for (const [dx, dy] of [[0, 0], [radius, 0], [-radius, 0], [0, radius], [0, -radius]]) {
        const p = new T.Vector3(side * x + dx, y + dy, -32.15).applyMatrix4(sky.matrix);
        p.x += side * wingGap(eye);
        // Continue past the light itself. Stone behind the point also hurts contrast.
        ray.set(eye.position, p.clone().sub(eye.position).normalize());
        const label = w + "×" + h + " at " + side * x;
        assert(!stone.some(([a, b, c]) => ray.intersectTriangle(a, b, c, false, hit)), label);
        p.project(eye);
        assert(Math.abs(p.x) < 1 && Math.abs(p.y) < 1, label);
      }
    }
  }
});

test("Battlements stay low, stand on outer edges alone, and leave room to drop between them", () => {
  const { count } = shadowRange(), standing = [...new Set(index.slice(0, count))].filter(i => coverPart.getX(i) === 0).sort((a, b) => a - b);
  assert(standing.length >= 40 * 20 && standing.length % 20 === 0);
  const blocks = Array.from({ length: standing.length / 20 }, (_, i) =>
    new T.Box3().setFromPoints(standing.slice(20 * i, 20 * i + 20).map(point)));
  const tops = (x: number, z: number, y: number) => level.solids.some(({ min, max }) =>
    max[1] > y - 0.01 && min[1] < y + 0.5 && min[0] < x && max[0] > x && min[2] < z && max[2] > z);
  const clear = new Set([31, 33, 34].map(piece => solid(piece)));
  for (const { min, max } of blocks) {
    const y = min.y, where = [min.x, y, min.z].map(n => n.toFixed(2)).join();
    assert(max.y - y <= 0.4, `${where} is too tall`);
    const floor = level.solids.find(s => Math.abs(s.max[1] - y) < 1e-5 &&
      s.min[0] - 1e-5 <= min.x && s.max[0] + 1e-5 >= max.x && s.min[2] - 1e-5 <= min.z && s.max[2] + 1e-5 >= max.z);
    assert(floor, `${where} has nothing under it`);
    assert(!clear.has(floor), `${where} is in the way of the walk or the yard`);
    const along = max.x - min.x > max.z - min.z, x = (min.x + max.x) / 2, z = (min.z + max.z) / 2;
    for (const u of [-0.7, 0, 0.7]) {
      const sides = [-0.5, 0.5].map(d => along ? tops(x + u, z + d, y) : tops(x + d, z + u, y));
      assert.deepEqual(sides.sort(), [false, true], `${where} isn't on an edge`);
    }
    for (const other of blocks) {
      if (other.min.x === min.x && other.min.z === min.z) continue;
      const gap = Math.hypot(Math.max(0, other.min.x - max.x, min.x - other.max.x), Math.max(0, other.min.z - max.z, min.z - other.max.z));
      if (Math.abs(other.min.y - y) < 0.1) assert(gap > 1.2, `${where} crowds its neighbour`);
    }
  }
});

test("The hall's door is plain wood in pale stone, and could never pass for a gate", () => {
  const near = Array.from({ length: position.count }, (_, i) => i).filter(i => {
    const { x, y, z } = point(i);
    return Math.abs(x + 19.6) < 2.28 && y < 5.3 && z > -13.05 && z < -12.8;
  });
  assert(near.length > 300);
  for (const i of near) {
    const r = color.getX(i), g = color.getY(i);
    assert(g - r < 0.07, `green or teal at ${point(i).toArray().map(n => n.toFixed(2))}`);
  }
  assert(castle.material instanceof T.MeshToonMaterial);
  assert.equal(castle.material.emissive.getHex(), 0);
});

test("A roof fades whole while it hides Pip or holds the lens, and no other time", () => {
  const cover = new CameraCover(), camera = new T.PerspectiveCamera(52, 1.6, 0.12, 210);
  cover.add(castle);
  type Spot = [x: number, y: number, z: number];
  const see = (eye: Spot, body: Spot | null) => {
    camera.position.set(...eye);
    if (body) camera.lookAt(body[0], body[1] + 0.3, body[2]);
    cover.update(camera, body && { x: body[0], y: body[1], z: body[2] });
    cover.restore();
    return shown.value.map(n => Math.round(n * 100) / 100);
  };
  const all = towers.map(() => 1), but = (i: number) => all.map((n, j) => i === j ? 0 : n);
  for (const [i, [piece]] of towers.entries()) {
    const { min, max } = solid(piece), x = (min[0] + max[0]) / 2, y = max[1] + 0.58, z = (min[2] + max[2]) / 2;
    for (const [dx, dz] of [[0, 8], [5.5, 5.5]]) assert.deepEqual(see([x + dx, y + 3, z + dz], [x, y, z]), but(i), `on ${piece}`);
    // Out to every corner, seen from any side.
    for (const px of [min[0] + 0.33, max[0] - 0.33]) for (const pz of [min[2] + 0.33, max[2] - 0.33]) {
      for (const [dx, dz] of [[0, 8], [8, 0], [0, -8], [-8, 0], [5.5, 5.5]]) {
        assert.equal(see([px + dx, y + 3, pz + dz], [px, y, pz])[i], 0, `on the edge of ${piece} at ${px}, ${pz}`);
      }
    }
  }
  // From the start, and on the walk below a tower.
  assert.deepEqual(see([0, 5, 26], [0, 0.58, 16]), all);
  assert.deepEqual(see([-26.5, 9.6, -1], [-26.5, 6.98, -9]), all);
  // The lens sinks into the corner turret's roof as Pip leaves it behind, or brushes past with Pip in plain view.
  assert.deepEqual(see([-27, 7.5, 28.9], [-20.5, 3.78, 28.9]), but(4));
  assert.deepEqual(see([-24.3, 7.5, 31], [-24.3, 3.78, 23]), but(4));
  // The title and the ending have no Pip to clear.
  assert.deepEqual(see([-27, 7.5, 28.9], null), all);
  // Stepping off the walk and up into the west tower's roof, it goes over several frames.
  let last = 1;
  for (let z = -10; z >= -15.4; z -= 0.12) {
    const now = see([-27.4, 14.8, z + 8], [-27.4, 11.58, z])[3];
    assert(now <= last && last - now < 0.35, `${last} to ${now} at ${z}`);
    last = now;
  }
  assert.equal(last, 0);
  cover.clear();
});

test("Coping has a separate bevel, with the cap and shoulder inside the low shadow footprint", () => {
  const { count } = shadowRange(), uv = geometry.attributes.uv;
  const shoulders = [...new Set(index.slice(0, count))].filter(i => !coverPart.getX(i));
  const caps = faces.filter(([a]) => {
    const y = (1 - uv.getY(a)) * 768;
    return uv.getX(a) * 512 < 244 && y > 192 && y < 256;
  });
  const teeth = shoulders.length / 20;
  assert.equal(caps.length, 2 * teeth);
  for (let i = 0; i < teeth; i++) {
    const shoulder = new T.Box3().setFromPoints(shoulders.slice(20 * i, 20 * i + 20).map(point));
    for (const v of caps.slice(2 * i, 2 * i + 2).flat().map(point)) {
      assert(v.x > shoulder.min.x && v.x < shoulder.max.x && v.z > shoulder.min.z && v.z < shoulder.max.z);
      assert(v.y - shoulder.max.y > 0.04 && v.y - shoulder.min.y < 0.4);
    }
  }
});

test("The star chart is one flush, sunlit inlay beside the arrows on the north walk", () => {
  const walk = solid(87), uv = geometry.attributes.uv;
  const disc = faces.filter(([i]) => (1 - uv.getY(i)) * 768 > 256);
  assert(disc.length >= 48 && disc.length <= 80);
  const centre = point(disc[0][0]), rim = new T.Box3();
  const path = faces.filter(([i]) => uv.getX(i) * 512 > 380 && (1 - uv.getY(i)) * 768 < 138)
    .flat().map(point).filter(p => p.x > 33 && p.x < 43);
  assert(path.length > 0);
  let area = 0;
  for (const [a, b, c] of disc) {
    assert(point(a).equals(centre));
    const triangle = new T.Triangle(point(a), point(b), point(c));
    area += triangle.getArea();
    assert(triangle.getNormal(new T.Vector3()).y > 0.999);
    for (const i of [a, b, c]) {
      const p = point(i);
      rim.expandByPoint(p);
      assert(p.x >= walk.min[0] && p.x <= walk.max[0] && p.z >= walk.min[2] && p.z <= walk.max[2]);
      assert(p.y === centre.y && p.y > walk.max[1] + 0.009);
      assert.equal(coverPart.getX(i), 0);
      assert(Math.abs(uv.getX(i) * 512 - 256 + (p.z - centre.z) * 248 / 4.78) < 0.02);
      assert(Math.abs((1 - uv.getY(i)) * 768 - 512 - (p.x - centre.x) * 248 / 4.78) < 0.02);
    }
  }
  assert(area > 71 && area < 72);
  assert(rim.max.z + 0.1 < Math.min(...path.map(p => p.z)), "keep the homeward ribbon clear");
});

test("The inlaid walk forms one supported strip through the arch, with no raised edges", () => {
  const uv = geometry.attributes.uv;
  const walk = faces.filter(([a]) => uv.getX(a) * 512 > 380 && (1 - uv.getY(a)) * 768 < 138);
  assert(walk.length > 80 && walk.length % 2 === 0);
  let previous: T.Vector3[] | undefined;
  for (let i = 0; i < walk.length; i += 2) {
    const [a, b, c, d] = [...new Set([...walk[i], ...walk[i + 1]])].map(point);
    for (const { x, y, z } of [a, b, c, d]) {
      assert(y > 0 && y < 0.04);
      assert(level.solids.some(s => s.max[1] === 0 && x >= s.min[0] && x <= s.max[0] && z >= s.min[2] && z <= s.max[2]));
      if (z >= -11.4 && z <= -8.4) assert(x > 49.4 || (x > 19.6 && x < 22.6));
    }
    assert(a.distanceTo(b) > 1.95 && a.distanceTo(b) < 2.4);
    if (previous) assert(previous[0].equals(a) && previous[1].equals(b));
    previous = [d, c];
  }
  assert(previous && previous[0].z > -8.4);
});
