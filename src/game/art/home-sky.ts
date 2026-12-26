import * as T from "three";
import { Inlay, type Point } from "@/game/art/inlay";
import { constellationProgress, restorationWidth, wingGap } from "@/game/victory";

// The same eight knots on each side as scripts/skykeep/restoration.py.
// Use these for both the star outlines and the fallback on a slow load.
export const knots = [[1.35, 13.82, 0.51], [3.06, 14.93, 0.26], [4.97, 14.29, 0.36], [6.91, 16.52, 0.65],
  [8.73, 15.53, 0.25], [11.01, 17.28, 0.43], [13.57, 17.08, 0.25], [15.32, 18.76, 0.61]] as const;

const navy = 0x2b3356, warm = 0xffbf60, ivory = 0xfff3c5;

// Leave room around the last star in the existing 48-degree restoration
// lens. Fit both wings together, without moving the camera or the seals.
export function constellationFit(aspect: number) {
  return Math.min(1, (Math.max(6.2, 7.2 * aspect) + 8.65 * aspect) / 18.3);
}

/** Hang the finale's stars for one lens. Over a castle they shrink a little and rise clear of its hall. */
export function hangStars(sky: T.Object3D, fit: number, castle = false, camera?: T.Camera) {
  const width = castle && camera ? restorationWidth(camera) : undefined;
  if (width !== undefined) {
    const s = T.MathUtils.lerp(0.423, 1.06, width);
    sky.scale.set(s, s, 1);
    sky.position.y = T.MathUtils.lerp(21.6, 18.6, width) - s * 13.3;
    return;
  }
  const s = castle ? 0.8 * fit : fit;
  sky.scale.set(s, s, 1);
  sky.position.y = 13.3 * (1 - s) + (castle ? 2.2 : 0);
}

/** Separate the two wings in world units after computing the reveal in the
 * original coordinates. Keep the thread, instanced outline and GLB in step. */
export function splitWings(material: T.Material) {
  const gap = { value: 0 }, compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.uniforms.starWingGap = gap;
    shader.vertexShader = "uniform float starWingGap;\n" + shader.vertexShader.replace(
      "#include <project_vertex>", `#include <project_vertex>
      #ifdef USE_INSTANCING
        float wingSide = sign(instanceMatrix[3].x);
      #else
        float wingSide = sign((modelMatrix * vec4(transformed, 1.)).x);
      #endif
      gl_Position += (projectionMatrix * viewMatrix[0]) * (wingSide * starWingGap);`,
    );
  };
  material.customProgramCacheKey = () => key + "-separated";
  return (camera: T.Camera) => { gap.value = wingGap(camera); };
}

export function starThread() {
  const b = new Inlay();
  b.at("front", 0, 0, -32.15);
  for (const side of [-1, 1]) for (const [i, [x, y, radius]] of knots.entries()) {
    if (i > 0) {
      const [u, v] = knots[i - 1];
      const a = Math.atan2(y - v, x - u), h = Math.cos(a), w = Math.sin(a);
      for (const [d, ink, z] of [[0.074, 0x515180, 0], [0.049, ivory, 0.013]] as const) {
        b.quad([(u - d * w) * side, v + d * h, z], [(u + d * w) * side, v - d * h, z],
          [(x + d * w) * side, y - d * h, z], [(x - d * w) * side, y + d * h, z], ink);
      }
    }
    const r = radius * 1.06 + 0.087;
    const at = (a: number, l: number, z: number): Point => [(x + Math.cos(a) * l) * side, y + Math.sin(a) * l, z];
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      const p = (angle: number, l: number) => at(a + angle * Math.PI / 4, r * l, 0.031);
      b.quad(p(0, 0), p(-1, 0.358), p(0, 1), p(1, 0.358), 0xb6712f, 0xffec84);
      b.quad(at(a, 0, 0.046), at(a - Math.PI / 4, r * 0.26, 0.046), at(a, r * 0.86, 0.046),
        at(a + Math.PI / 4, r * 0.26, 0.046), ivory, warm);
    }
  }
  // One small radial wash per knot, in the same draw and under the same
  // reveal as the connecting lines. Stay inside the tested star envelope.
  const glow = b.vertexCount;
  for (const side of [-1, 1]) for (const [x, y, radius] of knots) {
    const r = radius * 1.13 + 0.124;
    const tip = (i: number): Point => [x * side + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6), 0.37];
    for (let i = 0; i < 12; i++) b.tri([x * side, y, 0.37], tip(i), tip(i + 1), 0xfffee4, 0xffea7e, 0xffea7e);
  }
  const mesh = b.mesh("home-star-thread");
  const { color } = mesh.geometry.attributes;
  const rgba = new T.Uint8BufferAttribute(new Uint8Array(color.count * 4), 4, true);
  for (let i = 0; i < color.count; i++) {
    const a = i < glow ? 1 : (i - glow) % 3 ? 0 : 0.69;
    rgba.setXYZW(i, color.getX(i), color.getY(i), color.getZ(i), a);
  }
  mesh.geometry.setAttribute("color", rgba);
  mesh.material.transparent = mesh.material.forceSinglePass = true;
  mesh.material.depthWrite = false;
  const reach = { value: 18 };
  mesh.material.fog = false;
  mesh.material.onBeforeCompile = s => {
    s.uniforms.reach = reach;
    s.vertexShader = "varying float lineX;\n" + s.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nlineX=abs(position.x);");
    s.fragmentShader = "varying float lineX; uniform float reach;\n" + s.fragmentShader.replace(
      "#include <color_fragment>", "#include <color_fragment>\nif (lineX>reach) discard;");
  };
  mesh.material.customProgramCacheKey = () => "home-thread";
  const spread = splitWings(mesh.material);
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    spread(camera);
    reach.value = constellationProgress(camera) * 18;
  };
  return mesh;
}

export function outlineWings() {
  const b = new Inlay();
  for (const side of [-1, 1]) {
    b.at("front", 0, 0, 0.178);
    for (let j = 0; j < 5; j++) {
      const x = 3.52 - 0.27 * j, y = 1.18 - j * 0.34;
      const tip: Point = [x * side, y, 0], start: Point = [0.607 * side, -0.06, 0];
      const left: Point = [(x - 0.8) * side, y - 0.43, 0], rise: Point = [(x - 0.94) * side, y - 0.234, 0];
      b.quad(start, left, tip, rise, 0x803f30, warm);
      b.tri(start, rise, tip, warm, ivory, ivory);
    }
    b.rim(0, 0, 0.486, 0.652, 0.015, navy, 28, 0, Math.PI * 2, 0.019, warm);
    b.jewel(side * 0.71, 0.03, 0.211, 0.244, 0.02, 0x57d7c5, 0x113144, 0.04);
  }
  return b.mesh("home-fallback-wings");
}

// A narrow band runs from the enamel towards the tips once during the
// existing pullback. The original material, cover and sculpture stay intact.
export function diademCuts(mesh: T.Mesh) {
  const { color: lit, position: p } = mesh.geometry.attributes;
  const tint = new T.Color();
  const cuts: [number, number, boolean, number, number, number][] = [];
  for (let i = 0; i < lit.count; i++) {
    const x = Math.abs(p.getX(i) * mesh.scale.x + mesh.position.x);
    const ink = tint.fromBufferAttribute(lit, i).getHex();
    const enamel = ink === 0x2eb4a0 || ink === 0x267e8a || ink === 0x164555;
    if (enamel || ink === 0xffdc85 || ink === 0xefa849) {
      cuts.push([i, Math.min(1, x / 3.63), enamel, tint.r, tint.g, tint.b]);
    }
  }
  let prior = -2;
  return (phase: number) => {
    if (phase === prior) return;
    prior = phase;
    if (phase < 0) {
      for (const [i, , , r, g, b] of cuts) lit.setXYZ(i, r, g, b);
      lit.needsUpdate = true;
      return;
    }
    for (const [i, u, blue, r, g, b] of cuts) {
      const flash = 1 - T.MathUtils.smoothstep(Math.abs(phase - u * 0.78), 0, 0.217);
      const set = T.MathUtils.smoothstep(phase - u * 0.78, -0.17, 0.05);
      lit.setXYZ(i, Math.min(1, r + flash * 0.72 + set * 0.08),
        Math.min(1, g + flash * 0.77 + set * (blue ? 0.37 : 0.23)),
        Math.min(1, b + flash * 0.49 + set * (blue ? 0.32 : 0.13)));
    }
    lit.needsUpdate = true;
  };
}
