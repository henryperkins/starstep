import * as THREE from "three";
import type { Vec3 } from "@/game/view-clip";

// A single atlas draw contains many trees. Compute one opacity per instance
// from the projected bounds, so a passing tree fades as a whole, its shadow
// stays grounded, and every other tree can keep drawing normally. The painted
// gate tablets use the same test so that letters never get cut in half.
const wholeObject = /* glsl */ `
  mat4 toEye = modelViewMatrix;
  #ifdef USE_INSTANCING
    toEye *= instanceMatrix;
  #endif
  vec3 mid = (toEye * vec4(coverCenter, 1.0)).xyz;
  vec3 span = abs(toEye[0].xyz) * coverExtent.x
            + abs(toEye[1].xyz) * coverExtent.y
            + abs(toEye[2].xyz) * coverExtent.z;
  visibility = 1.0;
  if (pipHead.z < 0.0 && mid.z + span.z > min(pipHead.z, pipBoots.z)) {
    float d = min(-0.001, mid.z);
    float upper = pipHead.y * d / pipHead.z;
    float lower = pipBoots.y * d / pipBoots.z;
    float gap = max(abs(mid.x) - span.x, max(mid.y - upper, lower - mid.y) - span.y);
    float scale = clamp(d / pipHead.z, 0.1, 1.0);
    visibility = smoothstep(0.32 * scale, 0.55 * scale, gap);
  }
`;

// With the boom already clear, the edge of an overhanging crate or a merged
// arch can still overlap the silhouette. Reveal just those foreground pixels.
// World up in view space keeps the surface under Pip's boots intact.
const detail = /* glsl */ `
  float visibility = 1.0;
  if (pipHead.z < 0.0 && coverPosition.z > min(pipHead.z, pipBoots.z)
      && dot(coverPosition - pipBoots, viewMatrix[1].xyz) > 0.0) {
    vec2 a = pipBoots.xy * (coverPosition.z / pipBoots.z);
    vec2 b = pipHead.xy * (coverPosition.z / pipHead.z);
    vec2 axis = b - a;
    float t = clamp(dot(coverPosition.xy - a, axis) / max(dot(axis, axis), 0.00001), 0.0, 1.0);
    float depth = mix(pipBoots.z, pipHead.z, t);
    if (coverPosition.z > depth) {
      // Measure both radius and feather at Pip's depth. Otherwise a wall
      // passing close to the lens fades across the edge of the screen.
      float edge = length(coverPosition.xy - (a + t * axis)) * (depth / coverPosition.z) - 0.5;
      visibility = smoothstep(0.0, 0.19, edge);
    }
  }
`;

// On Timber Trail the nearer plank can cover the grass *below* Pip even
// with both boots clear. Only feather wood in front of the real ground
// contact. Leave the marker depth-tested, including against the player.
const revealCatch = /* glsl */ `
  if (catchPoint.z < 0.0 && coverPosition.z > catchPoint.z) {
    vec2 atGround = coverPosition.xy * (catchPoint.z / coverPosition.z);
    float radius = length(atGround - catchPoint.xy);
    visibility = min(visibility, mix(0.12, 1.0, smoothstep(0.47, 1.08, radius)));
  }
`;

const feather = /* glsl */ `
  if (visibility < 1.0 && visibility <= fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))))) discard;
`;

type Surface = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

export class CameraCover {
  private readonly head = new THREE.Vector3();
  private readonly boots = new THREE.Vector3();
  private readonly catchPoint = new THREE.Vector3();
  private readonly variants = new Map<string, THREE.Material>();
  private readonly surfaces: {
    mesh: Surface;
    source: THREE.Material;
    variant: THREE.Material;
    gate?: THREE.Box3;
  }[] = [];

  private variant(mesh: Surface, source: THREE.Material) {
    const whole = mesh instanceof THREE.InstancedMesh || mesh.name.startsWith("gate-") ||
      mesh.parent?.name === "crest-restoration" || mesh.parent?.name === "restoration-beacon";
    const timber = mesh.name === "terrain-timber" || mesh.name === "terrain-grain" ||
      mesh.name === "practice-marker-stripe";
    const key = whole ? source.uuid + mesh.geometry.uuid :
      source.uuid + (timber ? "/timber" : mesh.geometry.hasAttribute("ivyFlex") ? "/ivy" : "");
    const cached = this.variants.get(key);
    if (cached) return cached;
    // The orchard shares its atlas with enemies, and graybox materials also
    // appear on solid floors. Keep those materials and the shadow pass intact.
    const material = source.clone();
    material.customProgramCacheKey = () => whole ? "pip-object" : timber ? "pip-timber" : "pip-detail";
    material.onBeforeCompile = (shader) => {
      shader.uniforms.pipHead = { value: this.head };
      shader.uniforms.pipBoots = { value: this.boots };
      const vary = whole ? "varying float visibility;\n" : "varying vec3 coverPosition;\n";
      if (timber) shader.uniforms.catchPoint = { value: this.catchPoint };
      const rays = "uniform vec3 pipHead, pipBoots;\n" + (timber ? "uniform vec3 catchPoint;\n" : "");
      if (whole) {
        mesh.geometry.computeBoundingBox();
        const bounds = mesh.geometry.boundingBox!;
        shader.uniforms.coverCenter = { value: bounds.getCenter(new THREE.Vector3()) };
        shader.uniforms.coverExtent = { value: bounds.getSize(new THREE.Vector3()).multiplyScalar(0.5) };
      }
      shader.vertexShader = vary + (whole ? rays + "uniform vec3 coverCenter, coverExtent;\n" : "") +
        shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n" +
          (whole ? wholeObject : "coverPosition = mvPosition.xyz;"));
      shader.fragmentShader = vary + (whole ? "" : rays) +
        shader.fragmentShader.replace("#include <clipping_planes_fragment>",
          "#include <clipping_planes_fragment>\n" + (whole ? "" : detail) + (timber ? revealCatch : "") + feather);
    };
    this.variants.set(key, material);
    return material;
  }

  add(...objects: THREE.Object3D[]) {
    for (const mesh of objects) {
      if (!(mesh instanceof THREE.Mesh) || Array.isArray(mesh.material)) continue;
      const source: THREE.Material = mesh.material;
      const variant = this.variant(mesh, source);
      // The fixed Skykeep tablets sit in the XY plane. Their backings use
      // baked positions, while the signs use local geometry and a transform.
      const gate = mesh.name.startsWith("gate-") ? new THREE.Box3().setFromObject(mesh) : undefined;
      this.surfaces.push({ mesh, source, variant, gate });
    }
  }

  update(camera: THREE.Camera, body: Vec3 | null, landing?: THREE.Vector3) {
    this.catchPoint.set(0, 0, 0);
    if (body) {
      camera.updateMatrixWorld();
      if (landing) this.catchPoint.copy(landing).applyMatrix4(camera.matrixWorldInverse);
      this.head.set(body.x, body.y + 0.57, body.z).applyMatrix4(camera.matrixWorldInverse);
      this.boots.set(body.x, body.y - 0.51, body.z).applyMatrix4(camera.matrixWorldInverse);
    } else {
      this.head.set(0, 0, 0);
    }
    for (const surface of this.surfaces) {
      // Looking down brings the crown of a tall sign closer in view space
      // than Pip's boots. It cannot occlude him on the same side of the
      // slab, even if those projected depths overlap.
      const { gate } = surface;
      if (gate && body && (
        (body.z > gate.max.z && camera.position.z > gate.max.z) ||
        (body.z < gate.min.z && camera.position.z < gate.min.z)
      )) continue;
      // Gate tablets and seals change as crests are earned. Leave the live
      // material in place between renders so their owners can change it.
      if (surface.mesh.material !== surface.source) {
        surface.source = surface.mesh.material;
        surface.variant = this.variant(surface.mesh, surface.source);
      }
      // The illustrated walls replace a temporary map and tint in place
      // after loading. Share the new painting without taking ownership.
      const { source, variant } = surface;
      if (source instanceof THREE.MeshToonMaterial && variant instanceof THREE.MeshToonMaterial &&
        source.map !== variant.map) {
        variant.map = source.map;
        variant.color.copy(source.color);
        variant.needsUpdate = true;
      }
      if (surface.mesh.name === "fountain-ripples" && source instanceof THREE.MeshToonMaterial &&
          variant instanceof THREE.MeshToonMaterial) variant.emissive.copy(source.emissive);
      surface.mesh.material = surface.variant;
    }
  }

  restore() {
    for (const { mesh, source, variant } of this.surfaces) {
      if (mesh.material === variant) mesh.material = source;
    }
  }

  clear() {
    this.restore();
    this.surfaces.length = 0;
    for (const material of this.variants.values()) material.dispose();
    this.variants.clear();
  }
}
