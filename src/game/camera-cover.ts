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
  objectVisibility = 1.0;
  if (pipHead.z < 0.0 && mid.z + span.z > min(pipHead.z, pipBoots.z)) {
    float d = min(-0.001, mid.z);
    float upper = pipHead.y * d / pipHead.z;
    float lower = pipBoots.y * d / pipBoots.z;
    float gap = max(abs(mid.x) - span.x, max(mid.y - upper, lower - mid.y) - span.y);
    float scale = clamp(d / pipHead.z, 0.1, 1.0);
    objectVisibility = smoothstep(0.32 * scale, 0.55 * scale, gap);
  }
`;

// Keep the painted semicircle above a doorway when its lower panel
// would block Pip. The text below the gold rule fades as one object.
// On a jump or a low orbit the whole arch can still yield to the player.
const gateHeader = /* glsl */ `
  if (visibility < 1.0 && pipHead.z < 0.0) {
    float crown = smoothstep(1.46, 1.52, gateHeight);
    float headroom = gatePoint.y * pipHead.z / min(-0.001, gatePoint.z) - pipHead.y;
    visibility = max(visibility, crown * smoothstep(0.30, 0.48, headroom));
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
  // Preserve the bearing edge between the paws. Keep exposing the catch
  // below the boots, particularly with the camera behind the deck.
  if (bearing.w > 0.0 && visibility < 1.0) {
    vec3 delta = coverPosition - bearing.xyz;
    float band = 1.0 - smoothstep(0.07, 0.23, abs(dot(delta, viewMatrix[1].xyz)));
    visibility = max(visibility, bearing.w * band * (1.0 - smoothstep(0.54, 0.86, length(delta))));
  }
`;

// Each roof of the castle shares one draw with the rest of its trim.
const partObject = /* glsl */ `
  coverPosition = mvPosition.xyz;
  objectVisibility = coverPart > 0.5 ? partShown[int(coverPart) - 1] : 1.0;
`;

const feather = /* glsl */ `
  if (visibility < 1.0 && visibility <= fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))))) discard;
`;

type Surface = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

/** Parts of a batched mesh that each fade as a whole, from `userData.coverParts`. The mesh's
 *  `coverPart` attribute numbers them from 1, with 0 for everything else. */
export type CoverParts = { boxes: THREE.Box3[]; shown: { value: number[] } };
const partsOf = (mesh: THREE.Object3D) => mesh.userData.coverParts as CoverParts | undefined;
const { smoothstep } = THREE.MathUtils;

export class CameraCover {
  private readonly head = new THREE.Vector3();
  private readonly boots = new THREE.Vector3();
  private readonly catchPoint = new THREE.Vector3();
  private readonly bearing = new THREE.Vector4(0, 0, 0, 0);
  private readonly mid = new THREE.Vector3();
  private readonly half = new THREE.Vector3();
  private readonly variants = new Map<string, THREE.Material>();
  private readonly surfaces: {
    mesh: Surface;
    source: THREE.Material;
    variant: THREE.Material;
    gate?: THREE.Box3;
    emblem?: THREE.Material;
  }[] = [];

  private variant(mesh: Surface, source: THREE.Material, gate = false) {
    const whole = mesh instanceof THREE.InstancedMesh || mesh.name.startsWith("gate-") ||
      mesh.parent?.name === "crest-restoration" || mesh.parent?.name === "restoration-beacon";
    const timber = mesh.name === "terrain-timber" || mesh.name === "terrain-grain" ||
      mesh.name === "practice-marker-stripe" || mesh.name === "timber-bindings";
    const parts = partsOf(mesh);
    const key = whole || parts ? source.uuid + mesh.geometry.uuid + (gate ? "/emblem" : "") :
      source.uuid + (timber ? "/timber" : mesh.geometry.hasAttribute("ivyFlex") ? "/ivy" : "");
    const cached = this.variants.get(key);
    if (cached) return cached;
    // The orchard shares its atlas with enemies, and graybox materials also
    // appear on solid floors. Keep those materials and the shadow pass intact.
    const material = source.clone();
    material.customProgramCacheKey = () => gate ? "pip-emblem" : whole ? "pip-object" : timber ? "pip-timber" : parts ? "pip-parts" : "pip-detail";
    material.onBeforeCompile = (shader) => {
      shader.uniforms.pipHead = { value: this.head };
      shader.uniforms.pipBoots = { value: this.boots };
      const vary = (whole ? "" : "varying vec3 coverPosition;\n") + (whole || parts ? "varying float objectVisibility;\n" : "");
      const header = gate ? "varying vec3 gatePoint; varying float gateHeight;\n" : "";
      if (timber) {
        shader.uniforms.catchPoint = { value: this.catchPoint };
        shader.uniforms.bearing = { value: this.bearing };
      }
      const rays = "uniform vec3 pipHead, pipBoots;\n" + (timber ? "uniform vec3 catchPoint; uniform vec4 bearing;\n" : "");
      if (whole) {
        mesh.geometry.computeBoundingBox();
        const bounds = mesh.geometry.boundingBox!;
        shader.uniforms.coverCenter = { value: bounds.getCenter(new THREE.Vector3()) };
        shader.uniforms.coverExtent = { value: bounds.getSize(new THREE.Vector3()).multiplyScalar(0.5) };
      }
      if (parts) shader.uniforms.partShown = parts.shown;
      shader.vertexShader = vary + header + (parts ? `attribute float coverPart; uniform float partShown[${parts.boxes.length}];\n` : "") +
        (whole ? rays + "uniform vec3 coverCenter, coverExtent;\n" : "") +
        shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n" +
          (whole ? wholeObject : parts ? partObject : "coverPosition = mvPosition.xyz;") +
          (gate ? "gatePoint = mvPosition.xyz; gateHeight = (modelMatrix * vec4(transformed, 1.0)).y;" : ""));
      shader.fragmentShader = vary + header + (whole && !gate ? "" : rays) +
        shader.fragmentShader.replace("#include <clipping_planes_fragment>",
          "#include <clipping_planes_fragment>\n" + (whole ? "float visibility = objectVisibility;\n" : detail) +
          (gate ? gateHeader : "") + (timber ? revealCatch : "") + (parts ? "visibility = min(visibility, objectVisibility);" : "") + feather);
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

  // Pip can climb on to the castle's towers, and the lens can follow him into
  // their roofs. Fade the whole roof then, so the landing and the way on show.
  private partShown(box: THREE.Box3, camera: THREE.Camera) {
    const eye = camera.matrixWorldInverse.elements, { head, boots } = this;
    const mid = box.getCenter(this.mid).applyMatrix4(camera.matrixWorldInverse);
    const half = box.getSize(this.half).multiplyScalar(0.5);
    const span = (axis: number) => Math.abs(eye[axis]) * half.x + Math.abs(eye[axis + 4]) * half.y + Math.abs(eye[axis + 8]) * half.z;
    const d = Math.min(-0.001, mid.z), scale = THREE.MathUtils.clamp(d / head.z, 0.1, 1);
    const gap = Math.max(Math.abs(mid.x - head.x * d / head.z) - span(0),
      Math.max(mid.y - head.y * d / head.z, boots.y * d / boots.z - mid.y) - span(1));
    const beside = smoothstep(gap, 0.3 * scale, 0.9 * scale);
    const beyond = 1 - smoothstep(mid.z + span(2) - Math.min(head.z, boots.z), 0, 0.6);
    return Math.min(Math.max(beside, beyond), smoothstep(box.distanceToPoint(camera.position), 0.3, 1.5));
  }

  update(camera: THREE.Camera, body: Vec3 | null, landing?: THREE.Vector3, keepEmblem = false, lip?: THREE.Vector4) {
    this.catchPoint.set(0, 0, 0);
    this.bearing.w = 0;
    if (body) {
      camera.updateMatrixWorld();
      if (lip && lip.w > 0) {
        this.bearing.set(lip.x, lip.y, lip.z, 1).applyMatrix4(camera.matrixWorldInverse);
        this.bearing.w = lip.w;
      }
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
        surface.emblem = undefined;
      }
      // The illustrated walls replace a temporary map and tint in place
      // after loading. Share the new painting without taking ownership.
      const { source, mesh } = surface, parts = partsOf(mesh);
      parts?.boxes.forEach((box, i) => {
        parts.shown.value[i] = this.head.z < 0 ? this.partShown(box, camera) : 1;
      });
      const variant = keepEmblem && gate && !mesh.name.startsWith("gate-frame-")
        ? (surface.emblem ??= this.variant(mesh, source, true))
        : surface.variant;
      if (source instanceof THREE.MeshToonMaterial && variant instanceof THREE.MeshToonMaterial &&
        source.map !== variant.map) {
        variant.map = source.map;
        variant.color.copy(source.color);
        variant.needsUpdate = true;
      }
      if (surface.mesh.name === "fountain-ripples" && source instanceof THREE.MeshToonMaterial &&
          variant instanceof THREE.MeshToonMaterial) variant.emissive.copy(source.emissive);
      surface.mesh.material = variant;
    }
  }

  restore() {
    for (const { mesh, source, variant, emblem } of this.surfaces) {
      if (mesh.material === variant || mesh.material === emblem) mesh.material = source;
    }
  }

  /** Release only the variants owned exclusively by the departing meshes. */
  remove(roots: readonly THREE.Object3D[]) {
    const retired = new Set<THREE.Object3D>();
    for (const root of roots) root.traverse(part => retired.add(part));
    const unused = new Set<THREE.Material>();
    for (let i = this.surfaces.length - 1; i >= 0; i--) {
      const { mesh, source, variant, emblem } = this.surfaces[i];
      if (!retired.has(mesh)) continue;
      if (mesh.material === variant || mesh.material === emblem) mesh.material = source;
      unused.add(variant);
      if (emblem) unused.add(emblem);
      this.surfaces.splice(i, 1);
    }
    for (const surface of this.surfaces) {
      unused.delete(surface.variant);
      if (surface.emblem) unused.delete(surface.emblem);
    }
    for (const [key, variant] of this.variants) {
      if (!unused.has(variant)) continue;
      this.variants.delete(key);
      variant.dispose();
    }
  }

  clear() {
    this.restore();
    this.surfaces.length = 0;
    for (const material of this.variants.values()) material.dispose();
    this.variants.clear();
  }
}
