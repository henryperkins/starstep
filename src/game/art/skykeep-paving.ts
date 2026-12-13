import * as T from "three";

const tau = Math.PI * 2;

// Keep the original K00 silhouette. A low frequency color layer follows the
// world and the painted blades repeat at a separate, much finer scale.
export function lawnGeometry() {
  const geo = new T.PlaneGeometry(48, 42, 96, 84);
  geo.rotateX(-Math.PI / 2).translate(0, 0, 2);
  const { position, uv } = geo.attributes;
  const colors = [];
  const soft = (d: number, width: number) => Math.exp((-d * d) / (width * width));
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    const angle = 0.29;
    uv.setXY(
      i,
      (x * Math.cos(angle) + z * Math.sin(angle)) / 6.6,
      (x * Math.sin(angle) - z * Math.cos(angle)) / 6.6,
    );
    const patch =
      Math.sin(x * 0.9 + Math.cos(z)) * Math.cos(z * 1.2) * 0.085 +
      Math.sin(0.32 * x - 0.6 * z) * 0.12;
    const wall = soft(z + 12, 2.8) * Math.min(1, Math.max(0, 14 - Math.abs(x)));
    const base = soft(Math.max(0, Math.abs(x) - 1.52, Math.abs(z - 10) - 1.52), 0.39);
    const edge = soft(Math.min(24 - Math.abs(x), 21 - Math.abs(z - 2)), 3.2);
    const shadow = 1 - 0.62 * wall - 0.5 * base - 0.22 * edge;
    const band = soft(Math.hypot(x, z - 10) - 3, 0.96);
    const sun = 0.91 + patch + 0.06 * band;
    colors.push((sun + 0.03) * shadow, (sun - 0.045) * shadow, (sun + 0.44) * shadow);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return geo;
}

type Point = [number, number, number];
class Batch {
  coords: number[] = [];
  uvs: number[] = [];
  colors: number[] = [];
  triangle(a: Point, b: Point, c: Point, tint: number, shade = 1) {
    const tone = new T.Color(tint).multiplyScalar(shade);
    for (const v of [a, b, c]) {
      this.coords.push(...v);
      this.uvs.push(v[0] * 0.65, v[2] * 0.65);
      this.colors.push(tone.r, tone.g, tone.b);
    }
  }
  add(root: T.Group, name: string, material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.coords, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}

export function addPaving(
  root: T.Group,
  ramp: T.Texture,
  stone: T.Texture,
) {
  // A second, unlit grayscale brush layer carries only contact and broad
  // dappled shade. The repeatable grass image retains its full blade detail.
  const paper = document.createElement("canvas");
  paper.width = 1152;
  paper.height = 1008;
  const ink = paper.getContext("2d")!;
  ink.fillStyle = "white";
  ink.fillRect(0, 0, paper.width, paper.height);
  ink.scale(24, 24);
  ink.translate(24, 19);
  function shade(x: number, z: number, radius: number, opacity: number) {
    const wash = ink.createRadialGradient(x, z, 0, x, z, radius);
    wash.addColorStop(0, "rgba(0,0,0," + opacity + ")");
    wash.addColorStop(1, "rgba(0,0,0,0)");
    ink.fillStyle = wash;
    ink.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  }
  for (const [x, z, r] of [
    [-7, 17, 5.5],
    [6, 15.4, 5.8],
    [10, 12, 6],
    [-7.5, 7, 5],
    [1, 5, 3.8],
    [-12, -3, 6],
    [5, -1, 6],
    [-2, -7, 4],
    [3, 19.5, 5.6],
  ]) {
    shade(x, z, r, 0.49);
    for (let i = 0; i < 16; i++)
      shade(
        x + Math.cos(3.84 * i) * r * 0.62,
        z + Math.sin(i * 9.2) * r * 0.68,
        r * (0.24 + 0.03 * (i % 6)),
        0.18,
      );
  }
  const footprints: Array<(x: number, z: number) => boolean> = [];
  let seed = 83241;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const slabs = new Batch(),
    plants = new Batch();
  const palette = [0xdfeeff, 0xcee2fb, 0xe0dfe1, 0xdadfe0, 0xcecedc, 0xeaece6];
  // Each worn flagstone has its own chipped corners, bevel and dark joint.
  // The thin deck is decorative, with no new support or step up.
  function flag(x: number, z: number, w: number, d: number, a: number, leaf = false) {
    const ca = Math.cos(a),
      sa = Math.sin(a);
    const point = (u: number, v: number, y: number): Point => [
      x + u * ca - v * sa,
      y,
      z + u * sa + v * ca,
    ];
    const k = () => 0.54 + random() * 0.36;
    const corners = [
      [-1, -k()],
      [-k(), -1],
      [k(), -1],
      [1, -k()],
      [1, k()],
      [k(), 1],
      [-k(), 1],
      [-1, k()],
    ];
    const col = palette[Math.floor(random() * palette.length)];
    const outside = corners.map(([u, v]) => point((u * w) / 2, (v * d) / 2, 0.001));
    const inside = corners.map(([u, v]) => point(u * (w / 2 - 0.03), v * (d / 2 - 0.028), 0.014));
    footprints.push(
      (u, v) =>
        Math.abs((u - x) * ca + (v - z) * sa) < w / 2 + 0.11 &&
        Math.abs((v - z) * ca - (u - x) * sa) < d / 2 + 0.09,
    );
    ink.save();
    ink.shadowColor = "rgba(18,11,6,.75)";
    ink.shadowBlur = 2.6;
    ink.shadowOffsetX = -1.4;
    ink.shadowOffsetY = 1.5;
    ink.fillStyle = "#5a5a5a";
    ink.beginPath();
    for (const p of outside) ink.lineTo(p[0], p[2]);
    ink.closePath();
    ink.fill();
    ink.restore();
    const center = point(0, 0, 0.014);
    const uvStart = slabs.uvs.length;
    const tileX = Math.floor(random() * 3) / 3,
      tileY = random() > 0.5 ? 1 / 6 : 3 / 6;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      slabs.triangle(center, inside[j], inside[i], col, 0.88 + random() * 0.08);
      const tint = i < 3 ? 0xf5f2eb : 0x9e9188;
      slabs.triangle(outside[i], inside[j], outside[j], tint);
      slabs.triangle(outside[i], inside[i], inside[j], tint);
    }
    // Select an individual block face from the limestone painting. Keep
    // the paving inside the edges of its course, away from the mortar.
    for (let i = uvStart; i < slabs.uvs.length; i += 2) {
      const dx = slabs.uvs[i] / 0.65 - x,
        dz = slabs.uvs[i + 1] / 0.65 - z;
      slabs.uvs[i] = tileX + 0.17 + (0.23 * (ca * dx + sa * dz)) / w;
      slabs.uvs[i + 1] = tileY + 0.083 - (0.108 * (ca * dz - sa * dx)) / d;
    }
    if (leaf) {
      // A flush copper and enamel leaf repeats the symbol on the open door.
      // Two offset leaflets, echoing the gilded relief on the spring.
      const sprig = (size: number, y: number, color: number) => {
        const p = (u: number, v: number) => point((u - 0.04) * w * size, v * d * size, y);
        for (const sign of [-1, 1]) {
          const f = (u: number, v: number) => p(u, v * sign);
          const base = f(0.12, 0),
            ridge = f(-0.07, 0.123),
            tip = f(-0.29, 0.24);
          const high = color === 0x237a67 ? 0x51a478 : color;
          plants.triangle(base, ridge, f(0.055, 0.206), color);
          plants.triangle(f(0.055, 0.206), ridge, tip, color);
          plants.triangle(base, f(-0.09, 0.027), ridge, high);
          plants.triangle(f(-0.09, 0.027), tip, ridge, high);
        }
        plants.triangle(p(0.2, 0.036), p(0.24, -0.016), p(-0.06, -0.025), color);
      };
      sprig(1.15, 0.017, 0xa87339);
      sprig(0.9, 0.019, 0x237a67);
    }
  }
  // Bent rows at arrival run right up to the start of the western sweep.
  for (const [x, z, w, a] of [
    [0.38, 17.3, 0.75, -0.17],
    [0.23, 16.53, 0.98, -0.1],
    [-0.18, 15.75, 1, 0.16],
    [-0.69, 15.07, 1.18, 0.42],
    [-1.33, 14.44, 1.08, 0.53],
    [-1.99, 13.93, 1.19, 0.63],
    [-2.65, 13.37, 1.08, 0.73],
    [-3.11, 12.7, 0.89, 0.86],
  ]) {
    flag(x, z, w, 0.576, -a, z === 15.07 || z === 13.93);
    const s = random() > 0.5 ? 1 : -1;
    if (z > 14.5)
      flag(
        x + s * Math.cos(a) * (w / 2 + 0.26),
        z - s * Math.sin(a) * (w / 2 + 0.26),
        0.37 + random() * 0.11,
        0.39 + random() * 0.11,
        -a + 0.11,
      );
  }
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 26;
    const r = 2.89 + 0.03 * Math.sin(3 * a);
    flag(
      r * Math.sin(a),
      10 + r * Math.cos(a),
      0.572 + random() * 0.05,
      0.74 + random() * 0.15,
      -a,
    );
  }
  // Sweeping arc from the bypass to the western portal. Gaps expose tufts
  // of grass and preserve the planted character of the courtyard.
  const west = new T.CatmullRomCurve3(
    [
      [-3.93, 12.13],
      [-4.34, 10.15],
      [-4.13, 6.6],
      [-4.48, 3.75],
      [-6.43, 0.5],
      [-7.67, -2],
      [-8, -6.4],
      [-8, -9.1],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  const count = Math.round(west.getLength() / 0.79);
  for (let i = 0; i <= count; i++) {
    const p = west.getPointAt(i / count),
      v = west.getTangentAt(i / count);
    const a = Math.atan2(v.x, -v.z);
    const angle = a + (random() - 0.5) * 0.13;
    const offset = (i % 2 ? -0.16 : 0.16) + (random() - 0.5) * 0.09;
    const w = 0.86 + random() * 0.22;
    flag(p.x + offset * Math.cos(a), p.z + offset * Math.sin(a), w, 0.636, angle, i % 6 === 2);
    for (const s of [-1, 1]) {
      if ((i < 7 && s === 1) || (random() < 0.25 && i < count - 4)) continue;
      const dx = s * (w / 2 + 0.35) + offset;
      flag(
        p.x + dx * Math.cos(a),
        p.z + dx * Math.sin(a),
        0.39 + 0.17 * random(),
        0.42 + random() * 0.16,
        angle + (random() - 0.5) * 0.25,
      );
    }
  }
  for (const gate of [0, 8]) {
    for (let i = 0; i < 16; i++) {
      const p = i / 15;
      const x = gate === 0 ? 0 : 8 - 4.5 * p * p;
      flag(
        x + (random() - 0.5) * 0.23,
        -9 + i * 0.995,
        0.7 + 0.38 * random(),
        0.53,
        0.18 * random() - (gate === 0 ? 0 : -0.52 * p),
      );
    }
  }

  // Folded leaves catch the sun on one side and carry a painted cool shadow
  // on the other. Keep the centerline and the jump approaches clear.
  const shoots = [0x689828, 0x78ae34, 0x95b93b, 0x4c892d, 0x468146];
  function rosette(x: number, z: number, size: number, n: number) {
    shade(x, z, size * 1.34, 0.8);
    const rootPoint: Point = [x, 0.003, z];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + random() * 0.36;
      const reach = size * (0.52 + random() * 0.55),
        rise = size * (0.35 + random() * 0.55);
      const p = (u: number, v: number, h: number): Point => [
        x + reach * (Math.sin(a) * u + Math.cos(a) * v),
        rise * h,
        z + reach * (Math.cos(a) * u - Math.sin(a) * v),
      ];
      const tip = p(1, 0, 0.54 + 0.25 * random()),
        mid = p(0.49, 0, 0.94),
        back = p(0.76, 0, 0.92);
      const color = shoots[Math.floor(random() * shoots.length)];
      for (const s of [-1, 1]) {
        const low = p(0.27, 0.105 * s, 0.52),
          side = p(0.47, 0.18 * s, 0.79),
          rim = p(0.77, 0.127 * s, 0.82);
        const sun = s === 1 ? 1.18 : 0.88;
        plants.triangle(rootPoint, low, mid, color, 0.51 * sun);
        plants.triangle(low, side, mid, color, 0.84 * sun);
        plants.triangle(side, back, mid, color, 1.03 * sun);
        plants.triangle(side, rim, back, color, 1.12 * sun);
        plants.triangle(back, rim, tip, color, 1.34 * sun);
        plants.triangle(p(0.35, 0, 0.79), p(0.49, s * 0.016, 0.96), p(0.76, 0, 0.928), 0xd3dc60);
      }
    }
  }
  // Hand-placed clusters along the verge, with young, curled yellow fronds.
  function frond(x: number, z: number, size: number, side: number) {
    const sample = (u: number, h: number, v: number): Point => [
      x + size * side * (u + 0.31 * h * h),
      0.01 + h * size,
      z + v * size,
    ];
    for (let i = 0; i < 6; i++) {
      const h = 0.2 + i * 0.126;
      const a = sample(0, h, 0),
        b = sample(0, h + 0.16, 0);
      plants.triangle(a, sample(0.036, h, 0), b, 0xb1bb4c);
      for (const s of [-1, 1]) {
        const w = (0.25 - 0.02 * i) * s;
        const tip = sample(w, h + 0.16, -0.046);
        const outer = sample(w * 0.51, h + 0.147, -0.032);
        plants.triangle(a, outer, tip, i < 3 ? 0x83ad36 : 0xd7cf54);
        plants.triangle(a, sample(w * 0.54, h + 0.047, 0.02), tip, i < 3 ? 0x669134 : 0xc2ab35);
      }
    }
  }
  for (const [x, z, s] of [
    [-2.32, 16.76, 0.55],
    [2.55, 16.85, 0.69],
    [-2.55, 15.55, 0.51],
    [2.35, 15, 0.52],
    [-1.79, 11.56, 0.36],
    [1.72, 11.65, 0.41],
    [-1.8, 8.31, 0.29],
    [1.81, 8.43, 0.34],
    [-5.75, 9.83, 0.56],
    [-5.77, 5.47, 0.31],
    [-2.3, 5, 0.4],
    [-9.3, -1.52, 0.58],
    [-10.24, -6.3, 0.48],
    [-6, -6.25, 0.45],
    [3.9, 11.85, 0.38],
    [-4.14, -0.06, 0.55],
    [4.6, 6.41, 0.38],
  ]) {
    rosette(x, z, s, 11);
    frond(x, z, s * 1.14, x < 0 ? -1 : 1);
    rosette(x + 0.42, z + 0.11, s * 0.61, 8);
    rosette(x - 0.2, z + 0.3, s * 0.45, 8);
  }
  for (let i = 0; i < 800; i++) {
    const x = random() * 23 - 12,
      z = random() * 26 - 9;
    if (Math.abs(x) < 1.96 && Math.abs(z - 10) < 1.96) continue;
    if (footprints.some((inside) => inside(x + 0.093, z + 0.03))) continue;
    for (let j = 0; j < 4; j++) {
      const u = x + random() * 0.19,
        v = z + random() * 0.07;
      plants.triangle(
        [u, 0, v],
        [u + 0.05, 0.025 + random() * 0.073, v - 0.03],
        [u + 0.04, 0, v + 0.018],
        j % 2 ? 0xabb84d : 0x749940,
      );
    }
  }
  slabs.add(
    root,
    "meadow-paving",
    new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, map: stone }),
  );
  plants.add(
    root,
    "courtyard-plants",
    new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, side: T.DoubleSide }),
  );
  return new T.CanvasTexture(paper);
}

export function shadeLawn(ground: T.MeshToonMaterial, contacts: T.Texture) {
  ground.onBeforeCompile = (shader) => {
    shader.uniforms.contactMap = { value: contacts };
    shader.vertexShader =
      "varying vec2 courtUv;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\ncourtUv=vec2((position.x+24.)/48.,(23.-position.z)/42.);",
      );
    shader.fragmentShader =
      "uniform sampler2D contactMap; varying vec2 courtUv;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec3 blade=diffuseColor.rgb;
      float light=dot(blade,vec3(.23,.66,.11));
      float shade=texture2D(contactMap,courtUv).r;
      vec3 turf = mix(blade,vec3(light),.185)*vec3(.90,.97,.77);
      diffuseColor.rgb = turf * mix(vec3(.085,.17,.34),vec3(1.),shade);
    `,
      );
  };
  ground.customProgramCacheKey = () => "skykeep-grass";
  // The fallback may already have compiled while the textures were in flight.
  ground.needsUpdate = true;
}
