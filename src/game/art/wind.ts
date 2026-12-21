import * as T from "three";
import type { Level } from "@/game/levels";
import type { Preset } from "@/game/graphics";
import type { Scenery } from "@/game/scenery";
import { seedStream } from "@/game/presentation";
import { produced } from "@/game/production";

// Low tufts in the grass, strictly inside the edges. Use the same points at
// every density and never fill the gap below the long-jump boards.
export function meadowTufts(level: Level, preset: Preset) {
  const rng = seedStream(2502);
  const positions: number[] = [], colors: number[] = [];
  const tint = new T.Color();
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const x = Math.cos(a), z = Math.sin(a), w = 0.016 + i * 0.0016;
    const height = 0.084 + rng() * 0.118;
    // Short outer blades fan away from the darker, upright heart.
    const r = 0.027 + 0.004 * i, reach = 0.076 + 0.014 * i;
    positions.push(x * r - z * w, 0, z * r + x * w,
      x * r + z * w, 0, z * r - x * w, x * reach - z * w, height * (1.2 - i * 0.07), z * reach + x * w);
    for (const c of [0x527635, 0x385829, i % 3 ? 0xb9d460 : 0xf3db75]) {
      tint.setHex(c); colors.push(tint.r, tint.g, tint.b);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const max = { performance: 180, balanced: 380, high: 620 }[preset];
  const tuft = new T.InstancedMesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), max);
  tuft.name = "wind-grass";
  const bases = level.solids.filter(s => s.mat === "grass");
  const cumulative: number[] = [];
  let area = 0;
  for (const s of bases) {
    area += (s.max[0] - s.min[0]) * (s.max[2] - s.min[2]);
    cumulative.push(area);
  }
  const pose = new T.Object3D();
  let n = 0;
  for (let i = 0; area && i < max * 4 && n < max; i++) {
    const t = rng() * area;
    const base = bases[cumulative.findIndex(a => a > t)];
    const x = base.min[0] + 0.36 + rng() * (base.max[0] - base.min[0] - 0.72);
    const z = base.min[2] + 0.36 + rng() * (base.max[2] - base.min[2] - 0.72);
    if (level.id === "keep" && (
      Math.hypot(x, z - 10) < 5 || (Math.abs(x) < 10 && z < 4) ||
      (z < 13.4 && Math.abs(x + 7.5 - Math.max(0, z - 8) * 0.79) < 1.75) ||
      (Math.abs(x) < 3 && z > 10) || z < -11.4)) continue;
    if (level.id === "meadow" && (x > 12 || (Math.abs(x) < 1.6 && z > 3))) continue;
    if (level.solids.some(s => s.max[1] > base.max[1] && s.min[0] - 0.3 < x &&
        s.max[0] + 0.3 > x && s.min[2] - 0.3 < z && s.max[2] + 0.3 > z)) continue;
    pose.position.set(x, base.max[1] + 0.004, z);
    pose.rotation.y = rng() * Math.PI;
    pose.scale.setScalar(0.54 + rng() * 0.65);
    pose.updateMatrix();
    tuft.setMatrixAt(n++, pose.matrix);
  }
  tuft.count = n;
  tuft.instanceMatrix.needsUpdate = true;
  return tuft;
}

function flex(mesh: T.Mesh, high: boolean) {
  if (mesh.name === "turf-fringe") return "smoothstep(0.,.15,position.y)*.043";
  if (mesh.name === "wind-grass") return "smoothstep(0.,.14,position.y)*.092";
  if (mesh.name === "gate-ferns") return "smoothstep(.012,.37,position.y)*.083";
  if (mesh.name === "orchard-Hedge") return "smoothstep(.08,1.17,position.y)*.052*layeredWind";
  if (mesh.name === "meadow-wildflowers" || mesh.name === "courtyard-blooms")
    return "smoothstep(0.,.27,position.y)*.048";
  if (mesh.name.startsWith("orchard-") && mesh.name !== "orchard-Hedge")
    return mesh.name === "orchard-Shrub" ? "smoothstep(.1,.55,position.y)*.034" : "smoothstep(.64,1.85,position.y)*.091";
  if (high && mesh.geometry.hasAttribute("ivyFlex")) return "ivyFlex*.047";
}

export function windField(root: T.Group, level: Level, preset: Preset) {
  const gust = { value: new T.Vector2() }, bend = { value: new T.Vector4() };
  const layered = { value: 0 };
  const animated = new WeakSet<T.Material>();
  let tuft: T.InstancedMesh | undefined;
  let childCount = -1;
  const plants: { mesh: T.Mesh; amount: string }[] = [];

  function attach(mesh: T.Mesh, amount: string) {
    const material = mesh.material as T.Material;
    if (animated.has(material)) return;
    const leaf = amount.startsWith("ivyFlex");
    const field = mesh.name === "wind-grass";
    const soft = field || mesh.name === "meadow-wildflowers" || mesh.name === "courtyard-blooms";
    const local = level.id === "keep" || mesh.name === "meadow-wildflowers" || mesh.name === "orchard-Hedge";
    const base = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "/breeze/" + amount;
    material.onBeforeCompile = (shader, renderer) => {
      base.call(material, shader, renderer);
      shader.uniforms.breeze = gust;
      shader.uniforms.layeredWind = layered;
      if (soft) shader.uniforms.touchGrass = bend;
      shader.vertexShader = "uniform vec2 breeze; uniform float layeredWind;\n" +
        (soft ? "uniform vec4 touchGrass;\n" : "") + (leaf ? "attribute float ivyFlex;\n" : "") +
        shader.vertexShader.replace("#include <begin_vertex>", `
          #include <begin_vertex>
          vec4 windAnchor=vec4(position,1.);
          #ifdef USE_INSTANCING
            windAnchor=instanceMatrix*vec4(0.,0.,0.,1.);
          #endif
          vec3 field=(modelMatrix*windAnchor).xyz;
          float wave=breeze.x*1.37-dot(field.xz,vec2(.35,.23));
          float push=.16*sin(wave*2.1)+.84*max(0.,sin(wave));
          if (${local ? "layeredWind>.5" : "false"}) {
            push=push*${leaf ? ".6" : field ? "1.13" : ".91"}+.19*sin(wave*${leaf ? "1.59" : "2.45"}+field.x*.45);
          }
          vec2 flexDir=vec2(.83,.42);
          #ifdef USE_INSTANCING
            flexDir=normalize(flexDir*mat2(instanceMatrix[0].xz,instanceMatrix[2].xz));
          #endif
          transformed.xz+=flexDir*(${amount})*push*breeze.y;
          ${soft ? `vec3 away=field-touchGrass.xyz;
            float k=(1.-smoothstep(.10,.95,length(away)))*touchGrass.w;
            vec2 local=away.xz*mat2(instanceMatrix[0].xz,instanceMatrix[2].xz);
            float tip=smoothstep(.0,${field ? ".13" : ".28"},position.y);
            transformed.y*=1.-${field ? ".71" : ".33"}*k;
            transformed.xz+=.16*k*tip*local/max(.15,length(local));` : ""}
        `);
    };
    material.needsUpdate = true;
    animated.add(material);
  }

  return {
    disturb(x: number, y: number, z: number, strength: number) {
      bend.value.set(x, y, z, strength);
    },
    advance(dt: number, clear: boolean) {
      bend.value.w = clear ? 0 : Math.max(0, bend.value.w - 2.1 * dt);
    },
    show(options: Scenery, time: number, still: boolean) {
      layered.value = (level.id === "keep" ? produced("westWalk") : produced("hedge")) ? 1 : 0;
      const live = options.wind && !still;
      const needed = live || (options.terrain && !still);
      if (needed && !tuft) {
        tuft = meadowTufts(level, preset);
        root.add(tuft);
      }
      if (tuft) tuft.visible = needed;
      gust.value.set(time, live ? (preset === "performance" ? 0.66 : 1) : 0);
      if (!needed) return;
      if (childCount !== root.children.length) {
        childCount = root.children.length;
        plants.length = 0;
        for (const mesh of root.children) {
          if (!(mesh instanceof T.Mesh)) continue;
          const amount = flex(mesh, preset === "high");
          if (amount) plants.push({ mesh, amount });
        }
      }
      for (const { mesh, amount } of plants) attach(mesh, amount);
    },
  };
}
