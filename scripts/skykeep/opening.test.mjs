import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { gameImports } from "./test-imports.mjs";

// Decode the shipped Meshopt GLB and use the game's actual teardown path.
const hooks = gameImports();
const { approachSkykeep, mountOpening } = await import("../../src/game/art/skykeep-opening.ts");
const { forgetPaintings } = await import("../../src/game/art/skykeep-paint.ts");
const { shadeSurfaces } = await import("../../src/game/art/surface-shading.ts");
const { LEVELS } = await import("../../src/game/levels.ts");
const { CameraCover } = await import("../../src/game/camera-cover.ts");
const { HeldPrograms } = await import("../../src/game/held-programs.ts");
const { World } = await import("../../src/game/render.ts");
hooks.deregister();

function courtyard(t, fault, ramp = new T.Texture(), prepare = false) {
  const root = new T.Group();
  const canvas = { dataset: {} };
  const surface = (name) => {
    const material = new T.MeshToonMaterial({ map: new T.Texture(), gradientMap: ramp });
    const mesh = new T.Mesh(new T.PlaneGeometry(), material);
    mesh.name = name;
    mesh.castShadow = true;
    root.add(mesh);
    return mesh;
  };
  const lawn = surface("terrain-courtyard");
  const wall = surface(fault === "missing wall" ? "missing" : "terrain-masonry");
  const turf = fault === "castle" ? surface("terrain-turf") : undefined;
  const fallback = ["basin-fallback", "fountain-inlay", "fountain-ripples"].map((name) => {
    const item = new T.Group();
    item.name = name;
    root.add(item);
    return item;
  });
  fallback[1].visible = false; // An already hidden layer must stay hidden on failure.
  const original = [lawn.material.map, wall.material.map, lawn.geometry];
  const before = [
    lawn.material,
    wall.material,
    lawn.material.onBeforeCompile,
    lawn.material.customProgramCacheKey,
  ];
  const tint = wall.material.color.getHex();
  const parsed = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const basin = [];
  let decoded;
  const planes = new Set();
  const setAttribute = T.BufferGeometry.prototype.setAttribute;
  t.mock.method(T.BufferGeometry.prototype, "setAttribute", function (...args) {
    if (this instanceof T.PlaneGeometry) planes.add(this);
    return setAttribute.apply(this, args);
  });
  const textures = new Set();
  const disposals = new Map();
  const count = (r) => disposals.get(r) ?? 0;
  for (const type of [T.Texture, T.BufferGeometry, T.Material]) {
    const dispose = type.prototype.dispose;
    t.mock.method(type.prototype, "dispose", function () {
      disposals.set(this, count(this) + 1);
      dispose.call(this);
    });
  }
  const update = Object.getOwnPropertyDescriptor(T.Texture.prototype, "needsUpdate").set;
  t.mock.setter(T.Texture.prototype, "needsUpdate", function (value) {
    if (this.image) textures.add(this);
    update.call(this, value);
  });

  // Only the browser boundaries are simulated. Painting, geometry, shader
  // installation, validation, disposal and scene attachment run as shipped.
  if (fault === "retirement")
    original[0].addEventListener("dispose", () => {
      throw Error("Listener failed");
    });
  if (fault === "tint") {
    const set = T.Color.prototype.set;
    t.mock.method(T.Color.prototype, "set", function (...args) {
      if (args[0] === 0xf3f5fa) throw Error("Tint failed");
      return set.apply(this, args);
    });
  }
  let paintingPool = false;
  let washes = 0;
  const gradient = () => ({ addColorStop() {} });
  const ctx = new Proxy(
    { createLinearGradient: gradient, createRadialGradient: () => (washes++, gradient()) },
    {
      get: (obj, key) => obj[key] ?? (() => {}),
    },
  );
  globalThis.Path2D = class {};
  let brushes = 0;
  globalThis.document = {
    createElement: () => ({
      getContext(_, options) {
        brushes++;
        if (!("options" in this)) this.options = options;
        if (this.width === 1152 && fault === "paving") return null;
        if (this.width === 768) {
          paintingPool = true;
          if (fault === "spring") return null;
        }
        if (paintingPool && this.width === 512 && fault === "foam") return null;
        return ctx;
      },
    }),
  };
  let decodes = 0;
  globalThis.Image = class {
    naturalWidth = 1024;
    naturalHeight = 1024;
    async decode() {
      decodes++;
      if (!this.src.endsWith("stonework.webp")) return;
      if (fault === "early decode") throw Error("Image failed during download");
      if (fault === "late image") await resume.promise;
      if (fault === "decode") {
        await parsed.promise;
        throw Error("Decode failed during parse");
      }
    }
  };
  t.after(() => {
    delete globalThis.document;
    delete globalThis.Image;
    delete globalThis.Path2D;
  });
  let download;
  const fetchSpy = t.mock.method(globalThis, "fetch", async (url, { signal }) => {
    download = signal;
    if (fault === "network") return new Response(null, { status: 503 });
    const response = new Response(readFileSync(new URL(url)));
    if (fault !== "early decode") return response;
    return {
      ok: true,
      async arrayBuffer() {
        await resume.promise;
        return response.arrayBuffer();
      },
    };
  });
  const parse = GLTFLoader.prototype.parseAsync;
  const parseSpy = t.mock.method(GLTFLoader.prototype, "parseAsync", async function (...args) {
    const result = await parse.apply(this, args);
    decoded = result.scene;
    for (const part of result.scene.children) basin.push(part.geometry, part.material);
    if (fault === "invalid basin") result.scene.children[0].position.y += 1;
    parsed.resolve();
    if (fault === "late parse" || fault === "decode") await resume.promise;
    return result;
  });
  if (fault === "attach")
    t.mock.method(root, "add", () => {
      throw Error("Attachment refused");
    });
  if (fault === "after attach")
    root.addEventListener("childadded", () => {
      throw Error("Listener failed");
    });
  if (fault === "switch")
    root.addEventListener("childadded", () => {
      handle.dispose();
      canvas.dataset.skykeep = "successor";
    });
  const warnings = t.mock.method(console, "warn", () => {});
  const cover = new CameraCover();
  if (fault === "covered wall") cover.add(wall);
  const temporary = [], finishes = new Map();
  if (fault === "retire placeholders" || fault === "keep placeholders") {
    for (let i = 0; i < 4; i++) {
      const mesh = surface("placeholder-" + i);
      if (i < 2) fallback[0].add(mesh);
      else {
        fallback[i - 1].removeFromParent();
        mesh.name = fallback[i - 1].name;
        fallback[i - 1] = mesh;
        finishes.set(mesh.name, mesh.material);
      }
      cover.add(mesh);
      temporary.push(mesh);
    }
    if (fault === "keep placeholders") wall.name = "missing";
  }
  const fakeWorld = Object.assign(Object.create(World.prototype), {
    courtTiles: new Map(),
    cover, skykeepFinishes: finishes, grad: ramp, mats: new Map(), paintCache: new Map(),
    held: new HeldPrograms(), levelRoot: root, renderer: { properties: new WeakMap(), info: { programs: [] } },
  });
  const enter = () => mountOpening(root, ramp, canvas, (parts) => cover.add(...parts),
    temporary.length ? (layers, ground) => {
      assert.equal(ground, lawn.material);
      fakeWorld.retireOpening(layers, ground);
    } : undefined, undefined, !!turf);
  const leaveTitle = prepare ? approachSkykeep(ramp) : null;
  let handle = prepare ? undefined : enter();
  assert.equal(canvas.dataset.skykeep, prepare ? undefined : "loading");
  const state = () => canvas.dataset.skykeep;
  function intact() {
    assert.ok(!root.getObjectByName("skykeep-spring"), "orphaned scene");
    assert.deepEqual(
      fallback.map((item) => item.visible),
      [true, false, true],
    );
    assert.ok(lawn.material.map === original[0], "lawn map replaced");
    assert.ok(wall.material.map === original[1], "masonry map replaced");
    assert.ok(lawn.geometry === original[2], "lawn geometry replaced");
    assert.ok(lawn.material === before[0] && wall.material === before[1]);
    assert.equal(lawn.material.onBeforeCompile, before[2]);
    assert.equal(lawn.material.customProgramCacheKey, before[3]);
    assert.equal(wall.material.color.getHex(), tint);
    assert.equal(lawn.castShadow, true);
    assert.deepEqual(original.map(count), [0, 0, 0]);
    assert.equal(count(ramp), 0);
  }
  function released() {
    if (fault === "early decode") {
      assert.ok(download.aborted);
      assert.equal(parseSpy.mock.callCount(), 0);
    } else if (fault !== "network") assert.equal(basin.length, 6);
    for (const geometry of planes) assert.equal(count(geometry), 1, "replacement plane");
    decoded?.traverse((object) => {
      if (!(object instanceof T.Mesh)) return;
      assert.equal(count(object.geometry), 1, object.name + " geometry");
      assert.equal(count(object.material), 1, object.name + " material");
    });
    for (const r of [...basin, ...textures]) assert.equal(count(r), 1, "unreleased " + r.type);
    for (const n of disposals.values()) assert.equal(n, 1, "duplicate disposal");
    assert.equal(count(ramp), 0);
  }
  function teardown() {
    cover.clear();
    handle.dispose();
    handle.dispose();
    World.prototype.disposeTree.call({ sharedResources: () => new Set([ramp]) }, root);
    released();
    assert.deepEqual(original.map(count), [1, 1, 1]);
  }
  return {
    root,
    lawn,
    wall,
    turf,
    fallback,
    canvas,
    state,
    get handle() { return handle; },
    enter() { handle = enter(); },
    leaveTitle,
    cover,
    intact,
    released,
    teardown,
    parsed,
    resume,
    requests: () => [fetchSpy.mock.callCount(), decodes],
    brushes: () => brushes, washes: () => washes, textures,
    original,
    count,
    warnings, temporary, finishes,
  };
}

for (const fault of [
  "missing wall",
  "paving",
  "spring",
  "foam",
  "attach",
  "after attach",
  "invalid basin",
  "network",
  "early decode",
  "decode",
  "tint",
]) {
  test(
    "failed opening keeps the full courtyard and releases staged resources: " + fault,
    async (t) => {
      const c = courtyard(t, fault);
      await t.waitFor(() => assert.equal(c.state(), "fallback"));
      c.resume.resolve();
      await setImmediate();
      assert.equal(c.warnings.mock.callCount(), 1);
      c.intact();
      c.released();
      assert.equal(c.cover.surfaces.length, 0);
      c.teardown();
    },
  );
}

for (const fault of ["late image", "late parse"]) {
  test(
    "course switch during a " + fault + " releases the basin and preserves the successor",
    async (t) => {
      const c = courtyard(t, fault);
      await c.parsed.promise;
      await setImmediate();
      c.handle.dispose();
      assert.equal(c.state(), undefined);
      c.canvas.dataset.skykeep = "successor";
      if (fault === "late image") c.released();
      c.resume.resolve();
      await setImmediate();
      c.intact();
      c.released();
      c.handle.dispose();
      assert.equal(c.state(), "successor");
      assert.equal(c.warnings.mock.callCount(), 0);
      c.teardown();
    },
  );
}

test("a prepared opening is already illustrated on the first live frame and has one owner", async t => {
  const visit = courtyard(t, "", new T.Texture(), true);
  await visit.parsed.promise;
  await setImmediate();
  visit.intact();
  visit.enter();
  assert.equal(visit.state(), "illustrated");
  visit.leaveTitle();
  assert.deepEqual(visit.requests(), [1, 2]);
  assert.ok(visit.root.getObjectByName("skykeep-spring"));
  assert.deepEqual(visit.original.map(visit.count), [1, 1, 1]);
  assert.equal(visit.warnings.mock.callCount(), 0);
  visit.teardown();
});

for (const fault of ["", "late image", "late parse"]) {
  test("leaving a prepared title releases the basin exactly once · " + (fault || "ready"), async t => {
    const visit = courtyard(t, fault, new T.Texture(), true);
    await visit.parsed.promise;
    await setImmediate();
    visit.leaveTitle();
    visit.leaveTitle();
    visit.resume.resolve();
    await setImmediate();
    visit.intact();
    visit.released();
    assert.equal(visit.state(), undefined);
    assert.deepEqual(visit.requests(), [1, 2]);
    assert.equal(visit.warnings.mock.callCount(), 0);
  });
}

test("a course switch at attachment leaves neither a stale scene nor a stale marker", async (t) => {
  const c = courtyard(t, "switch");
  await t.waitFor(() => assert.notEqual(c.state(), "loading"));
  assert.equal(c.state(), "successor");
  c.intact();
  c.released();
  c.teardown();
});

test("an old texture's disposal listener cannot invalidate a committed illustration", async (t) => {
  const c = courtyard(t, "retirement");
  await t.waitFor(() => assert.notEqual(c.state(), "loading"));
  assert.equal(c.state(), "illustrated");
  assert.deepEqual(c.original.map(c.count), [1, 1, 1]);
  assert.ok(c.root.getObjectByName("skykeep-spring"));
  assert.equal(c.warnings.mock.callCount(), 1);
  c.teardown();
});

test("the castle's extra grass takes the lawn's painting, without its shape or the shadow round the spring", async (t) => {
  const c = courtyard(t, "castle");
  const { geometry, material } = c.turf, wash = material.map;
  await t.waitFor(() => assert.equal(c.state(), "illustrated"));
  assert.equal(c.warnings.mock.callCount(), 0);
  assert.ok(material.map === c.lawn.material.map && c.turf.geometry === geometry);
  assert.deepEqual([wash, material.map].map(c.count), [1, 0]);
  const [lawn, turf] = [c.lawn.material, material].map(({ onBeforeCompile }) => {
    const shader = { uniforms: {}, vertexShader: "", fragmentShader: "#include <map_fragment>" };
    onBeforeCompile(shader);
    return shader;
  });
  assert.ok(lawn.uniforms.contactMap && !turf.uniforms.contactMap);
  assert.ok(turf.fragmentShader.includes("diffuseColor.rgb = mix(blade"));
  assert.notEqual(c.lawn.material.customProgramCacheKey(), material.customProgramCacheKey());
  c.teardown();
});

test("flowering borders frame the gate paths and approach without covering the landing strips", async t => {
  const c = courtyard(t, "castle");
  t.after(c.teardown);
  await t.waitFor(() => assert.equal(c.state(), "illustrated"));
  const mesh = c.root.getObjectByName("courtyard-plants");
  assert.ok(!mesh.castShadow && mesh.receiveShadow);
  const pos = mesh.geometry.attributes.position;
  const banks = [0, 0];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y < 0.2) continue;
    if (z < -9 && z > -12 && Math.abs(x) < 10) {
      for (const centre of [-8, 0, 8]) assert.ok(Math.abs(centre - x) > 0.98, `gate at ${centre} blocked`);
      if (Math.abs(x) > 2.5 && Math.abs(x) < 3.9 && y > 0.4) banks[Number(x > 0)]++;
    }
    if (z > 14) assert.ok(Math.abs(x) > 0.91, "the tall planting intrudes on the approach");
  }
  assert.ok(banks.every(n => n > 60), "the flowering banks should reach both sides of Ring Isles");
  assert.ok(pos.count / 3 < 13000, "crowded the planting batch");

  // Each dog rose has five gold facets meeting at the pollen tip. Measure
  // its direction from their rim to catch beds that all face the same way.
  const { color } = mesh.geometry.attributes;
  const heads = new Map();
  const point = i => new T.Vector3().fromBufferAttribute(pos, i);
  for (let i = 0; i < pos.count; i += 3) {
    if (color.getX(i) <= 0.8 || color.getY(i) >= 0.7 || color.getZ(i) >= 0.05) continue;
    const tip = point(i + 2), key = tip.toArray().join(",");
    if (!heads.has(key)) heads.set(key, { tip, rim: [] });
    heads.get(key).rim.push(point(i), point(i + 1));
  }
  assert.equal(heads.size, 99);
  const tilt = new Set(), facing = new Set();
  for (const { tip, rim } of heads.values()) {
    assert.equal(rim.length, 10);
    const centre = rim.reduce((sum, p) => sum.add(p), new T.Vector3()).divideScalar(rim.length);
    const axis = tip.clone().sub(centre).normalize();
    tilt.add(Math.round(axis.y * 10));
    facing.add(Math.round(Math.atan2(axis.x, axis.z) * 10));
    for (const coin of LEVELS.keep.coins) assert.ok(Math.hypot(coin.x - tip.x, coin.z - tip.z) > 1);
  }
  assert.ok(tilt.size >= 4 && facing.size >= 10, "flowers should look up and out at different angles");
});

test("a complete opening replaces both surfaces, animates and releases shared resources once", async (t) => {
  const c = courtyard(t);
  await t.waitFor(() => assert.equal(c.state(), "illustrated"));
  assert.equal(c.warnings.mock.callCount(), 0);
  assert.ok(c.lawn.material.map !== c.original[0] && c.wall.material.map !== c.original[1]);
  assert.ok(c.lawn.geometry !== c.original[2]);
  assert.deepEqual(c.original.map(c.count), [1, 1, 1]);
  assert.deepEqual(
    c.fallback.map((item) => item.visible),
    [false, false, false],
  );
  const spring = c.root.getObjectByName("skykeep-spring");
  const current = spring.getObjectByName("spring-reflection");
  assert.ok(spring.getObjectByName("meadow-paving").material.map === c.wall.material.map);
  assert.equal(c.count(c.wall.material.map), 0);
  const original = current.material;
  c.cover.update(new T.PerspectiveCamera(), null);
  assert.ok(current.material !== original, "the spring is missing from camera cover");
  c.cover.restore();
  assert.ok(current.material === original);
  const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
  c.lawn.material.onBeforeCompile(shader);
  assert.ok(shader.uniforms.contactMap.value instanceof T.Texture);
  assert.equal(c.count(shader.uniforms.contactMap.value), 0);
  c.handle.sync(1);
  assert.notEqual(current.rotation.y, 0);
  c.teardown();
  assert.equal(c.state(), undefined);
});

test("an illustrated wall keeps its existing camera-cover material and render order", async (t) => {
  const c = courtyard(t, "covered wall");
  const camera = new T.PerspectiveCamera();
  const source = c.wall.material;
  c.cover.update(camera, null);
  const variant = c.wall.material;
  c.cover.restore();
  assert.ok(variant !== source);
  await t.waitFor(() => assert.equal(c.state(), "illustrated"));
  c.cover.update(camera, null);
  assert.ok(c.wall.material === variant, "the wall acquired a new render ordering ID");
  assert.ok(variant.map === source.map && variant.map !== c.original[1]);
  assert.ok(variant.color.equals(source.color));
  c.cover.restore();
  assert.ok(c.wall.material === source);
  c.teardown();
});

test("a return reuses only confirmed source data, with new GPU owners each visit", async (t) => {
  const ramp = new T.Texture();
  let lastMap;
  const visit = (name, fault, owner, expected, state = "illustrated") => t.test(name, async (sub) => {
    const c = courtyard(sub, fault, owner);
    await sub.waitFor(() => assert.equal(c.state(), state));
    assert.deepEqual(c.requests(), expected);
    assert.notEqual(c.lawn.material.map, lastMap);
    if (name === "same world") assert.equal(c.lawn.material.map.image, lastMap.image);
    if (name === "new renderer") assert.notEqual(c.lawn.material.map.image, lastMap.image);
    lastMap = c.lawn.material.map;
    c.teardown();
  });
  await visit("failed install", "paving", ramp, [1, 2], "fallback");
  await visit("retry", "", ramp, [1, 2]);
  await visit("same world", "", ramp, [0, 0]);
  await visit("new renderer", "", new T.Texture(), [1, 2]);
});

test("a return paints nothing again and lays the same paving", async (t) => {
  const ramp = new T.Texture();
  let laid, previous, priorShade;
  const visit = (name, repaint) => t.test(name, async (sub) => {
    const paths = sub.mock.method(T.CatmullRomCurve3.prototype, "getLength");
    const c = courtyard(sub, "", ramp);
    await sub.waitFor(() => assert.equal(c.state(), "illustrated"));
    const parts = ["meadow-paving", "west-leaves", "courtyard-plants"].map(part => c.root.getObjectByName(part));
    const paving = parts.map(part => part.geometry.toJSON().data);
    assert.deepEqual(paving, laid ?? paving);
    laid = paving;
    const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
    c.lawn.material.onBeforeCompile(shader);
    const shade = shader.uniforms.contactMap.value;
    // Only the first context request selects the backing store. These two
    // paintings feed fresh WebGL textures on each trip home.
    assert.equal(shade.image.options?.willReadFrequently, true, "lawn contact map");
    assert.equal(parts[1].material.map.image.options?.willReadFrequently, true, "west leaves");
    assert.equal(paths.mock.callCount() > 0, repaint, "the west path is laid only when the lawn is painted");
    if (repaint) {
      assert.ok(c.brushes() > 0);
      assert.ok(c.washes() > 150, "the lawn lost the shade around its paving");
    } else assert.equal(c.brushes(), 0);
    if (previous) {
      for (const [i, part] of parts.entries()) {
        const prior = previous[i];
        assert.notEqual(part.material, prior.material);
        assert.notEqual(part.geometry, prior.geometry);
        for (const attr of ["position", "normal", "uv"]) {
          assert.equal(part.geometry.attributes[attr].array === prior.geometry.attributes[attr].array, !repaint, part.name);
        }
        assert.notEqual(part.geometry.attributes.color.array, prior.geometry.attributes.color.array);
      }
      assert.notEqual(parts[1].material.map, previous[1].material.map);
      assert.equal(parts[1].material.map.image === previous[1].material.map.image, !repaint);
      assert.notEqual(shade, priorShade);
      assert.equal(shade.image === priorShade.image, !repaint);
    }
    const counts = () => parts.slice(0, 2).map(part => part.geometry.drawRange.count);
    const short = counts();
    c.handle.sync(1, 0, true);
    const full = counts();
    assert.ok(full.every((n, i) => n > short[i] && n === parts[i].geometry.attributes.position.count));
    c.handle.sync(2, 0, false);
    assert.deepEqual(counts(), short);
    if (previous) assert.deepEqual(previous.slice(0, 2).map(part => part.geometry.drawRange.count), full);
    c.handle.sync(3, 0, true);
    // High quality darkens the paving and plants in place. A fresh visit starts unshaded.
    shadeSurfaces(c.root, LEVELS.keep, { contacts: true, filtering: 4 });
    for (const i of [0, 2]) assert.ok(parts[i].geometry.attributes.color.version > 0);
    previous = parts;
    priorShade = shade;
    c.teardown();
  });
  await visit("first visit", true);
  await visit("return", false);
  forgetPaintings(ramp);
  await visit("after the contact painting is lost", true);
});

for (const [fault, installed] of [["retire placeholders", true], ["keep placeholders", false]]) {
  test("Skykeep opening · " + fault + (installed ? " on successful install" : " on failure"), async t => {
    const game = courtyard(t, fault);
    const variants = game.cover.surfaces.map(s => s.variant);
    await t.waitFor(() => assert.notEqual(game.state(), "loading"));
    assert.equal(game.state(), installed ? "illustrated" : "fallback");
    const retired = game.temporary.flatMap(mesh => [mesh.geometry, mesh.material, mesh.material.map]);
    retired.push(...variants);
    assert.equal(retired.length, 16);
    for (const mesh of game.temporary) {
      assert.equal(game.root.getObjectById(mesh.id) === mesh, !installed);
      assert.equal(game.cover.surfaces.some(s => s.mesh === mesh), !installed);
    }
    assert.equal(game.finishes.size, installed ? 0 : 2);
    for (const item of retired) assert.equal(game.count(item), Number(installed));
    game.teardown();
    for (const item of retired) assert.equal(game.count(item), 1);
  });
}

test("retiring one camera cover leaves the shared variant alive for the other surface", () => {
  const cover = new CameraCover(), camera = new T.PerspectiveCamera();
  const material = new T.MeshToonMaterial();
  const a = new T.Mesh(new T.PlaneGeometry(), material), b = new T.Mesh(new T.PlaneGeometry(), material);
  cover.add(a, b);
  cover.update(camera, null);
  const held = b.material;
  assert.equal(a.material, held);
  assert.notEqual(held, material);
  let released = 0;
  held.addEventListener("dispose", () => released++);
  cover.remove([a]);
  assert.equal(a.material, material);
  assert.equal(b.material, held);
  assert.equal(released, 0);
  cover.restore();
  cover.update(camera, null);
  assert.equal(b.material, held);
  cover.remove([b]);
  cover.clear();
  assert.equal(released, 1);
  assert.equal(b.material, material);
});

test("a painted return releases only the already compiled fallback program on the same ground material", () => {
  for (const compiled of [true, false]) {
    const ground = new T.MeshToonMaterial({ map: new T.Texture() });
    const properties = new WeakMap();
    if (compiled) properties.set(ground, {});
    let programs = 0, textures = 0;
    ground.addEventListener("dispose", () => { properties.delete(ground); programs++; });
    ground.map.addEventListener("dispose", () => textures++);
    const world = Object.assign(Object.create(World.prototype), {
      courtTiles: new Map(),
      held: new HeldPrograms(), levelRoot: new T.Group(),
      cover: new CameraCover(), renderer: { properties, info: { programs: [] } },
    });
    world.retireOpening([], ground);
    assert.equal(properties.has(ground), false);
    assert.equal(programs, Number(compiled));
    assert.equal(textures, 0);
  }
});

test("the painted court holds the temporary lawn's program before releasing it", () => {
  const order = [];
  const ground = new T.MeshToonMaterial();
  ground.addEventListener("dispose", () => order.push("lawn released"));
  const world = Object.assign(Object.create(World.prototype), {
    courtTiles: new Map(),
    held: { hold: () => order.push("held") }, levelRoot: new T.Group(),
    cover: new CameraCover(), renderer: { properties: new WeakMap([[ground, {}]]) },
  });
  world.retireOpening([], ground);
  assert.deepEqual(order, ["held", "lawn released"]);
});

test("leaving the court holds its programs before disposal, another course does not, and closing returns them", () => {
  const order = [];
  const glow = new T.ShaderMaterial(), paint = new T.MeshToonMaterial();
  for (const [name, material] of Object.entries({ glow, paint })) material.addEventListener("dispose", () => order.push(name));
  const held = {
    hold(renderer, court) { order.push("hold " + court.children.length); assert.equal(renderer, world.renderer); },
    materials: () => [glow],
    release() { order.push("release"); },
  };
  const world = Object.assign(Object.create(World.prototype), {
    courtTiles: new Map(), stagedPrints: new Set([new T.Texture()]),
    held, disposed: false, levelRoot: new T.Group(), scene: new T.Scene(), cover: new CameraCover(),
    skykeep: { dispose() {} }, skykeepFinishes: new Map(), grad: new T.Texture(), mats: new Map(), paintCache: new Map(),
    hero: new T.Group(), initialPaint: { base: [], finish: [] }, furnace: {}, moltenPool: {},
    releaseTitle() {},
    renderer: { domElement: { dataset: {}, removeEventListener() {} }, resetState() { order.push("reset"); }, dispose() {} },
  });
  const visit = () => world.levelRoot.add(...[glow, paint].map(m => new T.Mesh(new T.PlaneGeometry(), m)));
  visit();
  world.disposeLevel();
  assert.equal(world.stagedPrints.size, 0);
  assert.deepEqual(order.splice(0), ["hold 2", "paint"]);
  visit(); // Another course. The court is gone and its shader stays.
  world.disposeLevel();
  assert.deepEqual(order.splice(0), ["paint"]);
  world.skykeep = { dispose() {} };
  visit();
  world.dispose();
  assert.deepEqual(order, ["paint", "glow", "release", "reset"]);
});
