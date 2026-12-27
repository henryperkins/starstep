import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { gameImports } from "./test-imports.mjs";

// The real World and the real three.js draw the 16-crest campaign here. Only
// the graphics driver and the browser's canvases are stand-ins.
gameImports();

function driver() {
  const constants = new Map(), count = { links: 0 };
  const constant = (name) => constants.get(name) ?? (constants.set(name, 0x9000 + constants.size), constants.get(name));
  const calls = {
    getContextAttributes: () => ({ alpha: false }),
    getExtension: () => null,
    getSupportedExtensions: () => [],
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getParameter: (name) => name === constant("VERSION") ? "WebGL 2.0"
      : name === constant("VIEWPORT") || name === constant("SCISSOR_BOX") ? [0, 0, 64, 64]
      : name === constant("MAX_VIEWPORT_DIMS") ? [4096, 4096] : 4096,
    isContextLost: () => false,
    getError: () => 0,
    getProgramInfoLog: () => "",
    getShaderInfoLog: () => "",
    getShaderParameter: () => true,
    getProgramParameter: (_, name) => name === constant("LINK_STATUS") ? true : 0,
    checkFramebufferStatus: () => constant("FRAMEBUFFER_COMPLETE"),
    // A shader's name is not part of what it draws.
    shaderSource: (shader, code) => { shader.code = code.replace(/#define SHADER_NAME .*/, ""); },
    attachShader: (program, shader) => { program.code = (program.code ?? "") + shader.code; },
    linkProgram: () => { count.links++; },
  };
  const gl = new Proxy(calls, {
    get: (own, key) => typeof key !== "string" || key in own ? own[key]
      : /^[A-Z][A-Z0-9_]*$/.test(key) ? constant(key)
      : key.startsWith("create") ? () => ({}) : () => undefined,
  });
  return { gl, count };
}

function browser() {
  const wash = () => ({ addColorStop() {} });
  const pixels = (x, y, width, height) => ({ data: new Uint8ClampedArray(width * height * 4), width, height });
  const brush = (canvas) => new Proxy({
    canvas, getImageData: pixels, createImageData: (width, height) => pixels(0, 0, width, height),
    createLinearGradient: wash, createRadialGradient: wash, createConicGradient: wash,
    createPattern: () => ({ setTransform() {} }),
    measureText: () => ({ width: 10, actualBoundingBoxAscent: 6, actualBoundingBoxDescent: 2 }),
  }, { get: (own, key) => own[key] ?? (() => { canvas.blank = false; }) });
  const papers = [];
  const sheet = () => {
    const canvas = { width: 300, height: 150, style: {}, dataset: {}, addEventListener() {}, removeEventListener() {} };
    canvas.getContext = (_, options) => {
      canvas.inMemory ??= !!options?.willReadFrequently;
      return (canvas.brush ??= brush(canvas));
    };
    papers.push(canvas);
    return canvas;
  };
  const matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const location = { search: "", protocol: "http:" }, web = globalThis.fetch;
  const transform = { rotate: () => transform, scale: () => transform, translate: () => transform, multiply: () => transform };
  Object.assign(globalThis, {
    self: globalThis, location, matchMedia,
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    document: Object.assign(new EventTarget(), { createElement: sheet, createElementNS: sheet, visibilityState: "visible" }),
    DOMMatrix: function () { return transform; },
    Path2D: function () { return new Proxy({}, { get: () => () => {} }); },
    Image: class {
      width = 1024; height = 1024; naturalWidth = 1024; naturalHeight = 1024;
      async decode() {
        if (String(this.src).includes("blue-valley")) {
          this.width = this.naturalWidth = 2172;
          this.height = this.naturalHeight = 724;
        }
      }
      addEventListener() {}
    },
    fetch: async (url) => {
      const file = String(url).startsWith("/assets/") ? new URL("../../public" + url, import.meta.url)
        : String(url).startsWith("file:") ? new URL(url) : undefined;
      return file ? new Response(readFileSync(file)) : web(url);
    },
  });
  Object.assign(globalThis.window ??= {}, { location, matchMedia, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1 });
  return (gl) => {
    const events = new EventTarget();
    return Object.assign(sheet(), {
      clientWidth: 1280, clientHeight: 800, getContext: () => gl,
      addEventListener: (...on) => events.addEventListener(...on),
      removeEventListener: (...on) => events.removeEventListener(...on),
      // The graphics card restarts. Every canvas that lived on it is blank.
      reset() {
        for (const paper of papers) if (!paper.inMemory) paper.blank = true;
        events.dispatchEvent(new Event("webglcontextlost"));
        events.dispatchEvent(new Event("webglcontextrestored"));
      },
    });
  };
}

const { courseFixture } = await import("@/game/test-fixture");
const screen = browser();
const { World } = await import("@/game/render");
const { supplyBrushes } = await import("@/game/art/terrain");
const { formats } = await import("@/game/art/brush-queue");
const { productionHero } = await import("@/game/art/production-hero");
const { buildIntegratedContext, courseArtKits } = await import("@/game/content/integrated");
const { useScenery, sceneryDefaults } = await import("@/game/scenery");
const context = buildIntegratedContext();
globalThis.createImageBitmap = async () => ({ width: productionHero.width, height: productionHero.width, close() {} });

function open(school, onReady) {
  const { gl, count } = driver(), canvas = screen(gl);
  const world = new World(canvas, { random: () => 0.5, requested: "balanced", artKits: courseArtKits, school, onReady });
  useScenery.setState(sceneryDefaults(world.graphicsInfo().effective));
  // A worker paints the terrain during the title. Its pixels survive a restart.
  supplyBrushes(world.grad, new Map(Object.entries(formats).map(([name, [width, height]]) =>
    [name, { width, height, data: new Uint8ClampedArray(width * height * 4) }])));
  // Enter a course, wait for Pip and its artwork, and count the programs compiled.
  async function visit(course) {
    const before = count.links, { sim } = courseFixture(course, undefined, context);
    const art = { keep: "skykeep", clouds: "ringArt", ember: "emberArt", crown: "crownArt" }[course];
    const waiting = () => canvas.dataset.pipModel === "procedural" || (art && canvas.dataset[art] === "loading");
    const draw = () => {
      world.sync(sim, 1 / 60);
      world.render(sim);
    };
    world.load(sim);
    draw();
    // A busy computer can take a long time to decode the artwork.
    for (const late = Date.now() + 120_000; waiting() && Date.now() < late; await pause(5)) draw();
    assert.ok(!waiting(), "Pip or the course artwork did not load");
    assert.equal(canvas.dataset.pipModel, "production");
    if (art) assert.equal(canvas.dataset[art], "illustrated");
    for (let frame = 0; frame < 5; frame++) draw();
    return count.links - before;
  }
  // The canvases this course draws with that hold no paint. Camera cover draws
  // some materials through copies, and only the shader knows the contact shade.
  const blanks = () => {
    const found = new Set(), { properties } = world.renderer;
    world.levelRoot.traverse((object) => {
      for (const material of [object.material ?? []].flat()) {
        const uniforms = properties.has(material) ? properties.get(material).uniforms ?? {} : {};
        for (const map of [...Object.values(material), ...Object.values(uniforms).map(({ value }) => value)])
          if (map?.isTexture && map.image?.getContext && map.image.blank !== false) found.add(map.image);
      }
    });
    return [...found].map(({ width, height }) => width + "x" + height);
  };
  return { world, canvas, gl, visit, blanks, programs: () => world.renderer.info.programs };
}

test("a return to Skykeep compiles nothing, and its held programs never pile up", async (t) => {
  const { world, visit, programs } = open();
  t.after(() => world.dispose());
  assert.ok(await visit("keep") > 20, "The first visit compiles the court's programs");
  const live = [];
  for (const course of ["meadow", "clouds", "ember", "crown", "meadow", "clouds"]) {
    await visit(course);
    assert.equal(await visit("keep"), 0, "Programs compiled on the way back from " + course);
    live.push(programs().length);
  }
  // Four trips have seen every course. Nothing may pile up from there.
  assert.deepEqual(live.slice(4), [live[3], live[3]]);
});

test("the greeting spreads uploads of ready courtyard paint, and a Start can interrupt it", async t => {
  const { world, canvas } = open();
  t.after(() => world.dispose());
  const { sim, input } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  const { renderer } = world, init = renderer.initTexture;
  const compile = renderer.compile;
  t.mock.method(renderer, "compile", (root, ...args) => {
    if (root === world.levelRoot) assert.equal(canvas.dataset.skykeep, "illustrated");
    return compile.call(renderer, root, ...args);
  });
  const staged = [], seen = new Set();
  let frame = 0, waiting = 3;
  t.mock.method(renderer, "initTexture", map => {
    assert.equal(sim.mode, "title");
    assert.equal(canvas.dataset.skykeep, "illustrated");
    assert.ok(map.image?.width > 1, "a placeholder made it to the card");
    assert.ok(!seen.has(map), "an upload was repeated");
    seen.add(map);
    staged.push([frame, map]);
    init(map);
  });
  sim.mode = "title";
  const draw = () => {
    frame++;
    world.sync(sim, 1 / 60);
    const status = canvas.dataset.skykeep;
    const cold = world.garden?.shown && !world.openingPending && waiting > 0 && !world.linkedCourt;
    // Simulate three title submissions before the image decoder finishes.
    if (!world.openingPending && waiting > 0) {
      waiting--;
      canvas.dataset.skykeep = "loading";
    }
    world.render(sim);
    if (cold) {
      assert.ok(world.linkedCourt, "the decoder must not hold up the shader links");
      assert.equal(world.firstFrame, true, "linking must not enable Start");
      assert.equal(world.panorama, undefined, "a link-only visit should not build a second horizon");
    }
    canvas.dataset.skykeep = status;
  };
  world.load(sim);
  for (const late = Date.now() + 15_000; canvas.dataset.skykeep !== "illustrated" && Date.now() < late; await pause(10)) draw();
  assert.equal(canvas.dataset.skykeep, "illustrated");
  const get = name => world.levelRoot.getObjectByName(name).material.map;
  const print = get("courier-school-post");
  const rock = get("terrain-masonry");
  for (let i = 0; i < 100 && !(seen.has(print) && seen.has(rock)); i++) draw();
  assert.ok(seen.has(print) && seen.has(rock));
  const post = world.levelRoot.getObjectByName("courier-school-post");
  assert.ok(renderer.info.programs.some(p => p.cacheKey.endsWith(",pip-detail")),
    "the live materials for surfaces that yield to Pip are linked before Start");
  assert.ok(!post.material.customProgramCacheKey().startsWith("pip-"), "restore the original surface");
  assert.equal(renderer.properties.get(print).__version, print.version);
  assert.ok(staged[0][0] < staged.at(-1)[0]);
  for (const frame of new Set(staged.map(([n]) => n))) {
    assert.ok(staged.filter(([n]) => n === frame).length <= 2, "no burst of uploads on a fast driver");
  }
  const done = staged.length;
  sim.mode = "play";
  draw();
  assert.equal(staged.length, done);
  assert.equal(world.firstFrame, false);
  assert.equal(world.titleMaps, undefined);
  assert.equal(get("courier-school-post"), print);
  assert.equal(get("terrain-masonry"), rock);
  assert.ok(seen.has(world.valley), "the backdrop uses the staggered upload path");
  assert.equal(world.skyMat.uniforms.valleyInk.value, world.valley);
  const border = world.levelRoot.getObjectByName("courtyard-bluebells");
  assert.ok(border.visible && seen.has(border.material.map));
  assert.equal(border.material.map.name, "planting-prints");
  assert.ok(border.material.alphaTest > 0 && !border.material.transparent);
  assert.equal(border.geometry.attributes.uv.count, border.geometry.attributes.position.count);
  assert.ok(border.geometry.attributes.uv.array.every(v => v >= 0 && v <= 1));
  assert.ok(border.geometry.index.count / 3 < 2300, "bound the cutout batch");
  assert.equal(world.panorama?.group.visible ?? false, false, "do not draw a second village");
});

test("the garden stays on screen while a single courtyard submission enables the browser title", async t => {
  const draws = [], readyAt = [];
  const { world, canvas } = open(undefined, () => readyAt.push(draws.length));
  t.after(() => world.dispose());
  const { sim, input } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  sim.mode = "title";
  const render = world.renderer.render;
  t.mock.method(world.renderer, "render", (scene, lens) => {
    if (scene === world.scene) draws.push({
      garden: world.garden?.root.visible === true, court: world.levelRoot.visible, live: lens === world.camera,
    });
    return render.call(world.renderer, scene, lens);
  });
  world.load(sim);
  const greeting = () => {
    world.sync(sim, 1 / 60);
    const eye = world.camera.position.clone(), view = world.camera.projectionMatrix.clone();
    const player = { ...sim.player.pos }, time = sim.time;
    world.render(sim);
    assert.equal(sim.time, time);
    assert.deepEqual(sim.player.pos, player);
    assert.ok(world.camera.position.equals(eye) && world.camera.projectionMatrix.equals(view));
    assert.deepEqual(draws.at(-1), { garden: true, court: false, live: true });
  };
  greeting();
  assert.equal(readyAt.length, 0);
  // Both versions must be linking before the model decodes, even if the
  // illustrated court loads fast enough to skip its placeholder materials.
  const pipPrograms = () => world.renderer.info.programs
    .filter(p => p.cacheKey.endsWith(",pip-hems-v1")).map(p => p.id).sort((a, b) => a - b);
  const greetingPrograms = pipPrograms();
  assert.equal(greetingPrograms.length, 2, "Pip's body and expression should link during the greeting");
  for (const late = Date.now() + 15_000; !readyAt.length && Date.now() < late; await pause(10)) greeting();
  assert.equal(readyAt.length, 1);
  assert.deepEqual(draws[readyAt[0] - 1], { garden: false, court: true, live: false });
  assert.equal(world.firstFrame, false);
  assert.equal(world.titleMaps, undefined);
  for (let n = 0; n < 4; n++) greeting();
  assert.equal(draws.filter(d => d.court).length, 1);
  assert.equal(canvas.dataset.skykeep, "illustrated");
  sim.mode = "play";
  world.sync(sim, 1 / 60);
  world.render(sim);
  assert.deepEqual(draws.at(-1), { garden: false, court: true, live: true });
  assert.equal(readyAt.length, 1);
  assert.equal(canvas.dataset.pipModel, "production");
  assert.deepEqual(pipPrograms(), greetingPrograms, "the production courier should reuse both linked programs");
});

test("Courier School owns one live ferry, nine wells, a swinging bell and a persistent pair of flags", async t => {
  const school = { mask: 0, graduation: 10, bell: 10 };
  const { world, visit } = open(school);
  t.after(() => world.dispose());
  const { castleSupport } = await import("@/game/content/castle");
  await visit("keep");
  const root = world.levelRoot;
  const get = name => root.getObjectByName("courier-school-" + name);
  assert.equal(world.movers.length, 0);
  const shapes = root.children.filter(object => object.name.startsWith("courier-school-"));
  assert.equal(shapes.filter(object => object.name === "courier-school-ferry").length, 1);
  const finish = get("post").material;
  for (const mesh of shapes) assert.ok(mesh.material === finish, mesh.name);
  assert.equal(finish.map.name, "courier-prints");
  assert.equal(finish.map.image.width, 1024);
  assert.equal(finish.map.image.height, 1024);
  const bounds = mesh => {
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox.clone().translate(mesh.position);
  };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, a + " vs " + b);
  const frame = get("post");
  frame.onBeforeShadow();
  assert.ok(frame.geometry.drawRange.count > 0 && frame.geometry.drawRange.count < 500 * 3);
  frame.onAfterShadow();
  assert.equal(frame.geometry.drawRange.count, Infinity);
  const post = bounds(frame);
  near(post.max.y, 3.10);
  near(post.min.y, 0);
  near(post.max.x - post.min.x, 2.3);
  near(get("post").position.x, 22.8);
  near(get("post").position.z, 19.44);
  const { sim, tick, input } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  const render = () => world.sync(sim, 1 / 60);
  const ferry = get("ferry"), buf = ferry.geometry;
  let west = Infinity, east = -Infinity;
  sim.prefs.reducedMotion = true;
  for (let i = 0; i <= 540; i++) {
    tick([]);
    render();
    const actual = bounds(ferry), box = sim.colliders[castleSupport(86)];
    assert.equal(ferry.geometry, buf);
    for (const k of ["x", "y", "z"]) for (const side of ["min", "max"]) {
      near(actual[side][k], box[side + k.toUpperCase()]);
    }
    west = Math.min(west, ferry.position.x);
    east = Math.max(east, ferry.position.x);
  }
  near(west, 15.2);
  near(east, 21.6);
  const { uv, position, color } = get("medals").geometry.attributes;
  const initial = uv.array.slice();
  assert.equal(get("flags").visible, false);
  const printed = mask => {
    school.mask = mask;
    render();
    for (let i = 0; i < uv.count; i++) {
      const bit = 1 << Math.floor(9 * i / uv.count), gold = !!(mask & bit);
      const offset = uv.array[2 * i + 1] - initial[2 * i + 1];
      assert.ok(Math.abs(offset - (gold ? 7168 : 0)) <= 1);
      near(position.getZ(i), gold ? 0.008 : -0.015);
    }
  };
  printed(135);
  const version = uv.version;
  render();
  assert.equal(uv.version, version, "an unchanged board uploaded again");
  sim.prefs.reducedMotion = false;
  school.bell = 0.13;
  school.graduation = 0.82;
  printed(511);
  assert.ok(get("flags").visible && get("flags").scale.y < 1);
  assert.notEqual(get("bell").rotation.z, 0);
  assert.ok(get("glints").visible && color.array.some(c => c > 1));
  assert.ok(get("sparks").visible);
  const sparks = get("sparks").geometry.attributes.position;
  const rising = sparks.array.slice();
  school.graduation += 0.16;
  render();
  assert.notDeepEqual(sparks.array, rising);
  sim.prefs.reducedMotion = true;
  render();
  assert.equal(get("flags").scale.y, 1);
  assert.equal(get("bell").rotation.z, 0);
  assert.ok(!get("glints").visible && color.array.every(c => c === 1));
  assert.equal(get("sparks").visible, false);
  const still = sparks.version;
  render();
  assert.equal(sparks.version, still, "reduced motion should not upload any sparks");
  const retired = [];
  for (const mesh of shapes) mesh.geometry.addEventListener("dispose", () => retired.push(mesh.name));
  await visit("meadow");
  assert.equal(get("ferry"), undefined);
  assert.deepEqual(retired.sort(), shapes.map(mesh => mesh.name).sort());
  school.graduation = school.bell = 10;
  await visit("keep");
  assert.equal(get("post").material, finish);
  assert.notEqual(get("ferry").geometry, buf);
  assert.equal(get("ferry").geometry.attributes.position.array, buf.attributes.position.array);
  assert.equal(get("flags").visible, true);
  assert.equal(get("glints").visible, false);
  assert.equal(get("sparks").visible, false);
  assert.equal(get("bell").rotation.z, 0);
  assert.deepEqual(get("medals").geometry.attributes.uv.array, uv.array);
  school.mask = 0;
  render();
  assert.deepEqual(get("medals").geometry.attributes.uv.array, initial, "a visit mutated the blank template");
  assert.equal(get("flags").visible, false);
});

// A portal loads the court in the middle of a frame, and draws it at once.
test("a return shows the painted court from its first frame", async (t) => {
  const parse = GLTFLoader.prototype.parseAsync;
  let parsed;
  t.mock.method(GLTFLoader.prototype, "parseAsync", function (...args) { return (parsed = parse.apply(this, args)); });
  const { world, canvas, visit } = open();
  t.after(() => world.dispose());
  await visit("keep");
  // The second visit is the pause menu's Restart course.
  for (const visits of [["meadow"], ["meadow", "meadow"]]) {
    for (const course of visits) await visit(course);
    await parsed;
    await pause(0);
    world.load(courseFixture("keep", undefined, context).sim);
    assert.equal(canvas.dataset.skykeep, "illustrated", "after " + visits);
  }
});

test("a return initializes cold finishes before building the court and keeps warm finishes resident", async (t) => {
  const { world, gl, visit } = open();
  t.after(() => world.dispose());
  const live = new Set(), deleted = [], sent = new Map(), starts = new Map();
  let bound;
  gl.bindTexture = (target, texture) => { if (target === gl.TEXTURE_2D) bound = texture; };
  gl.texStorage2D = target => { if (target === gl.TEXTURE_2D) live.add(bound); };
  gl.texSubImage2D = (...upload) => sent.set(bound, { image: upload.at(-1), children: world.levelRoot.children.length });
  gl.deleteTexture = texture => { live.delete(texture); deleted.push(texture); };
  const { renderer } = world, init = renderer.initTexture;
  t.mock.method(renderer, "initTexture", map => {
    starts.set(map, world.levelRoot.children.length);
    init(map);
  });
  await visit("keep");
  await visit("clouds");
  const finishes = () => [...world.skykeepFinishes.values()].map(finish => finish.map).filter(Boolean);
  const kept = finishes();
  assert.ok(kept.length > 10);
  const handle = map => renderer.properties.get(map).__webglTexture;
  // The fake driver advertises no active samplers. Early initialization on
  // this first return must allocate and upload the still-cold textures.
  async function returnHome() {
    starts.clear();
    sent.clear();
    await visit("keep");
    const current = finishes();
    assert.equal(current.length, kept.length);
    for (const map of kept) {
      assert.ok(current.includes(map));
      assert.equal(starts.get(map), 0);
      assert.ok(handle(map) && live.has(handle(map)), "missing finish texture storage");
      assert.equal(renderer.properties.get(map).__version, map.version);
    }
  }
  await returnHome();
  const storage = kept.map(handle), disposals = [];
  assert.equal(new Set(storage).size, kept.length);
  for (const map of kept) {
    const upload = sent.get(handle(map));
    assert.equal(upload?.children, 0, "a cold upload missed the start of the return");
    assert.equal(upload.image, map.image);
    map.addEventListener("dispose", () => disposals.push(map));
  }
  const sprig = world.levelRoot.getObjectByName("west-leaves").material.map;
  init(sprig);
  const temporary = handle(sprig);
  assert.ok(live.has(temporary));
  await visit("clouds");
  assert.ok(!live.has(temporary), "the visit held on to its paving texture");
  assert.ok(storage.every(texture => live.has(texture)), "leaving the Keep released its finishes");
  await returnHome();
  assert.ok(kept.every((map, i) => handle(map) === storage[i] && !sent.has(storage[i])));
  assert.equal(disposals.length, 0);
  // Progress repaints the gate in place. Its new pixels still reach the card.
  const gate = world.levelRoot.getObjectByName("gate-clouds").material.map;
  const sign = handle(gate);
  assert.ok(storage.includes(sign));
  const { sim } = courseFixture("keep", undefined, context);
  for (const id of ["meadow-summit", "keep-courtyard", "keep-roof"]) sim.found.add(id);
  world.sync(sim, 1 / 60);
  renderer.initTexture(gate);
  assert.equal(sent.get(sign)?.image, gate.image);
  world.dispose();
  for (const [i, map] of kept.entries()) {
    assert.equal(disposals.filter(item => item === map).length, 1);
    assert.equal(deleted.filter(item => item === storage[i]).length, 1);
    assert.ok(!live.has(storage[i]));
  }
});

test("only a completed illustrated court keeps its ground uploads for the next visit", async t => {
  const { world, visit, canvas } = open();
  t.after(() => world.dispose());
  const { renderer } = world;
  const maps = () => world.levelRoot.children
    .filter(layer => layer.name.startsWith("terrain-"))
    .map(mesh => [mesh.name, mesh.material.map]);
  await visit("keep");
  const first = maps(), unique = new Set(first.map(([, map]) => map));
  assert.ok(unique.size >= 10 && unique.size < 20);
  const releases = [];
  for (const map of unique) {
    renderer.initTexture(map);
    map.addEventListener("dispose", () => releases.push(map));
  }
  const handles = [...unique].map(map => renderer.properties.get(map).__webglTexture);
  await visit("meadow");
  assert.equal(releases.length, 0, "departure dropped an illustrated ground upload");
  assert.ok(maps().every(([, map]) => !unique.has(map)), "a course borrowed the court's sampler");
  await visit("keep");
  const next = new Map(maps());
  for (const [name, original] of first) assert.equal(next.get(name), original, name);
  assert.equal(next.get("terrain-turf"), next.get("terrain-courtyard"));
  assert.equal(world.levelRoot.getObjectByName("meadow-paving").material.map, next.get("terrain-masonry"));
  for (const [i, map] of [...unique].entries()) {
    renderer.initTexture(map);
    assert.equal(renderer.properties.get(map).__webglTexture, handles[i]);
  }
  await visit("clouds");
  canvas.reset();
  await visit("keep");
  assert.ok(maps().every(([, map]) => !unique.has(map)), "a reset retained a stale sampler");
  const repainted = new Set(maps().map(([, map]) => map));
  const closed = [];
  for (const map of repainted) map.addEventListener("dispose", () => closed.push(map));
  await visit("clouds");
  assert.equal(closed.length, 0);
  world.dispose();
  assert.equal(closed.length, repainted.size);
  assert.deepEqual(new Set(closed), repainted);
});

test("every picture is painted on a return, even after the graphics card restarts", async (t) => {
  const { world, canvas, visit, blanks } = open();
  t.after(() => world.dispose());
  await visit("keep");
  await visit("clouds");
  await visit("keep");
  assert.deepEqual(blanks(), [], "on a return");
  const prior = world.finishMaps();
  assert.ok(prior.size > 10);
  await visit("clouds");
  canvas.reset();
  assert.equal(world.skykeepFinishes.size, 0);
  await visit("keep");
  assert.equal(world.finishMaps().size, prior.size);
  for (const map of world.finishMaps()) assert.ok(!prior.has(map));
  assert.deepEqual(blanks(), [], "after the graphics card restarts");
});

// A held program is found again by its key alone. If two courses gave one key
// to different shaders, the second would quietly be drawn with the first's.
test("courses that use the same program key use the same shader", async () => {
  const known = new Map(), clashes = [];
  for (const course of ["keep", "meadow", "clouds", "ember", "crown"]) {
    const { world, visit, programs } = open();
    await visit(course);
    for (const { cacheKey, program } of programs()) {
      // Three.js numbers a custom shader's sources, and never reuses a number.
      if (/^\d+,\d+,/.test(cacheKey)) continue;
      const other = known.get(cacheKey);
      if (!other) known.set(cacheKey, { code: program.code, course });
      else if (other.code !== program.code) clashes.push(`${other.course} and ${course}: ${cacheKey.slice(-70)}`);
    }
    world.dispose();
  }
  assert.ok(known.size > 40);
  assert.deepEqual(clashes, []);
});
