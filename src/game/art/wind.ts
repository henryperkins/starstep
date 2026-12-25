import * as T from "three";
import type { Level, Solid } from "@/game/levels";
import { castleSupport } from "@/game/content/castle";
import type { Preset } from "@/game/graphics";
import type { Scenery } from "@/game/scenery";
import { breath, seedStream } from "@/game/presentation";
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
  // As thick on the castle's extra grass as on the lawn.
  const extra = level.castle ? { performance: 32, balanced: 74, high: 122 }[preset] : 0;
  const tuft = new T.InstancedMesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), max + extra);
  tuft.name = "wind-grass";
  const pose = new T.Object3D();
  let n = 0;
  function sow(ground: Solid[], solids: Solid[], room: number, rng: () => number) {
    const bases = ground.filter(s => s.mat === "grass"), full = n + room;
    const cumulative: number[] = [];
    let area = 0;
    for (const s of bases) {
      area += (s.max[0] - s.min[0]) * (s.max[2] - s.min[2]);
      cumulative.push(area);
    }
    for (let i = 0; area && i < room * 4 && n < full; i++) {
      const t = rng() * area;
      const base = bases[cumulative.findIndex(a => a > t)];
      const x = base.min[0] + 0.36 + rng() * (base.max[0] - base.min[0] - 0.72);
      const z = base.min[2] + 0.36 + rng() * (base.max[2] - base.min[2] - 0.72);
      if (level.id === "keep" && (
        Math.hypot(x, z - 10) < 5 || (Math.abs(x) < 10 && z < 4) ||
        (z < 13.4 && Math.abs(x + 7.5 - Math.max(0, z - 8) * 0.79) < 1.75) ||
        (Math.abs(x) < 3 && z > 10) || z < -11.4)) continue;
      if (level.id === "meadow" && (x > 12 || (Math.abs(x) < 1.6 && z > 3))) continue;
      if (solids.some(s => s.max[1] > base.max[1] && s.min[0] - 0.3 < x &&
          s.max[0] + 0.3 > x && s.min[2] - 0.3 < z && s.max[2] + 0.3 > z)) continue;
      pose.position.set(x, base.max[1] + 0.004, z);
      pose.rotation.y = rng() * Math.PI;
      pose.scale.setScalar(0.54 + rng() * 0.65);
      pose.updateMatrix();
      tuft.setMatrixAt(n++, pose.matrix);
    }
  }
  // Skykeep's own tufts keep their places, whatever the castle stands on them.
  const own = level.castle ? level.solids.slice(0, castleSupport(17)) : level.solids;
  sow(own, own, max, rng);
  if (extra) sow(level.solids.slice(own.length), level.solids, extra, seedStream(2503));
  tuft.count = n;
  tuft.instanceMatrix.needsUpdate = true;
  return tuft;
}

/** The gust of breezeAt, for a vertex whose world position is `field`. */
export const gustField = `
          float wave=breeze.x*1.37-dot(field.xz,vec2(.35,.23));
          float push=.16*sin(wave*2.1)+.84*max(0.,sin(wave));`;

// An amount with freshWind in it moves only with the shared breeze. The
// ordinary build and the earlier view never bind it.
function flex(mesh: T.Mesh, high: boolean) {
  if (mesh.name === "turf-fringe") return "smoothstep(0.,.15,position.y)*.043";
  if (mesh.name === "wind-grass") return "smoothstep(0.,.14,position.y)*.092";
  if (mesh.name === "gate-ferns") return "smoothstep(.012,.37,position.y)*.083";
  if (mesh.name === "orchard-Hedge") return "smoothstep(.08,1.17,position.y)*.052*layeredWind";
  if (mesh.name === "meadow-wildflowers" || mesh.name === "courtyard-blooms")
    return "smoothstep(0.,.27,position.y)*.048";
  if (mesh.name.startsWith("orchard-") && mesh.name !== "orchard-Hedge")
    return mesh.name === "orchard-Shrub" ? "smoothstep(.1,.55,position.y)*.034" : "smoothstep(.64,1.85,position.y)*.091";
  // The courtyard lawn holds short blades and tall fronds in one mesh.
  if (mesh.name === "courtyard-plants")
    return "(smoothstep(0.,.11,position.y)*.03+smoothstep(.06,.75,position.y)*.06)*freshWind";
  if (mesh.name === "courtyard-pennants") return "smoothstep(0.,1.96,-position.y)*.15*freshWind";
  // Seen from the court, today's lean is about a pixel. Alive, it doubles.
  if (mesh.geometry.hasAttribute("ivyFlex")) return "ivyFlex*(.047+.05*lushWind)" + (high ? "" : "*freshWind");
}

export function windField(root: T.Group, level: Level, preset: Preset) {
  const gust = { value: new T.Vector2() }, bend = { value: new T.Vector4() };
  const layered = { value: 0 }, fresh = { value: 0 }, lush = { value: 0 };
  const animated = new WeakSet<T.Material>();
  let tuft: T.InstancedMesh | undefined;
  let childCount = -1, wide = false;
  let newest: T.Object3D | undefined;
  const plants: { mesh: T.Mesh; amount: string }[] = [];

  function attach(mesh: T.Mesh, amount: string) {
    const material = mesh.material as T.Material;
    if (animated.has(material)) return;
    const leaf = amount.startsWith("ivyFlex");
    const field = mesh.name === "wind-grass";
    // A weighted hem follows the gust late, and never swings into its wall.
    const cloth = mesh.name === "courtyard-pennants";
    const soft = field || mesh.name === "meadow-wildflowers" || mesh.name === "courtyard-blooms";
    const local = level.id === "keep" || mesh.name === "meadow-wildflowers" || mesh.name === "orchard-Hedge";
    const shared = amount.includes("freshWind");
    const base = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    // Skykeep's programs outlive a visit. Another course must not find one
    // that sways differently.
    material.customProgramCacheKey = () => key + (local ? "/layered" : "") + "/breeze/" + amount;
    material.onBeforeCompile = (shader, renderer) => {
      base.call(material, shader, renderer);
      shader.uniforms.breeze = gust;
      shader.uniforms.layeredWind = layered;
      if (shared) shader.uniforms.freshWind = fresh;
      if (soft) shader.uniforms.touchGrass = bend;
      if (leaf) shader.uniforms.lushWind = lush;
      shader.vertexShader = "uniform vec2 breeze; uniform float layeredWind;\n" +
        (shared ? "uniform float freshWind;\n" : "") +
        (soft ? "uniform vec4 touchGrass;\n" : "") + (leaf ? "attribute float ivyFlex; uniform float lushWind;\n" : "") +
        shader.vertexShader.replace("#include <begin_vertex>", `
          #include <begin_vertex>
          vec4 windAnchor=vec4(position,1.);
          #ifdef USE_INSTANCING
            windAnchor=instanceMatrix*vec4(0.,0.,0.,1.);
          #endif
          vec3 field=(modelMatrix*windAnchor).xyz;
          ${cloth ? "field.xz+=vec2(.83,.42)*2.4*smoothstep(0.,1.96,-position.y);" : ""}${gustField}
          if (${local ? "layeredWind>.5" : "false"}) {
            push=push*${leaf ? ".6" : field ? "1.13" : ".91"}+.19*sin(wave*${leaf ? "1.59" : "2.45"}+field.x*.45);
          }
          ${leaf ? "push+=lushWind*(.12+.3*max(0.,push))*sin(wave*3.1+field.x*2.3+field.y*1.9);" : ""}
          vec2 flexDir=vec2(.83,.42);
          #ifdef USE_INSTANCING
            flexDir=normalize(flexDir*mat2(instanceMatrix[0].xz,instanceMatrix[2].xz));
          #endif
          transformed.xz+=flexDir*(${amount})*push*breeze.y;
          ${cloth ? `transformed.z+=(${amount})*.15*breeze.y;` : ""}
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
    // With `air`, the shared breeze holds its place while the wind is off.
    // Without it, the earlier view stands every plant up again.
    show(options: Scenery, time: number, still: boolean, air?: number, alive = false) {
      layered.value = (level.id === "keep" ? produced("westWalk") : produced("hedge")) ? 1 : 0;
      const live = options.wind && !still;
      const active = live || (options.terrain && !still);
      // Grass already on the ground stays there, whatever is switched off.
      const needed = active || (air !== undefined && (options.wind || options.terrain || !!tuft));
      if (needed && !tuft) {
        tuft = meadowTufts(level, preset);
        root.add(tuft);
      }
      if (tuft) tuft.visible = needed;
      const strength = preset === "performance" ? 0.66 : 1;
      fresh.value = air === undefined ? 0 : 1;
      lush.value = alive ? 1 : 0;
      if (air === undefined) gust.value.set(time, live ? strength : 0);
      else gust.value.set(air, strength * breath(air));
      if (!active && !air) return;
      const last = root.children.at(-1);
      if (childCount !== root.children.length || newest !== last || (fresh.value && !wide)) {
        childCount = root.children.length;
        newest = last;
        wide ||= !!fresh.value;
        plants.length = 0;
        // The lawn arrives later than the course, inside its own group.
        const lawn = wide ? root.children.find(({ name }) => name === "skykeep-spring")?.children ?? [] : [];
        for (const mesh of [...root.children, ...lawn]) {
          if (!(mesh instanceof T.Mesh)) continue;
          const amount = flex(mesh, preset === "high");
          if (amount && (wide || !amount.includes("freshWind"))) plants.push({ mesh, amount });
        }
      }
      for (const { mesh, amount } of plants) attach(mesh, amount);
    },
  };
}
