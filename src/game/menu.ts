import { BINDINGS } from "@/game/input";

export function stepMenu(index: number, count: number, dir: -1 | 1) {
  if (count <= 0) return 0;
  return (index + dir + count) % count;
}

type ScrollBox = Pick<Element, "scrollTop" | "scrollHeight" | "clientHeight">;

/** How far one press scrolls a card's text, or 0 when nothing more lies that way.
    `covered` is the part of the window under a button resting on the text. */
export function scrollStep(box: ScrollBox, dir: -1 | 1, covered = 0) {
  const left = dir < 0 ? box.scrollTop : box.scrollHeight - box.clientHeight - box.scrollTop;
  return left > 1 ? dir * Math.ceil((box.clientHeight - covered) * 0.8) : 0;
}

export type PadMenuState = { up: boolean; down: boolean; use: boolean };

// A first sample is a baseline, never a newly pressed command.
export function menuEdges<K extends string>(previous: Record<K, boolean> | null, current: Record<K, boolean>) {
  const edges = { ...current };
  for (const key in edges) edges[key] = previous !== null && current[key] && !previous[key];
  return edges;
}

export function readPadMenu(pad: Pick<Gamepad, "axes" | "buttons">) {
  const down = (i: number) => Boolean(pad.buttons[i]?.pressed);
  const [x = 0, y = 0] = pad.axes;
  return {
    up: down(12) || y < -0.55,
    down: down(13) || y > 0.55,
    left: down(14) || x < -0.55,
    right: down(15) || x > 0.55,
    use: down(BINDINGS.jump.pad),
    back: down(BINDINGS.attack.pad),
  };
}

export function sliderStep(value: number, dir: -1 | 1, range: { min: number; max: number; step: number }) {
  const stepped = Math.max(range.min, Math.min(range.max, value + dir * range.step));
  const decimals = String(range.step).split(".")[1]?.length ?? 0;
  return Number(stepped.toFixed(decimals));
}
