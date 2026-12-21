import * as T from "three";

export type Point = [number, number, number];
type Face = "front" | "back" | "left" | "right" | "top" | "bottom";
const { cos, sin, PI } = Math;
export const turn = 2 * PI;

// A brush on a plane of an existing solid. XY is the drawing, positive Z
// points off that plane. All work is batched into one indexed geometry.
// Only the vertex data survives the construction of the course.
export class Inlay {
  private readonly xyz: number[] = [];
  private readonly colors: number[] = [];
  private readonly faces: number[] = [];
  private readonly palette = new Map<number, T.Color>();
  private x = 0;
  private y = 0;
  private z = 0;
  private face: Face = "front";
  private relief?: (p: Point) => Point;

  at(face: Face, x: number, y: number, z: number) {
    this.relief = undefined;
    this.face = face;
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  // Project an engraving on the current face only. Moving the brush to
  // the next face returns it to a flat plane.
  project(map: (p: Point) => Point) {
    this.relief = map;
    return this;
  }
  private put(p: Point, hex: number) {
    const [u, v, w] = this.relief ? this.relief(p) : p, x = this.x, y = this.y, z = this.z;
    switch (this.face) {
      case "front": this.xyz.push(x + u, y + v, z + w); break;
      case "back": this.xyz.push(x - u, y + v, z - w); break;
      case "top": this.xyz.push(x + u, y + w, z - v); break;
      case "bottom": this.xyz.push(x + u, y - w, z + v); break;
      case "right": this.xyz.push(x + w, y + v, z - u); break;
      case "left": this.xyz.push(x - w, y + v, z + u); break;
    }
    let c = this.palette.get(hex);
    if (!c) this.palette.set(hex, c = new T.Color(hex));
    this.colors.push(c.r, c.g, c.b);
  }
  tri(a: Point, b: Point, c: Point, ink: number, mid = ink, end = ink) {
    const i = this.xyz.length / 3;
    this.put(a, ink);
    this.put(b, mid);
    this.put(c, end);
    this.faces.push(i, i + 1, i + 2);
  }
  quad(a: Point, b: Point, c: Point, d: Point, ink: number, top = ink) {
    const i = this.xyz.length / 3;
    this.put(a, ink);
    this.put(b, ink);
    this.put(c, top);
    this.put(d, top);
    this.faces.push(i, i + 1, i + 2, i + 2, i + 3, i);
  }
  rect(x: number, y: number, width: number, height: number, z: number, ink: number, top = ink) {
    const l = x - width / 2, r = x + width / 2, b = y - height / 2, h = y + height / 2;
    this.quad([l, b, z], [r, b, z], [r, h, z], [l, h, z], ink, top);
  }
  jewel(x: number, y: number, w: number, h: number, z: number, light: number, shadow: number, height = 0) {
    const l: Point = [x - w, y, z], r: Point = [x + w, y, z], b: Point = [x, y - h, z], t: Point = [x, y + h, z];
    const k: Point = [x, y, z + height];
    this.tri(b, r, k, shadow);
    this.tri(k, r, t, shadow, light, light);
    this.tri(k, t, l, light);
    this.tri(l, b, k, light, shadow, light);
  }
  rim(x: number, y: number, inner: number, outer: number, z: number, ink: number, n = 24,
    start = 0, span = turn, far = z, lip = ink) {
    const p = (a: number, r: number, depth: number): Point => [x + cos(a) * r, y + sin(a) * r, depth];
    for (let i = 0; i < n; i++) {
      const a = start + i * span / n, b = start + (i + 1) * span / n;
      const q = p(a, outer, far), r = p(b, outer, far);
      if (inner === 0) this.tri([x, y, z], q, r, ink, lip, lip);
      else this.quad(q, r, p(b, inner, z), p(a, inner, z), lip, ink);
    }
  }
  get empty() { return this.faces.length === 0; }
  get indexCount() { return this.faces.length; }
  get vertexCount() { return this.xyz.length / 3; }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Uint8BufferAttribute(this.colors.map(c => Math.round(c * 255)), 3, true));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    return g;
  }
  // For flush paint, let the underlying wall own depth. Layers in
  // this draw remain in brush order even at a grazing camera angle.
  layer(name: string, ramp?: T.Texture) {
    const m = this.mesh(name, ramp);
    m.renderOrder = 1;
    Object.assign(m.material, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
    return m;
  }
  mesh(name: string, ramp?: T.Texture) {
    const ink = { vertexColors: true, side: T.DoubleSide };
    const material = ramp ? new T.MeshToonMaterial({ ...ink, gradientMap: ramp }) : new T.MeshBasicMaterial(ink);
    const mesh = new T.Mesh(this.geometry(), material);
    mesh.receiveShadow = !!ramp;
    mesh.name = name;
    return mesh;
  }
}
