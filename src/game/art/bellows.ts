import * as T from "three";
import { Inlay, turn, type Point } from "@/game/art/inlay";

const { sin, cos, PI } = Math;
const shadow = 0x4e3143, blue = 0x704754, iron = 0x774345, edge = 0xac6657, fire = 0xe37a4b;
const copper = 0xcb865b, glow = 0xeea267, brick = 0x995143;

// Two pitch radii sharing a tangent point. The countershaft drives a
// hinged bellows, the large wheel turns the chain. Phases are absolute,
// so comparison and pause never integrate an extra step of travel.
export function transmission(seconds: number, driven: T.Vector4) {
  const main = seconds * 0.52 + 0.247;
  const pinion = -main * 16 / 10 + PI / 10;
  const links = main * 0.611;
  // Four-bar linkage. Intersect the rod's circle at the eccentric pin
  // with the lever's arc about its fixed hinge. Keep the upper solution.
  const x = 4.037 - 0.809 * sin(pinion) - 9.04;
  const y = 5.811 + 0.809 * cos(pinion) - 4.263;
  const d = Math.hypot(x, y), lever = Math.hypot(3.449, 1.075);
  const arc = Math.acos((d*d + lever*lever - 2.61*2.61) / (2 * lever * d));
  const bellows = Math.atan2(y, x) - arc - Math.atan2(1.075, -3.449);
  driven.set(main, pinion, links - 0.343 * Math.floor(links / 0.343), bellows);
}

function cog(b: Inlay, x: number, y: number, r: number, n: number, z: number) {
  const at = (a: number, d: number, l = z): Point => [x + cos(a) * d, y + sin(a) * d, l];
  b.rim(x, y, 0.719 * r, r - 0.115, z, iron, n * 2, 0, turn, z, blue);
  b.rim(x, y, r - 0.241, r - 0.146, z + 0.029, edge, n * 2, 0, turn, z + 0.029, copper);
  for (let j = 0; j < n; ++j) {
    const a = turn * j / n, t = turn * 0.24 / n;
    b.quad(at(a-t, r-0.143), at(a-t*0.747, r+0.106), at(a+t*0.747, r+0.106), at(a+t, r-0.143), blue, iron);
    if (j % 2) continue;
    const l = z - 0.046;
    b.quad(at(a-0.201, 0.38, l), at(a-0.067, r*0.743, l), at(a+0.067, r*0.743, l),
      at(a+0.201, 0.38, l), shadow, edge);
    b.rim(x + cos(a) * (r - 0.309), y + sin(a) * (r - 0.309), 0, 0.068, z + 0.04, glow, 6);
  }
  b.rim(x, y, 0, 0.578, z, shadow, 12, 0, turn, z, brick);
  b.rim(x, y, 0.306, 0.419, z + 0.051, edge, 12, 0, turn, z + 0.051, glow);
}

function housing(b: Inlay) {
  // Granite embedded below the lava. Oblique outer ribs support the
  // transmission. Its top edges are pipes, masonry scars and teeth.
  const shapes = [[-3.1, 3.43, 2.84], [2.3, 3.81, 3.42], [7.1, 2.411, 3.17]];
  for (const [x, r, h] of shapes) {
    const a: Point = [x - r * 1.48, -0.68, -0.5], c: Point = [x + r * 1.23, -0.68, -0.5];
    const l: Point = [x - 0.676 * r, h, -0.681], k: Point = [x + 0.611 * r, h - 0.428, -0.5];
    const ridge: Point = [x, h * 0.677, 0.676];
    b.tri(a, ridge, l, fire, iron, blue);
    b.tri(l, ridge, k, iron, shadow, blue);
    b.tri(c, k, ridge, brick, blue, iron);
    b.tri(c, a, ridge, fire, brick, shadow);
    b.tri(l, [x - 0.69, h + 0.887, -0.981], k, brick, blue, iron);
  }
  b.quad([-4.312, 1.172,-0.9], [-3.597, 1.312,-0.9], [-0.217, 6.262,-0.9], [-0.879, 6.059,-0.9], shadow, iron);
  b.quad([1.161,2.094,-0.72], [2.024,2.056,-0.72], [0.358,6.79,-0.72], [-0.214,6.77,-0.72], blue, shadow);
  for (const [x, y, r] of [[-4.758, 10.015, 0.668], [-3.263, 8.664, 0.343], [3.701, 5.6, 0.399]]) {
    b.quad([x - r * 1.3, 1, -0.79], [x + r * 1.3, 1, -0.79],
      [x + r * 0.706, y, -0.79], [x - r * 0.706, y, -0.79], shadow, blue);
    b.rect(x - r * 0.343, (1 + y) * 0.5, r * 0.608, y - 1, -0.76, iron, brick);
    for (let i = 0; i < 4; i++) {
      const v = y * (1 - 0.192 * i);
      b.rect(x, v, r * 2.283, 0.312, -0.617, shadow, edge);
      b.rect(x, v + 0.077, r * 2.286, 0.096, -0.593, copper);
    }
  }
  b.rim(-2.58, 7.094, 1.911, 2.234, -1.161, shadow, 18, 0, PI, -1.161, edge);
  b.rim(-2.58, 7.094, 2.118, 2.176, -1.156, edge, 18, 0, PI);
  b.rect(-0.516, 6.509, 0.335, 1.186, -1.13, blue, brick);
  b.rect(2.426, 5.442, 4.597, 0.673, -0.371, shadow, edge);
  b.rect(0, 7.665, 0.274, 4.218, -0.404, shadow, iron);
  b.rect(7.19, 3.14, 4.151, 0.428, 0.002, blue, edge);
  b.quad([8.91, 3.095, 0.03], [9.52, 3.04, 0.03], [9.144, 6.34, 0.04], [8.753, 6.29, 0.04], iron, edge);
  b.rim(8.02, 5.943, 0.795, 1.161, 0.032, blue, 14, 0, PI, 0.032, edge);
}

function assembly() {
  const b = new Inlay(), joints: number[] = [];
  function tag(k: number) {
    while (joints.length < b.vertexCount) joints.push(k);
  }
  housing(b);
  tag(0);
  cog(b, 0, 5.811, 2.484, 16, 0.542);
  tag(1);
  cog(b, 4.037, 5.811, 1.553, 10, 0.493);
  tag(2);
  // Fit the links to the same pitch. The return strand moves down.
  for (const q of [-1, 1]) {
    const x = q * 0.611;
    b.rect(x, 7.867, 0.068, 4.042, 0.704, shadow);
    tag(0);
    for (let j = 0; j < 11; j++) {
      b.rim(x, 6.014 + j * 0.343 + (q < 0 ? 0.343 : 0), 0.051, 0.115, 0.764,
        edge, 6, 0, turn, 0.764, shadow);
    }
    tag(q > 0 ? 3 : 4);
  }
  for (const y of [5.811, 9.731]) {
    b.rim(0, y, 0, 0.709, 0.811, shadow, 16, 0, turn, 0.811, blue);
    b.rim(0, y, 0.487, 0.583, 0.821, edge, 16);
    b.rim(0, y, 0, 0.211, 0.828, shadow, 8);
  }
  tag(0);
  for (let i = 0; i < 4; i++) {
    const low = 3.32 + i * 0.491;
    b.quad([6.223,low,0.701], [8.647,3.32+i*0.216,0.701],
      [8.86,3.421+i*0.216,0.741], [5.929,low+0.234,0.741], shadow, brick);
    b.quad([5.929,low+0.234,0.741], [8.86,3.421+i*0.216,0.741],
      [8.647,3.536+i*0.216,0.701], [6.223,low+0.491,0.701], copper, iron);
  }
  tag(5);
  b.quad([5.423,5.184,0.78], [8.97,4.094,0.78],
    [9.04,4.418,0.782], [5.423,5.522,0.782], shadow, copper);
  tag(8);
  b.rim(4.037, 5.811, 0, 0.376, 0.622, edge, 10, 0, turn, 0.622, shadow);
  b.rim(4.037, 5.811, 0, 0.214, 0.633, fire, 8);
  tag(0);
  // Eccentric pin and rod ends. Relative X selects either endpoint.
  b.rect(0.5, 0, 1, 0.262, 1.141, shadow, edge);
  tag(6);
  b.rim(0, 0, 0, 0.296, 1.152, copper, 9, 0, turn, 1.152, iron);
  b.rim(0, 0, 0, 0.114, 1.182, glow, 8);
  tag(7);
  const geo = b.geometry();
  geo.setAttribute("part", new T.Uint8BufferAttribute(joints, 1));
  geo.boundingSphere = new T.Sphere(new T.Vector3(1, 5, 0), 12.85);
  return geo;
}

export const forges = [
  [-17.49, -59.63, 0.218, 1.164],
  [29.75, -59.832, -0.317, 1.062],
  [-35.89, -26.147, 1.362, 0.936],
  [34.163, -23.347, -1.874, 0.992],
] as const;

function strikes(geometry: T.BufferGeometry, material: T.Material, label: string) {
  const m = new T.InstancedMesh(geometry, material, forges.length);
  m.name = label;
  const pose = new T.Object3D();
  forges.forEach(([x, z, yaw, size], i) => {
    pose.position.set(x, 0, z);
    pose.rotation.y = yaw;
    pose.scale.setScalar(size);
    pose.updateMatrix();
    m.setMatrixAt(i, pose.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
  return m;
}

const gears = /* glsl */ `
  uniform vec4 rotation;
  attribute float part;
  vec2 rotateAt(vec2 center, float a, vec2 p) {
    vec2 q=p-center;
    return center+mat2(cos(a),sin(a),-sin(a),cos(a))*q;
  }
  vec2 crank() {
    return vec2(4.037,5.811)+.809*vec2(-sin(rotation.y),cos(rotation.y));
  }
`;
const step = /* glsl */ `
  if (part == 1.) transformed.xy=rotateAt(vec2(0.,5.811),rotation.x,position.xy);
  else if (part == 2.) transformed.xy=rotateAt(vec2(4.037,5.811),rotation.y,position.xy);
  else if (part == 3.) transformed.y+=rotation.z;
  else if (part == 4.) transformed.y-=rotation.z;
  else if (part == 5. || part == 8.) {
    float flex=clamp((position.y-3.32)/(.864+.454*(8.647-position.x)),0.,1.);
    vec2 moving=rotateAt(vec2(9.04,4.263),rotation.w,position.xy);
    transformed.xy=mix(position.xy,moving,part == 8. ? 1. : flex);
  }
  else if (part == 6.) {
    vec2 a=crank();
    vec2 b=rotateAt(vec2(9.04,4.263),rotation.w,vec2(5.591,5.338));
    vec2 dir=normalize(b-a);
    transformed.xy=mix(a,b,position.x)+vec2(-dir.y,dir.x)*position.y;
  }
  else if (part == 7.) transformed.xy+=crank();
`;

/** Tall smoke, by the age of a puff from 0 to 1: its size, how high and how
 * far downwind it has gone, and how dark its middle is. */
export const tallSmoke = {
  puffs: 18,
  size: "1.8+4.2*u", rise: "11.5*u*(1.-.22*u)", reach: "17.*u*(.45+.55*u)", ink: ".4*(1.-u)*smoothstep(0.,.07,u)",
};

function vapor() {
  const b = new Inlay();
  const offsets: number[] = [];
  // The nine puffs of the low plume come first, and are drawn alone for it.
  // Tall smoke puts another between each two.
  const low = 9;
  let few = 0;
  for (let i = 0; i < tallSmoke.puffs; i++) {
    const seed = i < low ? i / low : (i - low + 0.5) / low;
    b.rim(0, 0, 0, 0.654 + 0.111 * sin(i * 2.4), 0, 0x72485d, 9, 0.68 * i, turn, 0, 0xc68272);
    while (offsets.length < b.vertexCount) offsets.push(seed);
    if (i === low - 1) few = b.indexCount;
  }
  const geo = b.geometry();
  geo.setAttribute("offset", new T.Float32BufferAttribute(offsets, 1));
  geo.boundingSphere = new T.Sphere(new T.Vector3(2, 17, 0), 24);
  const t = { value: 0 }, tall = { value: 0 };
  const material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide });
  material.forceSinglePass = true;
  material.onBeforeCompile = s => {
    s.uniforms.drift = t;
    s.uniforms.tall = tall;
    s.vertexShader = "uniform float drift, tall; attribute float offset; varying float ink, soft;\n" +
      s.vertexShader.replace("#include <begin_vertex>", /* glsl */ `
        #include <begin_vertex>
        float u=fract(drift*.212+offset);
        transformed.xy*=.361+1.397*u;
        transformed.x+=-4.758+3.514*u*u+.311*sin(8.*u+drift*.45);
        transformed.y+=10.14+u*5.47;
        transformed.z=-.77+offset*.01;
        ink=.393*(1.-u*u)*smoothstep(0.,.125,u)*(1.-length(position.xy));
        soft=1.;
        if (tall > 0.) {
          // These puffs climb twice as far, and every chimney trails them
          // downwind whichever way its engine faces.
          u=fract(drift*.074+offset);
          vec2 lee=normalize(vec2(.83,.42)*mat2(instanceMatrix[0].xz,instanceMatrix[2].xz));
          float reach=${tallSmoke.reach};
          // Each one faces the eye. Flat to its engine, it would shrink to a
          // sliver from the side and leave the plume in dots.
          mat3 seen=mat3(modelViewMatrix)*mat3(instanceMatrix);
          vec2 q=position.xy*(${tallSmoke.size});
          transformed=normalize(vec3(seen[0].x,seen[1].x,seen[2].x))*q.x
            +normalize(vec3(seen[0].y,seen[1].y,seen[2].y))*q.y;
          transformed+=vec3(-4.758+lee.x*reach+.42*sin(6.*u-drift*.5+offset*9.), 10.2+${tallSmoke.rise}, -.77+offset*.01+lee.y*reach);
          ink=${tallSmoke.ink};
          soft=1.-step(.1,dot(position.xy,position.xy));
        }
      `).replace("#include <fog_vertex>", `
        #include <fog_vertex>
        #ifdef USE_FOG
          vFogDepth*=1.-.5*tall;
        #endif
      `);
    s.fragmentShader = "uniform float tall; varying float ink, soft;\n" + s.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      diffuseColor.a*=min(ink,.56);
      if (tall > 0.) diffuseColor.a*=smoothstep(0.,1.,soft);
    `);
  };
  material.customProgramCacheKey = () => "chimney-smoke";
  const show = (time: number, high: boolean) => {
    t.value = time;
    tall.value = high ? 1 : 0;
    geo.setDrawRange(0, high ? Infinity : few);
  };
  return { mesh: strikes(geo, material, "works-exhaust"), show };
}

export function bellows(root: T.Group, light: boolean) {
  const drive = { value: new T.Vector4() };
  const gear = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  gear.onBeforeCompile = shader => {
    shader.uniforms.rotation = drive;
    shader.vertexShader = gears + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + step);
  };
  gear.customProgramCacheKey = () => "forge-drive";
  const assemblyMesh = strikes(assembly(), gear, "ember-transmission");
  const plume = light ? null : vapor();
  root.add(assemblyMesh);
  if (plume) root.add(plume.mesh);
  return (visible: boolean, time: number | null, tall = false) => {
    assemblyMesh.visible = visible;
    if (visible) transmission(time ?? 0, drive.value);
    if (plume) {
      plume.mesh.visible = visible && time !== null;
      plume.show(time ?? 0, tall);
    }
  };
}
