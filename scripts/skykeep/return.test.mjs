import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { gameImports } from "./test-imports.mjs";

// The real World and the real three.js draw the 16-crest campaign here. Only
// the graphics driver and the browser's canvases are stand-ins.
gameImports();
registerHooks({
  load(url, context, next) {
    const result = next(url, context);
    if (!url.endsWith("/src/game/comparison.ts")) return result;
    const source = String(result.source).replace("import.meta.env?.VITE_STARSTEP_ENTRY", '"integrated"');
    assert.notEqual(source, String(result.source), "The integrated game was not switched on");
    return { ...result, source };
  },
});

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
    Image: class { width = 1024; height = 1024; naturalWidth = 1024; naturalHeight = 1024; async decode() {} addEventListener() {} },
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

const { courseFixture } = await import("@/game/m2-test-fixture");
const screen = browser();
const { World } = await import("@/game/render");
const { supplyBrushes } = await import("@/game/art/terrain");
const { formats } = await import("@/game/art/brush-queue");
const { productionHero } = await import("@/game/art/production-hero");
const { buildIntegratedContext, reviewArtKits } = await import("@/game/content/review-context");
const { useScenery, sceneryDefaults } = await import("@/game/scenery");
const context = buildIntegratedContext();
globalThis.createImageBitmap = async () => ({ width: productionHero.width, height: productionHero.width, close() {} });

function open() {
  const { gl, count } = driver(), canvas = screen(gl);
  const world = new World(canvas, { random: () => 0.5, requested: "balanced", art: "stage7", studyPip: true, artKits: reviewArtKits });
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

// The card is slow to copy these. The first draw waits for it if they go late.
test("a return sends the kept pictures to the card before it builds the court", async (t) => {
  const { world, gl, visit } = open();
  t.after(() => world.dispose());
  await visit("keep");
  await visit("clouds");
  const sent = new Map();
  gl.texSubImage2D = (...upload) => { sent.set(upload.at(-1), world.levelRoot.children.length); };
  world.load(courseFixture("keep", undefined, context).sim);
  const kept = [...world.skykeepFinishes.values()].flatMap(({ map }) => map?.image ?? []);
  assert.ok(kept.length > 10);
  assert.deepEqual(kept.map((picture) => sent.get(picture)), kept.map(() => 0));
});

test("every picture is painted on a return, even after the graphics card restarts", async (t) => {
  const { world, canvas, visit, blanks } = open();
  t.after(() => world.dispose());
  await visit("keep");
  await visit("clouds");
  await visit("keep");
  assert.deepEqual(blanks(), [], "on a return");
  await visit("clouds");
  canvas.reset();
  await visit("keep");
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
