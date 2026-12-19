import { setTouchButton, tapTouchButton } from "@/game/input";
import type { Action } from "@/game/sim";

export const TOUCH_HOLD_MS = 170;
const TAP_FLASH_MS = 140;

export type MoveButton = "attack" | "jump";
export type MoveFeedback = "idle" | "press" | "hold" | "combo" | "tap" | "slide";
export type MoveGlyph = "jump" | "leap" | "long" | "back" | "attack" | "crouch" | "pound" | "pullUp" | "kick" | "letGo";

export function moveGlyph(name: MoveButton, state: MoveFeedback, action: Action): MoveGlyph {
  if (name === "attack") {
    if (action === "ledge" || action === "climb") return "letGo";
    if (state !== "hold") return "attack";
    return action === "pound" ? "pound" : "crouch";
  }
  if (action === "ledge") return "pullUp";
  if (action === "climb") return "kick";
  if ((state === "combo" || state === "slide") && (action === "long" || action === "back")) return action;
  return state === "hold" ? "leap" : "jump";
}

// Only Dive waits for disambiguation. Jump starts immediately so its normal
// press/release physics still determine height. A slide can own both buttons.
export class TouchMoves {
  private owner: Record<MoveButton, number | null> = { attack: null, jump: null };
  private timers: Partial<Record<MoveButton, ReturnType<typeof setTimeout>>> = {};
  private diveStart = 0;
  private jumpStyle: "press" | "hold" | "combo" = "press";
  private crouched = false;
  private show: (name: MoveButton, feedback: MoveFeedback) => void;

  constructor(show: (name: MoveButton, feedback: MoveFeedback) => void) {
    this.show = show;
  }

  press(name: MoveButton, id: number, time: number) {
    if (this.owner[name] !== null) return false;
    this.owner[name] = id;
    clearTimeout(this.timers[name]);
    if (name === "attack") {
      this.diveStart = time;
      this.timers.attack = setTimeout(() => this.crouch(), TOUCH_HOLD_MS);
    } else {
      if (this.owner.attack !== null) this.crouch();
      setTouchButton("jump", true);
      this.jumpStyle = this.crouched ? "combo" : "press";
      if (!this.crouched) this.timers.jump = setTimeout(() => {
        this.jumpStyle = "hold";
        this.show("jump", "hold");
      }, TOUCH_HOLD_MS);
    }
    this.show(name, name === "attack" ? "press" : this.jumpStyle);
    return true;
  }

  slideToJump(id: number) {
    if (this.owner.attack === id) this.press("jump", id, 0);
  }

  private crouch() {
    if (this.crouched) return;
    clearTimeout(this.timers.attack);
    this.crouched = true;
    setTouchButton("crouch", true);
    this.show("attack", "hold");
  }

  end(id: number, time: number, cancelled = false) {
    if (this.owner.jump === id) {
      this.owner.jump = null;
      setTouchButton("jump", false);
      const flash = this.jumpStyle === "combo" ? "slide" : "tap";
      this.finish("jump", cancelled || this.jumpStyle === "hold" ? "idle" : flash);
    }
    if (this.owner.attack !== id) return;
    this.owner.attack = null;
    // A busy frame can deliver pointerup before the due timer runs.
    if (!cancelled && time - this.diveStart >= TOUCH_HOLD_MS) this.crouch();
    const dive = !cancelled && !this.crouched;
    if (dive) tapTouchButton("attack");
    setTouchButton("crouch", false);
    this.crouched = false;
    this.finish("attack", dive ? "tap" : "idle");
  }

  activate(name: MoveButton) {
    if (this.owner[name] !== null) return;
    if (name === "jump" && this.owner.attack !== null) this.crouch();
    tapTouchButton(name);
    this.finish(name, name === "jump" && this.crouched ? "slide" : "tap");
  }

  private finish(name: MoveButton, feedback: "idle" | "tap" | "slide") {
    clearTimeout(this.timers[name]);
    this.show(name, feedback);
    if (feedback !== "idle") this.timers[name] = setTimeout(() => this.show(name, "idle"), TAP_FLASH_MS);
  }

  reset() {
    clearTimeout(this.timers.attack);
    clearTimeout(this.timers.jump);
    this.owner.attack = this.owner.jump = null;
    this.crouched = false;
    setTouchButton("crouch", false);
    setTouchButton("jump", false);
  }
}
