import * as THREE from "three";
import { coinFace } from "../../../docs/preproduction/specimens/meadow-pass/materials.mjs?terrain";
import type { Sim } from "../sim";
import { wildflowers } from "./wildflowers";

export function coinPaint(ramp: THREE.Texture) {
  const map = new THREE.CanvasTexture(coinFace());
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshToonMaterial({ map, gradientMap: ramp, emissive: 0x5a3510 });
}

// A diamond cut through a faceted coin, echoed by the counter and altar.
// One instanced draw, with the light rim and dark edge baked into the faces.
export function redCoinGeometry() {
  const vertices: number[] = [];
  const colors: number[] = [];
  const bands = [
    { radius: 0.30, depth: -0.035, tint: 0x9e222a },
    { radius: 0.30, depth: 0.015, tint: 0x9e222a },
    { radius: 0.27, depth: 0.045, tint: 0xff8260 },
    { radius: 0.17, depth: 0.045, tint: 0xe02d33 },
    { radius: 0.12, depth: 0.045, tint: 0xffedaf },
    { radius: 0.12, depth: -0.035, tint: 0x81212c },
  ];
  function point(i: number, band: number) {
    const angle = i * Math.PI / 4;
    const { radius, depth } = bands[band];
    const r = band >= 3 && i % 2 ? radius * Math.SQRT1_2 : radius;
    return [Math.cos(angle) * r, Math.sin(angle) * r, depth];
  }
  for (let b = 1; b < bands.length; b++) {
    const color = new THREE.Color(bands[b].tint).toArray();
    for (let i = 0; i < 8; i++) {
      const a = point(i, b - 1), d = point(i + 1, b - 1);
      const c = point(i, b), e = point(i + 1, b);
      vertices.push(...a, ...d, ...c, ...c, ...d, ...e);
      for (let j = 0; j < 6; j++) colors.push(...color);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function addRedAltar(root: THREE.Group, sim: Sim) {
  const altar = sim.stars.find((star) => star.reds > 0);
  if (!altar || (sim.level.id !== "meadow" && altar.requiredSupportIndex == null)) return;
  const base = new THREE.Mesh(
    new THREE.CircleGeometry(1.12, 8, Math.PI / 8),
    new THREE.MeshBasicMaterial({ color: 0x194943 }),
  );
  base.name = `${sim.level.id}-red-altar`;
  base.rotation.x = -Math.PI / 2;
  base.position.set(altar.x, sim.solids[altar.requiredSupportIndex ?? 0].max[1] + 0.015, altar.z);
  const sockets = new THREE.InstancedMesh(new THREE.RingGeometry(0.105, 0.17, 4),
    new THREE.MeshBasicMaterial({ color: 0xffdfa1 }), altar.reds);
  const gems = new THREE.InstancedMesh(new THREE.CircleGeometry(0.11, 4),
    new THREE.MeshBasicMaterial({ color: 0xff5350 }), altar.reds);
  for (let i = 0; i < altar.reds; i++) {
    const angle = i * Math.PI * 2 / altar.reds;
    const matrix = new THREE.Matrix4().setPosition(0.78 * Math.sin(angle), 0.78 * Math.cos(angle), 0.008);
    sockets.setMatrixAt(i, matrix);
    gems.setMatrixAt(i, matrix);
  }
  // Start with the bounds of all eight gems. Three otherwise caches the
  // empty sphere on the very first frame, when the run still has zero reds.
  gems.computeBoundingSphere();
  base.add(sockets, gems);
  root.add(base);
  return () => { gems.count = altar.got ? altar.reds : sim.reds; };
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
export function addCourseMarks(root: THREE.Group, sim: Sim, ramp: THREE.Texture, illustrated = true) {
  if (illustrated && sim.level.id === "meadow") root.add(wildflowers(sim.solids));
  const syncAltar = addRedAltar(root, sim);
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
    syncAltar?.();
    if (rank === lastRank) return;
    lastRank = rank;
    for (const mark of marks) {
      const lit = rank >= mark.rank;
      mark.paint.color.set(lit ? 0xffd15c : 0xfff1c4);
      mark.paint.emissive.set(lit ? 0x925312 : 0);
    }
  };
}
