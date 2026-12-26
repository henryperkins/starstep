import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { constellationProgress } from "@/game/victory";
import { diademCuts, splitWings } from "@/game/art/home-sky";
import restoredURL from "./assets/restored-sky.glb?url";

function lightConstellations(stars: T.Mesh) {
  const reach = { value: 18 };
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false });
  // Both strands share a draw. Trace their gold thread outwards while
  // pulling back, leaving the permanent colours behind the leading edge.
  material.onBeforeCompile = shader => {
    shader.uniforms.starReach = reach;
    shader.vertexShader = "varying float wingX;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nwingX = abs((modelMatrix * vec4(transformed, 1.)).x);",
    );
    shader.fragmentShader = "uniform float starReach; varying float wingX;\n" + shader.fragmentShader.replace(
      "#include <color_fragment>", `#include <color_fragment>
      float trail = starReach - wingX;
      if (trail < 0.0) discard;
      vec3 glint = vec3(1., .945, .58) * smoothstep(.08, .57, diffuseColor.g);
      diffuseColor.rgb = mix(vec3(1., .97, .70), diffuseColor.rgb + .44 * glint, smoothstep(0., 1.2, trail));`,
    );
  };
  material.customProgramCacheKey = () => "sunwing-stars";
  const spread = splitWings(material);
  stars.material = material;
  stars.onBeforeRender = (_renderer, _scene, camera) => {
    spread(camera);
    reach.value = 18 * constellationProgress(camera) * (stars.parent?.scale.x ?? 1);
  };
}

/** Called only by the confirmed finale. The level owns both parts once attached. */
export async function installRegalia(
  crest: T.Group, sky: T.Group, register: (parts: T.Object3D[]) => void, signal: AbortSignal,
) {
  signal.throwIfAborted();
  const response = await fetch(restoredURL, { signal });
  if (!response.ok) throw new Error("Skykeep restoration request " + response.status);
  const bytes = await response.arrayBuffer();
  signal.throwIfAborted();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(bytes, "");
  try {
    signal.throwIfAborted();
    const part = (name: string) => {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof T.Mesh) || mesh.parent !== scene || mesh.material.name !== name ||
        !mesh.geometry.hasAttribute("color") || !mesh.geometry.hasAttribute("normal")) {
        throw new Error("Missing restoration artwork " + name);
      }
      return mesh;
    };
    const badge = part("SunwingDiadem"), stars = part("SunwingStars");
    badge.material.dispose();
    badge.material = new T.MeshToonMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x411b02 });
    stars.material.dispose();
    lightConstellations(stars);
    // Preserve the decoder's scale and offset. The dial is local to the
    // existing beacon. The star pattern sits beyond the north wall.
    stars.position.z -= 32;
    register([badge]);
    crest.add(badge);
    sky.add(stars);
    return diademCuts(badge);
  } finally {
    // An exit during decode or a rejected asset still owns its detached parts.
    scene.traverse(part => {
      if (!(part instanceof T.Mesh)) return;
      part.geometry.dispose();
      for (const material of [part.material].flat()) material.dispose();
    });
  }
}
