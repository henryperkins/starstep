import type { MeshToonMaterial } from "three";

// One mip-biased sample of the existing brush sheet, on the unchanged UVs.
// Leave the coarse vertex washes, contact chart and Toon A ramp in control.
// The uniform also keeps a live comparison from linking another program.
export function grassWash(material: MeshToonMaterial, court: boolean) {
  const base = material.onBeforeCompile, key = material.customProgramCacheKey();
  const quiet = { value: 0 };
  material.customProgramCacheKey = () => key + (court ? "/walk" : "/pasture");
  material.onBeforeCompile = (shader, renderer) => {
    base.call(material, shader, renderer);
    shader.uniforms.softGrass = quiet;
    shader.fragmentShader = "uniform float softGrass;\n" + shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#ifdef USE_MAP
        vec4 brush = texture2D(map, vMapUv, softGrass*1.67);
        vec3 ground = mix(brush.rgb, vec3(.274,.398,.073), .52*softGrass);
        diffuseColor *= vec4(ground, brush.a);
      #endif`,
    );
    if (court) shader.fragmentShader = shader.fragmentShader.replace(
      "float shade=texture2D(contactMap,courtUv).r;",
      `vec3 trail=texture2D(contactMap,courtUv).rgb;
       float shade=trail.r;
       float walk=softGrass*clamp((shade-trail.g)/max(.12,shade),0.,1.);
       blade=mix(blade, vec3(.607,.451,.182)+.15*(blade-.29),walk);
       light=dot(blade,vec3(.23,.66,.11));`,
    );
  };
  material.needsUpdate = true;
  return (active: boolean) => { quiet.value = active ? 1 : 0; };
}
