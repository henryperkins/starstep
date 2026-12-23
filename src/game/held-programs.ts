import * as THREE from "three";

type Program = NonNullable<THREE.WebGLRenderer["info"]["programs"]>[number];

// Three deletes a shader program with the last material that uses it, so
// every return to Skykeep linked some thirty of them again, one by one, in
// the middle of a frame. Count the hub as one more user of each. Materials,
// textures and geometry still go with their visit. Only the linked code stays.
export class HeldPrograms {
  private readonly programs = new Set<Program>();
  // Three finds a custom shader by a number that lasts only as long as one
  // of its materials. Keep the first of each, or its program is never found.
  private readonly shaders = new Map<string, THREE.ShaderMaterial>();

  /** The few that a visit must leave undisposed. */
  materials(): Iterable<THREE.Material> {
    return this.shaders.values();
  }

  // A restored graphics context begins again with none of the old programs.
  private live(renderer: THREE.WebGLRenderer) {
    const live = new Set(renderer.info.programs);
    for (const program of this.programs) if (!live.has(program)) this.programs.delete(program);
    return live;
  }

  hold(renderer: THREE.WebGLRenderer, court: THREE.Object3D) {
    for (const program of this.live(renderer)) {
      if (this.programs.has(program)) continue;
      this.programs.add(program);
      program.usedTimes++;
    }
    court.traverse((object) => {
      const material = object instanceof THREE.Mesh ? object.material : undefined;
      if (!(material instanceof THREE.ShaderMaterial) || !renderer.properties.has(material)) return;
      const source = material.vertexShader + material.fragmentShader;
      const kept = this.shaders.get(source);
      if (!kept || !renderer.properties.has(kept)) this.shaders.set(source, material);
    });
  }

  release(renderer: THREE.WebGLRenderer) {
    this.live(renderer);
    for (const program of this.programs) if (--program.usedTimes === 0) program.destroy();
    this.programs.clear();
    this.shaders.clear();
  }
}
