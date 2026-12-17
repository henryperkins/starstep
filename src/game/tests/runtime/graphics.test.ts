import { test } from "node:test";
import assert from "node:assert/strict";
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshToonMaterial, OrthographicCamera, Texture, Vector3 } from "three";
import { meadowContactLayout, shadeSurfaces } from "@/game/art/surface-shading";
import { terrainGeometry } from "@/game/art/terrain";
import {
  GRAPHICS_KEY, contextViewport, graphicsDisplay, placeShadow, readGraphics, resizeGraphics, resolveGraphics, saveGraphics, shadowSpan, sunOffset,
  type GraphicsDevice,
} from "@/game/graphics";
import { launchGraphics, reportGraphics, selectGraphics, useGraphics } from "@/game/graphics-store";
import { PREFS_KEY } from "@/game/prefs";
import { LEVELS } from "@/game/levels";
import { SAVE_KEY, type StorageAccess } from "@/game/save";

const desktop: GraphicsDevice = {
  mobile: false, dpr: 1, maxTextureSize: 16384, maxWidth: 16384, maxHeight: 16384, maxAnisotropy: 16,
};
const phone = { ...desktop, mobile: true, dpr: 3 };

test("Balanced retains the original limits and High increases real pixels at 1x", () => {
  const actual = (w: number, h: number, ratio: number) => [Math.floor(w * ratio), Math.floor(h * ratio)];
  const balanced = resolveGraphics("balanced", desktop, 1920, 1080);
  const high = resolveGraphics("high", desktop, 1920, 1080);
  assert.deepEqual(balanced, {
    effective: "balanced", limited: false, ratio: 1, smoothing: true, shadowSize: 2048,
    filtering: 4, stabilize: false, contacts: false,
  });
  assert.deepEqual(actual(1920, 1080, high.ratio), [3840, 2160]);
  assert.equal(resolveGraphics("high", desktop, 2560, 1440).ratio, 1.5);
  const dense = resolveGraphics("high", { ...desktop, dpr: 2 }, 2560, 1440);
  assert.deepEqual(actual(2560, 1440, dense.ratio), [4352, 2448], "Balanced detail can exceed the soft 4K budget");
  assert.equal(resolveGraphics("high", desktop, 3840, 2160).ratio, 1);
  assert.equal(resolveGraphics("balanced", { ...desktop, dpr: 3 }, 1920, 1080).ratio, 1.7);
  assert.equal(resolveGraphics("high", { ...desktop, dpr: 3 }, 1920, 1080).ratio, 2);
  assert.equal(high.shadowSize, balanced.shadowSize);
  assert.equal(high.filtering, 8);
  assert.equal(high.smoothing, true);
  const mobile = resolveGraphics("balanced", phone, 390, 844);
  const sharp = resolveGraphics("high", phone, 390, 844);
  assert.deepEqual(actual(390, 844, mobile.ratio), [526, 1139]);
  assert.deepEqual(actual(390, 844, sharp.ratio), [624, 1350]);
  assert.equal(mobile.smoothing, false);
  assert.equal(sharp.smoothing, false);
  assert.equal(sharp.shadowSize, 1024);
  assert.equal(mobile.shadowSize, 1024);
  for (const device of [desktop, phone]) {
    const fast = resolveGraphics("performance", { ...device, dpr: 3 }, 1280, 800);
    assert.equal(fast.ratio, 1);
    assert.equal(fast.shadowSize, device.mobile ? 512 : 1024);
    assert.equal(fast.filtering, 2);
    assert.equal(fast.smoothing || fast.contacts || fast.stabilize, false);
  }
});

test("resizing refreshes ratio and limit reporting without changing the chosen materials", () => {
  const device = { ...desktop, maxWidth: 2160, maxHeight: 1200 };
  const plan = resolveGraphics("high", device, 640, 400);
  assert.equal(plan.effective, "high");
  assert.equal(plan.ratio, 2);
  assert.equal(plan.limited, false);
  const large = resizeGraphics(plan, device, 1920, 1080);
  assert.equal(large.effective, "high");
  assert.equal(large.ratio, 1);
  assert.equal(large.limited, true);
  const small = resizeGraphics(large, device, 640, 400);
  assert.equal(small.ratio, 2);
  assert.equal(small.limited, false);
});

test("context viewport reads safely when the WebGL context is lost", () => {
  assert.deepEqual(contextViewport({ VIEWPORT: 2978, getParameter: () => new Int32Array([0, 0, 800, 600]) }), [0, 0, 800, 600]);
  assert.deepEqual(contextViewport({ VIEWPORT: 2978, getParameter: () => null }), []);
  assert.deepEqual(contextViewport({ VIEWPORT: 2978, getParameter: () => { throw new Error("lost"); } }), []);
});

test("bounds both axes and samples, and reports a fallback after resizing past the device limit", () => {
  const device = { ...desktop, maxWidth: 2160, maxHeight: 1200, maxTextureSize: 1024, maxAnisotropy: 2 };
  const large = resolveGraphics("high", device, 1920, 1080);
  assert.equal(large.effective, "balanced");
  assert.equal(large.limited, true);
  assert.equal(large.ratio, 1);
  assert.equal(large.shadowSize, 1024);
  assert.equal(large.filtering, 2);
  assert.equal(resolveGraphics("high", device, 1280, 800).effective, "high");
  assert.equal(resolveGraphics("high", device, 1200, 2400).ratio, 0.5);
  assert.equal(resolveGraphics("balanced", { ...device, dpr: NaN, maxAnisotropy: 0 }, 0, 0).filtering, 1);
});

test("late artwork keeps landing tops clear and cannot darken the same timber twice", () => {
  const level = LEVELS.meadow;
  const batches = terrainGeometry(level.id, level.solids);
  const geometry = batches.get("timber")!;
  const { color, normal, position, uv } = geometry.attributes;
  const shape = position.array.slice();
  const paint = uv.array.slice();
  const original = color.array.slice();
  const map = new Texture();
  map.anisotropy = 4;
  const material = new MeshToonMaterial({ map, vertexColors: true });
  const board = new Mesh(geometry, material);
  board.name = "terrain-timber";
  const root = new Group().add(board);
  const high = resolveGraphics("high", desktop, 1280, 800);
  shadeSurfaces(root, level, resolveGraphics("balanced", desktop, 1280, 800));
  assert.deepEqual(color.array, original);
  assert.equal(map.anisotropy, 4);
  shadeSurfaces(root, level, high);
  assert.equal(map.anisotropy, 8);
  let tops = 0, sides = 0;
  for (let i = 0; i < color.count; i++) {
    if (normal.getY(i) > 0.7) {
      tops++;
      assert.equal(color.getX(i), original[i * 3]);
    } else if (normal.getY(i) === 0 && i % 4 === 0) {
      sides++;
      assert.ok(color.getX(i + 2) < color.getX(i), "side shading deepens toward the base");
    }
  }
  assert.ok(tops && sides);
  const firstPass = color.array.slice();
  shadeSurfaces(root, level, high);
  assert.deepEqual(color.array, firstPass);
  assert.deepEqual(position.array, shape);
  assert.deepEqual(uv.array, paint);
  for (const batch of batches.values()) batch.dispose();
  material.dispose();
  map.dispose();
});

test("meadow contact charts grow to fit every grass cap and keep UVs inside the sheet", () => {
  const quad = (q: number) => {
    const far = q * 3;
    return [
      [0, 0, far], [2, 0, far], [2, 0, far + 1], [0, 0, far + 1],
    ];
  };
  const geometry = (count: number) => {
    const positions = Array.from({ length: count }, (_, q) => quad(q)).flat().flat();
    return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3));
  };
  assert.equal(meadowContactLayout(geometry(8)).height, 576);
  assert.equal(meadowContactLayout(geometry(9)).height, 576);
  const ten = meadowContactLayout(geometry(10));
  assert.equal(ten.width, 576);
  assert.equal(ten.height, 768);
  assert.equal(ten.uv.length, 80);
  assert.ok(ten.uv.every((value) => value >= 0 && value <= 1));
  assert.equal(ten.uv[72], 3 / 576);
  assert.equal(ten.uv[73], 189 / 768);
});

test("High binds a meadow AO map with uv1 and does not recreate it on a later pass", () => {
  const level = LEVELS.meadow;
  const batches = terrainGeometry(level.id, level.solids);
  const geometry = batches.get("meadow")!;
  const map = new Texture();
  map.anisotropy = 4;
  const material = new MeshToonMaterial({ map, vertexColors: true });
  const meadow = new Mesh(geometry, material);
  meadow.name = "terrain-meadow";
  const root = new Group().add(meadow);
  let contexts = 0;
  const context = {
    fillStyle: "", save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, rect() {}, clip() {},
    roundRect() {}, fill() {}, fillRect() {},
    createRadialGradient() { return { addColorStop() {} }; },
  };
  const canvas = { width: 0, height: 0, getContext() { contexts++; return context; } };
  const original = globalThis.document;
  Object.defineProperty(globalThis, "document", { configurable: true, value: { createElement: () => canvas } });
  try {
    const balanced = resolveGraphics("balanced", desktop, 1280, 800);
    const high = resolveGraphics("high", desktop, 1280, 800);
    shadeSurfaces(root, level, balanced);
    assert.equal(material.aoMap as Texture | null, null);
    shadeSurfaces(root, level, high);
    const aoMap = material.aoMap as Texture | null;
    assert.ok(aoMap instanceof Texture);
    assert.equal(aoMap.channel, 1);
    assert.equal(aoMap.image, canvas);
    assert.equal(canvas.width, 576);
    assert.equal(canvas.height, 576);
    const uv1 = geometry.getAttribute("uv1");
    assert.equal(uv1.count, geometry.getAttribute("position").count);
    for (let i = 0; i < uv1.count; i++) {
      assert.ok(uv1.getX(i) >= 0 && uv1.getX(i) <= 1);
      assert.ok(uv1.getY(i) >= 0 && uv1.getY(i) <= 1);
    }
    shadeSurfaces(root, level, high);
    assert.equal(material.aoMap, aoMap);
    assert.equal(contexts, 1);
    aoMap.dispose();
  } finally {
    if (original === undefined) delete (globalThis as { document?: unknown }).document;
    else Object.defineProperty(globalThis, "document", { configurable: true, value: original });
    for (const batch of batches.values()) batch.dispose();
    material.dispose();
    map.dispose();
  }
});

test("a fixed stone stays on the same shadow texel grid through horizontal, diagonal and negative motion", () => {
  const r = shadowSpan / 2;
  const camera = new OrthographicCamera(-r, r, r, -r, 1, 70);
  const offset = new Vector3().copy(sunOffset);
  const point = new Vector3(-3.52, 1.06, 10.3);
  const target = new Vector3();
  camera.position.copy(offset);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const reference = point.clone().project(camera);
  for (const size of [512, 1024, 2048]) {
    for (let i = -500; i <= 500; i++) {
      const focus = new Vector3(i * 0.033, 0, Math.sin(i / 37) * 14);
      placeShadow(target, focus, size);
      assert.ok(target.distanceTo(focus) <= (Math.SQRT1_2 * shadowSpan) / size + 1e-10);
      camera.position.copy(target).add(offset);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const p = point.clone().project(camera).sub(reference).multiplyScalar(size / 2);
      assert.ok(Math.abs(p.x - Math.round(p.x)) < 1e-8);
      assert.ok(Math.abs(p.y - Math.round(p.y)) < 1e-8);
    }
  }
});

test("graphics preferences are opt-in, durable, and isolated from progress and controls", () => {
  const data = new Map([[SAVE_KEY, "existing progress"], [PREFS_KEY, "existing settings"]]);
  const storage = () => ({
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, raw: string) => { data.set(key, raw); },
  });
  assert.deepEqual(readGraphics(storage), { preset: "balanced", issue: null });
  assert.equal(readGraphics(storage, "high").preset, "high");
  assert.equal(data.has(GRAPHICS_KEY), false);
  for (const preset of ["performance", "high", "balanced"] as const) {
    assert.equal(saveGraphics(storage, preset).issue, null);
    assert.deepEqual(readGraphics(storage), { preset, issue: null });
    assert.equal(readGraphics(storage, "high").preset, preset);
  }
  for (const raw of ["", "{", "null", "[]", '{"v":1,"preset":"broken"}']) {
    data.set(GRAPHICS_KEY, raw);
    assert.deepEqual(readGraphics(storage), { preset: "balanced", issue: "invalid" });
    assert.equal(data.get(GRAPHICS_KEY), raw);
  }
  assert.equal(saveGraphics(storage, "high").preset, "high");
  const future = '{"v":5,"preset":"ultra"}';
  data.set(GRAPHICS_KEY, future);
  assert.equal(saveGraphics(storage, "balanced").issue, "newer");
  assert.equal(data.get(GRAPHICS_KEY), future);
  assert.equal(data.get(SAVE_KEY), "existing progress");
  assert.equal(data.get(PREFS_KEY), "existing settings");
  assert.equal(data.size, 3);
});

test("storage refusal, missing storage and silent write failures do not promise a future change", () => {
  const denied = (): never => { throw Error("denied"); };
  const ports: StorageAccess[] = [denied, () => undefined, () => ({ getItem: denied, setItem: denied })];
  for (const storage of ports) {
    assert.deepEqual(readGraphics(storage), { preset: "balanced", issue: "unavailable" });
    assert.equal(saveGraphics(storage, "high").issue, "unavailable");
  }
  for (const setItem of [denied, () => {}]) {
    const storage = () => ({ getItem: () => '{"v":1,"preset":"performance"}', setItem });
    assert.deepEqual(saveGraphics(storage, "high"), { preset: "performance", issue: "unavailable" });
  }
});

test("blocked or damaged storage falls back to the requested default", () => {
  const denied = (): never => { throw Error("denied"); };
  const damaged = () => ({ getItem: () => "{", setItem: () => {} });
  assert.deepEqual(readGraphics(denied, "high"), { preset: "high", issue: "unavailable" });
  assert.deepEqual(readGraphics(() => undefined, "high"), { preset: "high", issue: "unavailable" });
  assert.deepEqual(readGraphics(damaged, "high"), { preset: "high", issue: "invalid" });
  assert.deepEqual(readGraphics(damaged, "balanced"), { preset: "balanced", issue: "invalid" });
});

test("damaged High defaults describe the running preset after hardware or boot fallback", () => {
  const damaged = () => ({ getItem: () => "{", setItem: () => assert.fail("do not rewrite damaged settings") });
  const preference = readGraphics(damaged, "high");
  const device = { ...desktop, maxWidth: 1200, maxHeight: 1200 };
  for (const safeBoot of [false, true]) {
    const requested = safeBoot ? "balanced" : preference.preset;
    const { effective: active, limited } = resolveGraphics(requested, device, 1280, 800);
    const display = graphicsDisplay({ preference, requested, active, limited, safeBoot });
    assert.equal(active, "balanced");
    assert.equal(display.locked, false);
    assert.equal(display.next, null, "a corrupt default is not a queued choice");
    assert.equal(display.note, "Using Balanced until you choose a new setting.");
    if (!safeBoot) assert.equal(display.warning, "High is limited on this device · using Balanced.");
  }
});

test("graphics panel distinguishes pending choices from device fallback and locked storage", () => {
  const state = (preference: { preset: "performance" | "balanced" | "high"; issue: "unavailable" | "invalid" | "newer" | null },
    requested: "performance" | "balanced" | "high", active: "performance" | "balanced" | "high",
    limited = false, safeBoot = false) => graphicsDisplay({ preference, requested, active, limited, safeBoot });
  const fallback = state({ preset: "high", issue: null }, "high", "balanced", true);
  assert.equal(fallback.fallback, true);
  assert.equal(fallback.pending, false);
  assert.equal(fallback.warning, "High is limited on this device · using Balanced.");
  assert.equal(fallback.next, null);
  assert.equal(fallback.limited, false);
  const pending = state({ preset: "high", issue: null }, "balanced", "balanced");
  assert.equal(pending.pending, true);
  assert.equal(pending.fallback, false);
  assert.equal(pending.next, "high");
  assert.equal(pending.warning, null);
  const settled = state({ preset: "balanced", issue: null }, "high", "balanced", true);
  assert.equal(settled.pending, false);
  assert.equal(settled.fallback, false);
  assert.equal(settled.warning, "This device limits some graphics options.");
  const blocked = state({ preset: "high", issue: "unavailable" }, "high", "high");
  assert.equal(blocked.locked, true);
  assert.equal(blocked.note, "Graphics settings can’t be changed because this browser blocks storage.");
  const damaged = state({ preset: "high", issue: "invalid" }, "high", "high");
  assert.equal(damaged.locked, false);
  assert.equal(damaged.note, "Using High until you choose a new setting.");
  const retry = state({ preset: "high", issue: null }, "balanced", "balanced", false, true);
  assert.equal(retry.pending, true);
  assert.equal(retry.note, "Started in Balanced for this session.");
});

test("only iPhone starts on High by default and saved graphics still take precedence", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const state = useGraphics.getState();
  const data = new Map<string, string>();
  const storage: StorageAccess = () => ({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, raw) => { data.set(key, raw); },
  });
  const device = (platform: string, userAgent: string) => {
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: { platform, userAgent } });
  };
  try {
    useGraphics.setState({ safeBoot: false });
    device("MacIntel", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)");
    assert.equal(launchGraphics(storage), "high");
    assert.equal(data.size, 0);
    device("iPad", "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)");
    assert.equal(launchGraphics(storage), "balanced");
    device("iPod", "Mozilla/5.0 (iPod touch; CPU iPhone OS 15_7 like Mac OS X)");
    assert.equal(launchGraphics(storage), "balanced");
    device("Linux armv8l", "Mozilla/5.0 (Linux; Android 15)");
    assert.equal(launchGraphics(storage), "balanced");
    device("MacIntel", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)");
    assert.equal(launchGraphics(storage), "balanced");
    device("iPhone", "Mozilla/5.0 Mobile");
    assert.equal(launchGraphics(storage), "high");
    useGraphics.setState({ safeBoot: true });
    assert.equal(launchGraphics(storage), "balanced");
    assert.equal(data.size, 0);
    useGraphics.setState({ safeBoot: false });
    selectGraphics("balanced", storage);
    assert.equal(launchGraphics(storage), "balanced");
    selectGraphics("performance", storage);
    assert.equal(launchGraphics(storage), "performance");
  } finally {
    useGraphics.setState(state);
    if (previous) Object.defineProperty(globalThis, "navigator", previous);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
});

test("graphics store launches defaults, defers selections, and reports limited plans", () => {
  const reset = () => useGraphics.setState({
    preference: { preset: "balanced", issue: null }, requested: "balanced", active: "balanced", limited: false, safeBoot: false,
  });
  const data = new Map<string, string>();
  const storage: StorageAccess = () => ({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, raw) => { data.set(key, raw); },
  });
  reset();
  assert.equal(launchGraphics(storage, "balanced"), "balanced");
  assert.deepEqual(useGraphics.getState().preference, { preset: "balanced", issue: null });
  assert.equal(launchGraphics(storage, "high"), "high");
  assert.equal(useGraphics.getState().requested, "high");
  assert.equal(useGraphics.getState().preference.preset, "high");
  selectGraphics("performance", storage, "high");
  assert.equal(useGraphics.getState().preference.preset, "performance");
  assert.equal(useGraphics.getState().requested, "high");
  assert.equal(data.get(GRAPHICS_KEY), '{"v":1,"preset":"performance"}');
  useGraphics.setState({ safeBoot: true });
  assert.equal(launchGraphics(storage, "high"), "balanced");
  assert.equal(useGraphics.getState().requested, "balanced");
  assert.equal(useGraphics.getState().preference.preset, "performance");
  reset();
  const plan = resolveGraphics("high", desktop, 1280, 800);
  reportGraphics({ ...plan, effective: "balanced", limited: true });
  assert.equal(useGraphics.getState().active, "balanced");
  assert.equal(useGraphics.getState().limited, true);
  reset();
  const denied = (): never => { throw Error("denied"); };
  assert.equal(launchGraphics(denied, "high"), "high");
  assert.deepEqual(useGraphics.getState().preference, { preset: "high", issue: "unavailable" });
  selectGraphics("performance", denied, "high");
  assert.deepEqual(useGraphics.getState().preference, { preset: "high", issue: "unavailable" });
});
