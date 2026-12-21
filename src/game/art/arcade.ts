import * as T from "three";

// The arcade charter is 512 px wide, with two lancets to a course.
// Positions are measured from the upper left of one bay. The outer
// arch sits exactly on the old paint plane. Only its reveal goes inward.
type UVZ = [number, number, number];
const segments = 6;
function arch(i: number, inner: boolean, setback: number): UVZ {
  const t = Math.abs(i) / segments;
  const u = (2 * t - t * t) * (inner ? 0.247 : 0.316);
  const v = inner ? 0.206 + 0.083 * t + 0.13 * t * t : 0.163 + 0.109 * t + 0.147 * t * t;
  return [0.5 + Math.sign(i) * u, v, inner ? -setback : 0];
}

// One physical face in, one indexed face out. The chart repeats
// at exactly the original pitch, including on high and rotated walls.
export function vaultFace(face: T.BufferGeometry) {
  const { position: p, uv, normal } = face.attributes;
  if (Math.abs(normal.getY(0)) > 0.5) return face.clone();
  const point = (i: number) => new T.Vector3().fromBufferAttribute(p, i);
  const origin = point(0), east = point(1).sub(origin), down = point(2).sub(origin);
  const outward = new T.Vector3().fromBufferAttribute(normal, 0);
  const columns = 2 * uv.getX(1), rows = uv.getY(0);
  const setback = Math.min(0.28, east.length() / columns * 0.105, 0.062 * down.length() / rows);
  const shade = new T.Color(0x6771a3), highlight = new T.Color(0xffefd4);
  const points: number[] = [], ink: number[] = [], tex: number[] = [], indices: number[] = [];
  const pos = new T.Vector3(), tint = new T.Color();
  for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
    const put = ([u, v, z]: UVZ) => {
      const x = (col + u) / columns, y = (row + v) / rows;
      pos.copy(origin).addScaledVector(east, x).addScaledVector(down, y).addScaledVector(outward, z);
      points.push(pos.x, pos.y, pos.z);
      tex.push((col + u) / 2, rows - row - v);
      tint.copy(highlight).lerp(shade, y);
      ink.push(tint.r, tint.g, tint.b);
    };
    // Clockwise on the canvas, reversed for an outward world normal.
    const quad = (a: UVZ, b: UVZ, c: UVZ, d: UVZ) => {
      const i = points.length / 3;
      put(a); put(b); put(c); put(d);
      indices.push(i, i + 2, i + 1, i, i + 3, i + 2);
    };
    for (let i = -segments; i < segments; i++) {
      const a = arch(i, false, setback), b = arch(i + 1, false, setback);
      const c = arch(i + 1, true, setback), d = arch(i, true, setback);
      quad([a[0], 0, 0], [b[0], 0, 0], b, a);
      quad(a, b, c, d);
      quad(d, c, [c[0], 0.884, -setback], [d[0], 0.884, -setback]);
    }
    const l = arch(-segments, false, setback), r = arch(segments, false, setback);
    const a = arch(-segments, true, setback), b = arch(segments, true, setback);
    const L: UVZ = [l[0], 0.925, 0], R: UVZ = [r[0], 0.925, 0];
    const A: UVZ = [a[0], 0.884, -setback], B: UVZ = [b[0], 0.884, -setback];
    quad([0, 0, 0], [l[0], 0, 0], [l[0], 1, 0], [0, 1, 0]);
    quad([r[0], 0, 0], [1, 0, 0], [1, 1, 0], [r[0], 1, 0]);
    quad(l, a, A, L);
    quad(b, r, R, B);
    quad(A, B, R, L);
    quad(L, R, [r[0], 1, 0], [l[0], 1, 0]);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(ink, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
