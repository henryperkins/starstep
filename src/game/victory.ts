import { MathUtils, type Camera, type PerspectiveCamera } from "three";
import type { FacadeLayout } from "@/game/catalog";

export const revealSeconds = 2.65;
const sweep = new WeakMap<Camera, number>();

/** Only the one-shot cinematic lens draws a partial constellation. Gameplay,
 * photos, reduced motion and the last frame all see the entire sky. */
export function constellationProgress(camera: Camera) {
  return sweep.get(camera) ?? 1;
}

/** A separate presentation lens over the lawn. Always include both seal rows
 * even when the screen is narrower than the courtyard's central bay. */
export function frameRestoration(camera: PerspectiveCamera, facade: FacadeLayout, elapsed: number) {
  const t = MathUtils.smootherstep(elapsed, 0, revealSeconds);
  sweep.set(camera, MathUtils.smoothstep(elapsed, 0.32, revealSeconds - 0.16));
  const { aspect } = camera;
  const [x, y, z] = facade.beacon;
  const span = MathUtils.lerp(Math.max(5.4, 10.8 / aspect), Math.max(14.4, 12.4 / aspect), t);
  camera.fov = 48;
  camera.zoom = 1;
  camera.clearViewOffset();
  const distance = span / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
  camera.position.set(x + (1 - t) * 0.58, y - 0.35 - 1.2 * t, z + distance);
  camera.lookAt(x, y - MathUtils.lerp(0.37, span * 0.11, t), z);
  camera.updateProjectionMatrix();
}
