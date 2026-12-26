import { MathUtils, type Camera, type PerspectiveCamera } from "three";
import type { FacadeLayout } from "@/game/catalog";

export const revealSeconds = 2.65;
const sweep = new WeakMap<Camera, number>();
const castleWidth = new WeakMap<Camera, number>();

/** Lay out the wings for the current lens without changing its view. The
 * victory shot retains its arrangement even when the extra thread is off. */
export function frameStarWidth(camera: PerspectiveCamera, castle: boolean, stars = true) {
  if (!castle || (!stars && !sweep.has(camera))) {
    castleWidth.delete(camera);
    return;
  }
  const width = MathUtils.smoothstep(camera.aspect, 0.47, 1.4);
  castleWidth.set(camera, width);
  return width;
}

export function wingGap(camera: Camera) {
  const width = castleWidth.get(camera);
  return width === undefined ? 0 : MathUtils.lerp(2.55, 5.9, width);
}

/** Only the one-shot cinematic lens draws a partial constellation. Gameplay,
 * photos, reduced motion and the last frame all see the entire sky. */
export function constellationProgress(camera: Camera) {
  return sweep.get(camera) ?? 1;
}

/** A separate presentation lens over the lawn. Always include both seal rows
 * even when the screen is narrower than the courtyard's central bay. */
export function frameRestoration(camera: PerspectiveCamera, facade: FacadeLayout, elapsed: number, castle = false) {
  const t = MathUtils.smootherstep(elapsed, 0, revealSeconds);
  sweep.set(camera, MathUtils.smoothstep(elapsed, 0.32, revealSeconds - 0.16));
  const { aspect } = camera;
  const [x, y, z] = facade.beacon;
  // Give the flag its own patch of sky between the two flights of stars.
  // Match the portrait and landscape pictures continuously through rotation.
  const width = frameStarWidth(camera, castle) ?? 0;
  const height = castle ? MathUtils.lerp(26.5, 18, width) : 14.4;
  const span = MathUtils.lerp(Math.max(castle ? 5.7 : 5.4, 10.8 / aspect), Math.max(height, 12.4 / aspect), t);
  camera.fov = castle ? 48 + 13 * width : 48;
  camera.zoom = 1;
  // Keep the outer flight clear of the focused Skip button while it is
  // drawn. Hold the same optical centre on the card so there is no jump.
  const drop = MathUtils.lerp(0.044, 0.094, MathUtils.smoothstep(aspect, 0.47, 0.56))
    * (1 - MathUtils.smoothstep(aspect, 1.12, 1.6));
  if (castle && drop > 0) camera.setViewOffset(aspect, 1, 0, -drop, aspect, 1);
  else camera.clearViewOffset();
  const distance = span / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
  camera.position.set(x + (1 - t) * 0.58, y - 0.35 - 1.2 * t, z + distance);
  const aim = castle ? MathUtils.lerp(4.716, 5.65, width) : y - span * 0.11;
  camera.lookAt(x, MathUtils.lerp(y - 0.37, aim, t), z);
  camera.updateProjectionMatrix();
}
