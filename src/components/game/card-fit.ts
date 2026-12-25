import { useLayoutEffect, type RefObject } from "react";
import { crowded } from "@/game/menu";
import "./card-fit.css";

// Pictures give way first. If that is not enough, the buttons stay and the words scroll.
const steps = [undefined, "art", "words"];

/** The victory words stand on a shade over the castle. Each arrangement in victory.css fades its shade out at its
    own height, and `--shade` beside it says how much of the screen's height words can be read on. When they need
    more, the card is crowded and the shade follows them. */
function pastTheShade(card: HTMLElement) {
  const words = [...card.querySelectorAll<HTMLElement>(":scope > .ending-result > :is(p, h2)")];
  if (!words.length) return false;
  const reach = card.getBoundingClientRect().bottom - words[0].getBoundingClientRect().top - card.scrollTop;
  // If no rule sets a limit, the words count as past it and stay readable. A new shade that leaves its own out is
  // not caught here, because the card then takes another rule's.
  const shade = parseFloat(getComputedStyle(card).getPropertyValue("--shade")) || 0;
  return (!card.dataset.crowded && reach > shade * card.clientHeight) || words.some((item) => item.scrollWidth > item.clientWidth + 1);
}

/** The parts of a card that have a scrolling box of their own. Until a card is crowded its words do not. */
const lists = (card: HTMLElement) => [...card.querySelectorAll<HTMLElement>("[data-menu-scroll]")]
  .filter((list) => getComputedStyle(list).display !== "contents");

/** The far corner of a box. Inside its border when other things have to fit in it. */
const corner = (item: HTMLElement, border = 0) => {
  const { right, bottom } = item.getBoundingClientRect();
  return { right: right - border, bottom: bottom - border };
};

function isCrowded(card: HTMLElement, clearance: number) {
  const reading = lists(card);
  // A button inside a list is reached by scrolling it.
  const buttons = [...card.querySelectorAll<HTMLElement>("[data-pause-action]")]
    .filter((button) => !reading.some((list) => list.contains(button)))
    .map((button) => ({ ...corner(button), spills: button.scrollWidth > button.clientWidth }));
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  // The credits sit on a panel, and the panel has to fit the screen too.
  const panel = card.querySelector<HTMLElement>(".ending-panel"), frame = panel ?? card;
  const edge = corner(frame, frame.clientTop + clearance), screen = corner(card);
  // What a card holds moves when it is scrolled. Compare as if it were at the top.
  if (panel) screen.bottom -= card.scrollTop;
  else edge.bottom -= card.scrollTop;
  return pastTheShade(card) || crowded({ ...edge, wide: frame.scrollWidth > frame.clientWidth + 1, buttons, lists: reading }, rem) ||
    (!!panel && crowded({ ...screen, wide: false, buttons: [{ ...corner(panel), spills: false }], lists: [] }, rem));
}

function fit(card: HTMLElement) {
  const scrolled = [...card.querySelectorAll<HTMLElement>("[data-menu-scroll]")].map((list) => [list, list.scrollTop] as const);
  for (const step of steps) {
    if (step) card.dataset.crowded = step;
    else delete card.dataset.crowded;
    // The usual arrangement stays if nothing is cut. One that already gave way
    // should also clear the frame drawn inside the card's edge.
    if (!isCrowded(card, step ? 6 : 0)) break;
  }
  for (const [list, top] of scrolled) list.scrollTop = top;
}

/** Is at least half of this button in sight? On a scrollable card it can be out of sight. */
function inView(card: HTMLElement, button: Element) {
  const box = button.getBoundingClientRect();
  const { top, bottom } = (lists(card).find((list) => list.contains(button)) ?? card).getBoundingClientRect();
  return Math.min(box.bottom, bottom) - Math.max(box.top, top) >= box.height / 2;
}

/** Nobody should press a button they cannot see. The first press only brings it back, and returns true. */
export function bringBack(card: HTMLElement, button: Element | null) {
  if (!button || !(card.dataset.crowded || card.dataset.menuScroll === "then-move") || inView(card, button)) return false;
  button.scrollIntoView({ block: "nearest" });
  return true;
}

/** Keep a card's usual arrangement while everything on it fits the room and the
    player's text. Otherwise `data-crowded` turns on a compact one in card-fit.css. */
export function useCardFit(ref: RefObject<HTMLElement | null>, active: boolean, surface: string) {
  useLayoutEffect(() => {
    const card = ref.current;
    if (!card) return;
    if (!active) {
      delete card.dataset.crowded;
      return;
    }
    fit(card);
    // The room changes with the screen, page zoom and text size, never with the card
    // inside it. A chosen button that was in sight before the change stays in sight.
    let seen = true;
    const chosen = () => card.contains(document.activeElement) ? document.activeElement : null;
    const scrolled = () => {
      const button = chosen();
      seen = !button || inView(card, button);
    };
    const focused = () => { seen = true; };
    const room = new ResizeObserver(() => {
      fit(card);
      if (seen) chosen()?.scrollIntoView({ block: "nearest" });
    });
    room.observe(card.closest(".game-menu-position, .ending-view") ?? card);
    // A card can keep its own size when only the text grows. The buttons follow that text.
    const watchButtons = () => {
      for (const button of card.querySelectorAll("[data-pause-action]")) room.observe(button);
    };
    watchButtons();
    // A save can finish and take its warning with it, or the journal can turn a page.
    const words = new MutationObserver(() => {
      watchButtons();
      fit(card);
    });
    words.observe(card, { childList: true, characterData: true, subtree: true });
    card.addEventListener("scroll", scrolled, true);
    card.addEventListener("focusin", focused);
    return () => {
      room.disconnect();
      words.disconnect();
      card.removeEventListener("scroll", scrolled, true);
      card.removeEventListener("focusin", focused);
    };
  }, [ref, active, surface]);
}
