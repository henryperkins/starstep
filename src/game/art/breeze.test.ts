import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { buildIntegratedContext } from "@/game/content/review-context";
import { buildRingArt } from "@/game/art/ring";
import { LEVELS } from "@/game/levels";
import { restoredCourt, sealSurround } from "@/game/restoration";
import { sceneryDefaults } from "@/game/scenery";
import { courtTrim } from "./court-trim.ts";
import { daylight } from "./daylight.ts";
import { towerFlag } from "./tower-flag.ts";
import { windField } from "./wind.ts";

const level = LEVELS.keep;
const on = sceneryDefaults("balanced");
const off = { ...on, wind: false };

type Uniforms = Record<string, { value: number & T.Vector2 }>;

function plant(name: string, parent: T.Object3D, ivy = false) {
  const g = new T.PlaneGeometry(1, 1);
  if (ivy) g.setAttribute("ivyFlex", new T.Float32BufferAttribute([1, 1, 0, 0], 1));
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
  mesh.name = name;
  parent.add(mesh);
  return mesh.material;
}

function uniforms(material: T.Material) {
  const shader = { uniforms: {} as Uniforms, vertexShader: "#include <begin_vertex>", fragmentShader: "" };
  material.onBeforeCompile(shader as never, undefined as never);
  return shader.uniforms;
}

// Work out the farthest lean of one vertex from the plant's own expression.
function lean(material: T.Material, y: number, ivyFlex = 0) {
  const amount = material.customProgramCacheKey().split("/breeze/")[1];
  assert.ok(amount, "The plant has no breeze");
  const { smoothstep } = T.MathUtils;
  const reach = new Function("position", "ivyFlex", "freshWind", "lushWind", "layeredWind", "smoothstep", "min", "return " + amount);
  const { freshWind, lushWind } = uniforms(material);
  return reach({ y }, ivyFlex, freshWind?.value, lushWind?.value, 1,
    (a: number, b: number, x: number) => smoothstep(x, a, b), Math.min) as number;
}

test("The lawn under the gates joins the breeze when its art arrives, rooted in the ground", () => {
  const root = new T.Group(), wind = windField(root, level, "balanced");
  wind.show(on, 4, false, 4);
  const bed = new T.Group();
  bed.name = "skykeep-spring";
  const lawn = plant("courtyard-plants", bed);
  root.add(bed);
  wind.show(on, 5, false, 5);
  assert.equal(lean(lawn, 0), 0);
  // A typical blade leans a fifth of its height, between the ferns and the
  // turf edge beside it. A tall frond never lies down.
  assert.ok(lean(lawn, 0.14) > 0.028 && lean(lawn, 0.14) < 0.041, "blade " + lean(lawn, 0.14));
  assert.ok(lean(lawn, 0.6) > 0.04 && lean(lawn, 0.6) < 0.12, "frond " + lean(lawn, 0.6));
  assert.deepEqual(uniforms(lawn).breeze.value.toArray(), [5, 1]);
});

test("Ivy leans on every preset, and below High only with the new breeze", () => {
  for (const preset of ["performance", "balanced", "high"] as const) {
    const root = new T.Group(), wind = windField(root, level, preset);
    const ivy = plant("garden-ivy", root, true);
    wind.show(on, 5, false, 5);
    assert.ok(lean(ivy, 1, 1) > 0.04, preset);
    assert.equal(lean(ivy, 1, 0), 0);
    wind.show(on, 5, false);
    assert.equal(lean(ivy, 1, 1) > 0, preset === "high", preset);
  }
});

test("Alive, the ivy leans about twice as far, still rooted, and hands today's lean back", () => {
  for (const preset of ["performance", "balanced", "high"] as const) {
    const root = new T.Group(), wind = windField(root, level, preset);
    const ivy = plant("garden-ivy", root, true);
    wind.show(on, 5, false, 5);
    const today = lean(ivy, 1, 1);
    wind.show(on, 5, false, 5, true);
    const alive = lean(ivy, 1, 1);
    assert.ok(alive > 1.8 * today && alive < 2.3 * today, preset + " " + alive);
    assert.equal(lean(ivy, 1, 0), 0);
    wind.show(on, 5, false, 5);
    assert.equal(lean(ivy, 1, 1), today);
  }
});

// Skykeep's programs outlive a visit, so Meadow must never find one of them
// under its own key and sway like the court.
test("A plant that moves differently in another course has its own program key", () => {
  const code = new Map<string, string>();
  for (const id of ["keep", "meadow"] as const) {
    const root = new T.Group(), wind = windField(root, LEVELS[id], "balanced");
    for (const name of ["orchard-Tiered", "orchard-Shrub", "orchard-Hedge", "turf-fringe", "meadow-wildflowers"]) plant(name, root);
    wind.show(on, 5, false, 5);
    root.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh)) return;
      const shader = { uniforms: {}, vertexShader: "#include <begin_vertex>", fragmentShader: "" };
      mesh.material.onBeforeCompile(shader as never, undefined as never);
      const key = mesh.material.customProgramCacheKey();
      assert.equal(shader.vertexShader, code.get(key) ?? shader.vertexShader, mesh.name + " in " + id);
      code.set(key, shader.vertexShader);
    });
  }
  assert.ok(code.size >= 6);
});

test("No switch removes grass that is already on the ground", () => {
  const root = new T.Group(), wind = windField(root, level, "balanced");
  wind.show(on, 5, false, 5);
  const grass = root.getObjectByName("wind-grass")!;
  for (const [options, still] of [[off, false], [on, true], [off, true],
    [{ ...off, terrain: false }, false], [{ ...off, terrain: false }, true]] as const) {
    wind.show(options, 6, still, 5);
    assert.ok(grass.visible, JSON.stringify({ wind: options.wind, terrain: options.terrain, still }));
  }
  wind.show(on, 6, true);
  assert.equal(grass.visible, false, "The earlier view hides it under reduced motion");
});

test("Reduced motion from the first frame shows the grass at rest", () => {
  const root = new T.Group(), wind = windField(root, level, "balanced");
  const trees = plant("orchard-Tree", root);
  wind.show(on, 0, true, 0);
  assert.ok(root.getObjectByName("wind-grass")?.visible);
  wind.show(on, 0, false, 0);
  assert.equal(uniforms(trees).breeze.value.y, 0);
});

test("Turning the wind off holds the lean, and the earlier view shows none of it", () => {
  const root = new T.Group(), wind = windField(root, level, "performance");
  const trees = plant("orchard-Tree", root);
  wind.show(on, 7, false, 5);
  const { breeze } = uniforms(trees);
  const held = breeze.value.toArray();
  assert.deepEqual(held, [5, 0.66]);
  wind.show(off, 30, false, 5);
  assert.deepEqual(breeze.value.toArray(), held);
  wind.show(on, 31, true, 5);
  assert.deepEqual(breeze.value.toArray(), held);
  wind.show(off, 31, false);
  assert.equal(breeze.value.y, 0);
});

test("The ordinary build leaves the lawn, the star banners and low-preset ivy as they were", () => {
  const root = new T.Group(), wind = windField(root, level, "balanced");
  const bed = new T.Group();
  bed.name = "skykeep-spring";
  const still = [plant("courtyard-plants", bed), plant("courtyard-pennants", root), plant("garden-ivy", root, true)];
  const plain = new T.MeshBasicMaterial();
  root.add(bed);
  const trees = plant("orchard-Tree", root);
  for (let i = 0; i < 3; i++) wind.show(on, i, false);
  for (const material of still) {
    assert.equal(material.onBeforeCompile, plain.onBeforeCompile);
    assert.equal(material.customProgramCacheKey(), plain.customProgramCacheKey());
  }
  assert.ok(lean(trees, 1.8) > 0);
  assert.equal(uniforms(trees).freshWind, undefined);
});

test("Cloud shadows cross the lawn with the clouds, and hold where they are with them", () => {
  const root = new T.Group();
  const [lawn, turf] = ["terrain-courtyard", "terrain-turf"].map(name => {
    const mesh = new T.Mesh(new T.PlaneGeometry(), new T.MeshToonMaterial());
    mesh.name = name;
    root.add(mesh);
    return mesh;
  });
  const arriving = [new T.MeshToonMaterial(), new T.MeshToonMaterial()];
  const sky = new T.ShaderMaterial({ uniforms: { top: { value: new T.Color() }, bottom: { value: new T.Color() } } });
  const update = daylight(root, level, sky, new T.Fog(0xffffff, 1, 2), "balanced");
  const camera = new T.PerspectiveCamera();
  const shade = (options: typeof on, time: number, still: boolean, air?: number) => {
    update(options, time, still, camera, [], arriving, false, air);
    const { patchSun } = uniforms(lawn.material);
    // The castle's extra grass and a lawn that's still on its way share the same shade.
    for (const material of [turf.material, ...arriving]) assert.equal(uniforms(material).patchSun, patchSun);
    return patchSun.value.toArray();
  };
  assert.deepEqual(shade(on, 5, false, 5), [5, 1]);
  assert.deepEqual(shade(off, 30, false, 5), [5, 1]);
  assert.deepEqual(shade(on, 31, true, 5), [5, 1]);
  // Their own switch still removes them, and the earlier view still resets.
  assert.deepEqual(shade({ ...on, shadows: false }, 32, false, 6), [6, 0]);
  assert.deepEqual(shade(off, 33, false), [33, 1]);
  assert.deepEqual(shade(on, 34, true), [0, 1]);
});

test("The same shade crosses the flat stone of Ring and the Crown, fainter, and never a rim, a wall or a moving deck", () => {
  const courses = {
    clouds: { art: "ring-isles-art", floors: ["ring-cloudstone"], kept: ["isle-rims", "shuttle-rim", "ring-shuttle-4"] },
    crown: { art: "crown-sky-clock", floors: ["crown-paving", "crown-summit"], kept: ["crown-laurel", "crown-arcade", "crown-shuttle-4", "crown-left"] },
  };
  const plain = new T.MeshToonMaterial();
  for (const [id, { art: kit, floors, kept }] of Object.entries(courses)) {
    const place = levels[id as "clouds" | "crown"]!, root = new T.Group();
    const sky = new T.ShaderMaterial({ uniforms: { top: { value: new T.Color() }, bottom: { value: new T.Color() } } });
    const update = daylight(root, place, sky, new T.Fog(0xffffff, 1, 2), "balanced");
    const show = (options: typeof on, air: number | undefined, stone: boolean) =>
      update(options, 40, false, new T.PerspectiveCamera(), [], undefined, false, air, stone);
    // The painted stone can arrive late, or never. The crest that waits on
    // the summit shares its floor's name, and is there first.
    const crest = new T.Mesh(new T.PlaneGeometry(), new T.MeshToonMaterial());
    crest.name = floors.at(-1)!;
    root.add(crest);
    show(on, 1, true);
    const art = new T.Group();
    art.name = kit;
    root.add(art);
    const [stones, others] = [floors, kept].map(names => names.map(name => {
      const mesh = new T.Mesh(new T.PlaneGeometry(), new T.MeshToonMaterial());
      mesh.name = name;
      art.add(mesh);
      return mesh.material;
    }));
    show(on, 6, false);
    for (const material of [...stones, ...others]) assert.equal(material.onBeforeCompile, plain.onBeforeCompile, "The earlier view was repainted");
    show(on, 7, true);
    for (const material of [...others, crest.material]) assert.equal(material.onBeforeCompile, plain.onBeforeCompile);
    for (const material of stones) {
      show(on, 7, true);
      const { patchSun } = uniforms(material);
      assert.deepEqual(patchSun.value.toArray(), [7, 1]);
      show(off, 7, true);
      assert.deepEqual(patchSun.value.toArray(), [7, 1]);
      show({ ...on, shadows: false }, 8, true);
      assert.equal(patchSun.value.y, 0);
      show(on, 9, false);
      assert.equal(patchSun.value.y, 0);
      const shader = { uniforms: {}, vertexShader: "", fragmentShader: "#include <opaque_fragment>" };
      material.onBeforeCompile(shader as never, undefined as never);
      const [red, green, blue] = shader.fragmentShader.match(/coolShade\*vec3\(([^)]+)/)![1].split(",").map(Number);
      assert.ok(red < 0.135 * 0.8 && green < 0.106 * 0.8 && blue < 0.062 * 0.8 && red > 0.09, "Shade " + [red, green, blue]);
      assert.match(shader.fragmentShader, /coolShade\*=smoothstep\([^)]*stoneUp\)/, "Shade falls on walls too");
    }
  }
});

test("Where the stone marks its own tiles the shade keeps to them, and unmarked stone still takes it", () => {
  const ramp = new T.Texture(), ring = buildRingArt(levels.clouds!, ramp);
  const crown = new T.Group(), paving = new T.Mesh(new T.PlaneGeometry(), new T.MeshToonMaterial());
  crown.name = "crown-sky-clock";
  paving.name = "crown-paving";
  crown.add(paving);
  const lift = (id: "clouds" | "crown", art: T.Group, mesh: T.Mesh) => {
    const root = new T.Group(), sky = new T.ShaderMaterial({ uniforms: { top: { value: new T.Color() }, bottom: { value: new T.Color() } } });
    root.add(art);
    daylight(root, levels[id]!, sky, new T.Fog(0xffffff, 1, 2), "balanced")(on, 40, false, new T.PerspectiveCamera(), [], undefined, false, 7, true);
    const shader = { uniforms: {}, vertexShader: "#include <project_vertex>", fragmentShader: "" };
    (mesh.material as T.Material).onBeforeCompile(shader as never, undefined as never);
    return shader.vertexShader;
  };
  // A geometry without the marks would read them as zero, and lose its shade.
  const marked = lift("clouds", ring.root, ring.supports.find(m => m.name === "ring-cloudstone")!);
  assert.match(marked, /attribute float tread;/);
  assert.match(marked, /stoneUp=[^;]*\*tread;/);
  const bare = lift("crown", crown, paving);
  assert.match(bare, /stoneUp=/);
  assert.doesNotMatch(bare, /tread/);
  ring.dispose();
  ramp.dispose();
});

const { campaign, levels } = buildIntegratedContext();
const crests = campaign.objectives.map(o => o.id);
const frame = sealSurround(crests.length, campaign.facade);

function starBanners(surround?: typeof frame) {
  const site = new T.Group(), relief = new T.Group();
  site.add(relief);
  const show = courtTrim(site, relief, campaign.facade, surround);
  const court = restoredCourt(new Set(crests), { ids: crests, finale: campaign.finale });
  return { site, show, court, cloth: () => site.getObjectByName("courtyard-pennants") as T.InstancedMesh };
}

// Flat area of each ink, with the tallest single triangle.
function drawing(mesh: T.Mesh) {
  const p = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color;
  const area = new Map<string, number>();
  let tallest = 0;
  for (let i = 0; i < p.count; i += 3) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap(k => [p.getX(i + k), p.getY(i + k)]);
    const ink = [c.getX(i), c.getY(i), c.getZ(i)].map(v => v.toFixed(4)).join();
    area.set(ink, (area.get(ink) ?? 0) + Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2);
    tallest = Math.max(tallest, Math.max(ay, by, cy) - Math.min(ay, by, cy));
  }
  mesh.geometry.computeBoundingBox();
  return { area, tallest, box: mesh.geometry.boundingBox! };
}

test("The star banners can bend, and still hang as the same flat drawing", () => {
  const plain = starBanners(frame), dressed = starBanners(frame);
  plain.show(plain.court, 1, true);
  dressed.show(dressed.court, 1, true, true);
  const before = drawing(plain.cloth()), after = drawing(dressed.cloth());
  assert.ok(before.tallest > 1.4);
  assert.ok(after.tallest < 0.2451, "tallest " + after.tallest);
  assert.deepEqual([...after.area.keys()].sort(), [...before.area.keys()].sort());
  for (const [ink, area] of before.area) assert.ok(Math.abs(after.area.get(ink)! - area) < 1e-5, ink);
  for (const k of ["x", "y"] as const) {
    assert.ok(Math.abs(after.box.min[k] - before.box.min[k]) < 1e-6);
    assert.ok(Math.abs(after.box.max[k] - before.box.max[k]) < 1e-6);
  }
});

test("The earlier view hangs the original cloth, and leaving releases the cut one", () => {
  const { show, court, cloth } = starBanners(frame);
  show(court, 1, true);
  const original = cloth().geometry;
  show(court, 2, true, true);
  const bent = cloth().geometry;
  assert.notEqual(bent, original);
  show(court, 3, true);
  assert.equal(cloth().geometry, original);
  show(court, 4, true, true);
  assert.equal(cloth().geometry, bent);
  let released = 0;
  bent.addEventListener("dispose", () => { released++; });
  show.dispose();
  assert.equal(cloth().geometry, original);
  assert.equal(released, 1);
});

test("The star banners hang from a still rail, and the widest gust leaves the seals clear", () => {
  const { site, show, court, cloth } = starBanners(frame);
  const wind = windField(site, level, "balanced");
  show(court, 1, true);
  wind.show(on, 5, false, 5);
  const fabric = cloth().material as T.Material;
  assert.equal(lean(fabric, 0), 0);
  assert.ok(lean(fabric, -0.075) < 0.002);
  const hem = lean(fabric, -1.96);
  // Less would not read from the middle of the courtyard.
  assert.ok(hem > 0.14 && hem < 0.2, "hem " + hem);
  // The left banner sways toward the seals. Its cloth is 0.47 wide each side.
  assert.ok(-frame.pier + 1.13 * (0.47 + 1.3 * hem) < -frame.half);
});

test("The star banners never swing closer to the wall than they hang", () => {
  const { site, show, court, cloth } = starBanners(frame);
  const wind = windField(site, level, "balanced");
  show(court, 1, true);
  wind.show(on, 5, false, 5);
  const shader = { uniforms: {}, vertexShader: "#include <begin_vertex>", fragmentShader: "" };
  (cloth().material as T.Material).onBeforeCompile(shader as never, undefined as never);
  const read = (pattern: RegExp) => pattern.exec(shader.vertexShader)!.slice(1).map(Number);
  // Between gusts the push turns back by this much, along the wind's bearing.
  const [ripple] = read(/push=([.\d]+)\*sin\(wave/), [share, flutter] = read(/push=push\*([.\d]+)\+([.\d]+)\*sin/);
  const [, outward] = read(/flexDir=vec2\(([.\d]+),([.\d]+)\)/), [lift] = read(/transformed\.z\+=\(.+\)\*([.\d]+)\*breeze\.y/);
  assert.ok(lift > outward * (ripple * share + flutter), "lift " + lift);
});

test("A banner earned under reduced motion hangs at full length", () => {
  const { show, court, cloth } = starBanners(frame);
  const held = { ids: crests, finale: campaign.finale };
  show(restoredCourt(new Set(crests.slice(0, 6)), held), 2, true);
  show(court, 2, true);
  const pose = new T.Matrix4(), size = new T.Vector3();
  assert.equal(cloth().count, 3);
  for (let i = 0; i < 3; i++) {
    cloth().getMatrixAt(i, pose);
    size.setFromMatrixScale(pose);
    assert.ok(Math.abs(size.x - size.y) < 1e-6);
  }
});

function pennant(material = new T.MeshBasicMaterial()) {
  const shape = new T.Shape([[0, -0.19], [0.7, -0.19], [0.56, 0], [0.7, 0.19], [0, 0.19]].map(([x, y]) => new T.Vector2(x, y)));
  return new T.Mesh(new T.ShapeGeometry(shape), material);
}

// At the origin a gust peaks every 4.586 seconds, first at 1.147.
const peak = 1.147 + 4.586, lull = peak + 2.293;

test("The tower flag stays on its pole, fills in a gust and sags as it passes", () => {
  const mesh = pennant(), flag = towerFlag(mesh, 0, 0);
  const fly = (air: number) => {
    flag.show(air);
    const p = mesh.geometry.attributes.position;
    let tip = 0, swing = 0, pinned = 0;
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) > 0.6) tip = Math.max(tip, p.getY(i));
      swing = Math.max(swing, Math.abs(p.getZ(i)));
      if (p.getX(i) < 1e-9) {
        pinned++;
        assert.ok(p.getZ(i) === 0 && Math.abs(p.getY(i)) < 0.1901);
      }
    }
    assert.ok(pinned >= 2);
    return { tip, swing };
  };
  const around = (t: number) => [-0.4, -0.2, 0, 0.2, 0.4].map(d => fly(t + d));
  const full = around(peak), slack = around(lull);
  assert.ok(Math.min(...full.map(f => f.tip)) > Math.max(...slack.map(f => f.tip)) + 0.02);
  assert.ok(Math.max(...full.map(f => f.swing)) > 1.5 * Math.max(...slack.map(f => f.swing)));
  assert.ok(Math.max(...full.map(f => f.swing)) < 0.2);
  // The wind blows toward +x and +z. A flag trails that way from its pole.
  const heading = new T.Vector3(1, 0, 0).applyEuler(mesh.rotation);
  assert.ok(heading.x > 0.7 && heading.z > 0.2);
});

test("A held flag does not move or upload, and it starts from the original outline", () => {
  const mesh = pennant(), original = mesh.geometry, flag = towerFlag(mesh, 0, 0);
  flag.show(0);
  assert.notEqual(mesh.geometry, original);
  const p = mesh.geometry.attributes.position as T.BufferAttribute;
  assert.ok(mesh.rotation.y === 0);
  assert.ok(Array.from({ length: p.count }, (_, i) => p.getZ(i)).every(z => z === 0));
  mesh.geometry.computeBoundingBox();
  original.computeBoundingBox();
  assert.ok(mesh.geometry.boundingBox!.max.distanceTo(original.boundingBox!.max) < 1e-6);
  assert.ok(mesh.geometry.boundingBox!.min.distanceTo(original.boundingBox!.min) < 1e-6);
  flag.show(peak);
  const pose = p.array.slice(), { version } = p;
  assert.ok(pose.some((v, i) => i % 3 === 2 && Math.abs(v) > 0.02), "The flag never moved");
  for (let i = 0; i < 4; i++) flag.show(peak);
  assert.equal(p.version, version);
  assert.deepEqual(p.array, pose);
  flag.show(undefined);
  assert.equal(mesh.geometry, original);
  flag.show(peak);
  assert.deepEqual(p.array, pose);
});

test("A second visit to Skykeep raises a fresh flag on the shared cloth", () => {
  const cloth = new T.MeshBasicMaterial();
  const plain = cloth.onBeforeCompile;
  let released = 0;
  for (let visit = 0; visit < 2; visit++) {
    const mesh = pennant(cloth), original = mesh.geometry, flag = towerFlag(mesh, 0, 0);
    flag.show(peak);
    assert.notEqual(mesh.geometry, original);
    mesh.geometry.addEventListener("dispose", () => { released++; });
    flag.dispose();
    assert.equal(mesh.geometry, original);
    assert.equal(released, visit + 1);
  }
  assert.equal(cloth.onBeforeCompile, plain);
});
