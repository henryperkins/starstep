const GAME_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "ShiftLeft",
  "ShiftRight",
  "KeyC",
  "KeyQ",
  "KeyE",
  "KeyR",
  "KeyF",
  "KeyG",
  "Enter",
  "Escape",
]);

export type Actions = {
  moveX: number;
  moveY: number;
  jump: boolean;
  crouch: boolean;
  attack: boolean;
  interact: boolean;
  pause: boolean;
  camLeft: boolean;
  camRight: boolean;
  camReset: boolean;
  jumpPressed: boolean;
  jumpReleased: boolean;
  crouchPressed: boolean;
  attackPressed: boolean;
  interactPressed: boolean;
  pausePressed: boolean;
  camResetPressed: boolean;
};

type Hold = {
  jump: boolean;
  crouch: boolean;
  attack: boolean;
  interact: boolean;
  pause: boolean;
  camReset: boolean;
};

function emptyHold(): Hold {
  return { jump: false, crouch: false, attack: false, interact: false, pause: false, camReset: false };
}

export type TouchName = "jump" | "crouch" | "attack" | "interact" | "pause" | "camReset";

const touchBus = {
  x: 0,
  y: 0,
  jump: false,
  crouch: false,
  attack: false,
  interact: false,
  pause: false,
  camReset: false,
};

export function setTouchMove(x: number, y: number) {
  touchBus.x = x;
  touchBus.y = y;
}

export function setTouchButton(name: TouchName, down: boolean) {
  touchBus[name] = down;
}

export function releaseTouch() {
  touchBus.x = 0;
  touchBus.y = 0;
  touchBus.jump = false;
  touchBus.crouch = false;
  touchBus.attack = false;
  touchBus.interact = false;
  touchBus.pause = false;
  touchBus.camReset = false;
}

function radial(x: number, y: number, dz = 0.18) {
  const m = Math.hypot(x, y);
  if (m < dz || m === 0) return { x: 0, y: 0 };
  const scale = (m - dz) / (1 - dz) / m;
  return { x: x * scale, y: y * scale };
}

export class Input {
  private keys = new Set<string>();
  private override: Set<string> | null = null;
  private prev = emptyHold();
  private edges = {
    jump: false,
    jumpReleased: false,
    crouch: false,
    attack: false,
    interact: false,
    pause: false,
    camReset: false,
  };
  private lookX = 0;
  private lookY = 0;
  looking = false;
  stickLook = { x: 0, y: 0 };
  private click = false;
  private steer = 0;
  private steerOn = false;

  private onDown = (e: KeyboardEvent) => {
    if (this.override) return;
    const el = e.target;
    const field =
      el instanceof HTMLElement &&
      (el.isContentEditable ||
        el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.tagName === "SELECT" ||
        el.tagName === "BUTTON");
    if (field && e.code !== "Escape") return;
    this.keys.add(e.code);
    if (GAME_KEYS.has(e.code) && !(field && (e.code === "Space" || e.code === "Enter"))) e.preventDefault();
  };
  private onUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };
  private onBlur = () => {
    this.keys.clear();
    touchBus.jump = false;
    touchBus.crouch = false;
    touchBus.attack = false;
    touchBus.interact = false;
    touchBus.pause = false;
    touchBus.camReset = false;
    touchBus.x = 0;
    touchBus.y = 0;
  };

  constructor() {
    window.addEventListener("keydown", this.onDown);
    window.addEventListener("keyup", this.onUp);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onBlur);
  }

  dispose() {
    releaseTouch();
    window.removeEventListener("keydown", this.onDown);
    window.removeEventListener("keyup", this.onUp);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onBlur);
  }

  setOverride(codes: string[]) {
    this.override = new Set(codes);
  }

  setSteer(v: number) {
    this.steerOn = true;
    this.steer = Math.max(-1, Math.min(1, v));
  }

  setLooking(down: boolean) {
    this.looking = down;
  }

  requestAttack() {
    this.click = true;
  }

  addLook(dx: number, dy: number) {
    this.lookX += dx;
    this.lookY += dy;
  }

  consumeLook() {
    const x = this.lookX;
    const y = this.lookY;
    this.lookX = 0;
    this.lookY = 0;
    return { x, y };
  }

  private keySet() {
    return this.override ?? this.keys;
  }

  beginFrame() {
    const set = this.keySet();
    let mx = 0;
    let my = 0;
    if (set.has("KeyA") || set.has("ArrowLeft")) mx -= 1;
    if (set.has("KeyD") || set.has("ArrowRight")) mx += 1;
    if (set.has("KeyW") || set.has("ArrowUp")) my += 1;
    if (set.has("KeyS") || set.has("ArrowDown")) my -= 1;
    if (this.steerOn) mx += this.steer;

    const pad = this.pollPad();
    mx += pad.x + touchBus.x;
    my += pad.y + touchBus.y;
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    this.moveX = mx;
    this.moveY = my;

    const hold: Hold = {
      jump: set.has("Space") || touchBus.jump || pad.jump,
      crouch:
        set.has("ShiftLeft") ||
        set.has("ShiftRight") ||
        set.has("KeyC") ||
        touchBus.crouch ||
        pad.crouch,
      attack: set.has("KeyF") || set.has("KeyK") || touchBus.attack || pad.attack || this.click,
      interact: set.has("Enter") || set.has("KeyG") || touchBus.interact || pad.interact,
      pause: set.has("Escape") || set.has("KeyP") || touchBus.pause || pad.pause,
      camReset: set.has("KeyR") || touchBus.camReset || pad.camReset,
    };
    this.click = false;
    this.camLeft = set.has("KeyQ") || pad.camLeft;
    this.camRight = set.has("KeyE") || pad.camRight;

    this.edges.jump = this.edges.jump || (hold.jump && !this.prev.jump);
    this.edges.jumpReleased = this.edges.jumpReleased || (!hold.jump && this.prev.jump);
    this.edges.crouch = this.edges.crouch || (hold.crouch && !this.prev.crouch);
    this.edges.attack = this.edges.attack || (hold.attack && !this.prev.attack);
    this.edges.interact = this.edges.interact || (hold.interact && !this.prev.interact);
    this.edges.pause = this.edges.pause || (hold.pause && !this.prev.pause);
    this.edges.camReset = this.edges.camReset || (hold.camReset && !this.prev.camReset);
    this.hold = hold;
    this.prev = hold;
  }

  clearEdges() {
    const deferJumpRelease = this.edges.jump && this.edges.jumpReleased;
    this.edges.jump = false;
    this.edges.jumpReleased = deferJumpRelease;
    this.edges.crouch = false;
    this.edges.attack = false;
    this.edges.interact = false;
    this.edges.pause = false;
    this.edges.camReset = false;
  }

  moveX = 0;
  moveY = 0;
  private hold = emptyHold();
  camLeft = false;
  camRight = false;

  sample(): Actions {
    return {
      moveX: this.moveX,
      moveY: this.moveY,
      jump: this.hold.jump,
      crouch: this.hold.crouch,
      attack: this.hold.attack,
      interact: this.hold.interact,
      pause: this.hold.pause,
      camLeft: this.camLeft,
      camRight: this.camRight,
      camReset: this.hold.camReset,
      jumpPressed: this.edges.jump,
      jumpReleased: this.edges.jumpReleased && !this.edges.jump,
      crouchPressed: this.edges.crouch,
      attackPressed: this.edges.attack,
      interactPressed: this.edges.interact,
      pausePressed: this.edges.pause,
      camResetPressed: this.edges.camReset,
    };
  }

  private pollPad() {
    this.stickLook.x = 0;
    this.stickLook.y = 0;
    const out = {
      x: 0,
      y: 0,
      jump: false,
      crouch: false,
      attack: false,
      interact: false,
      pause: false,
      camReset: false,
      camLeft: false,
      camRight: false,
    };
    const pads = typeof navigator === "undefined" ? undefined : navigator.getGamepads?.();
    if (!pads) return out;
    for (const gp of pads) {
      if (!gp) continue;
      const left = radial(gp.axes[0] ?? 0, gp.axes[1] ?? 0);
      out.x += left.x;
      out.y += -left.y;
      const right = radial(gp.axes[2] ?? 0, gp.axes[3] ?? 0);
      this.stickLook.x = right.x;
      this.stickLook.y = right.y;
      const b = (i: number) => Boolean(gp.buttons[i]?.pressed);
      out.jump = out.jump || b(0);
      out.attack = out.attack || b(1);
      out.crouch = out.crouch || b(2);
      out.interact = out.interact || b(3);
      out.camReset = out.camReset || b(8);
      out.pause = out.pause || b(9);
      out.camLeft = out.camLeft || b(14);
      out.camRight = out.camRight || b(15);
      break;
    }
    return out;
  }
}
