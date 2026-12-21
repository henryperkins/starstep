import * as T from "three";
import type { RuntimeSolid } from "@/game/contact";
import { overWater } from "@/game/contact";
import type { Sim } from "@/game/sim";
import type { Preset } from "@/game/graphics";
import type { Scenery } from "@/game/scenery";
import type { Treatment } from "@/game/production";

const { sin, cos, PI, max, min, hypot } = Math;
const clamp = T.MathUtils.clamp;
const paper = 0xfff8d8, honey = 0xffbd40, lake = 0x61e9cf, scarlet = 0xff613a;
const plum = 0x532541, ink = 0x223149, blue = 0x216474;
type Accent = "stride" | "landing" | "pickup" | "hit" | "checkpoint" | "salute";
type Hit = {
  mark: Accent; life: number; span: number;
  x: number; y: number; z: number; face: number; size: number; hue: number;
  floor?: RuntimeSolid;
};
type Model = Pick<Sim, "player" | "effectEpoch" | "solids" | "fx" | "coins" | "checkpoint" |
  "checkpointRank" | "reducedMotion" | "mode" | "pendingConfirm">;

// A nib with a dark outline and a bright centre. Lay the same tapered
// strokes on the ground or in the camera plane. The batch never writes
// world depth or obscures paint on the far side of a wall.
function brush(root: T.Group, limit: number) {
  const capacity = limit * 8;
  const vertices = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Uint8Array(capacity * 3), 3, true).setUsage(T.DynamicDrawUsage);
  const faces: number[] = [];
  for (let i = 0; i < capacity; i += 4) faces.push(i, i + 1, i + 2, i + 2, i + 3, i);
  const geometry = new T.BufferGeometry();
  geometry.setIndex(faces);
  geometry.setAttribute("position", vertices);
  geometry.setAttribute("color", colors);
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide, depthWrite: false, toneMapped: false,
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.name = "courier-brushwork";
  mesh.renderOrder = 3;
  root.add(mesh);
  const center = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(), point = new T.Vector3();
  const color = new T.Color();
  let floor: RuntimeSolid | undefined, n = 0;
  function aim(h: Hit, camera: T.Camera) {
    center.set(h.x, h.y, h.z);
    floor = h.floor;
    if (floor) {
      center.x += floor.ox;
      center.y += floor.oy;
      center.z += floor.oz;
      right.set(cos(h.face), 0, -sin(h.face));
      up.set(-sin(h.face), 0, -cos(h.face));
    } else {
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    }
  }
  function vertex(x: number, y: number) {
    point.copy(center).addScaledVector(right, x).addScaledVector(up, y);
    if (floor) {
      point.x = clamp(point.x, floor.min[0] + floor.ox, floor.max[0] + floor.ox);
      point.z = clamp(point.z, floor.min[2] + floor.oz, floor.max[2] + floor.oz);
    }
    vertices.setXYZ(n, point.x, point.y, point.z);
    colors.setXYZ(n++, color.r, color.g, color.b);
  }
  function cut(x: number, y: number, u: number, v: number, w: number, hue: number, outline: number) {
    const len = hypot(u, v);
    if (n + 8 > capacity || w < 0.005 || len < 0.015) return;
    const a = -v * w / len, b = u * w / len;
    color.setHex(outline);
    vertex(x, y); vertex(x + 0.39 * u + a, y + 0.39 * v + b);
    vertex(x + u, y + v); vertex(x + 0.39 * u - a, y + 0.39 * v - b);
    color.setHex(hue);
    vertex(x + 0.096 * u, y + 0.096 * v);
    vertex(x + 0.39 * u + a * 0.61, y + 0.39 * v + b * 0.61);
    vertex(x + 0.909 * u, y + 0.909 * v);
    vertex(x + 0.39 * u - a * 0.61, y + 0.39 * v - b * 0.61);
  }
  function finish() {
    mesh.visible = n > 0;
    geometry.setDrawRange(0, n * 1.5);
    if (n) {
      for (const attr of [vertices, colors]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, n * 3);
        attr.needsUpdate = true;
      }
    }
    n = 0;
  }
  return { aim, cut, finish };
}

export function accents(root: T.Group, quality: Preset) {
  const low = quality === "performance";
  const { aim, cut, finish } = brush(root, low ? 48 : 84);
  const active: Hit[] = [];
  let checkpoint = 0, hurt = false, epoch = -1;
  function mark(
    key: Accent, span: number, x: number, y: number, z: number, hue: number,
    size = 1, floor?: RuntimeSolid, face = 0,
  ) {
    if (active.length === 10) active.shift();
    active.push({ mark: key, life: 0, span, x: x - (floor?.ox ?? 0), y: y - (floor?.oy ?? 0),
      z: z - (floor?.oz ?? 0), size, hue, floor, face });
  }

  // Read contacts before World consumes them. Presentation changes never
  // manufacture a landing or a save. A new course or recovery discards
  // the last frame's hits, including any delayed checkpoint ink.
  function observe(sim: Model, dt: number, elapsed: number, radius: number) {
    const p = sim.player, hit = p.action === "hurt" && p.stun > 0;
    const reset = epoch !== sim.effectEpoch;
    epoch = sim.effectEpoch;
    const wasHurt = hurt, prior = checkpoint;
    checkpoint = sim.checkpointRank;
    hurt = hit;
    if (sim.reducedMotion || sim.mode === "title" || reset) active.length = 0;
    if (sim.reducedMotion || sim.mode === "title") return;
    for (let i = active.length - 1; i >= 0; i--) {
      const h = active[i];
      const reward = h.mark === "salute";
      h.life += reward && !sim.pendingConfirm ? clamp(elapsed, 0, 0.05) : dt;
      if (h.life >= h.span || reward && sim.mode !== "crest") active.splice(i, 1);
    }
    if (sim.mode !== "play" && sim.mode !== "crest") return;
    for (const fx of sim.fx) {
      const { x, y, z } = fx;
      if ("relative" in fx) {
        const floor = sim.solids[fx.support];
        if (!floor) continue;
        const wet = overWater(fx, radius);
        const hue = wet ? 0xbafaff : fx.surface === "grass" ? 0xd8f699 : paper;
        if (fx.kind === "impact") {
          const weight = clamp(-fx.relative.y / 12, 0.38, 1);
          mark("landing", 0.21 + weight * 0.089, x, y + 0.049, z, hue, weight, floor, fx.yaw);
        } else {
          const speed = hypot(fx.relative.x, fx.relative.z);
          if (fx.kind === "footstep" && speed < 4.25) continue;
          const size = fx.kind === "footstep" ? 0.62 : 1;
          const face = speed > 1 ? Math.atan2(-fx.relative.x, -fx.relative.z) : fx.yaw;
          mark("stride", size * 0.235, x, y + 0.049, z, hue, size, floor, face);
        }
      } else if (fx.kind === "coin") {
        const red = sim.coins.some(c => c.got && c.red && c.x === x && c.y === y && c.z === z);
        mark("pickup", 0.31, x, y, z, red ? scarlet : honey);
      } else if (fx.kind === "star") {
        mark("salute", 1.08, p.pos.x, p.pos.y + 0.18, p.pos.z, honey);
      } else mark("hit", 0.27, x, y, z, lake);
    }
    if (hit && !wasHurt && !reset) mark("hit", 0.29, p.pos.x, p.pos.y + 0.25, p.pos.z, scarlet);
    if (checkpoint > prior && !reset) {
      const cp = sim.checkpoint, tile = sim.solids[cp.supportIndex];
      if (tile) mark("checkpoint", 0.595, cp.x + tile.ox, tile.max[1] + tile.oy + 0.064,
        cp.z + tile.oz, lake, 1, tile, cp.yaw);
    }
  }

  function show(camera: T.Camera, option: Scenery, enabled: (k: Treatment) => boolean) {
    // Work backwards so an earned crest or hit always has room in the batch.
    for (let i = active.length - 1; i >= 0; i--) {
      const h = active[i], k = h.mark;
      if (!enabled(k)) continue;
      if ((k === "pickup" || k === "salute") && !option.glints) continue;
      if ((k === "stride" || k === "landing") && (h.hue === 0xbafaff ? !option.spring : !option.terrain && k === "stride" && h.size < 1)) continue;
      aim(h, camera);
      const f = h.life / h.span, fade = 1 - f * f, t = 1 - (1 - f) ** 2;
      if (k === "stride") {
        const w = h.size * fade;
        for (let j = -1; j <= 1; j += 2) {
          cut(j * (0.147 + 0.06 * t), 0.04 - 0.108 * t, j * 0.215 * w, -0.62 * w, 0.054 * w, h.hue, ink);
          if (!low && h.size === 1) cut(j * 0.47, -0.08 - t * 0.31, j * w * 0.08, -w * 0.28, 0.047 * w, paper, ink);
        }
      } else if (k === "landing" || k === "checkpoint") {
        const flag = k === "checkpoint";
        const n = flag ? 12 : low ? 6 : 10;
        const r = flag ? 0.68 + 0.36 * t : 0.155 + (0.195 + 0.22 * h.size) * t;
        for (let step = 0; step < n; step++) {
          const a = step * PI * 2 / n, x = cos(a), y = sin(a);
          const length = fade * (step % 2 ? 0.175 : 0.33) * (flag ? 1 : h.size);
          const hue = flag && step % 3 === 0 ? honey : h.hue;
          cut(x * r, y * r, x * length, y * length, fade * 0.058, hue, flag ? blue : ink);
        }
      } else if (k === "pickup") {
        // Small crossed glints rise above the coin. Reserve sharp radial
        // strokes around the head for contact with a hazard.
        const n = low ? 2 : 4;
        for (let j = 0; j < n; j++) {
          const side = j % 2 ? -1 : 1;
          const x = side * (j < 2 ? 0.32 + 0.39 * t : 0.23 + 0.185 * t);
          const y = j < 2 ? 0.08 + t * 0.34 + side * 0.16 : 0.39 + 0.545 * t - side * 0.105;
          const size = (j < 2 ? 0.151 : 0.11) * fade * (0.85 + 0.15 * sin(j + f * 11));
          cut(x - size * 0.78, y, size * 1.56, 0, size * 0.313, h.hue, plum);
          cut(x, y - size, 0, size * 2, size * 0.34, paper, h.hue);
        }
      } else if (k === "hit") {
        const n = low ? 5 : 9, r = 0.48 + 0.32 * t;
        for (let j = 0; j < n; j++) {
          const a = j * PI * 2 / n + 0.34;
          const x = cos(a), y = sin(a), m = fade * (j % 2 ? 0.18 : 0.35);
          cut(x * r, y * r, x * m, y * m, 0.096 * fade, j % 3 === 1 ? paper : h.hue, plum);
        }
      } else {
        // The camera is held for the crest card. Copper, cream and teal
        // streamers fan away from the raised paws and fall under gravity.
        const n = low ? 5 : 9;
        for (let j = -1; j <= 1; j += 2) for (let k = 0; k < n; k++) {
          const v = 1.85 + 1.31 * cos(k * 3.73 + j * 0.28);
          const x = j * (0.32 + f * (0.44 + 0.204 * k) + sin(12 * f + k) * f * 0.17);
          const y = 0.17 + k * 0.028 + f * v - 3.63 * f * f;
          const a = k + j * (5 + k * 0.56) * f;
          const length = (k % 2 ? 0.147 : 0.289) * fade;
          cut(x, y, length * cos(a), length * sin(a), 0.073 * fade,
            k % 3 === 0 ? paper : k % 3 === 1 ? lake : honey, k % 2 ? ink : plum);
        }
      }
    }
    finish();
  }
  return { observe, show };
}
