import { useEffect, useLayoutEffect, useRef } from "react";
import { bindingLabel, type InputDevice } from "@/game/input";
import { clearings, type Box } from "@/game/story/clearing";
import { useStory } from "@/game/story/layer";
import "./speech-bubble.css";

type Line = NonNullable<ReturnType<typeof useStory.getState>["line"]>;

/** The smallest the words get, in pixels, when a small screen or larger text leaves too little room. */
const smallest = 14;

/** Lay the words clear of Pip, the controls and the status cards, as large as the player's text size and the screen allow. */
function fit(bubble: HTMLElement, touch: boolean) {
  const screen = bubble.offsetParent?.getBoundingClientRect(), { style } = bubble;
  if (!screen) return;
  style.fontSize = "";
  const usual = parseFloat(getComputedStyle(bubble).fontSize);
  const shrink = (fits: (size: number) => boolean, least = smallest) => {
    for (let size = usual; size >= least; size--) {
      style.fontSize = size + "px";
      if (fits(size)) return true;
    }
    return false;
  };
  // In the strip, stay under Pip's boots.
  if (!touch) return void shrink(() => bubble.offsetTop >= screen.height * 0.7);

  // Thumbs and the button have the space under Pip, so the words go above.
  const lay = ({ left, right, top, bottom }: Box, size: number) => {
    const width = Math.min(right - left, size * 30);
    if (width < size * 12) return false;
    style.width = width + "px";
    style.left = (left + right - width) / 2 - screen.left + "px";
    style.top = top - screen.top + "px";
    return bubble.offsetHeight <= bottom - top;
  };
  const boxes = (surfaces: string) => [...document.querySelectorAll(surfaces)].filter(item => item !== bubble)
    .map(item => item.getBoundingClientRect());
  const clear = clearings(screen, boxes("[data-hud-surface]"));
  if (shrink(size => clear.some(place => lay(place, size)), Math.max(smallest, usual * 0.8))) return;
  // Very large text on a small phone. Cover the cards for a moment, but never Pause or the button.
  const [over] = clearings(screen, boxes('[data-keep-part="pause"], [data-talk]'));
  shrink(size => lay(over, size));
}

export function SpeechBubble({ line, button, device, touch, still }: {
  line: Line; button: string | null; device: InputDevice; touch: boolean; still: boolean;
}) {
  const bubble = useRef<HTMLDivElement>(null);
  const place = () => { if (bubble.current) fit(bubble.current, touch); };
  // The status cards can change while somebody talks, so look again each time they are drawn.
  useLayoutEffect(place);
  useEffect(() => {
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  });
  return (
    <div ref={bubble} key={String(touch)} className="speech" data-touch={touch || undefined} data-still={still || undefined}
      data-hud-surface aria-hidden>
      <p className="speech-words">{line.text}</p>
      <p className="speech-name">{line.name}</p>
      {!touch && <p className="speech-next"><span>{bindingLabel("interact", device)}</span> · {button}</p>}
    </div>
  );
}

/** Says each line to a screen reader. It has to be on the page before the first words arrive. */
export function SpeechAnnouncer({ line }: { line: Line | null }) {
  return <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-speech-announcement>
    {line && <span key={line.id}>{line.name}: {line.text}</span>}
  </div>;
}
