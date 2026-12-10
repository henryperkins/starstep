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
  "KeyK",
  "KeyP",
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

/** Minimal simulation-facing input port; replay never injects a position or objective. */
export type TickSource = Pick<Input, "device" | "sample" | "consumeLook" | "looking" | "stickLook">;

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

const touchListeners = new Set<(name: TouchName, down: boolean) => void>();

export function setTouchMove(x: number, y: number) {
  touchBus.x = x;
  touchBus.y = y;
}

export function setTouchButton(name: TouchName, down: boolean) {
  if (touchBus[name] === down) return;
  touchBus[name] = down;
  for (const listener of touchListeners) listener(name, down);
}

export function releaseTouch() {
  for (const name of EDGE_NAMES) {
    setTouchButton(name, false);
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

type Source = "key" | "touch" | "pad" | "click";

/** One logical button fed by keyboard, touch, pad, and a one-frame click. */
class Aggregate {
  private sources: Record<Source, boolean> = { key: false, touch: false, pad: false, click: false };
  private logical = false;
  private consumed = false;
  queue: boolean[] = [];

  set(source: Source, down: boolean) {
    if (this.sources[source] === down) return;
    this.sources[source] = down;
    const next = this.sources.key || this.sources.touch || this.sources.pad || this.sources.click;
    if (next === this.logical) return;
    this.logical = next;
    this.queue.push(next);
  }

  drain() {
    this.consumed = this.logical;
    this.queue = [];
  }

  /** Drop unseen presses. If the button was down, leave a single release. */
  cancel() {
    const held = this.consumed;
    this.sources = { key: false, touch: false, pad: false, click: false };
    this.logical = false;
    this.queue = held ? [false] : [];
  }
}

function radial(x: number, y: number, dz = 0.18) {
  const m = Math.hypot(x, y);
  if (m < dz || m === 0) return { x: 0, y: 0 };
  const scale = (m - dz) / (1 - dz) / m;
  return { x: x * scale, y: y * scale };
}

export class Input {
  /** Sticky for this instance: debug injection disqualifies a human-input recording. */
  debugInjected = false;
  private keys = new Set<string>();
  private replayKeys = new Set<string>();
  private override: Set<string> | null = null;
  private agg: Record<TouchName, Aggregate> = {
    jump: new Aggregate(),
    crouch: new Aggregate(),
    attack: new Aggregate(),
    interact: new Aggregate(),
    pause: new Aggregate(),
    camReset: new Aggregate(),
  };
  private lookX = 0;
  private lookY = 0;
  looking = false;
  stickLook = { x: 0, y: 0 };
  device: InputDevice = initialDevice();
  private click = false;
  private steer = 0;
  private steerOn = false;
  private padNeedsNeutral = false;
  private onTouch = (name: TouchName, down: boolean) => this.agg[name].set("touch", down);
  private forcedPad: { jump: boolean } | null = null;

  private onDown = (e: KeyboardEvent) => {
    if (this.override) return;
    const el = e.target;
    const field =
      typeof HTMLElement !== "undefined" &&
      el instanceof HTMLElement &&
      (el.isContentEditable ||
        el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.tagName === "SELECT" ||
        el.tagName === "BUTTON");
    if (field && e.code !== "Escape") return;
    if (e.repeat) {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      return;
    }
    this.physicalKey(e.code, true);
    if (GAME_KEYS.has(e.code) && !(field && (e.code === "Space" || e.code === "Enter"))) e.preventDefault();
  };
  private onUp = (e: KeyboardEvent) => {
    if (this.override) {
      this.keys.delete(e.code);
      return;
    }
    this.physicalKey(e.code, false);
  };
  private physicalKey(code: string, down: boolean) {
    const name = edgeButton(code);
    if (down) {
      const already = name ? this.keyHolds(name) : false;
      this.keys.add(code);
      if (name && !already) this.agg[name].set("key", true);
    } else {
      this.keys.delete(code);
      if (name && !this.keyHolds(name)) this.agg[name].set("key", false);
    }
  }

  // Legal headless input uses the same physical binding path as DOM events.
  // The previous physical snapshot survives cancellation so a held key cannot
  // be re-pressed until the recording actually releases it.
  applyReplayKeys(codes: string[]) {
    this.debugInjected = true;
    if (this.override) throw new Error("cannot mix legal replay with key overrides");
    const next = new Set(codes);
    for (const code of this.replayKeys) if (!next.has(code)) this.physicalKey(code, false);
    for (const code of next) if (!this.replayKeys.has(code)) this.physicalKey(code, true);
    this.replayKeys = next;
  }

  private onBlur = () => {
    this.cancelAll();
  };

  constructor() {
    touchListeners.add(this.onTouch);
    for (const name of EDGE_NAMES) this.agg[name].set("touch", touchBus[name]);
    window.addEventListener("keydown", this.onDown);
    window.addEventListener("keyup", this.onUp);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onBlur);
  }

  dispose() {
    touchListeners.delete(this.onTouch);
    releaseTouch();
    window.removeEventListener("keydown", this.onDown);
    window.removeEventListener("keyup", this.onUp);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onBlur);
  }

  /** Drop physical holds. A test override is not a physical source and stays. */
  cancelAll() {
    this.keys.clear();
    this.looking = false;
    this.lookX = 0;
    this.lookY = 0;
    this.click = false;
    this.steerOn = false;
    this.steer = 0;
    releaseTouch();
    for (const name of EDGE_NAMES) this.agg[name].cancel();
    this.hold = emptyHold();
    this.moveX = this.moveY = 0;
    this.camLeft = this.camRight = false;
    this.stickLook.x = this.stickLook.y = 0;
    this.padNeedsNeutral = true;
  }

  dropLook() {
    this.lookX = 0;
    this.lookY = 0;
  }

  setOverride(codes: string[]) {
    this.debugInjected = true;
    this.override = new Set(codes);
    for (const name of EDGE_NAMES) this.agg[name].set("key", this.bindingDown(name, this.override));
  }

  setSteer(v: number) {
    this.debugInjected = true;
    this.steerOn = true;
    this.steer = Math.max(-1, Math.min(1, v));
  }

  setForcedPad(jump: boolean | null) {
    this.debugInjected = true;
    this.forcedPad = jump === null ? null : { jump };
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

  /** Observation only; capture must not drain input before the simulation consumes it. */
  peekLook() {
    return { x: this.lookX, y: this.lookY };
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

    let pad = this.pollPad();
    if (this.padNeedsNeutral) {
      const active = Object.values(pad).some(Boolean) || Boolean(this.stickLook.x || this.stickLook.y);
      if (!active) this.padNeedsNeutral = false;
      else {
        pad = { x: 0, y: 0, ...emptyHold(), camLeft: false, camRight: false };
        this.stickLook.x = this.stickLook.y = 0;
      }
    }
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
    const clicked = this.click;
    this.click = false;
    this.camLeft = set.has("KeyQ") || pad.camLeft;
    this.camRight = set.has("KeyE") || pad.camRight;

    for (const name of EDGE_NAMES) this.agg[name].set("key", this.bindingDown(name, set));
    for (const name of EDGE_NAMES) {
      this.agg[name].set("touch", touchBus[name]);
      this.agg[name].set("pad", pad[name]);
    }
    this.agg.attack.set("click", clicked);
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

  /** Inject a keyboard-source transition. A second device that stays held does not follow this. */
  note(name: TouchName, down: boolean) {
    this.debugInjected = true;
    this.agg[name].set("key", down);
  }

  clearEdges() {
    for (const name of EDGE_NAMES) this.agg[name].drain();
  }

  moveX = 0;
  moveY = 0;
  private hold = emptyHold();
  camLeft = false;
  camRight = false;

  sample(): Actions {
    const jumpSeq = this.agg.jump.queue.slice();
    const pressed = (name: TouchName) => this.agg[name].queue.includes(true);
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
    return this.bindingDown(name, this.keys);
  }

  private bindingDown(name: TouchName, set: Set<string>) {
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
    const pads = this.forcedPad ? null : typeof navigator === "undefined" ? undefined : navigator.getGamepads?.();
    if (this.forcedPad) {
      out.jump = this.forcedPad.jump;
      return out;
    }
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

export function releaseLookIfModeChanged(before: string, after: string, input: Input) {
  if (before !== after) input.dropLook();
}

export class LookDrag {
  private id = -1;
  private x = 0;
  private y = 0;
  private moved = false;
  private pointer = "";

  /** False when this pointer is ignored, so a second finger cannot steal the drag. */
  down(
    e: { pointerId: number; pointerType: string; button?: number; clientX: number; clientY: number },
    input: Input,
  ) {
    if (this.id !== -1) return false;
    if (e.pointerType !== "touch" && e.button !== 0 && e.button !== 2) return false;
    this.id = e.pointerId;
    this.x = e.clientX;
    this.y = e.clientY;
    this.moved = false;
    this.pointer = e.pointerType === "touch" ? "touch" : "mouse";
    input.setLooking(true);
    return true;
  }

  move(e: { pointerId: number; clientX: number; clientY: number }, input: Input) {
    if (e.pointerId !== this.id) return;
    const dx = e.clientX - this.x;
    const dy = e.clientY - this.y;
    if (Math.hypot(dx, dy) > 3) this.moved = true;
    if (this.moved) input.addLook(dx, dy);
    this.x = e.clientX;
    this.y = e.clientY;
  }

  /** Mode changes and focus loss cancel the owner, not just the accumulated delta. */
  cancel(input: Input) {
    const previous = this.id;
    this.id = -1;
    this.moved = false;
    this.pointer = "";
    input.setLooking(false);
    input.dropLook();
    return previous;
  }

  /** Cancel releases the drag and does not attack. */
  up(e: { pointerId: number }, input: Input, kind: "up" | "cancel") {
    if (e.pointerId !== this.id) return;
    if (kind === "up" && this.pointer === "mouse" && !this.moved) input.requestAttack();
    this.id = -1;
    input.setLooking(false);
  }
}
