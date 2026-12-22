import * as T from "three";
import { breath } from "@/game/presentation";

// The four inks laid inside a furnace opening, from the tongues to the bed.
// No rail, brick or tread in the same drawing uses any of them.
const inks: readonly (readonly [number, number])[] = [[0xffdf84, 1], [0xff9732, 0.86], [0xfd5b2f, 0.72], [0xa42522, 0.55]];

/** Weigh the painted flames among the first `end` vertices, and count them. */
export function kindle(geometry: T.BufferGeometry, end: number) {
  const { color } = geometry.attributes;
  const flame = new Uint8Array(color.count);
  const heat = new Map(inks.map(([hex, weight]) => {
    const c = new T.Color(hex);
    return [[c.r, c.g, c.b].map(v => Math.round(v * 255)).join(), Math.round(weight * 255)];
  }));
  let lit = 0;
  for (let i = 0; i < Math.min(end, color.count); i++) {
    const weight = heat.get([color.getX(i), color.getY(i), color.getZ(i)].map(v => Math.round(v * 255)).join());
    if (!weight) continue;
    flame[i] = weight;
    lit++;
  }
  geometry.setAttribute("flame", new T.BufferAttribute(flame, 1, true));
  return lit;
}

/** Pulse the weighted flames on whichever material the wall has this frame.
 * The bellows feed them, so they keep the bellows' clock. */
export function hearthFire(mesh: T.Mesh) {
  const hearth = { value: new T.Vector2() };
  const painted = new WeakSet<T.Material>();
  function light(material: T.Material) {
    if (painted.has(material)) return;
    painted.add(material);
    const base = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "/hearth";
    material.onBeforeCompile = (shader, renderer) => {
      base.call(material, shader, renderer);
      shader.uniforms.hearth = hearth;
      shader.vertexShader = "attribute float flame; varying float vFlame; varying vec3 vHearth;\n" +
        shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlame = flame; vHearth = position;");
      shader.fragmentShader = "uniform vec2 hearth; varying float vFlame; varying vec3 vHearth;\n" +
        shader.fragmentShader.replace("#include <opaque_fragment>", /* glsl */ `
          if (vFlame > 0. && hearth.y > 0.) {
            // Tongues climb the opening while the bed swells with the bellows.
            // Every beat is slower than one a second.
            float across = vHearth.x + vHearth.z;
            float tongue = sin(5.3*vHearth.y - 4.4*hearth.x + 1.9*sin(3.1*across)) * sin(4.7*across + 1.3*sin(2.6*vHearth.y - 2.9*hearth.x));
            float bed = sin(.83*hearth.x + .47*across);
            float lick = smoothstep(-.34,.34,tongue + .2*bed) - .5;
            outgoingLight *= 1. + hearth.y*vFlame*(.72*lick + .13*bed)*vec3(.62,1.,1.2);
          }
          #include <opaque_fragment>
        `);
    };
    material.needsUpdate = true;
  }
  return (air: number | undefined) => {
    hearth.value.set(air ?? 0, air === undefined ? 0 : breath(air));
    if (air !== undefined && !Array.isArray(mesh.material)) light(mesh.material);
  };
}
