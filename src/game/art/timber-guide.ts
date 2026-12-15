import * as T from "three";
import { LEVELS } from "@/game/levels";
import type { Sim } from "../sim";
import type { Vec3 } from "../view-clip";

const trail = LEVELS.meadow.longJump!;
const launch = LEVELS.meadow.solids[trail.fromSupport];
const deck = LEVELS.meadow.solids[trail.toSupport];

/** The lower catch is real grass. Never reveal a disc through a supporting deck. */
export function onTimberCatch(point: Vec3) {
  return point.y < Math.min(launch.min[1], deck.min[1]) &&
    point.x >= launch.min[0] && point.x <= launch.max[0] &&
    point.z > deck.max[2] && point.z < launch.min[2];
}

// A clipped destination needs a bearing, not a floating copy of the floor.
// Find how much of the receiving lip has entered the normal gameplay view.
const lip = [deck.min[0], deck.max[0]].map(x => new T.Vector3(x, deck.max[1], deck.max[2]));
const view = new T.Vector3();
export function deckBearing(camera: T.PerspectiveCamera) {
  let left = Infinity, right = -Infinity;
  for (const p of lip) {
    view.copy(p).applyMatrix4(camera.matrixWorldInverse);
    // A target behind the lens has no useful edge on this view.
    if (view.z >= -camera.near) return 0;
    view.applyMatrix4(camera.projectionMatrix);
    left = Math.min(left, view.x);
    right = Math.max(right, view.x);
  }
  if (right < -0.85) return -1;
  if (left > 0.85) return 1;
  return 0;
}

/** Brass double flight feathers with a dark keyline, sized in CSS pixels. */
export function addTimberGuide(root: T.Group) {
  const positions: number[] = [], colors: number[] = [];
  const chevron = (x: number, radius: number, ink: number) => {
    const c = new T.Color(ink);
    const points = [[-5, 9], [3, 0], [-5, -9], [-5 + radius, -9], [3 + radius, 0], [-5 + radius, 9]];
    for (const i of [0, 1, 4, 0, 4, 5, 1, 2, 3, 1, 3, 4]) {
      positions.push(x + points[i][0], points[i][1], 0);
      colors.push(c.r, c.g, c.b);
    }
  };
  for (const x of [-6, 4]) chevron(x - 2, 9, 0x143747);
  for (const x of [-6, 4]) chevron(x, 5, 0xffe8a7);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const guide = new T.Mesh(geometry, new T.MeshBasicMaterial({
    vertexColors: true, fog: false, depthTest: false, depthWrite: false, side: T.DoubleSide,
  }));
  guide.name = "timber-deck-bearing";
  guide.visible = false;
  guide.renderOrder = 20;
  root.add(guide);
  return (sim: Sim, camera: T.PerspectiveCamera, height: number) => {
    const p = sim.player;
    const from = p.grounded ? p.support : sim.coyoteSupport;
    guide.visible = false;
    if (sim.mode !== "play" || sim.pendingConfirm || from !== trail.fromSupport ||
        p.pos.y < launch.max[1] || p.pos.z <= deck.max[2]) return;
    camera.updateMatrixWorld();
    const side = deckBearing(camera);
    if (!side) return;
    const half = Math.tan(camera.fov * Math.PI / 360);
    const px = 2 * half / Math.max(height, 1);
    guide.position.set(side * (camera.aspect * half - 28 * px), 0.09 * half, -1)
      .applyMatrix4(camera.matrixWorld);
    guide.quaternion.copy(camera.quaternion);
    guide.scale.set(side * px, px, px);
    guide.visible = true;
  };
}
