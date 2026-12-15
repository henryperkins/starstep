import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { menuEdges, readPadMenu, sliderStep, stepMenu } from "@/game/menu";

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
  const panel = root.querySelector<HTMLElement>("[data-menu-scroll]");
  if (!panel) return false;
  panel.scrollBy(0, dir * Math.ceil(panel.clientHeight * 0.8));
  return true;
}

export function useDialogMenu(surface: string, enabled: boolean, back: (() => void) | undefined) {
  const ref = useRef<HTMLDivElement>(null);
  const focusBySurface = useRef(new Map<string, string>());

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
    if (!root || !enabled || root.contains(document.activeElement)) return;
    const remembered = focusBySurface.current.get(surface);
    if (!remembered) return;
    const list = actions(root);
    // A successful retry removes the focused action from this surface.
    if (!list.some((item) => item.dataset.pauseAction === remembered)) list[0]?.focus();
  });

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !enabled) return;
    // Sample before the first visible frame. A held activation cannot
    // carry over, but a new press on the very first frame can skip.
    const firstPad = (): Gamepad | undefined =>
      [...(navigator.getGamepads?.() ?? [])].find((item) => item !== null);
    const initial = firstPad();
    let previous = initial ? readPadMenu(initial) : null;
    let activePad = initial?.index ?? -1;
    let raf: number;
    const tick = () => {
      const pad = firstPad();
      if (pad) {
        if (activePad !== pad.index) previous = null;
        activePad = pad.index;
        const current = readPadMenu(pad);
        const edge = menuEdges(previous, current);
        previous = current;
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
              focused.click();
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
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [surface, enabled, back]);

  return {
    ref,
    onFocus(event: FocusEvent<HTMLDivElement>) {
      const action = event.target.dataset.pauseAction;
      if (!action) return;
      focusBySurface.current.set(surface, action);
    },
    onClickCapture(event: MouseEvent<HTMLDivElement>) {
      if (event.target instanceof Element) {
        event.target.closest<HTMLButtonElement>("button[data-pause-action]")?.focus();
      }
    },
    onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      if (event.key === "Escape" && back) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) back();
        return;
      }
      if ((event.key === "Enter" || event.key === " ") && event.repeat) {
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
