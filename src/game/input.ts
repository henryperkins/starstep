export type BindingAction = "jump" | "crouch" | "attack" | "interact" | "pause" | "camReset";
export type TouchName = BindingAction;
export type InputDevice = "key" | "pad" | "touch";

export const BINDINGS = {
  jump: { keys: ["Space"], pad: 0, touch: "Jump" },
  crouch: { keys: ["ShiftLeft", "ShiftRight", "KeyC"], pad: 2, touch: "Hold Dive" },
  attack: { keys: ["KeyF", "KeyK"], pad: 1, touch: "Dive" },
  interact: { keys: ["KeyG", "Enter"], pad: 3, touch: "Enter" },
  pause: { keys: ["Escape", "KeyP"], pad: 9, touch: "Pause" },
  camReset: { keys: ["KeyR"], pad: 8, touch: "Double-tap the view" },
} as const satisfies Record<BindingAction, { keys: readonly [string, ...string[]]; pad: number; touch: string }>;

const padLabels = { 0: "A (✕)", 1: "B (○)", 2: "X (□)", 3: "Y (△)", 8: "View", 9: "Menu" };
const EDGE_NAMES = Object.keys(BINDINGS) as BindingAction[];

export function bindingLabel(action: BindingAction, device: InputDevice) {
  const { keys, pad, touch } = BINDINGS[action];
  if (device === "pad") return padLabels[pad];
  if (device === "touch") return touch;
  const [key] = keys;
  if (key === "ShiftLeft") return "Shift";
  if (key === "Escape") return "Esc";
  return key.replace(/^Key/, "");
}

const GAME_KEYS = new Set<string>([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyQ",
  "KeyE",
  ...EDGE_NAMES.flatMap((name) => BINDINGS[name].keys),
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

export function tapTouchButton(name: TouchName) {
  setTouchButton(name, true);
  setTouchButton(name, false);
}

export function releaseTouch() {
  for (const name of EDGE_NAMES) {
    setTouchButton(name, false);
  }
  touchBus.x = 0;
  touchBus.y = 0;
}

function edgeButton(code: string): TouchName | null {
  return EDGE_NAMES.find((name) => BINDINGS[name].keys.some((key) => key === code)) ?? null;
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
  private beforeDragX = 0;
  private beforeDragY = 0;
  looking = false;
  stickLook = { x: 0, y: 0 };
  device: InputDevice = initialDevice();
  private click = false;
  private steer = 0;
  private steerOn = false;
  private padIndex: number | null = null;
  private padNeedsNeutral = false;
  private touchJumpCrouched = false;
  private onTouch = (name: TouchName, down: boolean) => {
    if (down) this.device = "touch";
    // A slide can reach Jump and lift between two ticks. Preserve the modifier
    // that was down at takeoff even if both touches have since ended.
    if (name === "jump" && down && touchBus.crouch) this.touchJumpCrouched = true;
    this.agg[name].set("touch", down);
  };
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

  private onPadDisconnect = (event: GamepadEvent) => {
    // A replacement can occupy the same slot between two animation frames.
    if (event.gamepad.index === this.padIndex) this.padNeedsNeutral = true;
  };

  constructor() {
    touchListeners.add(this.onTouch);
    for (const name of EDGE_NAMES) this.agg[name].set("touch", touchBus[name]);
    window.addEventListener("keydown", this.onDown);
    window.addEventListener("keyup", this.onUp);
    window.addEventListener("gamepaddisconnected", this.onPadDisconnect);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onBlur);
  }

  dispose() {
    touchListeners.delete(this.onTouch);
    releaseTouch();
    window.removeEventListener("keydown", this.onDown);
    window.removeEventListener("keyup", this.onUp);
    window.removeEventListener("gamepaddisconnected", this.onPadDisconnect);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onBlur);
  }

  /** Drop physical holds. A test override is not a physical source and stays. */
  cancelAll() {
    this.keys.clear();
    this.looking = false;
    this.dropLook();
    this.click = false;
    this.touchJumpCrouched = false;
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
    this.beforeDragX = this.lookX = 0;
    this.beforeDragY = this.lookY = 0;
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
    if (down && !this.looking) {
      this.beforeDragX = this.lookX;
      this.beforeDragY = this.lookY;
    }
    this.looking = down;
  }

  /** Discard only the current pointer's unconsumed movement. */
  cancelDrag() {
    this.lookX = this.beforeDragX;
    this.lookY = this.beforeDragY;
    this.looking = false;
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
    const look = this.peekLook();
    this.dropLook();
    return look;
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
    // Empty slots release existing holds, but only a connected pad can re-arm.
    if (this.padNeedsNeutral && (this.padIndex !== null || this.forcedPad)) {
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

    const hold = emptyHold();
    const clicked = this.click;
    this.click = false;
    this.camLeft = set.has("KeyQ") || pad.camLeft;
    this.camRight = set.has("KeyE") || pad.camRight;

    for (const name of EDGE_NAMES) {
      const keyDown = this.bindingDown(name, set);
      hold[name] = keyDown || touchBus[name] || pad[name];
      this.agg[name].set("key", keyDown);
    }
    for (const name of EDGE_NAMES) {
      this.agg[name].set("touch", touchBus[name]);
      this.agg[name].set("pad", pad[name]);
    }
    this.agg.attack.set("click", clicked);
    hold.attack ||= clicked;
    this.hold = hold;

    const padActive =
      Math.hypot(pad.x, pad.y) > 0.01 ||
      Math.hypot(this.stickLook.x, this.stickLook.y) > 0.01 ||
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
    this.touchJumpCrouched = false;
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
      crouch: this.hold.crouch || (this.touchJumpCrouched && jumpSeq.includes(true)),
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
    return BINDINGS[name].keys.some((key) => set.has(key));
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
    const gp = pads?.find((pad) => pad && pad.connected !== false);
    const index = gp ? gp.index ?? 0 : null;
    if (this.padIndex !== null && this.padIndex !== index) this.padNeedsNeutral = true;
    this.padIndex = index;
    if (gp) {
      const left = radial(gp.axes[0] ?? 0, gp.axes[1] ?? 0);
      out.x += left.x;
      out.y += -left.y;
      const right = radial(gp.axes[2] ?? 0, gp.axes[3] ?? 0);
      this.stickLook.x = right.x;
      this.stickLook.y = right.y;
      const b = (i: number) => Boolean(gp.buttons[i]?.pressed);
      for (const name of EDGE_NAMES) out[name] = b(BINDINGS[name].pad);
      out.camLeft = out.camLeft || b(14);
      out.camRight = out.camRight || b(15);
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
  private startedAt = 0;
  private lastTap: { x: number; y: number; at: number } | null = null;

  /** False when this pointer is ignored, so a second finger cannot steal the drag. */
  down(
    e: { pointerId: number; pointerType: string; button?: number; clientX: number; clientY: number; timeStamp?: number },
    input: Input,
  ) {
    if (this.id !== -1) return false;
    if (e.pointerType !== "touch" && e.button !== 0 && e.button !== 2) return false;
    this.id = e.pointerId;
    this.x = e.clientX;
    this.y = e.clientY;
    this.moved = false;
    this.pointer = e.pointerType === "touch" ? "touch" : "mouse";
    this.startedAt = e.timeStamp ?? performance.now();
    input.setLooking(true);
    return true;
  }

  move(e: { pointerId: number; clientX: number; clientY: number }, input: Input) {
    if (e.pointerId !== this.id) return;
    const dx = e.clientX - this.x;
    const dy = e.clientY - this.y;
    // Until the click threshold is crossed, measure from pointer-down.
    // A slow drag can consist entirely of one-pixel events.
    if (!this.moved && Math.hypot(dx, dy) <= 3) return;
    this.moved = true;
    input.addLook(dx, dy);
    this.x = e.clientX;
    this.y = e.clientY;
  }

  /** Mode changes and focus loss cancel the owner, not just the accumulated delta. */
  cancel(input: Input) {
    const previous = this.id;
    this.id = -1;
    this.moved = false;
    this.pointer = "";
    this.lastTap = null;
    input.setLooking(false);
    input.dropLook();
    return previous;
  }

  /** Cancel releases the drag and does not attack. */
  up(e: { pointerId: number; timeStamp?: number }, input: Input, kind: "up" | "cancel") {
    if (e.pointerId !== this.id) return;
    if (kind === "cancel") {
      this.id = -1;
      this.lastTap = null;
      input.cancelDrag();
      return;
    }
    const tap = !this.moved;
    if (tap && this.pointer === "mouse") input.requestAttack();
    const previous = this.lastTap;
    this.lastTap = null;
    const at = e.timeStamp ?? performance.now();
    if (tap && this.pointer === "touch" && at - this.startedAt <= 240) {
      if (previous && at - previous.at <= 320 && Math.hypot(this.x - previous.x, this.y - previous.y) <= 32) {
        tapTouchButton("camReset");
      } else {
        this.lastTap = { x: this.x, y: this.y, at };
      }
    }
    this.id = -1;
    input.setLooking(false);
  }
}
