import * as THREE from "three";
import { coinFace } from "../../../docs/preproduction/specimens/meadow-pass/materials.mjs?terrain";
import type { Sim } from "../sim";

export function coinPaint(ramp: THREE.Texture) {
  const map = new THREE.CanvasTexture(coinFace());
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshToonMaterial({ map, gradientMap: ramp, emissive: 0x5a3510 });
}

// A brass lip, four rays and a cut center stone in a single draw. Both
// faces are finished so the silhouette holds throughout a full turn.
export function compassCrest(ramp: THREE.Texture) {
  const points: number[] = [];
  const colors: number[] = [];
  const point = (i: number, scale: number, z: number) => {
    const rad = (i * Math.PI) / 4;
    const r = (i % 2 === 0 ? 0.48 : 0.19) * scale;
    return [Math.cos(rad) * r, Math.sin(rad) * r, z];
  };
  function face(a: number[], b: number[], c: number[], tint: number) {
    points.push(...a, ...b, ...c);
    const color = new THREE.Color(tint).toArray();
    colors.push(...color, ...color, ...color);
  }
  for (let i = 0; i < 8; i++) {
    for (const side of [-1, 1]) {
      const a = point(i, 1, 0);
      const b = point(i + side, 1, 0);
      const c = point(i, 0.82, 0.055 * side);
      const d = point(i + side, 0.82, 0.055 * side);
      const e = point(i, i % 2 ? 0.46 : 0.22, 0.105 * side);
      const f = point(i + side, i % 2 ? 0.22 : 0.46, 0.105 * side);
      face(a, b, c, 0xb16320);
      face(c, b, d, 0xffe398);
      face(c, d, e, i % 2 ? 0xffc13b : 0xffee97);
      face(e, d, f, 0xffb62a);
      face(e, f, [0, 0, 0.165 * side], i % 2 ? 0x53dac7 : 0xeaffde);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshToonMaterial({
    gradientMap: ramp, vertexColors: true, emissive: 0x613807,
  });
  return { geometry, material };
}

// Inlaid route marks, never additional collision or activation surfaces.
export function addCourseMarks(root: THREE.Group, sim: Sim, ramp: THREE.Texture) {
  const marks = sim.level.checkpoints.map((cp) => {
    const floor = sim.solids[cp.supportIndex].max[1];
    const paint = new THREE.MeshToonMaterial({ gradientMap: ramp });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.59, 0.68, 32), paint);
    ring.name = cp.id;
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(cp.x, floor + 0.013, cp.z);
    // One or two chevrons echo the rank even without the color change.
    const chevron = new THREE.Shape();
    chevron.moveTo(-0.28, -0.06);
    chevron.lineTo(0, 0.12);
    chevron.lineTo(0.28, -0.06);
    chevron.lineTo(0.28, -0.18);
    chevron.lineTo(0, -0.01);
    chevron.lineTo(-0.28, -0.18);
    chevron.closePath();
    const arrow = new THREE.ShapeGeometry(chevron);
    for (let i = 0; i < cp.rank; i++) {
      const mark = new THREE.Mesh(arrow, paint);
      mark.position.y = (i - (cp.rank - 1) / 2) * 0.26;
      ring.add(mark);
    }
    root.add(ring);
    return { rank: cp.rank, paint };
  });
  let lastRank = -1;
  return (rank: number) => {
    if (rank === lastRank) return;
    lastRank = rank;
    for (const mark of marks) {
      const lit = rank >= mark.rank;
      mark.paint.color.set(lit ? 0xffd15c : 0xfff1c4);
      mark.paint.emissive.set(lit ? 0x925312 : 0);
    }
  };
}
