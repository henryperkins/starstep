import * as T from "three";
import type { RestoredCourt } from "@/game/restoration";
import { restorationChange } from "@/game/restoration";

// Entirely on K00. Leave both sides of the spring open, including the
// coins at ±4, 12, and keep the base of every gate clear.
export const beds = [
  [-2.33, 11.61], [2.33, 11.61], [-4.4, 5.05], [4.6, 5.35],
  [-10.15, -6.45], [10.16, -6.4], [-2.34, -6.55], [2.42, -6.5],
] as const;

type Point = [number, number, number];

// A cup of folded coral petals, a cream throat and a tiny sienna center.
// Lobed leaves at ground level carry the contact color without a decal.
function bloom() {
  const positions: number[] = [], colors: number[] = [];
  const color = new T.Color();
  function face(a: Point, b: Point, c: Point, tint: number) {
    positions.push(...a, ...b, ...c);
    color.setHex(tint);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  const root: Point = [0, 0, 0];
  const top: Point = [0, 0.35, 0];
  const point = (a: number, r: number, y: number): Point => [r * Math.cos(a), y, r * Math.sin(a)];
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI / 3;
    face(point(angle, 0.016, 0), point(angle + Math.PI, 0.016, 0), top, 0x346642);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const s = i % 2 ? 0.15 : 0.21;
    const fold = point(a, s * 0.7, 0.082);
    const tip = point(a, s, 0.13 + 0.033 * (i % 3));
    for (const side of [-1, 1]) {
      const edge = point(a + side * 0.59, s * 0.6, 0.047);
      face(root, edge, fold, 0x255a46);
      face(fold, edge, tip, side < 0 ? 0x699438 : 0x96c757);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5;
    const high = 0.413 - Math.sin(a) * 0.039;
    const left = point(a - 0.64, 0.095, high);
    const tip = point(a, 0.155, high + 0.018);
    const right = point(a + 0.64, 0.095, high);
    const throat = point(a, 0.07, high - 0.02);
    face(top, left, throat, 0xc84149);
    face(top, throat, right, 0xe9595a);
    face(throat, left, tip, 0xff8d84);
    face(throat, tip, right, 0xffc49a);
    const base = point(a + 0.63, 0.048, 0.401), next = point(a - 0.63, 0.048, 0.401);
    face(next, base, throat, 0xfff3cd);
    face(next, base, [0, 0.443, 0], i % 2 ? 0x984431 : 0x692d32);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return geometry;
}

const offsets = [
  [-0.38, -0.24, 0.88], [-0.04, -0.32, 1.06], [0.29, -0.24, 0.9],
  [-0.49, 0.06, 0.69], [-0.14, 0.02, 1.17], [0.23, 0.04, 0.97],
  [0.44, 0.26, 0.72], [0.06, 0.32, 0.82], [-0.28, 0.31, 0.6],
] as const;

export function courtyardBlooms(root: T.Group) {
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const flowers = new T.InstancedMesh(bloom(), material, beds.length * offsets.length);
  flowers.name = "courtyard-blooms";
  const mixBeds = { value: false };
  // The five folds share a single flower. Change the cup and petal ink
  // above the stem only. Every root stays at its approved bed offset.
  material.onBeforeCompile = shader => {
    shader.uniforms.mixBeds = mixBeds;
    shader.vertexShader = "uniform bool mixBeds;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", /* glsl */ `
        #include <begin_vertex>
        if (mixBeds && position.y > .32) {
          float batch = mod(float(gl_InstanceID)*5.+floor(float(gl_InstanceID)/9.),7.);
          float high = smoothstep(.35, .425, position.y);
          float shade = clamp(vColor.r*1.4-.33, .15, 1.);
          if (batch == 1. || batch == 4.) {
            transformed.xz *= 1.+high*.23;
            transformed.y += .031*high;
            vColor.rgb = mix(vec3(.87,.26,.04),vec3(1.,.86,.41),high)*shade;
          } else if (batch == 2. || batch == 5.) {
            transformed.xz *= .88;
            transformed.y *= 1.105;
            vColor.rgb = mix(vec3(.42,.31,.74),vec3(1.,.92,.76),high)*shade;
          }
        }
      `);
  };
  const pose = new T.Object3D();
  const tint = new T.Color();
  root.add(flowers);
  let prior: RestoredCourt | undefined;
  let start = -Infinity, from = 0;
  return (state: RestoredCourt, time: number, still: boolean, assorted = false) => {
    mixBeds.value = assorted;
    if (state !== prior) {
      const change = restorationChange(prior, state);
      from = change.firstBed;
      start = change.newBeds && !still ? time : -Infinity;
      prior = state;
    } else if (start === -Infinity) return;
    const progress = still ? 1 : T.MathUtils.smoothstep(time - start, 0, 0.58);
    let n = 0;
    for (let bed = 0; bed < state.beds; bed++) {
      const [x, z] = beds[bed];
      const open = bed < from ? 1 : 0.64 + 0.36 * progress;
      for (const [dx, dz, scale] of offsets) {
        pose.position.set(x + dx, 0.008, z + dz);
        pose.rotation.y = n * 2.07;
        pose.scale.setScalar(scale * open);
        pose.updateMatrix();
        flowers.setColorAt(n, tint.setHex(n % 3 ? 0xffffff : 0xffc5dd));
        flowers.setMatrixAt(n++, pose.matrix);
      }
    }
    flowers.count = n;
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    flowers.computeBoundingSphere();
    if (progress === 1) start = -Infinity;
  };
}
