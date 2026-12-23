import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { HeldPrograms } from "@/game/held-programs";
import { disposeOwned } from "@/game/resources";

// Three's own renderer and program cache run here. Only the driver is a stand-in.
function driver() {
  const count = { linked: 0, deleted: 0, strays: 0 };
  let context = {};
  const names = new Map<string, number>();
  const constant = (name: string) => names.get(name) ?? (names.set(name, 0x9000 + names.size), names.get(name)!);
  const listeners = new Map<string, (event: { preventDefault(): void }) => void>();
  const calls: Record<string, (...args: never[]) => unknown> = {
    getContextAttributes: () => ({ alpha: true, antialias: false }),
    getExtension: () => null,
    getSupportedExtensions: () => [],
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getParameter: (name: number) => name === constant("VERSION") ? "WebGL 2.0"
      : name === constant("SCISSOR_BOX") || name === constant("VIEWPORT") ? [0, 0, 1, 1] : 16,
    getProgramParameter: (_: unknown, name: number) => name === constant("LINK_STATUS") ? true : 0,
    getShaderParameter: () => true,
    getProgramInfoLog: () => "",
    getShaderInfoLog: () => "",
    checkFramebufferStatus: () => constant("FRAMEBUFFER_COMPLETE"),
    isContextLost: () => false,
    getError: () => 0,
    linkProgram: () => { count.linked++; },
    createProgram: () => ({ context }),
    // A browser refuses to delete what an earlier, lost context made, and warns.
    deleteProgram: (program: { context: object }) => {
      if (program.context === context) count.deleted++;
      else count.strays++;
    },
  };
  const gl = new Proxy(calls, {
    get: (own, key: string) => own[key] ?? (/^[A-Z][A-Z0-9_]*$/.test(key) ? constant(key)
      : key.startsWith("create") ? () => ({}) : () => undefined),
  });
  const canvas = {
    width: 64, height: 64, style: {},
    addEventListener: (name: string, listener: never) => listeners.set(name, listener),
    removeEventListener: () => {},
    getContext: () => gl,
  };
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas as unknown as HTMLCanvasElement, context: gl as unknown as WebGL2RenderingContext,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = 5;
  return {
    count, renderer, scene,
    draw: () => renderer.render(scene, camera),
    restoreContext() {
      listeners.get("webglcontextlost")!({ preventDefault() {} });
      context = {};
      listeners.get("webglcontextrestored")!({ preventDefault() {} });
    },
  };
}

// One visit's worth of fresh materials: plain, patched like the court's
// breeze and daylight, faded like the camera covers, and a custom shader.
function court(glow = "vec4(1.)") {
  const root = new THREE.Group();
  const add = (material: THREE.Material) => root.add(new THREE.Mesh(new THREE.BoxGeometry(), material));
  add(new THREE.MeshToonMaterial());
  const breeze = new THREE.MeshToonMaterial({ vertexColors: true });
  breeze.onBeforeCompile = (shader) => { shader.vertexShader = "// breeze\n" + shader.vertexShader; };
  breeze.customProgramCacheKey = () => "breeze";
  add(breeze);
  const cover = breeze.clone();
  cover.customProgramCacheKey = () => "breeze+cover";
  add(cover);
  add(new THREE.ShaderMaterial({
    vertexShader: "void main(){gl_Position=vec4(position,1.);}",
    fragmentShader: `void main(){gl_FragColor=${glow};}`,
  }));
  return root;
}

function leave(root: THREE.Group, held?: HeldPrograms) {
  root.removeFromParent();
  disposeOwned(root.children.flatMap((child) => child instanceof THREE.Mesh ? [child.geometry, child.material] : []),
    new Set(held?.materials()));
}

function visits(gpu: ReturnType<typeof driver>, held: HeldPrograms | undefined, times: number) {
  const linked: number[] = [], live: number[] = [];
  for (let i = 0; i < times; i++) {
    const before = gpu.count.linked, root = court();
    gpu.scene.add(root);
    gpu.draw();
    linked.push(gpu.count.linked - before);
    held?.hold(gpu.renderer, root);
    leave(root, held);
    live.push(gpu.renderer.info.programs!.length);
  }
  return { linked, live };
}

test("a return to the court links nothing again, and the held programs never pile up", () => {
  const dropped = visits(driver(), undefined, 3);
  assert.deepEqual(dropped, { linked: [4, 4, 4], live: [0, 0, 0] });
  assert.deepEqual(visits(driver(), new HeldPrograms(), 6), { linked: [4, 0, 0, 0, 0, 0], live: [4, 4, 4, 4, 4, 4] });
});

test("a restored graphics context starts over without counting its lost programs", () => {
  const gpu = driver(), held = new HeldPrograms();
  visits(gpu, held, 2);
  gpu.restoreContext();
  assert.deepEqual(visits(gpu, held, 4), { linked: [4, 0, 0, 0], live: [4, 4, 4, 4] });
});

test("closing the world gives every held program back to the driver", () => {
  const gpu = driver(), held = new HeldPrograms();
  visits(gpu, held, 3);
  assert.equal(gpu.count.deleted, 0);
  disposeOwned(held.materials());
  held.release(gpu.renderer);
  assert.equal(gpu.count.deleted, gpu.count.linked);
  held.release(gpu.renderer);
  assert.equal(gpu.count.deleted, gpu.count.linked);
});

test("closing the world after a lost graphics context leaves its lost programs alone", () => {
  const gpu = driver(), held = new HeldPrograms();
  visits(gpu, held, 2);
  gpu.restoreContext();
  disposeOwned(held.materials());
  held.release(gpu.renderer);
  assert.deepEqual(gpu.count, { linked: 4, deleted: 0, strays: 0 });
});
