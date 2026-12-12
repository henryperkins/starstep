// Offline GLB 2.0 reader for the tested hero profile. No URI resolution or mesh codecs.
export class Finding extends Error {
  constructor(code, location, message) {
    super(message);
    this.code = code;
    this.location = "glb/" + location;
  }
}
export function requireThat(condition, code, location, message) {
  if (!condition) throw new Finding(code, location, message);
}
export const integer = (v) => Number.isSafeInteger(v) && v >= 0;
export const indexIn = (array, i) => integer(i) && i < array.length;
export const object = (v) => !!v && typeof v === "object" && !Array.isArray(v);
export const vector = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
export const close = (x, y, eps = 1e-5) => Math.abs(x - y) <= eps;
export const same = (a, b, eps = 1e-5) =>
  a.length === b.length && a.every((v, k) => close(v, b[k], eps));

export function unpack(bytes) {
  const check = (ok, why) => requireThat(ok, "container", "container", why);
  check(Buffer.isBuffer(bytes) && bytes.length >= 20, "Expected a complete GLB buffer");
  check(bytes.readUInt32LE(0) === 0x46546c67 && bytes.readUInt32LE(4) === 2, "Expected GLB 2.0");
  check(bytes.readUInt32LE(8) === bytes.length, "File size differs from the header");
  let cursor = 12;
  const chunk = (tag) => {
    check(cursor + 8 <= bytes.length, "Truncated chunk header");
    const n = bytes.readUInt32LE(cursor);
    check(
      n > 0 && n % 4 === 0 && cursor + 8 + n <= bytes.length,
      "Invalid chunk size or alignment",
    );
    check(bytes.readUInt32LE(cursor + 4) === tag, "Expected JSON then a single embedded BIN");
    cursor += 8 + n;
    return bytes.subarray(cursor - n, cursor);
  };
  const raw = chunk(0x4e4f534a);
  let json;
  try {
    json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  } catch {
    check(false, "Malformed UTF-8 JSON chunk");
  }
  check(object(json), "Expected a JSON object");
  const bin = cursor < bytes.length ? chunk(0x004e4942) : null;
  check(cursor === bytes.length, "Trailing chunk or data");
  return { json, bin };
}

function checkExtensions(json) {
  // Core-only export until a codec or material extension has passed the loader trial.
  for (const field of ["extensionsUsed", "extensionsRequired"]) {
    if (field in json)
      requireThat(
        Array.isArray(json[field]) && json[field].length === 0,
        "extension",
        field,
        "Only core glTF is qualified for this import profile",
      );
  }
  const stack = [json];
  while (stack.length) {
    const value = stack.pop();
    if ("extensions" in value)
      requireThat(
        object(value.extensions) && Object.keys(value.extensions).length === 0,
        "extension",
        "extensions",
        "Unqualified extension payload",
      );
    for (const [key, item] of Object.entries(value))
      if (key !== "extras" && item && typeof item === "object") stack.push(item);
  }
}

const components = new Map([
  [5120, [1, "readInt8", 127]],
  [5121, [1, "readUInt8", 255]],
  [5122, [2, "readInt16LE", 32767]],
  [5123, [2, "readUInt16LE", 65535]],
  [5125, [4, "readUInt32LE", 4294967295]],
  [5126, [4, "readFloatLE", null]],
]);
const widths = new Map([
  ["SCALAR", 1],
  ["VEC2", 2],
  ["VEC3", 3],
  ["VEC4", 4],
  ["MAT4", 16],
]);

export function streams(json, bin) {
  requireThat(
    json.asset?.version === "2.0" &&
      (!("minVersion" in json.asset) || json.asset.minVersion === "2.0"),
    "version",
    "asset",
    "Expected glTF 2.0",
  );
  checkExtensions(json);
  const spec = json.buffers?.[0],
    limit = spec?.byteLength;
  requireThat(
    bin &&
      Array.isArray(json.buffers) &&
      json.buffers.length === 1 &&
      object(spec) &&
      !("uri" in spec) &&
      integer(limit) &&
      limit > 0 &&
      limit <= bin.length &&
      bin.length - limit <= 3 &&
      bin.subarray(limit).every((x) => x === 0),
    "buffer",
    "buffers",
    "Expected one embedded buffer, exact byte length and zero padding",
  );
  requireThat(
    Array.isArray(json.bufferViews) && json.bufferViews.length,
    "view",
    "bufferViews",
    "Missing buffer views",
  );
  const views = json.bufferViews.map((v, i) => {
    const where = "bufferViews/" + i,
      offset = v?.byteOffset ?? 0,
      n = v?.byteLength;
    requireThat(
      object(v) &&
        v.buffer === 0 &&
        integer(offset) &&
        integer(n) &&
        n > 0 &&
        offset + n <= limit &&
        (!("target" in v) || [34962, 34963].includes(v.target)),
      "view",
      where,
      "Invalid buffer, target or byte range",
    );
    if ("byteStride" in v)
      requireThat(
        integer(v.byteStride) && v.byteStride >= 4 && v.byteStride <= 252 && v.byteStride % 4 === 0,
        "view",
        where,
        "Invalid byte stride",
      );
    return bin.subarray(offset, offset + n);
  });
  requireThat(
    Array.isArray(json.accessors) && json.accessors.length,
    "accessor",
    "accessors",
    "No accessor data",
  );
  // Prevent thousands of small aliases from expanding a bounded file into an unbounded scan.
  let expanded = 0;
  const arrays = json.accessors.map((spec, i) => {
    const where = "accessors/" + i;
    const verify = (ok, msg) => requireThat(ok, "accessor", where, msg);
    verify(
      object(spec) && indexIn(views, spec.bufferView) && !("sparse" in spec),
      "Expected a dense embedded accessor",
    );
    const { componentType, type, count, byteOffset = 0, normalized = false } = spec;
    verify(
      components.has(componentType) &&
        widths.has(type) &&
        integer(count) &&
        count > 0 &&
        integer(byteOffset),
      "Invalid component, dimension, count or offset",
    );
    verify(
      typeof normalized === "boolean" && (!normalized || componentType < 5125),
      "Invalid normalization",
    );
    const [size, read, max] = components.get(componentType),
      lanes = widths.get(type);
    const v = json.bufferViews[spec.bufferView],
      bytes = views[spec.bufferView];
    const stride = v.byteStride ?? size * lanes;
    requireThat(stride >= size * lanes, "view", where, "Stride is smaller than an element");
    verify(
      byteOffset % size === 0 && ((v.byteOffset ?? 0) + byteOffset) % size === 0,
      "Misaligned accessor",
    );
    verify(
      count <= bytes.length && byteOffset + (count - 1) * stride + lanes * size <= bytes.length,
      "Accessor exceeds its view",
    );
    expanded += count * size * lanes;
    verify(expanded <= 32 * 1024 * 1024, "Excessive overlapping accessor data");
    const values = new Float64Array(count * lanes);
    const min = Array(lanes).fill(Infinity),
      high = Array(lanes).fill(-Infinity);
    for (let j = 0; j < count; j++)
      for (let k = 0; k < lanes; k++) {
        const n = bytes[read](byteOffset + j * stride + k * size);
        requireThat(Number.isFinite(n), "numeric", where, "Non-finite component at element " + j);
        min[k] = Math.min(min[k], n);
        high[k] = Math.max(high[k], n);
        values[j * lanes + k] = normalized ? Math.max(n / max, -1) : n;
      }
    for (const [field, actual] of [
      ["min", min],
      ["max", high],
    ]) {
      if (field in spec)
        requireThat(
          vector(spec[field], lanes) &&
            same(actual, spec[field], componentType === 5126 ? 1e-5 : 0),
          "range",
          where,
          "Declared " + field + " disagrees with binary values",
        );
    }
    return {
      spec,
      count,
      lanes,
      componentType,
      type,
      normalized,
      values,
      view: v,
      stride,
      byteOffset,
      row: (j) => Array.from(values.subarray(j * lanes, (j + 1) * lanes)),
    };
  });
  function get(i, code, where) {
    requireThat(indexIn(arrays, i), code, where, "Missing or invalid accessor index " + i);
    return arrays[i];
  }
  return { get, views };
}
