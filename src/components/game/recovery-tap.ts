type Contact = Pick<PointerEvent, "clientX" | "clientY" | "pointerType">;

// A second contact can land on the Return/Restart button that just replaced
// Keep waiting or Reload. Match only nearby taps on the same restored prompt.
const REPEAT_MS = 500;
const DRIFT_PX = 32;

export function createRecoveryTapGuard() {
  let contact: Contact | null = null;
  let restoredToken: number | undefined;
  let until = 0;
  let repeated = false;
  let generation = 0;
  let awaitingPaint = false;
  return {
    open() {
      generation++;
      awaitingPaint = false;
      contact = null;
      restoredToken = undefined;
      repeated = false;
    },
    remember({ clientX, clientY, pointerType }: Contact) {
      contact = { clientX, clientY, pointerType };
    },
    restore(token: number | undefined, now: number, afterPaint?: (ready: (time: number) => void) => void) {
      restoredToken = token;
      until = now + REPEAT_MS;
      const current = ++generation;
      awaitingPaint = Boolean(afterPaint && contact && token !== undefined);
      // Rebuilding a context can occupy the main thread for the entire
      // repeat interval. Start the same interval when the choice is visible.
      if (awaitingPaint) afterPaint?.(time => {
        if (generation !== current || !awaitingPaint) return;
        awaitingPaint = false;
        until = Math.max(until, time + REPEAT_MS);
      });
    },
    press(token: number | undefined, action: string | undefined, event: Contact, pressedAt: number) {
      repeated = action === "confirm" && token !== undefined && token === restoredToken &&
        contact !== null && event.pointerType === contact.pointerType && (awaitingPaint || pressedAt <= until) &&
        Math.hypot(event.clientX - contact.clientX, event.clientY - contact.clientY) <= DRIFT_PX;
      if (repeated) until = Math.max(until, pressedAt + REPEAT_MS);
      return repeated;
    },
    // Native click can be delayed until well after pointerdown. Keyboard and
    // controller activations have zero detail and do not consume this latch.
    blockClick(token: number | undefined, action: string | undefined, click: { detail: number; pointerType?: string }) {
      const pointerClick = click.detail > 0 || click.pointerType === "touch" || click.pointerType === "pen";
      return repeated && pointerClick && action === "confirm" && token === restoredToken;
    },
  };
}
