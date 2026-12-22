import * as T from "three";
import { Inlay, turn, type Point } from "@/game/art/inlay";
import { gustField } from "@/game/art/wind";
import { breath } from "@/game/presentation";

// A title-only view across the gardens. Coordinates are metres relative
// to the courier, facing the same camera as the courtyard. Nothing in the
// portrait belongs to a level, its collision surfaces or its save.
const { cos, sin, PI } = Math;
const gold = 0xf6b54a, cream = 0xffefb1, slate = 0x486078;
const ivory = 0xffe7bc, plaster = 0xeab687, coral = 0xd4573a;
const leaf = 0x78ac48, pine = 0x236e60, moss = 0x3f8b56;
function series(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Successive crescents with a warm illuminated upper edge. A second,
// lower cloud bank catches the light under the islands.
function banks() {
  const b = new Inlay(), rand = series(18);
  const bank = (x: number, y: number, z: number, w: number, h: number, n: number) => {
    const lumps = Array.from({ length: n }, (_, i) =>
      [(i + 0.38 + rand() * 0.24) / n, (0.75 + rand() * 0.66) / n, 0.45 + rand() * 0.55]);
    const p = (u: number, a: number): Point => {
      let m = 0;
      for (const [c, width, k] of lumps) m = Math.max(m, (1 - ((u - c) / width) ** 2) * k);
      const height = Math.sin(PI * u) ** 0.48 * (0.29 + 0.86 * Math.sqrt(m)) * h;
      return [x + w * (u - 0.5), y + height * a, z];
    };
    for (let i = 0; i < 72; i++) {
      const l = i / 72, r = (i + 1) / 72;
      b.quad(p(l, -0.28), p(r, -0.28), p(r, 0.84), p(l, 0.84), 0x98bfdb, 0xf5f2d9);
      b.quad(p(l, 0.84), p(r, 0.84), p(r, 1), p(l, 1), 0xfff6d0, 0xfffdec);
    }
  };
  bank(-18, 3.1, -36, 27, 6.5, 8);
  bank(9, 1.1, -33, 31, 8.6, 7);
  bank(-6, 6.4, -39, 18, 2.3, 8);
  bank(-21, 10.76, -35, 13, 1.5, 4);
  bank(13, 10.8, -35, 14, 1.32, 6);
  bank(-1, 0, -22, 25, 2.4, 8);
  bank(-20, 0, -21, 24, 5.5, 6);
  bank(21, 0, -20, 24, 6.1, 7);
  return b.mesh("greeting-clouds");
}

// Alternate blue peaks and wooded foothills. Slope and foliage share
// their anchor, even where the ridge is steep or extends past the frame.
function skyline(b: Inlay) {
  const rand = series(483);
  for (const [z, k, shade, mist] of [[-30, 5.2, 0x8daecf, 0xbcdde8], [-24, 3.2, 0x6289ad, 0x9bd0db],
    [-15, 1.7, 0x4d9286, 0x84bcb0], [-9, 0.62, 0x286651, 0x73b659]]) {
    const p = (i: number, ground = false): Point => {
      const x = i * (-z / 103);
      const h = sin(i * 0.107 + z) * 0.42 + cos(i * 0.26) * 0.129 + sin(i * 0.39 + z) * 0.035;
      return [x, ground ? -5 : -0.5 + k * (0.56 + h), z];
    };
    for (let i = -295; i < 295; i++) {
      const a = p(i), c = p(i + 1);
      b.quad(p(i, true), p(i + 1, true), c, a, shade, mist);
      if (k > 4 || rand() < 0.76) continue;
      const y = Math.min(a[1], c[1]) - 0.012, r = -z * (0.003 + rand() * 0.004);
      if (k > 1) {
        for (let j = 0; j < 3; j++) {
          const x = a[0] + j * r, h = j === 1 ? 4.1 : 2.4 + rand();
          b.tri([x - r * 1.28, y - r, z + 0.01], [x + r * 1.28, y - r, z + 0.01], [x, y + h * r, z + 0.01],
            mist, mist, shade);
        }
      } else {
        const x = (a[0] + c[0]) / 2;
        b.rim(x, y, 0, 1.45 * r, z + 0.01, mist, 6, 0, PI, z + 0.02, 0x9ac654);
      }
    }
  }
}

function belfries() {
  const b = new Inlay(), cloth = new Inlay(), rand = series(14);
  const pier = (x: number, y: number, z: number, lower: number, upper: number, height: number, ink: number, light = ink) => {
    for (let i = 0; i < 12; i++) {
      const a = turn * i / 12, c = turn * (i + 1) / 12;
      const p = (t: number, r: number, h: number): Point => [x + cos(t) * r, y + h, z + sin(t) * r];
      const side = i < 3 ? 0 : i < 5 ? 1 : 2;
      const shade = (k: number) => ((k >> 16) * (1 - 0.12 * side) << 16) |
        ((k >> 8 & 255) * (1 - 0.1 * side) << 8) | Math.min(255, (k & 255) + 5 * side);
      b.quad(p(c, lower, 0), p(a, lower, 0), p(a, upper, height), p(c, upper, height), shade(ink), shade(light));
    }
  };
  // Copper-banded spires and a little windward pennant on each finial.
  const tower = (x: number, y: number, z: number, r: number, h: number, red: boolean) => {
    pier(x, y, z, r, r * 0.95, h, plaster, ivory);
    const base = y + h;
    // Uneven rows of little ochre bricks on the south face.
    for (let j = 0; j < 14; j++) {
      const a = 0.5 + rand() * 2.16;
      const d = r * (1.006 - j * 0.003);
      const width = r * (0.081 + rand() * 0.2);
      b.rect(x + d * cos(a), y + 0.05 * h * (j + 2), width,
        0.071 * r, z + d * sin(a), j % 2 ? 0xd49b74 : 0xffefc5);
    }
    for (const i of [0.62, 0.9, 1]) pier(x, y + h * i, z, r * 1.04, r * 1.03, r * 0.09, 0xc08051, cream);
    for (let a = 0.65; a < 2.9; a += 0.85) {
      const l = x + r * cos(a), d = z + r * sin(a) + 0.03;
      b.rect(l, base - 0.52 * r, r * 0.2, 0.37 * r, d, slate);
      b.rim(l, base - 0.34 * r, 0, 0.101 * r, d, slate, 6, 0, PI);
    }
    const roof = red ? coral : 0x1f6176;
    for (let i = 0; i < 4; i++) {
      const w = 1.32 - i * 0.318;
      pier(x, base + r * (0.08 + 0.45 * i), z, w * r, (w - 0.35) * r, r * 0.46, roof, red ? 0xf6a055 : 0x53abad);
      pier(x, base + r * (0.076 + 0.45 * i), z, w * r, w * r, r * 0.055, gold, cream);
    }
    const t = base + 1.84 * r;
    b.rect(x, t + r * 0.52, r * 0.063, 1.23 * r, z, 0x8e493a, gold);
    b.jewel(x, t, 0.17 * r, 0.29 * r, z, cream, gold, 0.12);
    for (let i = 0; i < 6; i++) {
      const p = (u: number, v: number): Point =>
        [x + u * r, t + (1.1 - 0.42 * v - 0.12 * u) * r, z + 0.05];
      const q = i / 5;
      cloth.quad(p(q, i < 5 ? 1 : 0.9), p(q + 0.2, i < 5 ? 1 : 0.5),
        p(q + 0.2, i < 5 ? 0 : 0.5), p(q, i < 5 ? 0 : 0.1), 0xb53830, i === 1 ? cream : 0xfa8051);
    }
  };
  // Taper to an airy violet point. Nested rock ledges and spurs
  // overlap, so the cliff never reads as a plain cylindrical plinth.
  pier(0, -3.52, 0, 0.1, 2.12, 2.02, 0xa6c1d6, 0x727d9a);
  pier(0, -1.54, 0, 2.1, 3.98, 1.89, 0x7886a3, 0x927481);
  pier(0, 0.33, 0, 3.98, 4.53, 0.46, 0x796785, 0xc2936e);
  pier(0, 0.78, 0, 4.58, 4.13, 0.47, pine, 0xaec84a);
  for (let j = 0; j < 22; j++) {
    const a = (j + rand() * 0.27) * PI / 22, size = 0.18 + rand() * 0.49;
    const r = 3.25 + rand() * 0.57, h = (4.3 - r) + rand() * 1.2;
    const x = cos(a) * r, z = sin(a) * r;
    pier(x, 0.73 - h, z, 0.035, size, h, 0x8197b7, j % 2 ? 0xce9860 : 0xb8927d);
    const u = 4.51 * cos(a), d = 4.51 * sin(a);
    b.tri([u - 0.12, 0.88, d], [u + 0.18, 0.94, d], [u - 0.07, 0.99 - 1.45 * size, d + 0.06],
      leaf, moss, pine);
  }
  tower(-1.45, 1.16, -1.1, 0.58, 3.25, true);
  tower(-0.39, 1.1, 0, 0.91, 3.94, false);
  tower(0.83, 1.1, -0.3, 0.57, 2.94, false);
  b.rect(0, 1.98, 5.45, 1.64, 1.9, 0xd68a5a, ivory);
  b.rect(0, 2.77, 5.71, 0.25, 2.02, 0xa25742, cream);
  for (let i = -6; i <= 6; i++) b.rect(i * 0.416, 3.014, 0.265, 0.26, 2.02, ivory);
  for (const s of [-1, 1]) tower(s * 2.23, 1.18, 2.1, 0.58, s < 0 ? 2.16 : 2.47, true);
  b.rim(0, 1.78, 0, 0.683, 2.05, slate, 16, 0, PI);
  b.rect(0, 1.36, 1.368, 0.84, 2.05, slate);
  b.rim(0, 1.78, 0.69, 0.82, 2.085, cream, 16, 0, PI);
  b.jewel(0, 2.66, 0.15, 0.23, 2.1, cream, gold, 0.08);
  for (const s of [-1, 1]) {
    b.rect(s * 0.757, 1.405, 0.133, 0.78, 2.085, cream);
    b.rect(s * 1.32, 2.28, 0.362, 0.668, 2.15, 0x2a7764);
    b.jewel(s * 1.32, 2.29, 0.093, 0.156, 2.17, cream, gold);
    for (let i = 0; i < 15; i++) {
      const x = s * (0.81 + 3.22 * rand()), r = 0.17 + rand() * 0.24;
      const y = 1.18 + (Math.abs(x) > 2.71 ? r * 0.98 : 0);
      const z = Math.sqrt(17.5 - x * x);
      b.rim(x, y, 0, r * 1.37, z, moss, 9, 0, turn, z + 0.05, pine);
      b.rim(x - r * 0.16, y + r * 0.5, 0, r * 0.96, z + 0.08, 0xb9d847, 8, 0, turn, z + 0.1, leaf);
      b.rim(x + r * 0.78, y - r * 0.28, 0, r * 0.84, z + 0.12, leaf, 8, 0, turn, z + 0.13, moss);
    }
  }
  const castle = b.mesh("greeting-skykeep"), ribbons = cloth.mesh("greeting-pennants");
  castle.add(ribbons);
  const flag = ribbons.geometry.attributes.position;
  const rest = flag.clone();
  return {
    castle,
    wave(t: number) {
      for (let i = 0; i < flag.count; i++) {
        const u = ((i % 24 >> 2) + Number(i % 4 === 1 || i % 4 === 2)) / 6;
        flag.setY(i, rest.getY(i) + 0.077 * u * sin(4 * t + rest.getX(i) - 5 * u));
      }
      flag.needsUpdate = true;
    },
  };
}

// A short grass shelf around Pip. The arc leaves clear ground under the
// feet. The flowers and seed heads live in the same depth buffer.
function florets(low: boolean) {
  const b = new Inlay(), rand = series(527);
  const stroke = (x: number, y: number, z: number, dx: number, dy: number, r: number, tint: number) => {
    const a = Math.atan2(dy, dx), u = sin(a) * r, v = cos(a) * r;
    const foot: Point = [x, y, z], tip: Point = [x + dx, y + dy, z + 0.012];
    const p: Point = [x + dx * 0.62 + u, y + dy * 0.62 - v, z];
    const q: Point = [x + dx * 0.62 - u, y + dy * 0.62 + v, z];
    b.quad(foot, p, tip, q, 0x438345, tint);
  };
  for (let j = 0; j < (low ? 155 : 264); j++) {
    const x = (rand() - 0.62) * 10, z = 1.2 - rand() * 5.3;
    if (x * x + z * z < 0.54 || (z > 0 && Math.abs(x) < 0.48)) continue;
    const h = 0.042 + 0.109 * rand();
    for (let i = -1; i <= 1; i++) {
      stroke(x, -0.011, z, (i * 0.61 + rand() * 0.45) * h, h * (rand() * 0.49 + 0.47),
        h * 0.116, rand() > 0.37 ? 0xb7cf43 : 0x8fbd55);
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = [-0.74, 0.92, 0.7, -2.4, -1.7, -1.07, 1.43, -3.28][i % 8] + (rand() - 0.5) * 0.51;
    const z = [0.48, -0.21, 0.64, -0.18, -0.59, -1.73, -1.1, 0.56][i % 8] + (rand() - 0.5) * 0.39;
    const y = 0.078 + rand() * 0.174, s = 0.034 + 0.041 * rand();
    b.rect(x, y / 2, 0.011, y, z, 0x44883b, 0x91b839);
    for (const dir of [-1,1]) stroke(x, y * 0.27, z, dir * 1.33 * s, 0.99 * s, s * 0.4, 0xcddc44);
    const tint = i % 3 === 1 ? 0xffbe3a : 0xfff5de;
    for (let j = 0; j < 6; j++) {
      const polar = (v: number, r: number): Point =>
        [x + cos(turn * (v + j) / 6) * s * r, y + sin(turn * (v + j) / 6) * s * r, z + 0.02 + r * 0.004];
      b.quad([x, y, z + 0.018], polar(0, 0.68), polar(0.42, 1.07), polar(0.93, 0.76), 0xf4d575, tint);
    }
    b.rim(x, y, 0, 0.34 * s, z + 0.03, 0xe2782c, 7, 0, turn, z + 0.035, 0xffc828);
  }
  return b.mesh("greeting-meadow");
}

// Lean the grass and flower heads from fixed roots. The key keeps this
// apart from the plain program shared by the hills, clouds and castle.
function sway(material: T.Material) {
  const breeze = { value: new T.Vector2() };
  material.customProgramCacheKey = () => "greeting-breeze";
  material.onBeforeCompile = shader => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader = "uniform vec2 breeze;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
          #include <begin_vertex>
          vec3 field=(modelMatrix*vec4(position,1.)).xyz;${gustField}
          transformed.xz+=vec2(.83,.42)*smoothstep(0.,.3,position.y)*.05*push*breeze.y;
        `);
  };
  return breeze.value;
}

// A small tile of overlapping strokes. Shade the near grass without a
// second illustration download or a change of surface as Skykeep arrives.
function brushwork() {
  const n = 256, pixels = new Uint8Array(n * n * 4).fill(255), rand = series(391);
  for (let pass = 0; pass < 3; pass++) {
    const count = [173, 531, 810][pass], radius = [29, 12, 6][pass];
    for (let j = 0; j < count; j++) {
      const x = Math.floor(rand() * n), y = Math.floor(rand() * n);
      const size = Math.round(radius * (0.42 + 0.61 * rand()));
      const skew = rand() - 0.46, tint = 137 + 161 * rand();
      const stroke = pass === 2;
      for (let v = -size; v <= size; v++) {
        const half = size - Math.abs(v);
        const cx = x + Math.round(v * (skew + (stroke ? 0.9 : 0.14)));
        const w = Math.ceil(half * (stroke ? 0.28 : 0.85));
        const row = ((y + v) & 255) * n;
        for (let u = -w; u <= w; u++) {
          const alpha = stroke ? 0.55 : 0.47 * (1 - 0.47 * (Math.abs(v) + Math.abs(u)) / size);
          const i = 4 * (row + ((cx + u) & 255));
          const value = Math.min(255, Math.round(pixels[i] * (1 - alpha) + tint * alpha));
          pixels[i] = value;
          pixels[i + 1] = Math.min(255, value + 8);
          pixels[i + 2] = Math.min(255, value + 19);
        }
      }
    }
  }
  const map = new T.DataTexture(pixels, n, n);
  map.name = "greeting-brushwork";
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.repeat.set(10, 7);
  map.needsUpdate = true;
  return map;
}

function slope(ramp: T.Texture) {
  const geo = new T.PlaneGeometry(20, 14, 40, 28);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -1);
  const pos = geo.getAttribute("position");
  const rgb = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const tint = new T.Color(), accent = new T.Color(0xd8f664);
  const rand = series(22);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const edge = Math.max(0, Math.hypot(x * 0.82, Math.min(z, 0) * 0.9) - 2.4);
    pos.setY(i, -0.03 * edge * edge);
    const mottled = 0.35 + rand() * 0.34 + cos(2 * x - z) * 0.13;
    tint.setHex(0x70aa4d).lerp(accent, mottled);
    rgb.setXYZ(i, tint.r, tint.g, tint.b);
  }
  geo.setAttribute("color", rgb);
  geo.computeVertexNormals();
  const mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, map: brushwork() });
  const turf = new T.Mesh(geo, mat);
  turf.receiveShadow = true;
  turf.name = "greeting-turf";
  return turf;
}

export function titleGarden(ramp: T.Texture, low: boolean) {
  const root = new T.Group(), clouds = banks(), mountains = new Inlay();
  skyline(mountains);
  const { castle, wave } = belfries();
  const grass = slope(ramp), plants = florets(low);
  const ridges = mountains.mesh("greeting-hills"), gust = sway(plants.material);
  root.add(grass, plants, ridges, clouds, castle);
  root.name = "skykeep-title-garden";
  root.rotation.y = 0.14;
  let last = -1, released = false;
  return {
    root,
    shown: false,
    update(hero: T.Vector3, width: number, height: number, t: number, hills: boolean, breeze = false) {
      root.position.set(hero.x, 0, hero.z);
      const tall = width < 1024 && width <= height;
      const ratio = width / Math.max(1, height);
      // In a short phone landscape, put the spires in the narrow gap
      // between the last letter and the ear. On a wide tablet, raise
      // them above the title so the full five-tower silhouette survives.
      const short = !tall && height < 460;
      const offset = tall ? 0.372 * ratio : short ? Math.min(0.393, ratio * 0.172)
        : Math.min(0.43, 0.14 * ratio + 0.142);
      const scale = tall ? Math.min(0.46, ratio * 0.69) : short ? Math.min(0.456, ratio * 0.23)
        : Math.min(0.686, ratio * 0.449);
      castle.position.set(-19 * offset, tall ? 1.09 : short ? 2.53 : 6.48 - 7.45 * scale, -17);
      castle.scale.setScalar(scale);
      clouds.position.x = 1.73 * sin(0.096 * t);
      clouds.visible = ridges.visible = hills;
      gust.set(t, breeze ? (low ? 0.66 : 1) * breath(t) : 0);
      if (last !== t) wave(t);
      last = t;
    },
    dispose() {
      if (released) return;
      released = true;
      root.removeFromParent();
      grass.material.map?.dispose();
      root.traverse(child => {
        if (child instanceof T.Mesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      });
      root.clear();
    },
  };
}
