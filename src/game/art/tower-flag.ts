import * as T from "three";
import { breath, breezeAt } from "@/game/presentation";

const columns = 12, rows = 4;

// The same swallowtail as the flat pennant, cut finely enough to ripple.
function weave() {
  const xyz: number[] = [], uv: number[] = [], faces: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const v = 2 * j / rows - 1;
    const x = i / columns * (0.56 + 0.14 * Math.abs(v)), y = 0.19 * v;
    xyz.push(x, y, 0);
    uv.push(x / 0.7, 0.5 + y / 0.38);
    if (i === columns || j === rows) continue;
    const k = j * (columns + 1) + i, up = k + columns + 1;
    faces.push(k, k + 1, up + 1, k, up + 1, up);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  // Leave room for the ripple and the sag.
  g.boundingSphere!.radius += 0.25;
  return g;
}

/** Ripple the pennant on a pole at x, z with the shared gust. Its painted
 * cloth is kept between visits, so only the shape changes here. */
export function towerFlag(flag: T.Mesh, x: number, z: number) {
  const flat = flag.geometry;
  let fabric: T.BufferGeometry | undefined, rest = new Float32Array(), last = -1;
  return {
    /** Without `air`, hand back the flat pennant of the earlier view. */
    show(air: number | undefined) {
      if (air === undefined) {
        flag.geometry = flat;
        return;
      }
      if (!fabric) {
        fabric = weave();
        rest = Float32Array.from(fabric.attributes.position.array);
        last = -1;
      }
      flag.geometry = fabric;
      const open = breath(air);
      // Trail downwind, along the same bearing as the grass.
      flag.rotation.y = -open * (0.47 + 0.05 * Math.sin(air * 1.3));
      if (last === air) return;
      last = air;
      const gust = open * Math.max(0, breezeAt(x, z, air));
      const p = fabric.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = rest[i * 3] / 0.7, y = rest[i * 3 + 1];
        const sag = 0.13 * u * u * (open - gust);
        p.setXYZ(i, rest[i * 3] - 0.35 * sag, y - sag,
          u * (0.022 * open + 0.075 * gust) * Math.sin(6.4 * u - 5.6 * air + 1.5 * y));
      }
      p.needsUpdate = true;
      fabric.computeVertexNormals();
    },
    dispose() {
      flag.geometry = flat;
      fabric?.dispose();
      fabric = undefined;
    },
  };
}
