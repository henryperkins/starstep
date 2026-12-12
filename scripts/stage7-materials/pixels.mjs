// Independent, read-only analysis of the specific non-interlaced RGBA8
// browser PNGs in the proof. The source files are never re-encoded.
import { inflateSync } from "node:zlib";
import { check } from "./protocol.mjs";
import { equal } from "./evidence.mjs";

const paeth = (a, b, c) => {
  const p = a + b - c,
    da = Math.abs(p - a),
    db = Math.abs(p - b),
    dc = Math.abs(p - c);
  return da <= db && da <= dc ? a : db <= dc ? b : c;
};
export function rgba(buffer, w, h) {
  check(
    buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
      buffer.readUInt32BE(16) === w &&
      buffer.readUInt32BE(20) === h &&
      buffer.subarray(24, 29).toString("hex") === "0806000000",
    "Expected RGBA8 capture",
  );
  const idat = [];
  for (let i = 8; i < buffer.length;) {
    const n = buffer.readUInt32BE(i),
      k = buffer.toString("ascii", i + 4, i + 8);
    if (k === "IDAT") idat.push(buffer.subarray(i + 8, i + 8 + n));
    i += n + 12;
    if (k === "IEND") break;
  }
  const stride = w * 4;
  const data = inflateSync(Buffer.concat(idat), { maxOutputLength: h * (stride + 1) });
  check(data.length === h * (stride + 1), "Truncated PNG");
  const dest = Buffer.allocUnsafe(h * stride);
  let src = 0,
    pos = 0;
  for (let y = 0; y < h; y++) {
    const filter = data[src++];
    check(filter <= 4, "PNG filter");
    for (let col = 0; col < stride; col++) {
      const left = col >= 4 ? dest[pos - 4] : 0,
        top = y ? dest[pos - stride] : 0,
        diag = y && col >= 4 ? dest[pos - stride - 4] : 0;
      const sample =
        filter === 0
          ? 0
          : filter === 1
            ? left
            : filter === 2
              ? top
              : filter === 3
                ? (left + top) >> 1
                : paeth(left, top, diag);
      dest[pos++] = sample + data[src++];
    }
  }
  return dest;
}
function grayValue(bytes, j) {
  return Math.round(0.2126 * bytes[j] + 0.7152 * bytes[j + 1] + 0.0722 * bytes[j + 2]);
}
function rgb(bytes, j) {
  return (bytes[j] << 16) | (bytes[j + 1] << 8) | bytes[j + 2];
}
function checkGray(color, gray) {
  for (let j = 0; j < gray.length; j += 4) {
    const y = grayValue(color, j);
    if (gray[j] !== y || gray[j + 1] !== y || gray[j + 2] !== y || gray[j + 3] !== color[j + 3])
      throw new Error("Incorrect grayscale at pixel " + j / 4);
  }
}
export function analyzePixels(c, get) {
  const [w, h] = c.frames.A.profile.buffer;
  const load = (name) => rgba(get(name), w, h);
  const a = load("A"),
    b = load("B"),
    m = load("ids"),
    ga = load("A-gray"),
    gb = load("B-gray");
  checkGray(a, ga);
  checkGray(b, gb);
  const totals = new Map(
    Object.entries(c.palette).map(([role, key]) => [key, { role, n: 0, a: 0, b: 0, delta: 0 }]),
  );
  let changed = 0,
    outside = 0,
    fringe = 0,
    background = 0;
  // Limestone (both edges) against unmodified neighboring scenery. Omit
  // joints with the tablet and pixels without a full sample on either side.
  let edgeSamples = 0,
    edgeA = 0,
    edgeB = 0;
  const stride = c.result.stride;
  for (let j = 0; j < m.length; j += 4) {
    const id = rgb(m, j),
      r = totals.get(id);
    const differs = rgb(a, j) !== rgb(b, j) || a[j + 3] !== b[j + 3];
    if (differs) changed++;
    if (id === 0) {
      background++;
      if (differs) outside++;
    } else if (!r) {
      if (differs) fringe++;
    } else {
      r.n++;
      r.a += ga[j];
      r.b += gb[j];
      r.delta += Math.abs(ga[j] - gb[j]);
      if (r.role !== "limestone") continue;
      const x = (j / 4) % w;
      if (x < stride || x >= w - stride) continue;
      for (const d of [-4, 4]) {
        if (rgb(m, j + d) === id || rgb(m, j - d) !== id) continue;
        const k = j + d * stride;
        if (rgb(m, k) !== 0) continue;
        edgeSamples++;
        edgeA += Math.abs(ga[j] - ga[k]);
        edgeB += Math.abs(gb[j] - gb[k]);
      }
    }
  }
  for (const { role, n, a: sumA, b: sumB, delta } of totals.values()) {
    const r = c.result.byRole[role];
    equal(n, r?.A.n ?? 0, role + " samples");
    if (n)
      equal(
        [sumA / n, sumB / n, delta / n],
        [r.A.mean, r.B.mean, r.absolute.mean],
        role + " grayscale means",
      );
  }
  check(changed > 0, "Identical treatments");
  return {
    size: w * h,
    changed,
    background,
    outside,
    fringe,
    stoneEdge: edgeSamples
      ? { n: edgeSamples, A: edgeA / edgeSamples, B: edgeB / edgeSamples }
      : null,
  };
}
