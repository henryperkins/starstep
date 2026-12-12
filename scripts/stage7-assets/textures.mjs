import { createRequire } from "node:module";
import { crc32, inflateSync } from "node:zlib";
import { indexIn, object, integer, vector, requireThat } from "./binary.mjs";

const pngSignature = Buffer.from("89504e470d0a1a0a", "hex");
const req = createRequire(import.meta.url);
const colorSlots = new Set(["baseColorTexture", "emissiveTexture"]);
const slots = [
  "baseColorTexture",
  "metallicRoughnessTexture",
  "normalTexture",
  "occlusionTexture",
  "emissiveTexture",
];

function decode(bytes, mime, ceiling, where) {
  const check = (v, msg) => requireThat(v, "image", where, msg);
  const size = (width, height) =>
    requireThat(
      width > 0 && height > 0 && width <= ceiling && height <= ceiling,
      "texture",
      where,
      "Texture " +
        width +
        " × " +
        height +
        " exceeds the tested " +
        ceiling +
        " px atlas profile or has zero size",
    );
  if (mime === "image/jpeg") {
    check(
      bytes.length >= 4 &&
        bytes.readUInt16BE() === 0xffd8 &&
        bytes.readUInt16BE(bytes.length - 2) === 0xffd9,
      "Missing JPEG signature or end marker",
    );
    let decoder;
    try {
      decoder = req("jpeg-js");
    } catch {
      check(false, "JPEG decoder unavailable. Install the isolated Stage 7 tooling dependencies.");
    }
    let image;
    try {
      image = decoder.decode(bytes, {
        useTArray: true,
        tolerantDecoding: false,
        maxMemoryUsageInMB: 64,
        maxResolutionInMP: 4,
      });
    } catch {
      check(false, "JPEG pixels could not be decoded within the import profile");
    }
    size(image.width, image.height);
    return { width: image.width, height: image.height, transfer: null };
  }
  check(
    mime === "image/png" && bytes.subarray(0, 8).equals(pngSignature),
    "Expected a matching PNG or JPEG signature and MIME type",
  );
  let cursor = 8,
    width,
    height,
    bpp,
    transfer = null,
    ended = false;
  const data = [];
  while (cursor < bytes.length) {
    check(cursor + 12 <= bytes.length && !ended, "Invalid PNG chunk boundary");
    const n = bytes.readUInt32BE(cursor),
      tag = bytes.toString("ascii", cursor + 4, cursor + 8),
      p = cursor + 8;
    check(
      p + n + 4 <= bytes.length &&
        crc32(bytes.subarray(cursor + 4, p + n)) === bytes.readUInt32BE(p + n),
      "Invalid PNG length or checksum",
    );
    if (tag === "IHDR") {
      check(cursor === 8 && n === 13, "Invalid image header");
      width = bytes.readUInt32BE(p);
      height = bytes.readUInt32BE(p + 4);
      size(width, height);
      bpp = { 0: 1, 2: 3, 4: 2, 6: 4 }[bytes[p + 9]];
      check(
        bytes[p + 8] === 8 &&
          bpp &&
          bytes[p + 10] === 0 &&
          bytes[p + 11] === 0 &&
          bytes[p + 12] === 0,
        "Export an 8-bit, non-interlaced grayscale, RGB or RGBA PNG",
      );
    } else {
      check(width, "IHDR must be first");
      if (tag === "IDAT") data.push(bytes.subarray(p, p + n));
      else if (tag === "IEND") {
        check(n === 0, "Invalid end marker");
        ended = true;
      } else if (tag === "sRGB" || tag === "gAMA") {
        check(tag === "sRGB" ? n === 1 && bytes[p] <= 3 : n === 4, "Invalid PNG transfer function");
        const gamma = tag === "gAMA" ? bytes.readUInt32BE(p) : 45455;
        const curve = gamma === 100000 ? "linear" : Math.abs(gamma - 45455) < 10 ? "srgb" : "other";
        requireThat(
          !transfer || transfer === curve,
          "color-space",
          where,
          "Contradictory PNG color declarations",
        );
        transfer = curve;
      } else if (tag === "iCCP")
        requireThat(
          false,
          "color-space",
          where,
          "Convert embedded color profiles to the assigned sRGB or linear space",
        );
      else check(tag === "PLTE" || /^[a-z]/.test(tag), "Unsupported PNG critical chunk " + tag);
    }
    cursor = p + n + 4;
  }
  check(ended && data.length, "PNG needs IDAT and IEND");
  const row = width * bpp,
    expect = (row + 1) * height;
  let raw;
  try {
    raw = inflateSync(Buffer.concat(data), { maxOutputLength: expect });
  } catch {
    check(false, "PNG compressed scanlines do not decode");
  }
  check(raw.length === expect, "Incorrect PNG pixel count");
  // Reverse each scanline filter. A correct header alone is not proof of decodable art.
  for (let line = 0; line < height; line++) {
    const k = line * (row + 1),
      filter = raw[k];
    check(filter <= 4, "Invalid PNG filter");
    if (filter === 0) continue;
    for (let col = 0; col < row; col++) {
      const j = k + 1 + col,
        l = col >= bpp ? raw[j - bpp] : 0,
        u = line ? raw[j - row - 1] : 0,
        d = line && col >= bpp ? raw[j - row - 1 - bpp] : 0;
      const p = l + u - d,
        a = Math.abs(p - l),
        b = Math.abs(p - u),
        c = Math.abs(p - d);
      raw[j] +=
        filter === 1
          ? l
          : filter === 2
            ? u
            : filter === 3
              ? Math.floor((l + u) / 2)
              : a <= b && a <= c
                ? l
                : b <= c
                  ? u
                  : d;
    }
  }
  return { width, height, transfer };
}

export function textureInfo(g, data, contract) {
  const images = g.images ?? [],
    textures = g.textures ?? [],
    samplers = g.samplers ?? [];
  requireThat(
    [images, textures, samplers].every(Array.isArray),
    "texture",
    "textures",
    "Invalid image, texture or sampler list",
  );
  const deps = new Map();
  for (const [n, s] of samplers.entries()) {
    requireThat(
      object(s) &&
        (!("magFilter" in s) || [9728, 9729].includes(s.magFilter)) &&
        (!("minFilter" in s) || [9728, 9729, 9984, 9985, 9986, 9987].includes(s.minFilter)) &&
        [s.wrapS ?? 10497, s.wrapT ?? 10497].every((v) => [33071, 33648, 10497].includes(v)),
      "texture",
      "samplers/" + n,
      "Invalid texture sampler",
    );
  }
  for (const [i, t] of textures.entries()) {
    requireThat(
      object(t) && indexIn(images, t.source) && (!("sampler" in t) || indexIn(samplers, t.sampler)),
      "texture",
      "textures/" + i,
      "Missing texture source or sampler",
    );
  }
  const colorSpaces = images.map(() => new Set());
  const bound = new Set();
  for (const [i, mat] of (g.materials ?? []).entries()) {
    const location = "materials/" + i;
    requireThat(object(mat), "material", location, "Invalid material");
    const pbr = mat.pbrMetallicRoughness ?? {};
    requireThat(
      ["OPAQUE", "BLEND", "MASK"].includes(mat.alphaMode ?? "OPAQUE") &&
        (!("alphaCutoff" in mat) || (Number.isFinite(mat.alphaCutoff) && mat.alphaCutoff >= 0)),
      "material",
      location,
      "Invalid alpha function",
    );
    requireThat(
      object(pbr) &&
        [pbr.metallicFactor ?? 1, pbr.roughnessFactor ?? 1].every(
          (v) => Number.isFinite(v) && v >= 0 && v <= 1,
        ) &&
        (!pbr.baseColorFactor ||
          (vector(pbr.baseColorFactor, 4) && pbr.baseColorFactor.every((v) => v >= 0 && v <= 1))),
      "material",
      location,
      "Invalid PBR factor",
    );
    const uv = new Set();
    deps.set(i, uv);
    for (const slot of slots) {
      const info =
        slot === "baseColorTexture" || slot === "metallicRoughnessTexture" ? pbr[slot] : mat[slot];
      if (info === undefined) continue;
      requireThat(
        object(info) && indexIn(textures, info.index) && integer(info.texCoord ?? 0),
        "texture",
        location,
        "Invalid " + slot,
      );
      uv.add("TEXCOORD_" + (info.texCoord ?? 0));
      const src = textures[info.index].source;
      bound.add(info.index);
      colorSpaces[src].add(colorSlots.has(slot) ? "srgb" : "linear");
    }
  }
  requireThat(
    bound.size === textures.length,
    "texture",
    "textures",
    "Unreferenced texture in export",
  );
  const result = images.map((image, i) => {
    const loc = "images/" + i;
    requireThat(
      object(image) &&
        indexIn(data.views, image.bufferView) &&
        !("uri" in image) &&
        !g.bufferViews[image.bufferView].byteStride &&
        !g.bufferViews[image.bufferView].target,
      "image",
      loc,
      "Image must have its own embedded view",
    );
    const actual = decode(
      data.views[image.bufferView],
      image.mimeType,
      contract.base_color_atlas_max_px,
      loc,
    );
    const roles = colorSpaces[i];
    const [colorSpace] = roles;
    requireThat(
      roles.size === 1 && (!actual.transfer || actual.transfer === colorSpace),
      "color-space",
      loc,
      "Use sRGB for color and linear for data. A single image must have one role.",
    );
    return {
      image: i,
      mimeType: image.mimeType,
      width: actual.width,
      height: actual.height,
      colorSpace,
      declared: actual.transfer,
      encodedBytes: data.views[image.bufferView].length,
    };
  });
  requireThat(g.materials?.length, "texture", "materials", "Missing Pip materials");
  for (const [i, material] of g.materials.entries()) {
    requireThat(
      material.pbrMetallicRoughness?.baseColorTexture,
      "texture",
      "materials/" + i,
      "Missing the required Pip base-color atlas",
    );
  }
  requireThat(
    g.materials.some((m) => {
      const alpha = m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1;
      return m.alphaMode === "BLEND"
        ? alpha > 0
        : m.alphaMode === "MASK"
          ? alpha >= (m.alphaCutoff ?? 0.5)
          : true;
    }),
    "material",
    "materials",
    "All material factors completely hide the mesh",
  );
  return { textures: result, uvFor: deps };
}
