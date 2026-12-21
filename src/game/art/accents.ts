import * as T from "three";
import type { RuntimeSolid } from "@/game/contact";
import { overWater } from "@/game/contact";
import { TUNE, type Sim } from "@/game/sim";
import { stepInk, wallInk, checkpointInk, gemInk, impactInk, returnInk, streamerInk } from "@/game/art/contact-ink";
import type { Preset } from "@/game/graphics";
import type { Scenery } from "@/game/scenery";
import type { Treatment } from "@/game/production";

const { sin, cos, PI, hypot } = Math;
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
  "checkpointRank" | "reducedMotion" | "mode" | "pendingConfirm" | "snapshot">;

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
  mesh.material.forceSinglePass = true;
  root.add(mesh);
  const center = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(), point = new T.Vector3();
  const color = new T.Color();
  let floor: RuntimeSolid | undefined, n = 0, wall = false;
  function aim(h: Hit, camera: T.Camera, vertical = false) {
    center.set(h.x, h.y, h.z);
    floor = h.floor;
    wall = vertical;
    if (floor) {
      center.x += floor.ox;
      center.y += floor.oy;
      center.z += floor.oz;
      right.set(cos(h.face), 0, -sin(h.face));
      up.set(-sin(h.face), 0, -cos(h.face));
      if (wall) up.set(0, 1, 0);
    } else {
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    }
  }
  function vertex(x: number, y: number, lift = 0) {
    point.copy(center).addScaledVector(right, x).addScaledVector(up, y);
    // Lift a kick along the wall normal. Lifting along world Y would
    // leave a nearly invisible hairline at the chimney camera angle.
    if (wall) {
      point.x -= right.z * lift;
      point.z += right.x * lift;
    } else point.y += lift;
    if (floor) {
      if (!wall || Math.abs(right.x) > 0.5) point.x = clamp(point.x, floor.min[0] + floor.ox, floor.max[0] + floor.ox);
      if (!wall || Math.abs(right.z) > 0.5) point.z = clamp(point.z, floor.min[2] + floor.oz, floor.max[2] + floor.oz);
      if (wall) point.y = clamp(point.y, floor.min[1] + floor.oy, floor.max[1] + floor.oy);
    }
    vertices.setXYZ(n, point.x, point.y, point.z);
    colors.setXYZ(n++, color.r, color.g, color.b);
  }
  function cut(x: number, y: number, u: number, v: number, w: number, hue: number, outline: number,
    lift = 0, rise = 0) {
    const len = hypot(u, v);
    if (n + 8 > capacity || w < 0.005 || len < 0.015) return;
    const a = -v * w / len, b = u * w / len;
    color.setHex(outline);
    const shoulder = lift + 0.39 * rise;
    vertex(x, y, lift); vertex(x + 0.39 * u + a, y + 0.39 * v + b, shoulder);
    vertex(x + u, y + v, lift + rise); vertex(x + 0.39 * u - a, y + 0.39 * v - b, shoulder);
    color.setHex(hue);
    vertex(x + 0.096 * u, y + 0.096 * v, lift + rise * 0.096);
    vertex(x + 0.39 * u + a * 0.61, y + 0.39 * v + b * 0.61, shoulder);
    vertex(x + 0.909 * u, y + 0.909 * v, lift + rise * 0.909);
    vertex(x + 0.39 * u - a * 0.61, y + 0.39 * v - b * 0.61, shoulder);
  }
  function finish(againstSky: boolean) {
    mesh.visible = n > 0;
    // The sky sphere draws after terrain, then the transparent ridges
    // draw over that. Airborne tips need the later queue but remain
    // depth-tested against Pip and solid walls. One double-sided pass.
    mesh.material.transparent = againstSky;
    mesh.renderOrder = againstSky ? 101 : 3;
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
  let kick: Hit | undefined, lastKick = -1;
  let recovery: Hit | undefined;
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
    // A fresh course has a new brush. Only a second placement within
    // this course can be a recovery, even if a checkpoint was unsafe.
    const returned = reset && epoch >= 0 && sim.mode === "play";
    epoch = sim.effectEpoch;
    const wasHurt = hurt, prior = checkpoint;
    checkpoint = sim.checkpointRank;
    hurt = hit;
    const jumped = p.action === "wall" && (lastKick < 0 || p.actionT < lastKick);
    lastKick = p.action === "wall" ? p.actionT : -1;
    if (sim.reducedMotion || sim.mode === "title" || reset) {
      kick = undefined;
      recovery = undefined;
      active.length = 0;
    }
    if (sim.reducedMotion || sim.mode === "title") return;
    if (kick) {
      kick.life += dt;
      if (kick.life >= kick.span) kick = undefined;
    }
    if (returned) {
      recovery = { mark: "hit", life: 0, span: 0.38, x: p.pos.x, y: p.pos.y - 0.21,
        z: p.pos.z, face: 0, size: 1, hue: lake };
    } else if (recovery) {
      recovery.life += dt;
      if (recovery.life >= recovery.span) recovery = undefined;
    }
    for (let i = active.length - 1; i >= 0; i--) {
      const h = active[i];
      const reward = h.mark === "salute";
      h.life += reward && !sim.pendingConfirm ? clamp(elapsed, 0, 0.05) : dt;
      if (h.life >= h.span || reward && sim.mode !== "crest") active.splice(i, 1);
    }
    if (sim.mode !== "play" && sim.mode !== "crest") return;
    if (jumped && !reset) {
      // Read the last touched solid once per kick. A buffered kick can
      // fire after Pip has left the wall, so project back onto its face.
      const floor = sim.solids[sim.snapshot().wall], { wallX: nx, wallZ: nz } = p;
      if (floor && Math.abs(nx) + Math.abs(nz) === 1) {
        const { min: a, max: b, ox, oy, oz } = floor;
        const x = nx ? (nx > 0 ? b[0] : a[0]) + nx * 0.034 : clamp(p.pos.x - ox, a[0], b[0]);
        const z = nz ? (nz > 0 ? b[2] : a[2]) + nz * 0.034 : clamp(p.pos.z - oz, a[2], b[2]);
        const y = clamp(p.pos.y - oy - TUNE.halfY * 0.6 - TUNE.wallV * p.actionT, a[1], b[1]);
        kick = { mark: "stride", life: 0, span: 0.208, hue: paper, size: 1, face: Math.atan2(nx, nz), x, y, z, floor };
      }
    }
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
    const steps = enabled("footwork");
    const signals = enabled("signals");
    let againstSky = false;
    if (recovery && signals && enabled("hit")) {
      againstSky = true;
      aim(recovery, camera);
      returnInk(cut, recovery.life / recovery.span);
    }
    if (kick?.floor && steps && enabled("stride") && option.terrain) {
      againstSky = true;
      aim(kick, camera, true);
      wallInk(cut, kick.floor.mat, kick.life / kick.span, low);
    }
    // Work backwards so an earned crest or hit always has room in the batch.
    for (let i = active.length - 1; i >= 0; i--) {
      const h = active[i], k = h.mark;
      if (!enabled(k)) continue;
      if ((k === "pickup" || k === "salute") && !option.glints) continue;
      if ((k === "stride" || k === "landing") && (h.hue === 0xbafaff ? !option.spring : !option.terrain && k === "stride" && h.size < 1)) continue;
      aim(h, camera);
      const f = h.life / h.span, fade = 1 - f * f, t = 1 - (1 - f) ** 2;
      if (signals) {
        if (k === "checkpoint") { checkpointInk(cut, f, low); continue; }
        if (k === "pickup" || k === "hit") {
          againstSky = true;
          if (k === "pickup") gemInk(cut, f, low, h.hue === scarlet);
          else impactInk(cut, f, low, h.hue === scarlet);
          continue;
        }
      }
      if (k === "salute" && enabled("confetti")) {
        againstSky = true;
        streamerInk(cut, f, low);
        continue;
      }
      if (steps && h.floor && (k === "stride" || k === "landing")) {
        const water = h.hue === 0xbafaff;
        if (water || option.terrain) {
          stepInk(cut, water ? "pool" : h.floor.mat, k === "stride", h.size, f, low);
          continue;
        }
      }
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
    finish(againstSky);
  }
  return { observe, show };
}
