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
  /** Ordered jump transitions since the last tick. true = press, false = release. */
  jumpSeq: boolean[];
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
export type InputDevice = "key" | "pad" | "touch";

const EDGE_NAMES: TouchName[] = ["jump", "crouch", "attack", "interact", "pause", "camReset"];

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

const touchPulses: { name: TouchName; down: boolean }[] = [];

export function setTouchMove(x: number, y: number) {
  touchBus.x = x;
  touchBus.y = y;
}

export function setTouchButton(name: TouchName, down: boolean) {
  if (touchBus[name] === down) return;
  touchBus[name] = down;
  touchPulses.push({ name, down });
}

export function releaseTouch() {
  for (const name of EDGE_NAMES) {
    if (touchBus[name]) touchPulses.push({ name, down: false });
    touchBus[name] = false;
  }
  touchBus.x = 0;
  touchBus.y = 0;
}

function edgeButton(code: string): TouchName | null {
  if (code === "Space") return "jump";
  if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyC") return "crouch";
  if (code === "KeyF" || code === "KeyK") return "attack";
  if (code === "Enter" || code === "KeyG") return "interact";
  if (code === "Escape" || code === "KeyP") return "pause";
  if (code === "KeyR") return "camReset";
  return null;
}

function initialDevice(): InputDevice {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "key";
  return window.matchMedia("(pointer: coarse)").matches ? "touch" : "key";
}

class Stream {
  down = false;
  queue: boolean[] = [];

  push(next: boolean) {
    const last = this.queue.length ? this.queue[this.queue.length - 1] : this.down;
    if (next === last) return;
    this.queue.push(next);
  }

  drain() {
    if (this.queue.length) this.down = this.queue[this.queue.length - 1];
    this.queue = [];
  }

  /** Drop unseen presses. If the button was down, leave a single release. */
  cancel() {
    const held = this.queue.length ? this.queue[this.queue.length - 1] : this.down;
    this.queue = [];
    if (held) this.queue.push(false);
  }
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
  private streams: Record<TouchName, Stream> = {
    jump: new Stream(),
    crouch: new Stream(),
    attack: new Stream(),
    interact: new Stream(),
    pause: new Stream(),
    camReset: new Stream(),
  };
  private lookX = 0;
  private lookY = 0;
  looking = false;
  stickLook = { x: 0, y: 0 };
  device: InputDevice = initialDevice();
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
    const name = edgeButton(e.code);
    const already = name ? this.keyHolds(name) : false;
    this.keys.add(e.code);
    if (name && !already) this.streams[name].push(true);
    if (GAME_KEYS.has(e.code) && !(field && (e.code === "Space" || e.code === "Enter"))) e.preventDefault();
  };
  private onUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (this.override) return;
    const name = edgeButton(e.code);
    if (name && !this.keyHolds(name)) this.streams[name].push(false);
  };
  private onBlur = () => {
    this.keys.clear();
    releaseTouch();
    touchPulses.length = 0;
    for (const name of EDGE_NAMES) this.streams[name].cancel();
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

    for (const pulse of touchPulses) this.streams[pulse.name].push(pulse.down);
    touchPulses.length = 0;
    for (const name of EDGE_NAMES) this.streams[name].push(hold[name]);
    this.hold = hold;

    const padActive =
      Math.hypot(pad.x, pad.y) > 0.01 ||
      pad.jump ||
      pad.crouch ||
      pad.attack ||
      pad.interact ||
      pad.pause ||
      pad.camReset ||
      pad.camLeft ||
      pad.camRight;
    const touchActive =
      Math.hypot(touchBus.x, touchBus.y) > 0.01 ||
      touchBus.jump ||
      touchBus.crouch ||
      touchBus.attack ||
      touchBus.interact ||
      touchBus.pause ||
      touchBus.camReset;
    if (padActive) this.device = "pad";
    else if (touchActive) this.device = "touch";
    else if (this.keys.size > 0) this.device = "key";
  }

  /** Inject one button transition. Tests and the keyboard path both use this order. */
  note(name: TouchName, down: boolean) {
    this.streams[name].push(down);
  }

  clearEdges() {
    for (const name of EDGE_NAMES) this.streams[name].drain();
  }

  moveX = 0;
  moveY = 0;
  private hold = emptyHold();
  camLeft = false;
  camRight = false;

  sample(): Actions {
    const jumpSeq = this.streams.jump.queue.slice();
    const pressed = (name: TouchName) => this.streams[name].queue.includes(true);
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
      jumpPressed: jumpSeq.includes(true),
      jumpReleased: jumpSeq.includes(false),
      jumpSeq,
      crouchPressed: pressed("crouch"),
      attackPressed: pressed("attack"),
      interactPressed: pressed("interact"),
      pausePressed: pressed("pause"),
      camResetPressed: pressed("camReset"),
    };
  }

  private keyHolds(name: TouchName) {
    const set = this.keys;
    if (name === "jump") return set.has("Space");
    if (name === "crouch") return set.has("ShiftLeft") || set.has("ShiftRight") || set.has("KeyC");
    if (name === "attack") return set.has("KeyF") || set.has("KeyK");
    if (name === "interact") return set.has("Enter") || set.has("KeyG");
    if (name === "pause") return set.has("Escape") || set.has("KeyP");
    return set.has("KeyR");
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
