import { Box3, MathUtils, PerspectiveCamera, Ray, Vector3 } from "three";
import type { Aabb } from "@/game/sim";
import type { CourseId } from "@/game/levels";
import type { Vec3 } from "@/game/view-clip";
import { clipView, nearPlaneRect, nearRectIntersectsAabb, sightlineClear } from "@/game/view-clip";

// Pan the composition around Pip. The lens always remains on his side of
// the first solid, even when the player pans fully into a corner.
export const photoLimits = { near: 0.09, radius: 6.25, pitch: [-0.24, 1.03], pan: 1.25, lift: 1, zoom: [0.72, 2.4] } as const;
export const introSeconds = 2.8;
export const openingFocus: Record<CourseId, [number, number, number]> = {
  keep: [-3.6, 0.8, 7.6],
  meadow: [0, 1.3, -2],
  clouds: [0, 0.7, -12],
  ember: [0, 2.4, -10],
  // Provisional: inherited from Keep. D15 verifies the focus against Crown geometry.
  crown: [-3.6, 0.8, 7.6],
};

// Pip can walk into a painted hedge or a gate sign. Start the orbit just
// outside that prop on the existing camera's side, never behind a second wall.
function orbitAnchor(center: Vector3, eye: Vector3, boxes: Aabb[]) {
  const ray = new Ray(center, eye.clone().sub(center).normalize());
  const box = new Box3(), intersection = new Vector3();
  let shift = 0;
  const clear: Aabb[] = [];
  for (const b of boxes) {
    box.min.set(b.minX, b.minY, b.minZ);
    box.max.set(b.maxX, b.maxY, b.maxZ);
    if (!box.containsPoint(center)) {
      clear.push(b);
      continue;
    }
    if (box.containsPoint(eye) || !ray.intersectBox(box, intersection)) return null;
    shift = Math.max(shift, center.distanceTo(intersection) + 0.055);
  }
  if (shift > 2) return null;
  const pivot = ray.at(shift, new Vector3());
  return sightlineClear(center, pivot, clear) ? { pivot, shift } : null;
}

function safeEye(pivot: Vector3, desired: Vector3, look: Vector3, camera: PerspectiveCamera, boxes: Aabb[]) {
  const lens = { near: camera.near, fovDeg: camera.fov, aspect: camera.aspect, pad: 0.034 };
  const clipped = clipView(pivot, desired, boxes, lens);
  const point = new Vector3(clipped.x, clipped.y, clipped.z);
  const clear = () => {
    if (point.distanceToSquared(pivot) < 0.18 || !sightlineClear(pivot, point, boxes)) return false;
    const plane = nearPlaneRect(point, look, lens);
    return !boxes.some(b => nearRectIntersectsAabb(plane, b)) &&
      plane.corners.every(p => sightlineClear(pivot, p, boxes));
  };
  for (let step = 0; step < 16; step++) {
    if (clear()) return point;
    point.lerp(pivot, 0.15);
  }
  // Very tight spaces can leave no usable position along this ray. Never
  // accept a point across a solid or a clipped near plane.
  return null;
}

export type PhotoMove = "orbit" | "pan" | "zoom" | "reset";
type Pose = { yaw: number; pitch: number; horizontal: number; vertical: number; zoom: number };

export class PhotoCamera {
  readonly camera: PerspectiveCamera;
  ready = false;
  private original: Pose;
  private pose: Pose;
  private distance: number;
  private radius: number;
  private pivot: Vector3;
  private home: Vector3;
  private bounds: Aabb[];

  constructor(live: PerspectiveCamera, player: Vec3, bounds: Aabb[]) {
    this.camera = live.clone();
    this.camera.clearViewOffset();
    this.camera.near = photoLimits.near;
    this.bounds = bounds;
    const body = new Vector3(player.x, player.y, player.z);
    const center = body.clone();
    center.y += 0.31;
    if (!sightlineClear(body, center, bounds)) center.copy(body);
    const anchor = orbitAnchor(center, live.position, bounds);
    this.pivot = anchor?.pivot ?? center;
    this.radius = photoLimits.radius - (anchor?.shift ?? 0);
    const offset = live.position.clone().sub(this.pivot);
    this.distance = MathUtils.clamp(offset.length(), 2, photoLimits.radius);
    this.original = {
      yaw: Math.atan2(offset.x, offset.z),
      pitch: MathUtils.clamp(Math.atan2(offset.y, Math.hypot(offset.x, offset.z)), ...photoLimits.pitch),
      zoom: 1, horizontal: 0, vertical: 0,
    };
    this.pose = { ...this.original };
    this.home = live.position.clone();
    if (anchor) this.ready = this.start();
  }

  private start() {
    // If the original ray starts against a wall, search safe directions.
    // Never draw the unvalidated clone if every direction is obstructed.
    for (const offset of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const p = { ...this.original, yaw: this.original.yaw + offset * Math.PI / 4 };
      if (!this.place(p)) continue;
      this.pose = this.original = p;
      return true;
    }
    return false;
  }

  move(action: PhotoMove, dx = 0, dy = 0) {
    if (!this.ready || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const p = action === "reset" ? { ...this.original } : { ...this.pose };
    if (action === "orbit") {
      p.yaw = (p.yaw + dx) % (Math.PI * 2);
      p.pitch = MathUtils.clamp(p.pitch + dy, ...photoLimits.pitch);
    } else if (action === "pan") {
      p.horizontal = MathUtils.clamp(p.horizontal + dx, -photoLimits.pan, photoLimits.pan);
      p.vertical = MathUtils.clamp(p.vertical + dy, -photoLimits.lift, photoLimits.lift);
    } else if (action === "zoom") {
      p.zoom = MathUtils.clamp(p.zoom * Math.exp(dx), ...photoLimits.zoom);
    }
    if (this.place(p)) this.pose = p;
  }

  private place(p: Pose) {
    const { camera, pivot, bounds } = this;
    const look = pivot.clone().add(new Vector3(p.horizontal * Math.cos(p.yaw), p.vertical, -p.horizontal * Math.sin(p.yaw)));
    if (!sightlineClear(pivot, look, bounds)) look.copy(pivot);
    const distance = Math.min(this.radius, this.distance / Math.sqrt(p.zoom));
    const desired = new Vector3().setFromSphericalCoords(distance, Math.PI / 2 - p.pitch, p.yaw).add(pivot);
    const fov = camera.fov;
    camera.fov = 52 / Math.sqrt(p.zoom);
    const position = safeEye(pivot, desired, look, camera, bounds);
    if (!position) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      return false;
    }
    camera.position.copy(position);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return true;
  }

  resize(aspect: number) {
    this.camera.aspect = aspect;
    this.ready = this.ready && (this.place(this.pose) || this.start());
  }

  intro(id: CourseId, time: number, still: boolean) {
    const { camera, home, pivot } = this;
    const amount = still ? 0 : MathUtils.smoothstep(time / introSeconds, 0.18, 1);
    const desired = home.clone();
    if (!still) desired.add(new Vector3(id === "keep" ? 1.45 : -1.45, 1.12, -0.9).multiplyScalar(1 - amount));
    const look = new Vector3(...openingFocus[id]).lerp(pivot, amount);
    const position = safeEye(pivot, desired, look, camera, this.bounds);
    if (position) {
      camera.position.copy(position);
      camera.lookAt(look);
      camera.updateMatrixWorld();
    }
  }
}
