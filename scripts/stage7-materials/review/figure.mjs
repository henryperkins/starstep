// Fit a sample label to the center of a pixel from the approved model's
// triangle ranges. Read values from the actual engine frame. This diagnostic
// does not render color or generate, edit or replace any artwork.
import { readFigure } from "../evidence.mjs";
import { check } from "../protocol.mjs";
import { rgba } from "../pixels.mjs";
export function modelParts(glb, report) {
  const points = readFigure(glb, report);
  const end = 20 + glb.readUInt32LE(12);
  const g = JSON.parse(glb.subarray(20, end));
  const accessor = g.accessors[g.meshes[0].primitives[0].indices];
  const start = end + 8 + g.bufferViews[accessor.bufferView].byteOffset;
  const triangles = [];
  let cursor = start;
  const names = ["outside"];
  for (const p of report.parts) {
    if (!names.includes(p.name)) names.push(p.name);
    const id = names.indexOf(p.name);
    for (let i = 0; i < p.triangles; i++) {
      triangles.push([
        glb.readUInt16LE(cursor),
        glb.readUInt16LE(cursor + 2),
        glb.readUInt16LE(cursor + 4),
        id,
      ]);
      cursor += 6;
    }
  }
  check(triangles.length === 10376 && names.length < 256, "Unexpected figure");
  return { points: points.map((p) => p.local), names, triangles };
}
const apply = (m, [x, y, z, w]) =>
  [0, 1, 2, 3].map((i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12] * w);
export function projectParts(model, c) {
  const [width, height] = c.frames.A.profile.buffer;
  const { pose, camera } = c.source;
  const vertices = model.points.map(([x, y, z]) => {
    const [a, b, d, w] = apply(
      camera.projection,
      apply(camera.view, apply(pose.hero, [x, y, z, 1])),
    );
    check(w > 0, "Vertex behind the camera");
    return [(a / w + 1) * 0.5 * width, (1 - b / w) * 0.5 * height, d / w];
  });
  const front = new Uint8Array(width * height);
  const depth = new Float64Array(width * height).fill(Infinity);
  for (const [i0, i1, i2, label] of model.triangles) {
    const [x0, y0, z0] = vertices[i0],
      [x1, y1, z1] = vertices[i1],
      [x2, y2, z2] = vertices[i2];
    const ux = x1 - x0,
      uy = y1 - y0,
      vx = x2 - x0,
      vy = y2 - y0;
    const area = ux * vy - uy * vx;
    if (area >= -1e-8) continue; // Three.js front faces in top-down image coordinates.
    const left = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - 0.5));
    const right = Math.min(width - 1, Math.floor(Math.max(x0, x1, x2) - 0.5));
    const top = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5));
    const bottom = Math.min(height - 1, Math.floor(Math.max(y0, y1, y2) - 0.5));
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const rx = x + 0.5 - x0,
          ry = y + 0.5 - y0;
        const u = (rx * vy - ry * vx) / area,
          v = (ux * ry - uy * rx) / area;
        if (u < -1e-8 || v < -1e-8 || u + v > 1.00000001) continue;
        const z = z0 + (z1 - z0) * u + (z2 - z0) * v;
        const at = y * width + x;
        if (z < depth[at]) {
          depth[at] = z;
          front[at] = label;
        }
      }
  }
  return front;
}
const stats = () => ({ count: 0, a: 0, b: 0, ah: new Uint32Array(256), bh: new Uint32Array(256) });
function percentile(hist, count, fraction) {
  const target = Math.ceil(count * fraction);
  let cumulative = 0;
  for (let i = 0; i < 256; i++) {
    cumulative += hist[i];
    if (cumulative >= target) return i;
  }
  throw Error("Empty histogram");
}
export function figureSamples(model, c, get) {
  const [w, h] = c.frames.A.profile.buffer;
  const [left, top, right, bottom] = c.result.heroRect;
  const load = (id) => rgba(get(id), w, h);
  const ids = load("ids"),
    a = load("A-gray"),
    b = load("B-gray");
  const front = projectParts(model, c);
  const mask = (i) =>
    ((ids[4 * i] << 16) | (ids[4 * i + 1] << 8) | ids[4 * i + 2]) === c.palette.pip;
  let matched = 0,
    inside = 0;
  const bins = model.names.map(stats);
  for (let y = top; y < bottom; y++)
    for (let x = left; x < right; x++) {
      const i = y * w + x;
      if (!mask(i)) continue;
      inside++;
      const id = front[i];
      if (!id) continue;
      matched++;
      if (
        front[i - 1] !== id ||
        front[i + 1] !== id ||
        front[i - w] !== id ||
        front[i + w] !== id ||
        !mask(i - 1) ||
        !mask(i + 1) ||
        !mask(i - w) ||
        !mask(i + w)
      )
        continue;
      const t = bins[id],
        v = a[i * 4],
        z = b[i * 4];
      t.count++;
      t.a += v;
      t.b += z;
      t.ah[v]++;
      t.bh[z]++;
    }
  check(inside === c.result.byRole.pip.A.n, "Mask count mismatch");
  const parts = bins.flatMap((t, i) =>
    t.count
      ? [
          {
            piece: model.names[i],
            n: t.count,
            A_mean: t.a / t.count,
            B_mean: t.b / t.count,
            A_minus_B: (t.a - t.b) / t.count,
            A_p05: percentile(t.ah, t.count, 0.05),
            A_p95: percentile(t.ah, t.count, 0.95),
            B_p05: percentile(t.bh, t.count, 0.05),
            B_p95: percentile(t.bh, t.count, 0.95),
          },
        ]
      : [],
  );
  return { inside, matched, fraction: matched / inside, parts };
}
