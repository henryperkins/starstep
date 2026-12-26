import { castleSupport } from "@/game/content/castle";
import type { AttemptEvent } from "@/game/course-rules";
import type { Action } from "@/game/sim";

/** Board order also defines the bit positions in the optional version-one record. */
export const STAMPS = ["high", "long", "wall", "triple", "back", "pound", "dive", "ledge", "climb"] as const;
export type Stamp = typeof STAMPS[number];
export const stampNames: Record<Stamp, string> = {
  high: "High jump", long: "Long jump", wall: "Wall kick", triple: "Three jumps", back: "Backflip",
  pound: "Ground pound", dive: "Dive", ledge: "Ledge grab", climb: "Climb",
};

/** Ordered facts, including events that can begin and end within one fixed step.
 * "held" and "released" are sampled only during the rising part of a jump. */
export type MovementFact = AttemptEvent | "held" | "released" | "dive" | "release" | "rise"
  | { kind: "ledge"; support: number }
  | { kind: "climb"; support: number; below: boolean };

const yard = castleSupport(21), block = castleSupport(72), lattice = castleSupport(73);
const balcony = castleSupport(74), seal = castleSupport(75), runway = castleSupport(76);
const west = castleSupport(77), east = castleSupport(78);
const first = castleSupport(83), middle = castleSupport(84), end = castleSupport(85);

function opposite(wall: number) {
  return wall === 13 ? 14 : wall === 14 ? 13 : wall === west ? east : wall === east ? west : undefined;
}

/** One observer per game. No contact or position can stand in for an action. */
export class CourierMoves {
  private flight: Extract<AttemptEvent, { kind: "launch" }> | null = null;
  private held = 0;
  private diving = false;
  private wall = -1;
  private catch = -1;
  private climbing = -1;
  private rose = false;

  reset() {
    this.flight = null;
    this.held = 0;
    this.diving = false;
    this.wall = this.catch = this.climbing = -1;
    this.rose = false;
  }

  read(fact: MovementFact): Stamp | null {
    if (typeof fact === "string") {
      switch (fact) {
        case "held": if (this.flight?.support === 9) this.held++; break;
        case "released": if (this.held < 6) this.held = 0; break;
        case "release": this.reset(); break;
        case "rise": this.rose = this.climbing >= 0; break;
        case "dive": {
          const airborne = this.flight?.support === middle;
          this.reset();
          this.diving = airborne;
          break;
        }
      }
      return null;
    }

    const { flight, wall } = this;
    const earned = fact.kind === "land" ? this.landing(fact.support, fact.preLandAction)
      : fact.kind === "kick" && wall >= 0 && opposite(wall) === fact.support ? "wall" : null;
    const carry = fact.kind === "ledge" && this.catch < 0 && (
      (flight?.action === "triple" && flight.support === yard && fact.support === runway) ||
      (flight?.action === "back" && fact.support === balcony)
    );
    this.reset();
    switch (fact.kind) {
      case "launch": this.flight = fact; break;
      case "kick": this.wall = fact.support; break;
      case "ledge":
        this.catch = fact.support;
        if (carry) this.flight = flight;
        break;
      case "climb": if (fact.below) this.climbing = fact.support; break;
    }
    return earned;
  }

  private landing(to: number, action?: Action): Stamp | null {
    if (to === seal && action === "pound") return "pound";
    if (to === end && action === "dive" && this.diving) return "dive";
    if (this.rose && this.climbing === to && (to === 16 || to === lattice) &&
      (action === "climb" || action === "mantle")) return "climb";
    const pullUp = this.catch === to && action === "mantle";
    if (pullUp && (to === 15 || to === block)) return "ledge";
    if (!this.flight || !(this.catch < 0 ? action === this.flight.action : pullUp)) return null;
    const { support: from, action: move } = this.flight;
    if (from === 9 && to === 10 && this.held >= 6 &&
      (move === "jump" || move === "double" || move === "triple")) return "high";
    if (move === "long" && ((from === 11 && to === 12) || (from === first && to === middle))) return "long";
    if (move === "triple" && from === yard && to === runway) return "triple";
    if (move === "back" && to === balcony) return "back";
    return null;
  }
}
