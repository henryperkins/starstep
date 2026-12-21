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
  status: "ringArt" | "emberArt" | "crownArt";
  load(): Promise<BuildCourseArt>;
};
export type BuildCourseArt = (level: Level, ramp: THREE.Texture, signal: AbortSignal) => CourseArt | Promise<CourseArt>;

export function mountCourseIllustration(
  binding: CourseArtBinding, level: Level, ramp: THREE.Texture,
  install: (art: CourseArt) => void, fallback: (error: unknown) => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  let art: CourseArt | undefined;

  // ESM imports can't be cancelled. Only the visit that asked is allowed to
  // build meshes or replace the fallback after the module resolves.
  void Promise.resolve().then(binding.load).then(async build => {
    if (signal.aborted) return;
    const result = build(level, ramp, signal);
    const ready = result instanceof Promise ? await result : result;
    if (signal.aborted) {
      ready.dispose();
      return;
    }
    art = ready;
    install(art);
  }).catch((error: unknown) => {
    if (signal.aborted) return;
    art?.dispose();
    art = undefined;
    fallback(error);
  });

  return {
    sync(sim: Sim, time: number, wind: boolean) {
      art?.sync(sim, time, wind);
    },
    dispose() {
      controller.abort();
      art?.dispose();
      art = undefined;
    },
  };
}
