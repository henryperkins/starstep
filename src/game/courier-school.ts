import { sfx } from "@/game/audio";
import { castleSupport } from "@/game/content/castle";
import { CourierMoves, stampNames, type MovementFact, type Stamp } from "@/game/courier-moves";
import { ALL_STAMPS, openBook } from "@/game/courier-record";
import type { StorageAccess } from "@/game/save";
import type { Sim } from "@/game/sim";
import { STEP } from "@/game/step-clock";
import { useHud, type StampNotice } from "@/game/store";

export const BELL = { x: 43.9, y: 9.8, z: -10.4, radius: 0.71 };
export type SchoolView = { mask: number; graduation: number; bell: number };
const resting = 10;
const ferry = castleSupport(86);
const practiceText: Partial<Record<Stamp, string>> = {
  long: "Long-jump practice complete", wall: "Wall-kick practice complete",
};
type Sounds = Pick<typeof sfx, "bell" | "stamp" | "ferry">;

/** Lives with Game, across course changes. The renderer only reads the view.
 * Local effects use play time, including when a video frame holds several steps. */
export class CourierSchool {
  readonly view: SchoolView;
  private readonly book: ReturnType<typeof openBook>;
  private readonly sounds: Sounds;
  private readonly moves = new CourierMoves();
  private readonly log: MovementFact[] = [];
  private readonly pending: StampNotice[] = [];
  private left = 0;
  private touchingBell = false;
  private aboard = false;
  private direction = 0;

  constructor(sim: Sim, storage?: StorageAccess, sounds: Sounds = sfx) {
    this.book = openBook(storage);
    this.sounds = sounds;
    this.view = { mask: this.book.mask, graduation: resting, bell: resting };
    this.visit(sim);
  }

  visit(sim: Sim) {
    this.moves.reset();
    this.log.length = this.pending.length = this.left = this.direction = 0;
    this.view.graduation = this.view.bell = resting;
    this.touchingBell = this.aboard = false;
    sim.motionLog = sim.context.stage === "integrated" && sim.level.castle ? this.log : undefined;
    const hud = useHud.getState();
    if (hud.stamp || hud.hiddenPractice !== -1) useHud.setState({ stamp: null, hiddenPractice: -1 });
  }

  afterStep(sim: Sim, practiceBefore: number) {
    if (!sim.level.castle || sim.context.stage !== "integrated") {
      if (sim.motionLog) this.visit(sim);
      return;
    }
    if (!sim.motionLog) this.visit(sim);
    const playing = sim.mode === "play" && !sim.pendingConfirm;
    if (playing) {
      this.view.bell = sim.reducedMotion ? resting : Math.min(resting, this.view.bell + STEP);
      this.view.graduation = sim.reducedMotion ? resting : Math.min(resting, this.view.graduation + STEP);
    }
    for (const fact of this.log) {
      const id = this.moves.read(fact);
      if (!id) continue;
      const fresh = this.book.earn(id);
      this.view.mask = this.book.mask;
      if (!fresh) continue;
      const practice = practiceBefore !== sim.practiceInstance && sim.practiceCue === practiceText[id];
      if (practice) useHud.setState({ practiceCue: null, hiddenPractice: sim.practiceInstance });
      const text = practice ? sim.practiceCue! : `${stampNames[id]} stamped`;
      this.pending.push({ id, text, graduated: this.view.mask === ALL_STAMPS });
    }
    this.log.length = 0;
    if (!playing) return;
    if (this.left > 0 && --this.left === 0) useHud.setState({ stamp: null });
    // Fresh feedback replaces the tail of a prior notice immediately. A fast
    // Pound → Backflip must ring on landing even if the player restarts next.
    if (this.pending.length) {
      const stamp = this.pending.shift()!;
      this.left = 120;
      const text = stamp.text === practiceText[stamp.id] ? `${stamp.text}. Stamped` : stamp.text;
      const announcement = sim.announce(stamp.graduated ? `${text}. All nine stamps earned!` : text);
      useHud.setState({ stamp, announcement });
      if (stamp.graduated) {
        if (!sim.reducedMotion) this.view.graduation = 0;
        this.ring(sim);
      } else if (stamp.text !== practiceText[stamp.id]) this.sounds.stamp();
    }
    this.contacts(sim);
  }

  private ring(sim: Sim) {
    this.sounds.bell();
    if (!sim.reducedMotion) this.view.bell = 0;
  }

  private contacts(sim: Sim) {
    const p = sim.player;
    const touching = !p.grounded && p.pos.y > BELL.y - 0.57 && p.pos.y < BELL.y + 1.43 &&
      Math.hypot(p.pos.x - BELL.x, p.pos.z - BELL.z) < BELL.radius + 0.18;
    if (touching && !this.touchingBell && p.vel.y > 0 &&
      (p.action === "jump" || p.action === "double" || p.action === "triple" || p.action === "back" || p.action === "wall")) {
      this.ring(sim);
    }
    this.touchingBell = touching;
    const aboard = p.grounded && p.support === ferry;
    const deck = sim.solids[ferry];
    const direction = Math.sign(deck.ox - deck.px);
    if (aboard && !this.aboard) this.sounds.ferry("board");
    else if (direction && this.direction && this.direction !== direction &&
      Math.hypot(p.pos.x - 18.4 - deck.ox, p.pos.y - 7.2, p.pos.z + 13.9) < 7) this.sounds.ferry("turn");
    if (direction) this.direction = direction;
    this.aboard = aboard;
  }
}
