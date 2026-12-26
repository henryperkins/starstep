import type { Sim } from "../sim";

export type PipMotionInput = Pick<Sim, "mode" | "time" | "level" | "player" | "crestId" | "prefs">;
export type Pose = "idle" | "walk" | "run" | "jump_takeoff" | "jump_air" | "land" | "jump_chain_2"
  | "jump_chain_3" | "jump_long" | "jump_backflip" | "wall_kick" | "ground_pound" | "dive"
  | "slide" | "bonk" | "hurt" | "recover" | "celebrate_crest"
  | "ledge_hang" | "wall_climb" | "ledge_mantle";

export function selectPose(sim: PipMotionInput, contact: number, recovery: number, speed: number): Pose {
  const p = sim.player;
  if (sim.mode === "crest" && sim.crestId) return "celebrate_crest";
  if (p.action === "hurt") return "hurt";
  if (p.action === "bonk" && p.stun > 0) return "bonk";
  if (p.action === "slide") return "slide";
  if (p.action === "ledge") return "ledge_hang";
  if (p.action === "mantle" || p.action === "lower") return "ledge_mantle";
  if (p.action === "climb") return "wall_climb";
  if (recovery > 0 && p.action === "idle") return "recover";
  if (sim.mode === "title") return "idle";
  if (p.grounded) {
    if (contact > 0) return "land";
    if (speed < 0.35) return "idle";
    return speed < 3.6 ? "walk" : "run";
  }
  switch (p.action) {
    case "jump": return p.actionT < 0.06 && p.vel.y > 0 ? "jump_takeoff" : "jump_air";
    case "double": return "jump_chain_2";
    case "triple": return "jump_chain_3";
    case "long": return "jump_long";
    case "back": return "jump_backflip";
    case "wall": return "wall_kick";
    case "pound": return "ground_pound";
    case "dive": return "dive";
    default: return "jump_air";
  }
}
