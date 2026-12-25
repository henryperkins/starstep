import * as T from "three";
import type { CourseId, Level } from "@/game/levels";
import type { Preset } from "@/game/graphics";
import type { Scenery } from "@/game/scenery";
import { reviewBuild } from "@/game/comparison";
import { grassWash } from "@/game/art/grass-wash";

const palettes = {
  keep:   [0x629fe0, 0xfde9af, 0xffeccb],
  meadow: [0x5eafe9, 0xeaf7ae, 0xdcebc6],
  clouds: [0x6885da, 0xe3ecff, 0xdedfff],
  ember:  [0xc36b78, 0xffd294, 0xe19372],
  // A high, warm cloud bank separates the blue slate shaft from the sky.
  crown:  [0x69459c, 0xffda94, 0xfdd4bf],
} satisfies Record<CourseId, number[]>;

// Distances exceed the longest traversable gaps. No extra render passes.
const mist = { keep: [25, 64], meadow: [24, 60], clouds: [32, 72], ember: [26, 66], crown: [19, 63] } satisfies
  Record<CourseId, [number, number]>;
/** The castle's towers stand past every other haze. Its lighter setting is for Distant haze off. */
export const castleHaze = (on: boolean): [near: number, far: number] => on ? [32, 120] : [48, 160];
const floorNames = new Set(["terrain-courtyard", "terrain-turf", "terrain-meadow", "terrain-timber",
  "terrain-pad", "terrain-lookout", "terrain-sand"]);
// The fixed floors in a course's painted art. Rims, walls and moving decks
// keep their light. Ring paints its brass lip and its shuttle with the floor's
// own material, so its stone also marks the tiles that may take shade.
// Look only inside the art: a crest can share a floor's name.
const paving: Partial<Record<CourseId, { art: string; floors: string[] }>> = {
  clouds: { art: "ring-isles-art", floors: ["ring-cloudstone"] },
  crown: { art: "crown-sky-clock", floors: ["crown-paving", "crown-summit"] },
};

function beams(root: T.Group, level: Level) {
  const group = new T.Group();
  group.name = "canopy-light";
  root.add(group);
  const plane = new T.PlaneGeometry(1, 1);
  for (const prop of level.props) {
    if (prop.k !== "tree" || group.children.length >= 3) continue;
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { amount: { value: 0 } },
      vertexShader: `
        varying vec2 coord;
        void main() {
          coord=uv;
          vec3 p=position;
          p.x = p.x * (3.5 - uv.y * 2.) + (uv.y - .5) * 1.85;
          p.y *= 3.8;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader: `
        varying vec2 coord;
        uniform float amount;
        void main() {
          float x=coord.x;
          float streaks=1.-smoothstep(.02,.205,abs(x-.43));
          streaks+=.48*(1.-smoothstep(.0,.1,abs(x-.72)));
          float fade=smoothstep(.0,.26,coord.y)*(1.-smoothstep(.65,1.,coord.y));
          gl_FragColor=vec4(1.,.94,.68,amount*streaks*fade);
        }`,
    });
    mat.forceSinglePass = true;
    const shaft = new T.Mesh(plane, mat);
    shaft.position.set(prop.x - 0.83, prop.y + 1.9, prop.z + 0.85);
    shaft.rotation.y = -0.48;
    shaft.frustumCulled = false;
    group.add(shaft);
  }
  return group;
}

// Every halo is behind the real depth-tested crest. No tint over the
// four-point mark, no copied scene color and no render-target allocation.
function glows(root: T.Group, stars: T.Mesh[]) {
  const group = new T.Group();
  group.name = "crest-light";
  root.add(group);
  const geometry = new T.PlaneGeometry(2.1, 2.1);
  const glow = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 uvGlow;
      void main(){
        uvGlow=uv-.5;
        vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        p.xy+=position.xy;
        p.z-=.16;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 uvGlow;
      void main(){
        float d=length(uvGlow);
        float fade=1.-smoothstep(.19,.5,d);
        gl_FragColor=vec4(1.,.62,.15,.23*fade*fade);
      }`,
  });
  for (const star of stars) {
    const aura = new T.Mesh(geometry, glow);
    aura.position.copy(star.position);
    group.add(aura);
  }
  return group;
}

export function daylight(root: T.Group, level: Level, sky: T.ShaderMaterial, fog: T.Fog, preset: Preset) {
  const sunlight = { value: new T.Vector2() };
  const shaded = new WeakMap<T.Material, T.Material["onBeforeCompile"]>();
  let floors: T.Mesh[] | undefined;
  let slabs: T.Mesh[] | undefined;
  let rays: T.Group | undefined, lights: T.Group | undefined;
  let currentGrade = "";
  let orchardWash: ReturnType<typeof grassWash> | undefined;
  function ground(material: T.Material, stone = false, marked = false) {
    if (shaded.get(material) === material.onBeforeCompile) return;
    // Chain the live lawn contact map or the camera-cover variant, even
    // when the late illustration has just replaced the shader callback.
    const original = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    const grass = material instanceof T.MeshToonMaterial && material.map?.name === "meadow-grass";
    material.customProgramCacheKey = () => key + (grass ? "/daylight/grass" : marked ? "/daylight/tread" : stone ? "/daylight/stone" : "/daylight");
    material.onBeforeCompile = (shader, renderer) => {
      original.call(material, shader, renderer);
      if (grass) {
        // This painting normally sits under the courtyard contact wash.
        // Mute the lime highlights on open slopes so the grass lip reads.
        shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
          #include <map_fragment>
          vec3 blade = diffuseColor.rgb;
          float light = dot(blade,vec3(.23,.66,.11));
          diffuseColor.rgb = mix(blade,vec3(light),.23)*vec3(.71,.72,.84);
        `);
      }
      shader.uniforms.patchSun = sunlight;
      const face = stone ? "varying float stoneUp;\n" : "";
      shader.vertexShader = "varying vec2 lawnPosition;\n" + face + (marked ? "attribute float tread;\n" : "") + shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nlawnPosition=(modelMatrix*vec4(transformed,1.)).xz;" +
        (stone ? `\nstoneUp=normalize(mat3(modelMatrix)*normal).y${marked ? "*tread" : ""};` : ""),
      );
      shader.fragmentShader = "varying vec2 lawnPosition; uniform vec2 patchSun;\n" + face +
        shader.fragmentShader.replace("#include <opaque_fragment>", `
          vec2 at=lawnPosition*vec2(.38,.25) - vec2(.23,.13)*patchSun.x;
          float canopy=sin(at.x+cos(.6*at.y))+.6*cos(1.3*at.y+.5*at.x)+.26*sin(2.5*at.x+at.y);
          float coolShade=smoothstep(.13,1.25,canopy)*patchSun.y;
          ${stone ? "coolShade*=smoothstep(.6,.95,stoneUp);" : ""}
          outgoingLight*=vec3(1.)-coolShade*${stone ? "vec3(.104,.081,.048)" : "vec3(.135,.106,.062)"};
          #include <opaque_fragment>
        `);
    };
    // Let the daylight grade wrap the map first. The brush then changes
    // just the sample underneath that grade, including during cover fade.
    if (reviewBuild && grass) orchardWash = grassWash(material, false);
    shaded.set(material, material.onBeforeCompile);
    material.needsUpdate = true;
  }

  return (options: Scenery, time: number, still: boolean, camera: T.Camera, stars: T.Mesh[], arrivingLawns: T.Material[] = [],
    quiet = false, air?: number, stone = false) => {
    const grade = options.palette ? "tinted" : "standard";
    if (grade !== currentGrade) {
      const [top, bottom, color] = palettes[level.id];
      sky.uniforms.top.value.set(options.palette ? top : level.skyTop);
      sky.uniforms.bottom.value.set(options.palette ? bottom : level.skyBottom);
      fog.color.set(options.palette ? color : level.fog);
      currentGrade = grade;
    }
    [fog.near, fog.far] = level.castle ? castleHaze(options.haze) : options.haze ? mist[level.id] : [28, 78];
    const lawns = level.id === "keep" || level.id === "meadow";
    const paved = stone && options.shadows ? paving[level.id] : undefined;
    const dapple = options.shadows && lawns || !!paved;
    // The shade belongs to the clouds, so it travels and holds with them.
    const drift = air ?? (still ? 0 : time);
    sunlight.value.set(preset === "performance" ? 0 : drift, dapple ? 1 : 0);
    if (dapple) for (const lawn of arrivingLawns) ground(lawn);
    if (paved) {
      // The painted stone arrives after the course, or not at all.
      slabs ??= root.getObjectByName(paved.art)?.children
        .filter((m): m is T.Mesh => m instanceof T.Mesh && paved.floors.includes(m.name));
      for (const mesh of slabs ?? []) ground(mesh.material as T.Material, true, mesh.geometry.hasAttribute("tread"));
    } else if (dapple || level.id === "meadow") {
      floors ??= root.children.filter((m): m is T.Mesh => m instanceof T.Mesh && floorNames.has(m.name));
      for (const mesh of floors) if (dapple || mesh.name === "terrain-meadow") ground(mesh.material as T.Material);
    }

    orchardWash?.(quiet);
    const shafts = preset === "high" && options.shafts && !still;
    if (shafts) rays ??= beams(root, level);
    if (rays) {
      rays.visible = shafts;
      if (shafts) for (const ray of rays.children) {
        const fade = T.MathUtils.smoothstep(ray.position.distanceTo(camera.position), 2.9, 6.1);
        if (ray instanceof T.Mesh) ray.material.uniforms.amount.value = fade * (0.113 + 0.024 * Math.sin(time * 0.7 + ray.position.x));
      }
    }
    if (options.halos) lights ??= glows(root, stars);
    if (lights) {
      lights.visible = options.halos;
      if (options.halos) lights.children.forEach((halo, i) => {
        halo.visible = stars[i].visible;
        halo.position.copy(stars[i].position);
      });
    }
  };
}
