import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { buildIntegratedContext } from "@/game/content/integrated";
import { restoredCourt } from "@/game/restoration";
import { frameRestoration, revealSeconds, constellationProgress, wingGap } from "@/game/victory";
import { sightlineClear, visualSolidBoxes } from "@/game/view-clip";
import { courtTrim, simpleRegalia } from "./court-trim.ts";
import { constellationFit, diademCuts, hangStars, knots, starThread } from "./home-sky.ts";

test("Both ends of the restored sky stay in the presentation lens, even at narrow widths", () => {
  const { facade } = buildIntegratedContext().campaign;
  const p = starThread().geometry.attributes.position, v = new T.Vector3();
  for (const aspect of [0.42, 390 / 844, 0.5, 0.68, 0.92, 1.2, 1.6, 844 / 390, 2.5]) {
    const camera = new T.PerspectiveCamera(48, aspect, 0.12, 210);
    const fit = constellationFit(aspect);
    for (let t = 0; t <= 64; t++) {
      frameRestoration(camera, facade, revealSeconds * t / 64);
      camera.updateMatrixWorld(true);
      const reach = 18 * constellationProgress(camera);
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getX(i)) > reach) continue;
        v.set(p.getX(i) * fit, (p.getY(i) - 13.3) * fit + 13.3, p.getZ(i)).project(camera);
        assert(Math.abs(v.x) < 0.985 && Math.abs(v.y) < 0.996, [aspect, t, i, v.x, v.y].join(" "));
      }
    }
  }
});

test("Sixteen soft lights share the existing thread and reveal, without a full-screen effect", () => {
  const mesh = starThread(), { color, position } = mesh.geometry.attributes;
  assert(mesh.material.transparent && mesh.material.forceSinglePass && !mesh.material.depthWrite);
  assert.equal(color.itemSize, 4);
  const centers = new Set<string>();
  for (let i = 0; i < position.count; i++) {
    const alpha = color.getW(i);
    if (alpha > 0 && alpha < 1) centers.add([position.getX(i), position.getY(i)].join());
  }
  assert.equal(centers.size, 16);
  assert(mesh.geometry.index!.count / 3 < 600);
});

test("Confirmed diadem carries an outward light with reversible still and original colours", async () => {
  const file = readFileSync("src/game/art/assets/restored-sky.glb");
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(new Uint8Array(file).buffer, "");
  const mesh = scene.getObjectByName("SunwingDiadem") as T.Mesh;
  const { color } = mesh.geometry.attributes;
  const get = () => Array.from(color.array);
  const start = get(), run = diademCuts(mesh);
  run(0);
  const first = get();
  run(0.45);
  const mid = get();
  run(1);
  const end = get();
  const difference = (a: number[], b: number[]) => a.filter((v, i) => v !== b[i]).length;
  assert(difference(first, mid) > 120 && difference(mid, end) > 120);
  assert(difference(start, end) > 200);
  run(-1);
  assert.deepEqual(start, get());
  run(1);
  assert.deepEqual(end, get());
});

const lenses = [0.42, 0.45, 390 / 844, 0.5, 320 / 568, 0.68, 0.92, 1.2, 1.6, 844 / 390, 2.5];

test("Over the castle all three drawings of the stars stay in the lens and clear of the walls", async () => {
  const { campaign: { facade }, levels } = buildIntegratedContext();
  const walls = visualSolidBoxes(levels.keep!.solids.map(s => ({ ...s, ox: 0, oy: 0, oz: 0 })));
  const file = readFileSync("src/game/art/assets/restored-sky.glb");
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(file).buffer, "");
  const { sky, outline } = simpleRegalia(new T.Group(), new T.Group(), facade);
  const art = scene.getObjectByName("SunwingStars") as T.Mesh, thread = starThread();
  art.position.z -= 32;
  // Each point in the sky's own space, with the distance the reveal must reach to show it.
  const points: [name: string, at: T.Vector3, x: number][] = [];
  const add = (name: string, mesh: T.Mesh, place: T.Matrix4, x?: number) => {
    const { position } = mesh.geometry.attributes, seen = new Set<string>();
    for (let i = 0; i < position.count; i++) {
      const at = new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(place), key = at.toArray().join();
      if (!seen.has(key)) points.push([name, at, x ?? Math.abs(at.x)]);
      seen.add(key);
    }
  };
  for (const mesh of [art, thread]) {
    mesh.updateMatrix();
    add(mesh.name, mesh, mesh.matrix);
  }
  assert.equal(outline.count, 16);
  for (let i = 0; i < outline.count; i++) {
    const place = new T.Matrix4();
    outline.getMatrixAt(i, place);
    add(outline.name, outline, place, Math.abs(place.elements[12]));
  }
  const v = new T.Vector3();
  for (const aspect of lenses) {
    const camera = new T.PerspectiveCamera(48, aspect, 0.12, 210);
    for (let t = 0; t <= 64; t++) {
      frameRestoration(camera, facade, revealSeconds * t / 64, true);
      hangStars(sky, constellationFit(aspect), true, camera);
      sky.updateMatrix();
      const gap = wingGap(camera);
      camera.updateMatrixWorld(true);
      const reach = 18 * constellationProgress(camera);
      if (t === 64) assert.equal(reach, 18);
      for (const [name, local, x] of points) {
        if (x > reach) continue;
        const at = local.clone().applyMatrix4(sky.matrix);
        at.x += Math.sign(at.x) * gap;
        assert(sightlineClear(at, camera.position, walls), [name, "is hidden", aspect, t, at.toArray()].join(" "));
        v.copy(at).project(camera);
        assert(Math.abs(v.x) < 0.985 && Math.abs(v.y) < 0.996, [name, "is cropped", aspect, t, v.x, v.y].join(" "));
      }
    }
  }
});

test("Revealed stars miss the focused Skip control on phones and desktop", () => {
  const { facade } = buildIntegratedContext().campaign;
  const sky = new T.Group(), v = new T.Vector3();
  // CSS pixels. Allow for the focus outline outside the button.
  for (const [w, h] of [[320, 568], [360, 800], [390, 844], [844, 390], [1280, 800]]) {
    const camera = new T.PerspectiveCamera(48, w / h);
    for (let t = 0; t < 65; t++) {
      frameRestoration(camera, facade, revealSeconds * t / 65, true);
      camera.updateMatrixWorld();
      hangStars(sky, constellationFit(camera.aspect), true, camera);
      sky.updateMatrix();
      for (const [x, y, radius] of knots) {
        const r = radius * 1.13 + 0.124;
        if (x - r > 18 * constellationProgress(camera)) continue;
        v.set(x + r, y + r, -31.78).applyMatrix4(sky.matrix);
        v.x += wingGap(camera);
        v.project(camera);
        assert((1 - v.x) * w / 2 > (w < h ? 115 : 132) || (1 - v.y) * h / 2 > 74,
          `star at ${x}, ${w}×${h}, step ${t}`);
      }
    }
  }
});

test("Restored play and existing saves keep the exact victory star spacing through camera changes and rotation", () => {
  const { campaign } = buildIntegratedContext(), ids = campaign.objectives.map(o => o.id);
  const root = new T.Group(), regalia = courtTrim(root, new T.Group(), campaign.facade);
  regalia(restoredCourt(new Set(ids), { ids, finale: campaign.finale }), 0, true);
  const sky = root.getObjectByName("finale-constellations")!, plain = new T.Group();
  const read = (o: T.Object3D) => [...o.scale.toArray(), ...o.position.toArray()];
  const reveal = new T.PerspectiveCamera(), camera = new T.PerspectiveCamera(52);
  function check(lens: T.PerspectiveCamera) {
    const width = T.MathUtils.smoothstep(lens.aspect, 0.47, 1.4);
    const scale = T.MathUtils.lerp(0.423, 1.06, width), centre = T.MathUtils.lerp(21.6, 18.6, width);
    assert.equal(wingGap(lens), T.MathUtils.lerp(2.55, 5.9, width));
    assert.deepEqual(read(sky), [scale, scale, 1, 0, centre - scale * 13.3, 0]);
    assert.equal(constellationProgress(lens), 1);
  }
  for (const aspect of [...lenses, 1.6]) {
    // Loading a restored save needs no preceding victory shot.
    camera.aspect = aspect;
    regalia.frame(camera, true, false, true);
    check(camera);
    reveal.aspect = aspect;
    frameRestoration(reveal, campaign.facade, revealSeconds, true);
    regalia.frame(reveal, true, false, true);
    check(reveal);
    const final = read(sky), gap = wingGap(reveal);
    regalia.frame(reveal, false, false, true);
    check(reveal);
    regalia.frame(camera, true, false, true);
    assert.deepEqual(read(sky), final);
    assert.equal(wingGap(camera), gap);
    camera.aspect = 1 / aspect;
    regalia.frame(camera, true, false, true);
    check(camera);
    assert.equal(wingGap(reveal), gap);
    assert.equal(camera.fov, 52);
    assert.equal(camera.view, null);
    const fit = constellationFit(camera.aspect), s = 0.8 * fit;
    hangStars(plain, fit, true);
    assert.deepEqual(read(plain), [s, s, 1, 0, 13.3 * (1 - s) + 2.2, 0]);
    regalia.frame(camera, false, false, true);
    assert.equal(wingGap(camera), 0);
    assert(Math.abs(sky.scale.x - 0.8) < 1e-12 && Math.abs(sky.position.y - 4.86) < 1e-9);
    regalia.frame(camera, true, false, true);
    check(camera);
    regalia.frame(camera, true, false);
    assert.equal(wingGap(camera), 0);
    assert.deepEqual(read(sky), [fit, fit, 1, 0, 13.3 * (1 - fit), 0]);
    regalia.frame(camera, false, false);
    assert.deepEqual(read(sky), [1, 1, 1, 0, 0, 0]);
    frameRestoration(reveal, campaign.facade, revealSeconds);
    regalia.frame(reveal, true, false);
    assert.equal(wingGap(reveal), 0);
  }
});
