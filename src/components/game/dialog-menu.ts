import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { bringBack, useCardFit } from "@/components/game/card-fit";
import { menuEdges, readPadMenu, scrollStep, sliderStep, stepMenu } from "@/game/menu";

function actions(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>("[data-pause-action]:not(:disabled)")];
}

function focusAcrossRow(target: EventTarget | null, direction: -1 | 1) {
  if (!(target instanceof HTMLButtonElement)) return false;
  const row = target.closest<HTMLElement>("[data-menu-row]");
  if (!row) return false;
  const items = actions(row);
  const index = items.indexOf(target);
  if (index < 0) return false;
  items[stepMenu(index, items.length, direction)]?.focus();
  return true;
}

function scrollPanel(root: HTMLElement, dir: -1 | 1) {
  // A card that is short of room scrolls in a different place, and the endings scroll as a whole.
  // Use the part that can move.
  const panels = [root, ...root.querySelectorAll<HTMLElement>("*")].filter((item) => item.dataset.menuScroll !== undefined);
  const panel = panels.find((item) => scrollStep(item, 1) || scrollStep(item, -1)) ?? panels[0];
  if (!panel) return false;
  const step = scrollStep(panel, dir, parseFloat(getComputedStyle(panel).scrollPaddingBottom) || 0);
  // In the illustrated Journal, arrows can leave Back to reach the map.
  // Scroll the text while there is more to read in the chosen direction.
  const journal = root.hasAttribute("data-menu-row");
  if (journal && document.activeElement?.getAttribute("data-pause-action") === "back") return false;
  if (!step && (journal || panel.dataset.menuScroll === "then-move")) return false;
  panel.scrollBy(0, step);
  return true;
}

export function useDialogMenu(surface: string, enabled: boolean, back: (() => void) | undefined, fitted = false) {
  const ref = useRef<HTMLDivElement>(null);
  const focusBySurface = useRef(new Map<string, string>());
  // Arrange the card first. Focus scrolls to its button, so it needs the final layout.
  useCardFit(ref, fitted, surface);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !enabled) return;
    const list = actions(root);
    const remembered = focusBySurface.current.get(surface);
    (list.find((item) => item.dataset.pauseAction === remembered) ??
      list.find((item) => item.hasAttribute("data-menu-default")) ?? list[0])?.focus();
  }, [surface, enabled]);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !enabled) return;
    const focused = document.activeElement;
    if (root.contains(focused) && !focused?.matches(":disabled")) return;
    const remembered = focusBySurface.current.get(surface);
    if (!remembered) return;
    const previous = [...root.querySelectorAll<HTMLElement>("[data-pause-action]")]
      .find((item) => item.dataset.pauseAction === remembered);
    // A system motion change can disable the focused camera. Prefer its
    // sibling. A successful save can remove Retry altogether.
    if (previous && !previous.matches(":disabled")) return;
    const row = previous?.closest<HTMLElement>("[data-menu-row]");
    const sibling = row && actions(row)[0];
    (sibling ?? actions(root)[0])?.focus();
  });

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !enabled) return;
    // Sample before the first visible frame. A held activation cannot
    // carry over, but a new press on the very first frame can skip.
    const firstPad = (): Gamepad | undefined =>
      navigator.getGamepads?.().find((item) => item && item.connected !== false) ?? undefined;
    const initial = firstPad();
    let previous = initial ? readPadMenu(initial) : null;
    let activePad = initial?.index ?? -1;
    const disconnect = (event: GamepadEvent) => {
      // The browser can reuse the same index before the next poll.
      if (event.gamepad.index === activePad) previous = null;
    };
    let raf: number;
    const tick = () => {
      const pad = firstPad();
      if (pad) {
        if (activePad !== pad.index) previous = null;
        activePad = pad.index;
        const current = readPadMenu(pad);
        const edge = menuEdges(previous, current);
        // A replacement must release every menu command before it can act.
        if (previous || !Object.values(current).some(Boolean)) previous = current;
        if (edge.back && back) {
          back();
        } else {
          const items = actions(root);
          const selected = items.findIndex((item) => item === document.activeElement);
          if (edge.up || edge.down) {
            const dir = edge.up ? -1 : 1;
            if (!scrollPanel(root, dir)) items[stepMenu(selected, items.length, dir)]?.focus();
          } else {
            const focused = items[selected] ?? items[0];
            if (edge.use && focused instanceof HTMLButtonElement) {
              if (!bringBack(root, focused)) focused.click();
            } else if ((edge.left || edge.right) && focused instanceof HTMLInputElement && focused.type === "range") {
              focused.valueAsNumber = sliderStep(focused.valueAsNumber, edge.left ? -1 : 1, {
                min: Number(focused.min), max: Number(focused.max), step: Number(focused.step),
              });
              focused.dispatchEvent(new Event("input", { bubbles: true }));
            } else if (edge.left || edge.right) {
              focusAcrossRow(focused, edge.left ? -1 : 1);
            }
          }
        }
      } else {
        previous = null;
        activePad = -1;
      }
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("gamepaddisconnected", disconnect);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("gamepaddisconnected", disconnect);
      cancelAnimationFrame(raf);
    };
  }, [surface, enabled, back]);

  return {
    ref,
    onFocus(event: FocusEvent<HTMLDivElement>) {
      const action = event.target.dataset.pauseAction;
      if (!action) return;
      focusBySurface.current.set(surface, action);
    },
    onClickCapture(event: MouseEvent<HTMLDivElement>) {
      if (!enabled || !(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>("[data-pause-action]");
      if (target) return target.focus();
      // Reading text in a scrollable card can move focus to the document
      // or the scroller. Keep Escape and controller activation on this panel.
      const remembered = focusBySurface.current.get(surface);
      actions(event.currentTarget).find((item) => item.dataset.pauseAction === remembered)
        ?.focus({ preventScroll: true });
    },
    onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      if (event.key === "Escape" && back) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) back();
        return;
      }
      if ((event.key === "Enter" || event.key === " ") &&
        (event.repeat || bringBack(event.currentTarget, document.activeElement))) {
        event.preventDefault();
        return;
      }
      if ((event.key === "ArrowLeft" || event.key === "ArrowRight") &&
        focusAcrossRow(event.target, event.key === "ArrowLeft" ? -1 : 1)) {
        event.preventDefault();
        return;
      }
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(event.key) &&
        scrollPanel(event.currentTarget, event.key.endsWith("Up") ? -1 : 1)) {
        event.preventDefault();
        return;
      }
      if (!["ArrowUp", "ArrowDown", "Tab"].includes(event.key) ||
        (event.key !== "Tab" && event.target instanceof HTMLInputElement)) return;
      const list = actions(event.currentTarget);
      if (!list.length) return;
      const current = list.findIndex((item) => item === document.activeElement);
      const dir = event.key === "ArrowUp" || event.shiftKey ? -1 : 1;
      const next = current < 0 ? (dir === 1 ? 0 : list.length - 1) : stepMenu(current, list.length, dir);
      event.preventDefault();
      list[next]?.focus();
    },
  };
}
