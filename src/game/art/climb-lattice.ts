import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { normalOf } from "@/game/climb";
import type { Solid } from "@/game/levels";

/** One batch of lattice bars, slightly proud of the collision faces. */
export function latticeGeometry(solids: readonly Pick<Solid, "min" | "max" | "climb">[]): THREE.BufferGeometry | null {
  const bars: THREE.BufferGeometry[] = [];
  for (const solid of solids) {
    for (const face of solid.climb ?? []) {
      const { nx, nz } = normalOf(face);
      const axis = nx !== 0 ? 0 : 2;
      const tangent = 2 - axis;
      const sign = nx || nz;
      const edge = sign > 0 ? solid.max[axis] : solid.min[axis];
      const plane = edge + sign * 0.04;
      const span = solid.max[tangent] - solid.min[tangent];
      const margin = Math.min(0.2, span / 4);
      const first = solid.min[tangent] + margin;
      const last = solid.max[tangent] - margin;
      const thickness = Math.min(0.07, span / 2);
      const bottom = solid.min[1], top = solid.max[1];
      const bar = (along: number, y: number, width: number, height: number) => {
        const geometry = nx !== 0
          ? new THREE.BoxGeometry(thickness, height, width).translate(plane, y, along)
          : new THREE.BoxGeometry(width, height, thickness).translate(along, y, plane);
        bars.push(geometry);
      };
      for (let along = first; along < last; along += 0.75) {
        bar(along, (bottom + top) / 2, thickness, top - bottom - 0.4);
      }
      bar(last, (bottom + top) / 2, thickness, top - bottom - 0.4);
      for (let y = bottom + 0.4; y <= top - 0.2; y += 0.6) {
        bar((first + last) / 2, y, last - first + thickness, thickness);
      }
    }
  }
  if (!bars.length) return null;
  const geometry = mergeGeometries(bars, false);
  bars.forEach((bar) => bar.dispose());
  return geometry;
}
