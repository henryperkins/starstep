import { useEffect, useRef, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { requestUiCapture } from "@/game/bridge";
import { menuEdges, readPadMenu, sliderStep, stepMenu } from "@/game/menu";

function actions(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>("[data-pause-action]:not(:disabled)")];
}

export function useDialogMenu(surface: string, enabled: boolean, back: (() => void) | undefined) {
  const ref = useRef<HTMLDivElement>(null);
  const focusBySurface = useRef(new Map<string, string>());

  useEffect(() => {
    const root = ref.current;
    if (!root || !enabled) return;
    const list = actions(root);
    const remembered = focusBySurface.current.get(surface);
    (list.find((item) => item.dataset.pauseAction === remembered) ?? list[0])?.focus();
    let previous: ReturnType<typeof readPadMenu> | null = null;
    let activePad = -1;
    let raf: number;
    const tick = () => {
      const pad = [...(navigator.getGamepads?.() ?? [])].find((item) => item !== null);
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
            items[stepMenu(selected, items.length, edge.up ? -1 : 1)]?.focus();
          } else {
            const focused = items[selected] ?? items[0];
            if (edge.use && focused?.dataset.pauseAction !== "start" && focused instanceof HTMLButtonElement) {
              focused.click();
            } else if ((edge.left || edge.right) && focused instanceof HTMLInputElement && focused.type === "range") {
              focused.valueAsNumber = sliderStep(focused.valueAsNumber, edge.left ? -1 : 1, {
                min: Number(focused.min), max: Number(focused.max), step: Number(focused.step),
              });
              focused.dispatchEvent(new Event("input", { bubbles: true }));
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
      if (surface === "title") requestUiCapture(action !== "start");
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
