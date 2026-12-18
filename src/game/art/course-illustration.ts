import type * as THREE from "three";
import type { Level } from "@/game/levels";
import type { Sim } from "@/game/sim";

export type CourseArt = {
  root: THREE.Group;
  supports: readonly THREE.Mesh[];
  lavaPaint?: string;
  sync(sim: Sim, time: number, wind: boolean): void;
  dispose(): void;
};
export type CourseArtBinding = {
  asset: string;
  status: "ringArt" | "emberArt";
  load(): Promise<BuildCourseArt>;
};
export type BuildCourseArt = (level: Level, ramp: THREE.Texture) => CourseArt;

export function mountCourseIllustration(
  binding: CourseArtBinding, level: Level, ramp: THREE.Texture,
  install: (art: CourseArt) => void, fallback: (error: unknown) => void,
) {
  let active = true;
  let art: CourseArt | undefined;

  // ESM imports can't be cancelled. Only the visit that asked is allowed to
  // build meshes or replace the fallback after the module resolves.
  void Promise.resolve().then(binding.load).then(build => {
    if (!active) return;
    art = build(level, ramp);
    install(art);
  }).catch((error: unknown) => {
    if (!active) return;
    art?.dispose();
    art = undefined;
    fallback(error);
  });

  return {
    sync(sim: Sim, time: number, wind: boolean) {
      art?.sync(sim, time, wind);
    },
    dispose() {
      active = false;
      art?.dispose();
      art = undefined;
    },
  };
}
