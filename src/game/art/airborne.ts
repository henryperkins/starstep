import * as T from "three";
import type { Preset } from "@/game/graphics";
import type { CourseId, Level } from "@/game/levels";
import type { Vec3 } from "@/game/view-clip";
import { breath, breezeAt, density, seedStream } from "@/game/presentation";

type Kind = {
  seed: number; inks: number[]; size: [number, number];
  /** Units a second along the wind, and upward. */
  drift: number; rise: number;
  /** Keep every floor clear to any height, not only above Pip's head. */
  open: boolean;
  shape: number[];
};

// Each thins to a line as it tumbles, which reads as a glint.
const shard = [0, 1, 0, -0.62, 0, 0.16, 0, -1, 0, 0, 1, 0, 0, -1, 0, 0.62, 0, 0.16];
const petal = [
  0, -0.8, 0.1, 0.62, -0.12, 0.24, 0.52, 0.5, 0.12, 0, -0.8, 0.1, 0.52, 0.5, 0.12, 0.05, 0.84, -0.2,
  0, -0.8, 0.1, 0.05, 0.84, -0.2, -0.5, 0.52, 0.12, 0, -0.8, 0.1, -0.5, 0.52, 0.12, -0.62, -0.1, 0.24,
];

const kinds: Partial<Record<CourseId, Kind>> = {
  ember: { seed: 1877, inks: [0xffdc85, 0xffab3d, 0xff7429], size: [0.08, 0.13], drift: 0.42, rise: 0.78, open: true, shape: shard },
  clouds: { seed: 2213, inks: [0xffffff, 0x7fb4e4, 0xf3fbff], size: [0.07, 0.12], drift: 0.92, rise: -0.17, open: false, shape: shard },
  crown: { seed: 3061, inks: [0xfff3ea, 0xffd3cd, 0xf4a9b5], size: [0.09, 0.13], drift: 0.74, rise: -0.3, open: false, shape: petal },
};

const across = 44, tall = 13, lava = 0.08, reach = 1.4;
const ramp = T.MathUtils.smoothstep;
// The nearest copy of a drifting point, in a box that follows Pip.
const near = (at: number, center: number, span: number) => center + T.MathUtils.euclideanModulo(at - center + span / 2, span) - span / 2;

/** A few specks on the course's own gusts. They are placed in the world, so
 * walking passes them, and they grow and shrink at the edge of the box. */
export function airborne(root: T.Group, level: Level, preset: Preset) {
  const kind = kinds[level.id];
  if (!kind) return;
  const { drift, rise, size, inks, open } = kind;
  const floors = level.solids.map(({ min, max, move }) => {
    const x = move?.axis === "x" ? move.amp : 0, z = move?.axis === "z" ? move.amp : 0, y = move?.axis === "y" ? move.amp : 0;
    return [min[0] - x, max[0] + x, min[2] - z, max[2] + z, min[1] - y, max[1] + y];
  });
  // How far a point is from any place Pip may stand, land or hang.
  const clearance = (x: number, y: number, z: number) => {
    let least = 1;
    for (const [left, right, back, front, foot, top] of floors) {
      if (x < left - reach || x > right + reach || z < back - reach || z > front + reach) continue;
      const dx = Math.max(left - x, 0, x - right), dz = Math.max(back - z, 0, z - front);
      const aside = Math.sqrt(dx * dx + dz * dz);
      const above = open ? 0 : Math.max(ramp(y - top, 2.3, 3.3), ramp(foot - y, 0.2, 1));
      least = Math.min(least, Math.max(ramp(aside, 0.3, reach), above));
    }
    return least;
  };
  const pose = new T.Object3D(), eyeline = new T.Line3(), spot = new T.Vector3();
  // Most of Ember is floor, and no ember shows over one.
  const count = density[preset].motes * (open ? 9 : 6);
  let mesh: T.InstancedMesh | undefined;
  let specks: { x: number; y: number; z: number; size: number; pace: number; spin: number }[] = [];

  function build() {
    const rng = seedStream(kind!.seed), shape = new T.BufferGeometry();
    shape.setAttribute("position", new T.Float32BufferAttribute(kind!.shape, 3));
    mesh = new T.InstancedMesh(shape, new T.MeshBasicMaterial({ side: T.DoubleSide }), count);
    mesh.name = "breeze-flecks";
    mesh.frustumCulled = false;
    specks = Array.from({ length: count }, (_, i) => {
      mesh!.setColorAt(i, new T.Color(inks[i % inks.length]));
      return { x: rng() * across, y: rng() * tall, z: rng() * across, size: T.MathUtils.lerp(size[0], size[1], rng()),
        pace: 0.8 + 0.4 * rng(), spin: 1.1 + 1.7 * rng() };
    });
    root.add(mesh);
    return mesh;
  }

  return (air: number, visible: boolean, pip: Vec3, eye: Vec3) => {
    if (!visible) {
      if (mesh) mesh.visible = false;
      return;
    }
    const field = mesh ?? build();
    field.visible = true;
    eyeline.start.copy(eye);
    eyeline.end.set(pip.x, pip.y + 0.7, pip.z);
    const grown = breath(air);
    for (const [i, p] of specks.entries()) {
      const along = air * drift * p.pace;
      const x = near(p.x + 0.83 * along, pip.x, across), z = near(p.z + 0.42 * along, pip.z, across);
      const y = near(p.y + air * rise * p.pace, pip.y + 1.5, tall);
      const edge = Math.min(ramp(across / 2 - Math.max(Math.abs(x - pip.x), Math.abs(z - pip.z)), 0, 4),
        ramp(tall / 2 - Math.abs(y - pip.y - 1.5), 0, 2));
      const push = breezeAt(x, z, air);
      pose.position.set(x + 0.62 * push + 0.16 * Math.sin(1.3 * air + i), y + 0.21 * push + 0.12 * Math.sin(0.9 * air + 2 * i),
        z + 0.31 * push + 0.16 * Math.cos(1.1 * air + i));
      const sight = eyeline.closestPointToPoint(pose.position, true, spot).distanceTo(pose.position);
      let scale = edge * ramp(sight, 1.15, 2.2);
      if (open) scale *= ramp(pose.position.y, lava + 0.1, lava + 1.1);
      if (scale) scale *= clearance(pose.position.x, pose.position.y, pose.position.z);
      pose.rotation.set(p.spin * air, 0.7 * p.spin * air + i, 2 * push + i);
      pose.scale.setScalar(grown * scale * p.size);
      pose.updateMatrix();
      field.setMatrixAt(i, pose.matrix);
    }
    field.instanceMatrix.needsUpdate = true;
  };
}
