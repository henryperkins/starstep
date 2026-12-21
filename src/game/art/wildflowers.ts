import * as THREE from "three";
import type { Solid } from "../levels";

// A low, two-way landmark along the trees. Keep the walking line clear,
// and stop before the gap between the sand and the summit.
const patches = [
  // support, x, z
  [0, 8.1, 13.4], [0, 9.5, 10.7], [0, 8.4, 7.3], [0, 8.9, 4.9],
  [4, 9.1, 2.4], [4, 9.9, -0.9], [4, 9.4, -3.6], [4, 9.2, -5.8],
  [5, 10, -7.9], [5, 9.5, -10.8], [5, 9.8, -14.1], [6, 10.1, -16.7],
];

/** One instanced mesh for the whole verge, with no hit box or waypoint. */
export function wildflowers(solids: readonly Solid[]) {
  const points: number[] = [];
  const colors: number[] = [];
  type Point = [number, number, number];
  function triangle(a: Point, b: Point, c: Point, tint: number) {
    points.push(...a, ...b, ...c);
    const rgb = new THREE.Color(tint).toArray();
    colors.push(...rgb, ...rgb, ...rgb);
  }
  const root: Point = [0, 0, 0];
  const heart: Point = [0, 0.26, 0];
  for (const side of [-1, 1]) {
    triangle(root, [0.12 * side, 0.04, -0.08], [0.23 * side, 0.16, 0.05], 0x427737);
    triangle(root, [0.23 * side, 0.16, 0.05], [0.1 * side, 0.08, 0.1], 0x8dbd39);
    triangle(heart, [side * 0.024, 0, 0], [0, 0, side * 0.024], 0x387342);
  }
  const petal = (i: number, r: number): Point => {
    const a = i * Math.PI * 2 / 6;
    const z = r * Math.sin(a);
    return [r * Math.cos(a), 0.26 + r * 0.22 - z * 0.62, z * 0.79];
  };
  for (let i = 0; i < 6; i++) {
    const a = petal(i - 0.5, 0.067), b = petal(i + 0.5, 0.067);
    const tip = petal(i, 0.185);
    triangle(a, petal(i - 0.39, 0.14), tip, 0xffeba8);
    triangle(a, tip, b, 0xfffce7);
    triangle(b, tip, petal(i + 0.39, 0.14), 0xffffea);
    triangle(a, b, [0, 0.31, 0.03], 0xffab19);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const offsets = [[-0.29, 0.15, 0.78], [0, -0.16, 1.18], [0.28, 0.07, 0.95]];
  const blooms = new THREE.InstancedMesh(geometry, material, patches.length * offsets.length);
  blooms.name = "meadow-wildflowers";
  const pose = new THREE.Object3D();
  let i = 0;
  for (const [support, x, z] of patches) {
    for (const [dx, dz, scale] of offsets) {
      pose.position.set(x + dx, solids[support].max[1], z + dz);
      pose.scale.setScalar(scale + 0.12 * Math.sin(i * 4));
      pose.rotation.y = i * 2.34;
      pose.updateMatrix();
      blooms.setMatrixAt(i++, pose.matrix);
    }
  }
  return blooms;
}

/** Same flowers, in loose groups just inside each supporting margin.
 * Reuse the existing wind, foot response and camera culling. */
export function clusterVerge(root: THREE.Group) {
  const mesh = root.getObjectByName("meadow-wildflowers");
  if (!(mesh instanceof THREE.InstancedMesh)) return;
  const original = mesh.instanceMatrix.array.slice(), clustered = original.slice();
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3();
  for (let i = 0; i < mesh.count; i++) {
    const j = Math.floor(i / 3), row = patches[j], k = i % 3;
    mesh.getMatrixAt(i, matrix);
    position.setFromMatrixPosition(matrix);
    // Keep every cluster on its original support on both sides of M04.
    position.x = row[1] + (k - 1) * (0.223 + 0.095 * Math.sin(j * 5.4)) - (j === 7 ? 0 : 0.17);
    position.z = row[2] + Math.sin(i * 4.99) * 0.285;
    const size = 0.93 + 0.198 * Math.cos(1.24 * i);
    matrix.setPosition(position).scale(new THREE.Vector3(size, size * (k === 1 ? 1.23 : 1), size));
    matrix.toArray(clustered, i * 16);
  }
  let last = false;
  return (active: boolean) => {
    if (last === active) return;
    last = active;
    mesh.instanceMatrix.array.set(active ? clustered : original);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
}
