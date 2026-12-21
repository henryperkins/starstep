import * as T from "three";
import type { Contact } from "@/game/contact";
import { SPRING } from "@/game/contact";
import type { Debris } from "@/game/art/tracks";

export type Particle = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  life: number;
  span: number;
  vel: T.Vector3;
  dust: boolean;
  crest?: boolean;
  reaction?: Debris;
};

const style = {
  grass:   { count: 5, reach: 1.45, lift: 2.25, gravity: 11, span: 0.4, tint: [0x8eb446, 0xbdd85b] },
  dust:    { count: 5, reach: 1.62, lift: 0.6, gravity: 2, span: 0.32, tint: [0xe5ce9b, 0xd7aa79] },
  stone:   { count: 4, reach: 1.12, lift: 1.65, gravity: 12, span: 0.25, tint: [0xeed7b3, 0xaf987c] },
  mist:    { count: 5, reach: 0.65, lift: 0.77, gravity: 0.5, span: 0.31, tint: [0xc9eaff, 0xfffefa] },
  droplet: { count: 7, reach: 1.66, lift: 3.3, gravity: 19, span: 0.36, tint: [0x99efff, 0xeaffff] },
} as const;

// Reuse the very same bounded slots as coin and jump feedback. No emitter
// survives leaving a course, and there is no separate per-step mesh budget.
export function burst(pool: Particle[], kind: Debris, hit: Contact, random: () => number) {
  const s = style[kind];
  let left = hit.kind === "footstep" ? 2 : s.count;
  const strength = hit.kind === "impact" ? T.MathUtils.clamp(-hit.relative.y / 11, 0.54, 1) : 0.76;
  for (const part of pool) {
    if (part.life > 0) continue;
    const { mesh } = part;
    const angle = random() * 2 * Math.PI;
    const push = s.reach * (0.5 + 0.5 * random()) * strength;
    part.vel.set(Math.sin(angle) * push, s.lift * (0.75 + 0.25 * random()) * strength, Math.cos(angle) * push);
    part.reaction = kind;
    part.dust = part.crest = false;
    part.life = part.span = s.span * (0.84 + random() * 0.16);
    mesh.position.set(hit.x, hit.y + 0.035, hit.z);
    mesh.rotation.set(0, angle, 0);
    mesh.material.color.setHex(s.tint[random() < 0.5 ? 0 : 1]);
    animateBurst(part, kind, 0, SPRING.illustrated);
    if (--left <= 0) return;
  }
}

export function animateBurst(part: Particle, kind: Debris, dt: number, radius: number) {
  const { mesh, vel } = part;
  vel.y -= style[kind].gravity * dt;
  const k = T.MathUtils.clamp(part.life / part.span, 0, 1);
  if (kind === "mist" || kind === "dust") {
    const size = (kind === "mist" ? 2.25 : 1.45) * (1.2 - k);
    mesh.scale.set(size, size * 0.57, size);
    mesh.material.opacity = 0.54 * k;
  } else {
    if (kind === "grass") {
      mesh.scale.set(0.39, 0.13, 0.84);
      mesh.rotateX(10 * dt);
    } else if (kind === "droplet") {
      mesh.scale.set(0.43, 0.68, 0.43);
      // Stop the entire bead before it can reach the dry, square corners.
      if (Math.hypot(mesh.position.x - SPRING.x, mesh.position.z - SPRING.z) + 0.036 > radius) part.life = 0;
    } else mesh.scale.setScalar(0.38);
    mesh.material.opacity = Math.min(1, k * 3);
  }
  mesh.visible = part.life > 0;
}

// Take back a crest pickup's own burst. Coins, dust and debris keep their slots.
export function retireCrests(pool: Particle[]) {
  for (const part of pool) {
    if (!part.crest) continue;
    part.life = 0;
    part.mesh.visible = false;
  }
}
