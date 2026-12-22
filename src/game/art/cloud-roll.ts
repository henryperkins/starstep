import * as T from "three";
import { breath } from "@/game/presentation";

/** How far each sea of cloud leans downwind and swells at its crest, in world
 * units, and the length of a wave. The painted decks stand 80 units out. */
export const seas = {
  painted: { lean: 2.4, swell: 1.3, wave: 17 },
  banks: { lean: 0.9, swell: 0.26, wave: 3.4 },
  // The Crown's carriages pass between its banks. Keep their air clear.
  dawn: { lean: 0.6, swell: 0.5, wave: 4.2 },
} as const;
type Sea = keyof typeof seas;

/** Phase of the swell above a point. One wave takes about thirteen seconds. */
export const swell = "0.47*air - (0.83*x + 0.42*z)/wave + 1.4*sin((0.83*z - 0.42*x)/(1.7*wave))";

/** Every foot stays put, so no bank lifts off what it lies on. */
const weight: Record<Sea, string> = {
  painted: "heave",
  // The paint already fades to nothing at the edge of each bank.
  banks: "color.a",
  dawn: "smoothstep(-.26,.3,position.y)",
};

/** Length of a stroke's path through the mist, and how it shows along it. */
export const span = 12;
export const mistFade = "smoothstep(0.0,0.2,u)*(1.0 - smoothstep(0.78,1.0,u))";

// Patch the paint the first time it moves. The earlier view keeps its program.
function onAir(material: T.Material, key: string, patch: (shader: T.WebGLProgramParametersWithUniforms) => void) {
  const roll = { value: new T.Vector2() };
  let moving = false;
  return (air: number | undefined) => {
    roll.value.set(air ?? 0, air === undefined ? 0 : breath(air));
    if (moving || air === undefined) return;
    moving = true;
    const base = material.onBeforeCompile, earlier = material.customProgramCacheKey();
    material.customProgramCacheKey = () => earlier + key;
    material.onBeforeCompile = (shader, renderer) => {
      base.call(material, shader, renderer);
      shader.uniforms.roll = roll;
      patch(shader);
    };
    material.needsUpdate = true;
  };
}

/** Swell a sea of cloud where it lies and lean its crests downwind. */
export function rolling(material: T.Material, sea: Sea) {
  const { lean, swell: rise, wave } = seas[sea], n = (v: number) => v.toFixed(3);
  return onAir(material, "/roll-" + sea, shader => {
    shader.vertexShader = `
      uniform vec2 roll;
      ${sea === "painted" ? "attribute float heave;" : ""}
      vec3 rolled(vec3 p, float w) {
        float x=p.x, z=p.z, air=roll.x;
        const float wave=${n(wave)};
        float phase=${swell};
        float push=${n(lean)}*(.5+.5*sin(phase-.8));
        // The high sky turns as it drifts. Lean downwind, not with the turn.
        return p+roll.y*w*(vec3(.83*push,${n(rise)}*sin(phase),.42*push)*mat3(modelMatrix));
      }
    ` + shader.vertexShader.replace("#include <project_vertex>", `
      vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
      #endif
      if (roll.y>0.) mvPosition.xyz=rolled(mvPosition.xyz,${weight[sea]});
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;
    `);
  });
}

/** Carry each stroke of mist downwind. It fades out before it starts again. */
export function streaming(material: T.Material) {
  return onAir(material, "/stream", shader => {
    shader.vertexShader = "uniform vec2 roll; attribute float stream; varying float vStream;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        float u=fract(roll.x*${(1.05 / span).toFixed(4)}+stream);
        transformed.xz+=roll.y*${span.toFixed(1)}*(u-stream)*vec2(.83,.42);
        vStream=mix(1.,${mistFade},roll.y);
      `);
    shader.fragmentShader = "varying float vStream;\n" + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      diffuseColor.a*=vStream;
    `);
  });
}
