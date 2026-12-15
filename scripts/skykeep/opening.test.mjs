import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Resolve Vite's asset URLs and extensionless game imports in this test process.
// Decode the shipped Meshopt GLB and use the game's actual teardown path.
const hooks = registerHooks({
  resolve(id, context, next) {
    if (id.endsWith("?url")) {
      const url = new URL(id.slice(0, -4), context.parentURL).href;
      return {
        url: "data:text/javascript,export default " + JSON.stringify(url),
        shortCircuit: true,
      };
    }
    if (id.startsWith("@/")) id = new URL("../../src/" + id.slice(2) + ".ts", import.meta.url).href;
    if (id.startsWith(".") && existsSync(new URL(id + ".ts", context.parentURL))) id += ".ts";
    return next(id, context);
  },
});
const { mountOpening } = await import("../../src/game/art/skykeep-opening.ts");
const { CameraCover } = await import("../../src/game/camera-cover.ts");
const { World } = await import("../../src/game/render.ts");
hooks.deregister();

function courtyard(t, fault, ramp = new T.Texture()) {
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
  const gradient = () => ({ addColorStop() {} });
  const ctx = new Proxy(
    { createLinearGradient: gradient, createRadialGradient: gradient },
    {
      get: (obj, key) => obj[key] ?? (() => {}),
    },
  );
  globalThis.Path2D = class {};
  globalThis.document = {
    createElement: () => ({
      getContext() {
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
  const handle = mountOpening(root, ramp, canvas, (parts) => cover.add(...parts));
  assert.equal(canvas.dataset.skykeep, "loading");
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
    fallback,
    canvas,
    state,
    handle,
    cover,
    intact,
    released,
    teardown,
    parsed,
    resume,
    requests: () => [fetchSpy.mock.callCount(), decodes],
    original,
    count,
    warnings,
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
    lastMap = c.lawn.material.map;
    c.teardown();
  });
  await visit("failed install", "paving", ramp, [1, 2], "fallback");
  await visit("retry", "", ramp, [1, 2]);
  await visit("same world", "", ramp, [0, 0]);
  await visit("new renderer", "", new T.Texture(), [1, 2]);
});
