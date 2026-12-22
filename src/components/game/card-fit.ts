import { useLayoutEffect, type RefObject } from "react";
import { crowded } from "@/game/menu";
import "./card-fit.css";

// Pictures give way first. If that is not enough, the buttons stay and the words scroll.
const steps = [undefined, "art", "words"];

/** The far corner of a box. Inside its border when other things have to fit in it. */
const corner = (item: HTMLElement, border = 0) => {
  const { right, bottom } = item.getBoundingClientRect();
  return { right: right - border, bottom: bottom - border };
};

function isCrowded(card: HTMLElement, clearance: number) {
  // Until a card is crowded its words have no box of their own, so nothing in them scrolls.
  const lists = [...card.querySelectorAll<HTMLElement>("[data-menu-scroll]")]
    .filter((list) => getComputedStyle(list).display !== "contents");
  // A button inside a list is reached by scrolling it.
  const buttons = [...card.querySelectorAll<HTMLElement>("[data-pause-action]")]
    .filter((button) => !lists.some((list) => list.contains(button)))
    .map((button) => ({ ...corner(button), spills: button.scrollWidth > button.clientWidth + 1 }));
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  // The credits sit on a panel, and the panel has to fit the screen too.
  const panel = card.querySelector<HTMLElement>(".ending-panel"), frame = panel ?? card;
  return crowded({ ...corner(frame, frame.clientTop + clearance), buttons, lists }, rem) ||
    (!!panel && crowded({ ...corner(card), buttons: [{ ...corner(panel), spills: false }], lists: [] }, rem));
}

function fit(card: HTMLElement) {
  const lists = [...card.querySelectorAll<HTMLElement>("[data-menu-scroll]")];
  const places = lists.map((list) => list.scrollTop);
  let tight = false;
  for (const step of steps) {
    if (step) card.dataset.crowded = step;
    else delete card.dataset.crowded;
    // Opening focus may have scrolled the card past its title.
    card.scrollTop = 0;
    // The usual arrangement stays if nothing is cut. One that already gave way
    // should also clear the frame drawn inside the card's edge.
    tight = isCrowded(card, step ? 6 : 0);
    if (!tight) break;
  }
  lists.forEach((list, i) => { list.scrollTop = places[i]; });
  // Too small even so. Never leave the chosen button out of sight.
  if (tight && card.contains(document.activeElement)) document.activeElement?.scrollIntoView({ block: "nearest" });
}

/** Keep a card's usual arrangement while everything on it fits the room and the
    player's text. Otherwise `data-crowded` turns on a compact one in card-fit.css. */
export function useCardFit(ref: RefObject<HTMLElement | null>, active: boolean) {
  // After every render. A save can finish and take its warning with it.
  useLayoutEffect(() => {
    if (!ref.current) return;
    if (active) fit(ref.current);
    else delete ref.current.dataset.crowded;
  });
  useLayoutEffect(() => {
    const room = active && ref.current?.closest(".game-menu-position, .ending-view");
    if (!room) return;
    // The room changes with the screen, page zoom and text size, never with the card inside it.
    const watch = new ResizeObserver(() => { if (ref.current) fit(ref.current); });
    watch.observe(room);
    return () => watch.disconnect();
  }, [ref, active]);
}
