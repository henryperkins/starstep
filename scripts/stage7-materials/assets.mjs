import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { check, ROLES, keyOf } from "./protocol.mjs";
import { expected } from "./pinned.mjs";
import { sha } from "./digest.mjs";

export function flush(renderer) {
  const gl = renderer.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.finish();
  check(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, "WebGL error");
}
export async function fetchInputs(nonce = "") {
  const records = {};
  const buffers = {};
  await Promise.all(
    Object.entries(expected).map(async ([role, digest]) => {
      const path =
        "assets/" +
        (role === "pip" ? "Pip.glb" : role + ".png") +
        (nonce ? "?run=" + encodeURIComponent(nonce) : "");
      const url = new URL(path, location.href).href;
      const start = performance.now(),
        response = await fetch(url);
      check(response.ok, "Load failed " + role);
      const bytes = await response.arrayBuffer(),
        fetchMs = performance.now() - start;
      const mark = performance.getEntriesByName(url).at(-1);
      const actual = await sha(bytes);
      check(actual === digest, "Unexpected bytes " + role);
      records[role] = {
        sha256: actual,
        raw: bytes.byteLength,
        encoded: mark?.encodedBodySize ?? null,
        transfer: mark?.transferSize ?? null,
        protocol: mark?.nextHopProtocol ?? null,
        fetchMs,
      };
      buffers[role] = bytes;
    }),
  );
  return { records, buffers };
}

async function decodeImage(bytes) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    check(image.naturalWidth === 512 && image.naturalHeight === 512, "Texture dimensions");
    const map = new T.Texture(image);
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    return map;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function loadArt(world, inputs) {
  const { renderer, grad } = world;
  const owned = new Set(),
    maps = {},
    cache = new Map(),
    metrics = {};
  const own = (r) => {
    owned.add(r);
    return r;
  };
  let pip;
  // Serial decodes separate GLB parsing/embedded-image decode from individual surface decodes.
  for (const [role, bytes] of Object.entries(inputs.buffers).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const t = performance.now();
    if (role === "pip") {
      const gltf = await new GLTFLoader().parseAsync(bytes.slice(0), "");
      pip = gltf.scene.getObjectByName("Pip");
      check(
        pip?.isMesh && pip.geometry.index.count === 3 * 10376 && pip.matrix.equals(new T.Matrix4()),
        "Pip geometry",
      );
      check(
        pip.material.isMeshStandardMaterial &&
          pip.material.roughness === ROLES.pip[1] &&
          pip.material.metalness === 0,
        "Pip matte constants",
      );
      check(
        !gltf.animations.length && !pip.isSkinnedMesh && pip.material.color.getHex() === 0xffffff,
        "Static neutral Pip expected",
      );
      check(pip.material.map, "Pip atlas missing");
      own(pip.geometry);
      own(pip.material);
      maps.pip = own(pip.material.map);
      pip.castShadow = true;
    } else {
      const map = (maps[role] = own(await decodeImage(bytes)));
      map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      if (role !== "tablet") map.wrapS = map.wrapT = T.RepeatWrapping;
    }
    const map = maps[role];
    map.name = role;
    check(map.colorSpace === T.SRGBColorSpace, "sRGB input " + role);
    const decoded = performance.now();
    renderer.initTexture(map);
    flush(renderer);
    metrics[role] = {
      decodeMs: decoded - t,
      uploadAndSyncMs: performance.now() - decoded,
      size: [map.image.width, map.image.height],
    };
  }
  const neutral = new T.Box3().setFromBufferAttribute(pip.geometry.attributes.position);
  check(
    Math.abs(neutral.min.y + 0.58) < 1e-5 &&
      neutral.max.y <= 0.80001 &&
      neutral.max.x - neutral.min.x <= 0.78,
    "Contact datum or width",
  );
  const mapSpecs = Object.fromEntries(
    Object.entries(maps).map(([key, t]) => [
      key,
      {
        hash: expected[key],
        size: [t.image.width, t.image.height],
        wrap: [t.wrapS, t.wrapT],
        flipY: t.flipY,
        colorSpace: t.colorSpace,
        anisotropy: t.anisotropy,
      },
    ]),
  );
  function mat(role, mode, vc = false, tint = 0xffffff, emission = 0) {
    const map = maps[role],
      k = keyOf(role, mode, map.id, vc, tint, emission);
    if (!cache.has(k)) {
      const common = { map, color: tint, vertexColors: vc, emissive: emission };
      const m =
        mode === "A"
          ? new T.MeshToonMaterial({ ...common, gradientMap: grad })
          : new T.MeshStandardMaterial({ ...common, metalness: 0, roughness: ROLES[role][1] });
      m.name = role + "-" + mode;
      m.userData.study = { role, mode };
      cache.set(k, own(m));
    }
    return cache.get(k);
  }
  function cacheChecks() {
    const a = mat("meadow", "A"),
      b = mat("meadow", "B"),
      t = mat("meadow", "A", false, 0xf8f4e9);
    check(
      a !== b && a !== t && a.map === t.map && a.map === b.map && a.map === maps.meadow,
      "Paint binding lost with palette change",
    );
    check(
      mat("meadow", "A") === a &&
        mat("sod", "A") !== a &&
        mat("meadow", "A", true) !== a &&
        mat("meadow", "A", false, 0xffffff, 0x000001) !== a,
      "Material cache collision",
    );
    for (const role of Object.keys(maps)) {
      const x = mat(role, "A"),
        y = mat(role, "B");
      check(
        x.isMeshToonMaterial &&
          x.map === maps[role] &&
          x.gradientMap === grad &&
          x.map === y.map &&
          y.roughness === ROLES[role][1] &&
          y.metalness === 0,
        "Material parity " + role,
      );
    }
    return { keys: cache.size, roles: Object.keys(maps), tintKeepsMap: true, cacheHit: true };
  }
  const old = world.hero.children.slice();
  world.hero.add(pip);
  function selectHero(mode) {
    pip.visible = mode !== "native";
    for (const p of old) p.visible = !pip.visible;
    if (pip.visible) pip.material = mat("pip", mode);
  }
  selectHero("native");
  return {
    mat,
    maps,
    pip,
    neutral,
    selectHero,
    metrics,
    mapSpecs,
    cacheChecks,
    dispose() {
      selectHero("native");
      pip.removeFromParent();
      for (const obj of owned) obj.dispose();
      maps.pip.image.close?.();
      cache.clear();
      owned.clear();
    },
  };
}
